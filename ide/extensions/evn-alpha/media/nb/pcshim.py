"""BCAM-3's transport shim (docs/design/BCAM.md §5.2): a PC program in the browser IDE runs the learner's own camera.py
unchanged. Nothing listens on 127.0.0.1 in a browser, so this module, preloaded into every PC kernel as `_evn_pcshim`
and installed by the kernel before each program (kernelPy.ts _program), answers the calls those programs make:

- urllib.request.urlopen of http://127.0.0.1:<port>/... (or localhost): the request goes to the simulator panel's camera
  handle (src/sim/camWeb.ts) and comes back with the status, headers and body CamServer would send. A 2xx (204 included)
  is a response; 4xx / 5xx raise urllib.error.HTTPError, as urllib's own opener does; no panel open (or another port)
  raises urllib.error.URLError, as a closed port does. Any other URL goes to urllib as it was.
- cv2.VideoCapture(<a loopback stream.mjpg URL>, ...): a stream reader with CamServer's stream rules; read() gives
  (True, img) for each frame the handle pushes, (False, None) once the stream has ended or was refused (409 while a
  padded job holds the stream, 404, 406).
- ~/.evn/sim-endpoints.json: written by the kernel's worker from the panel's endpoints (and deleted when the panel
  closes); this module only reads requests.

Under JSPI (Chromium; WebKit 26.6) every request waits for the host's answer through run_sync, so each one pauses at
least once (a 204 too, and a timeout=0 read): the worker's messages are handled and Stop works (kernelPy.ts _pc_resume).
Without JSPI a program cannot wait for anything: the handle as the Run started is put into the Run's start (its cameras
and each one's newest frame), and the worker answers from it at once by CamServer's rules (`cam_now`, src/nb/camRules.ts):
the first request for a camera gets that frame, and a later request for a newer frame 204 - one look per Run. A stream
reader then gives that one frame and ends (`cam_stream_now`).
"""
import io as _io
import json as _json
import http.client as _http
import urllib.error as _uerror
import urllib.parse as _uparse
import urllib.request as _urequest

import _evn_nb_host as _host

try:
    from pyodide.ffi import run_sync as _run_sync, can_run_sync as _can_run_sync
except ImportError:                                     # an older Pyodide: one look per Run
    _run_sync = _can_run_sync = None

_URLOPEN = _urequest.urlopen
_LOOPBACK = ('127.0.0.1', 'localhost')


def _can_pause():
    return _can_run_sync is not None and _can_run_sync()


def _resume(v=None):
    """after a pause: a Stop pressed meanwhile raises KeyboardInterrupt (kernelPy.ts _pc_resume)"""
    if _host.stopping():
        raise KeyboardInterrupt
    return v


def ours(url):
    """True for an http URL on the loopback address: the camera handle's, or nobody's"""
    try:
        u = _uparse.urlsplit(url)
    except ValueError:
        return False
    return u.scheme == 'http' and (u.hostname or '') in _LOOPBACK


def _refused():
    return _uerror.URLError(ConnectionRefusedError(111, 'Connection refused'))


class _Response(_io.BufferedIOBase):
    """what urlopen returns for one of the handle's answers (http.client.HTTPResponse's names the pages use)"""

    def __init__(self, url, status, headers, body):
        super().__init__()
        self.url = url
        self.status = self.code = status
        self.reason = self.msg = _http.responses.get(status, '')
        self.headers = _http.HTTPMessage()
        for k, v in headers.items():
            self.headers[k] = v
        self._body = _io.BytesIO(body)

    def read(self, amt=-1):
        return self._body.read(-1 if amt is None else amt)

    def read1(self, amt=-1):
        return self.read(amt)

    def readline(self, size=-1):
        return self._body.readline(size)

    def readable(self):
        return True

    def getcode(self):
        return self.status

    def geturl(self):
        return self.url

    def info(self):
        return self.headers

    def getheader(self, name, default=None):
        return self.headers.get(name, default)

    def getheaders(self):
        return list(self.headers.items())


