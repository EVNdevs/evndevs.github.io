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
- `serial` (BCAM-4, only with evn.simulator.sbc.browserLink on): pyserial's serial_for_url and Serial on
  socket://127.0.0.1:<port>, the panel's serial bridge (src/sim/linkWeb.ts); below.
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
import sys as _sys
from time import monotonic as _monotonic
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


# ---- BCAM-4 (docs/design/BCAM.md §5.2 `serial`): pyserial's names the pages use, on the simulator panel's serial bridge ----
# pyserial is not in Pyodide's lock, and a browser has no socket. With evn.simulator.sbc.browserLink on (the worker's
# _host.serial), `import serial` finds this module unless the folder has its own serial.py. What a call does on
# socket://127.0.0.1:<port> is what pyserial's socket handler does there, with two differences written at the call: a port
# closed under the program raises at the next call (unread bytes included), and a second program is refused at its open.

_SERIAL_NO_JSPI = ('this browser cannot pause a program while it waits for the robot, so a program cannot use the serial '
                   'bridge here: use a current Chrome or Edge, or VS Code on the desktop with the EVN extension')


class SerialException(IOError):
    """serial.SerialException"""


class SerialTimeoutException(SerialException):
    """serial.SerialTimeoutException (never raised here: write_timeout is refused)"""


class PortNotOpenError(SerialException):
    def __init__(self):
        super().__init__('Attempting to use a port that is not open')


for _c in (SerialException, SerialTimeoutException, PortNotOpenError):
    _c.__module__ = 'serial.serialutil'                 # as a traceback names pyserial's


def _serial_port(url):
    """the TCP port of socket://127.0.0.1:<port> (or localhost)"""
    try:
        u = _uparse.urlsplit(str(url))
        port = u.port
    except ValueError:
        port = None
    if port is None or u.scheme != 'socket' or (u.hostname or '') not in _LOOPBACK:
        raise SerialException('could not open port ' + repr(url) + ': in the browser a program reaches the simulator only, '
                              'at socket://127.0.0.1:47801 (Serial1) or socket://127.0.0.1:47802 (Serial2)')
    return port