def _bytes(b):
    """a JS Uint8Array's bytes"""
    return b.to_bytes() if hasattr(b, 'to_bytes') else bytes(b)


def _answer(method, url, headers):
    """the handle's answer as (status, headers dict, body bytes), or None (no panel: nothing listens there)"""
    hdr = _json.dumps(headers)
    if _can_pause():
        a = _resume(_run_sync(_host.cam_request(method, url, hdr)))
    else:
        a = _host.cam_now(method, url, hdr)
    if a is None:
        return None
    return int(a.status), _json.loads(str(a.headers)), _bytes(a.body)


def urlopen(url, data=None, timeout=None, *args, **kw):
    req = url if isinstance(url, _urequest.Request) else None
    full = req.full_url if req is not None else url
    if not isinstance(full, str) or not ours(full):
        return _URLOPEN(url, data, *(() if timeout is None else (timeout,)), *args, **kw)
    method = req.get_method() if req is not None else ('POST' if data is not None else 'GET')
    headers = dict(req.header_items()) if req is not None else {}
    got = _answer(method, full, headers)
    if got is None:
        raise _refused()
    status, hdrs, body = got
    r = _Response(full, status, hdrs, body)
    if not 200 <= status < 300:
        raise _uerror.HTTPError(full, status, r.reason, r.headers, _io.BytesIO(body))
    return r


class VideoCapture:
    """cv2.VideoCapture for the handle's stream.mjpg (BCAM.md §5.2); any other source is OpenCV's own"""

    def __init__(self, url, *args, **kw):
        self._sid = None
        self._done = True
        self._one = None
        self.status, self.refusal = 0, ''
        if _can_pause():
            a = _resume(_run_sync(_host.cam_open(url, '{}')))
            if a is not None:
                self.status, self.refusal = int(a.status), str(a.refusal)
                if self.status == 200:
                    self._sid = int(a.sid)
                    self._done = False
        else:
            a = _host.cam_stream_now(url, '{}')
            if a is not None:
                self.status = int(a.status)
                if self.status == 200:
                    self._one = _bytes(a.body)
                    self._done = False
                else:
                    self.refusal = _bytes(a.body).decode('utf-8', 'replace').strip()

    def isOpened(self):
        return not self._done

    def read(self, image=None):
        import cv2
        import numpy as np
        b = None
        if self._done:
            return False, None
        if self._sid is not None:
            b = _resume(_run_sync(_host.cam_next(self._sid)))
            b = None if b is None else _bytes(b)
        else:
            b, self._one = self._one, None
        if b is None:
            self.release()
            return False, None
        img = cv2.imdecode(np.frombuffer(b, np.uint8), cv2.IMREAD_COLOR)
        return (img is not None), img

    def grab(self):
        ok, self._held = self.read()
        return ok

    def retrieve(self, image=None, flag=0):
        img = getattr(self, '_held', None)
        return (img is not None), img

    def release(self):
        if self._sid is not None:
            _host.cam_close(self._sid)
            self._sid = None
        self._done = True

    def get(self, prop):
        return 0.0

    def set(self, prop, value):
        return False

    def __del__(self):
        try:
            self.release()
        except Exception:
            pass


def install(cv2=None):
    """urllib's urlopen (its module and urllib.request's own opener path), and cv2.VideoCapture once cv2 is imported"""
    _urequest.urlopen = urlopen
    if cv2 is not None and not getattr(cv2.VideoCapture, '_evn_shim', False):
        real = cv2.VideoCapture

        def capture(*args, **kw):
            src = args[0] if args else kw.get('filename', kw.get('index'))
            if isinstance(src, str) and ours(src) and '/stream.mjpg' in src:
                return VideoCapture(src)
            return real(*args, **kw)

        capture._evn_shim = True
        capture.__name__ = capture.__qualname__ = 'VideoCapture'
        cv2.VideoCapture = capture