class Serial(_io.RawIOBase):
    """serial.Serial / serial.serial_for_url on the simulator's bridge"""

    def __init__(self, port=None, baudrate=9600, bytesize=8, parity='N', stopbits=1, timeout=None, xonxoff=False,
                 rtscts=False, write_timeout=None, dsrdtr=False, inter_byte_timeout=None, exclusive=None):
        super().__init__()
        self._sid = 0
        if write_timeout is not None or inter_byte_timeout is not None:
            raise ValueError('write_timeout and inter_byte_timeout do not work on the simulator\'s serial bridge in the browser')
        # as pyserial's socket handler: the simulated UART has its own baud, these are kept and do nothing there either
        self.baudrate, self.bytesize, self.parity, self.stopbits = baudrate, bytesize, parity, stopbits
        self.port = self.name = port
        self.timeout = timeout
        if port is not None:
            self.open()

    @property
    def timeout(self):
        return self._timeout

    @timeout.setter
    def timeout(self, t):
        if t is not None:
            t + 1                                       # a TypeError for what is no number, as pyserial raises
            if t < 0:
                raise ValueError('Not a valid timeout: ' + repr(t))
        self._timeout = t

    @property
    def is_open(self):
        return bool(self._sid)

    def open(self):
        if self.port is None:
            raise SerialException('Port must be configured before it can be used.')
        if self._sid:
            raise SerialException('Port is already open.')
        port = _serial_port(self.port)
        if not _can_pause():
            raise SerialException(_SERIAL_NO_JSPI)
        a = _resume(_run_sync(_host.ser_open(port)))
        if not int(a.sid):
            raise SerialException('Could not open port ' + str(self.port) + ': ' + (str(a.why) or '[Errno 111] Connection refused'))
        self._sid = int(a.sid)

    def _ready(self):
        if not self._sid:
            raise PortNotOpenError()
        why = _host.ser_gone(self._sid)
        if why is not None:
            raise SerialException(str(why))

    def _next(self, n, seconds, line=False):
        """up to n bytes (`line`: through a newline) once any are there, b'' after `seconds` (None: no limit)"""
        self._ready()
        b = _resume(_run_sync(_host.ser_read(self._sid, n, -1 if seconds is None else seconds * 1000, line)))
        if b is None:
            self._ready()
            return b''
        return _bytes(b)

    def read(self, size=1):
        """`size` bytes, or fewer once `timeout` has passed (None: waits for all of them; 0: what is there now)"""
        self._ready()
        out = bytearray()
        end = None if self._timeout is None else _monotonic() + self._timeout
        while len(out) < size:
            b = self._next(size - len(out), None if end is None else max(0, end - _monotonic()))
            out += b
            if end is not None and (not b or _monotonic() >= end):
                break
        return bytes(out)

    def readline(self, size=-1):
        """through the next newline; what came before `timeout` passed with no new byte (pyserial's rule)"""
        self._ready()
        out = bytearray()
        while size is None or size < 0 or len(out) < size:
            b = self._next(4096 if size is None or size < 0 else size - len(out), self._timeout, True)
            out += b
            if not b or out.endswith(b'\n'):
                break
        return bytes(out)

    def readinto(self, b):
        got = self.read(len(b))
        b[:len(got)] = got
        return len(got)

    def write(self, data):
        """every byte on its way to the EVN: waits while 4 KB are on theirs"""
        if isinstance(data, str):
            raise TypeError('unicode strings are not supported, please encode to bytes: ' + repr(data))
        data = bytes(data)
        self._ready()
        for i in range(0, len(data), 4096):
            if not _resume(_run_sync(_host.ser_write(self._sid, data[i:i + 4096]))):
                self._ready()
                raise SerialException('the serial port was closed')
        return len(data)

    @property
    def in_waiting(self):
        """1 with bytes to read, else 0: a socket says no more (pyserial's socket handler)"""
        self._ready()
        n = _resume(_run_sync(_host.ser_waiting(self._sid)))
        self._ready()
        return 1 if n else 0

    def inWaiting(self):
        return self.in_waiting

    def reset_input_buffer(self):
        while self.in_waiting:
            self._next(4096, 0)

    def flush(self):
        """write() has already waited"""

    def readable(self):
        return True

    def writable(self):
        return True

    def close(self):
        sid, self._sid = getattr(self, '_sid', 0), 0
        if sid:
            _host.ser_close(sid)
        super().close()

    def __enter__(self):
        return self


def serial_for_url(url, *args, **kw):
    if kw.pop('do_not_open', False):
        raise ValueError('do_not_open is not supported here: open the port when you make it')
    return Serial(url, *args, **kw)


class _SerialFinder:
    """`serial` for a program whose folder (and Pyodide) has none: last on sys.meta_path"""
    _evn_serial = True

    @staticmethod
    def find_spec(name, path=None, target=None):
        if name != 'serial' or not getattr(_host, 'serial', False):
            return None
        import importlib.machinery
        return importlib.machinery.ModuleSpec('serial', _SerialFinder, origin='<serial>')

    @staticmethod
    def create_module(spec):
        return None

    @staticmethod
    def exec_module(m):
        m._evn_serial = True
        m.__doc__ = 'The part of pyserial that works in the browser IDE: serial_for_url("socket://127.0.0.1:47801")'
        for k, v in (('Serial', Serial), ('serial_for_url', serial_for_url), ('SerialException', SerialException),
                     ('SerialTimeoutException', SerialTimeoutException), ('PortNotOpenError', PortNotOpenError),
                     ('EIGHTBITS', 8), ('PARITY_NONE', 'N'), ('STOPBITS_ONE', 1)):
            setattr(m, k, v)


def _install_serial():
    """each Run looks for `serial` again: a serial.py added to (or removed from) the folder counts, and so does the switch"""
    m = _sys.modules.get('serial')
    if getattr(m, '_evn_serial', False):
        del _sys.modules['serial']
    if not any(getattr(f, '_evn_serial', False) for f in _sys.meta_path):
        _sys.meta_path.append(_SerialFinder)


def install(cv2=None):
    """urllib's urlopen (its module and urllib.request's own opener path), and cv2.VideoCapture once cv2 is imported;
    BCAM-4: `serial`, with the switch on"""
    _urequest.urlopen = urlopen
    _install_serial()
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
