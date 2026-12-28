"""evn_nb: the EVN notebook's helper (vscode-evn-alpha/docs/NOTEBOOK_DESIGN.md §3.6).

Imported into every notebook kernel. It only reads plain files, works without NumPy (it returns lists) and returns NumPy
arrays when NumPy is loaded.

    log = evn_nb.read_log(evn_nb.data('run1.csv'))
    t, v = log.series('Motor', 1, 'angle')

read_log(path) reads every CSV the EVN tools write: the "long" log (time_s,device,port,quantity,value,unit,note with
`# key: value` header lines; src/dataLogCsv.ts) from the board's evn.DataLog.save() and from the extension's recorder,
their sample counts and halvings, and "points" files (Capture point); a plain CSV with a header row (what a program
writes with file.write) is read as named columns. A cell is a number where it parses as one and text otherwise (colour
names stay text); an empty cell is None (lists) or nan (arrays). A row whose time is not a number is reported with its
line number and skipped.

It reads a log as the extension's viewer does (src/dataLogCsv.ts parseLog: scripts/test_notebook.js checks the two on
the same files, value by value), with two differences on purpose: `.runs` splits a file saved with append=True into its
runs, in file order (the viewer re-sorts and merges them; `.channels` and `.series()` do the same; _runs_of says how);
and a bad row is reported, not skipped silently.

copy_in(path) (await it) brings in a file the notebook left out (over 32 MB, or past the 64 MB all files may take);
data(name) gives the path of a file in the projects folder's Data/ from wherever the notebook is.

Figures (NOTEBOOK_DESIGN.md §3.7): after each cell the notebook turns every open Matplotlib figure into a picture with
alt text and a data table. table(fig=None) prints a figure's table (the last figure shown, when none is given);
figure_format('svg') switches the pictures to SVG ('png', at 150 dpi, is the default).
"""

import csv as _csv
import json as _json
import math as _math
import os as _os
import re as _re
import sys as _sys

__all__ = ['read_log', 'Log', 'Channel', 'data', 'copy_in', 'DATA', 'table', 'figure_format']

PROJECTS = '/evn'
# the kernel's figure state (src/nb/kernelPy.ts _render_figures reads and writes it): the picture format, and the data
# table of the last figure shown
_STATE = {'format': 'png', 'last': None}
DATA = '/evn/Data'

_NUM = _re.compile(r'^\s*[+-]?(?:[0-9]+\.?[0-9]*|\.[0-9]+)(?:[eE][+-]?[0-9]+)?\s*$')
_INT = _re.compile(r'^\s*[+-]?[0-9]+\s*$')
_KEYVAL = _re.compile(r'^([^:]{1,40}):\s?(.*)$')
_COUNT = "[0-9][0-9\\s.,'  ]*"


def _cell(s):
    """a cell's value: a number where it parses as one, None when empty, text otherwise"""
    if s is None or s.strip() == '':
        return None
    if _NUM.match(s):
        return int(s) if _INT.match(s) else float(s)
    return s


def _is_num(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and _math.isfinite(x)


def _np():
    return _sys.modules.get('numpy')


def _split(line, sep=','):
    """one CSV line into cells (RFC 4180 quoting; a log never has a line break inside a cell)"""
    return next(_csv.reader([line], delimiter=sep), [''])


def _cut(line, sep):
    """a line into cells as the viewer cuts it (splitCsvLine): a `#` line can be longer than csv takes, or hold a CR"""
    if '"' not in line:
        return line.split(sep)
    out, cur, q, i = [], [], False, 0
    while i < len(line):
        c = line[i]
        if q:
            if c != '"':
                cur.append(c)
            elif line[i + 1:i + 2] == '"':
                cur.append('"')
                i += 1
            else:
                q = False
        elif c == '"':
            q = True
        elif c == sep:
            out.append(''.join(cur))
            cur = []
        else:
            cur.append(c)
        i += 1
    return out + [''.join(cur)]


# ---- a log a spreadsheet saved again (#502): src/dataLogCsv.ts says what it does, and has the same rules, name by name ----
_DECIMAL_COMMA = _re.compile(r'^\s*[-+]?[0-9]+,[0-9]+(?:[eE][-+]?[0-9]+)?\s*$')
_DECIMAL_POINT = _re.compile(r'^\s*[-+]?[0-9]*\.[0-9]+(?:[eE][-+]?[0-9]+)?\s*$')
_NO_CELL = _re.compile(r'^[,;\t"\s]*$')
_NUMBERISH = _re.compile(r'^\s*[-+]?[0-9][0-9.,]*(?:[eE][-+]?[0-9]+)?\s*$')
_MARK = _re.compile(r'[.,][0-9]')
_EITHER = _re.compile(r'^\s*[-+]?[1-9][0-9]{0,2}[.,][0-9]{3}\s*$')   # 1.284 or 1,284: 1284, or a number with three decimals
_GROUPS = {',': _re.compile(r'^\s*[-+]?[1-9][0-9]{0,2}(?:,[0-9]{3})+(?:\.[0-9]+)?\s*$'),
           '.': _re.compile(r'^\s*[-+]?[1-9][0-9]{0,2}(?:\.[0-9]{3})+(?:,[0-9]+)?\s*$')}
_OTHER = {',': '.', '.': ','}
_THREE = _re.compile(r'\.[0-9]{3}\s*$')


def _names(cells):
    return [c.strip().strip('\ufeff').strip().lower() for c in cells]


def _is_column_row(cells):
    head = _names(cells)
    return 'time_s' in head and 'value' in head


def _join_cells(cells, sep):
    """cells joined at `sep` again, the empty ones a spreadsheet put after them gone"""
    n = len(cells)
    while n > 0 and not cells[n - 1]:
        n -= 1
    return sep.join(cells[:n])


def _proves(c):
    """the decimal mark a cell proves; '' when it proves none"""
    if not _MARK.search(c) or _EITHER.match(c):
        return ''
    if _GROUPS[','].match(c):
        return '.'
    if _GROUPS['.'].match(c):
        return ','
    return ',' if _DECIMAL_COMMA.match(c) else '.' if _DECIMAL_POINT.match(c) else ''


def _float(s):
    try:
        return float(s)
    except ValueError:
        return _math.nan


class _Shape:
    """how a log is written: `at`, the column row's line; `sep` between the cells; `packed`, each line is the first cell of
    its row, cut at `;`; `resaved`, a spreadsheet wrote it; `mark`, its decimal mark ('' when the file does not show it, None
    in a file of ours); `whole`, 9.807 stands as 9807; `unsure`, the cells whose mark nothing explains"""

    def __init__(self, at, sep, packed):
        self.at, self.sep, self.packed, self.resaved, self.mark, self.whole, self.ct = at, sep, packed, False, None, False, 0
        self.unsure = []
        self.doubt = ''   # a time that reads either way, and is read as a decimal with no proof

    def cells(self, line):
        f = _cut(_join_cells(_cut(line, ';'), ';'), self.sep) if self.packed else _split(line, self.sep)
        return _cut(f[0], ',') if len(f) == 1 and ',' in f[0] and line.startswith('"') else f   # the whole row was one quoted cell

    def hash_text(self, line):
        if self.resaved:
            line = _join_cells(_cut(line, ';'), ';') if self.packed else _join_cells(_cut(line, self.sep), ',')
        return _re.sub(r'^#\s?', '', line, count=1)

    def is_note(self, line):
        """a `#` line; a quoted one is a spreadsheet's, unless it is a row whose first cell is text such as "#1, left\""""
        if not line.startswith('"#'):
            return line.startswith('#')
        if self.ct == 0:
            return True
        f = self.cells(line)
        return self.ct >= len(f) or not _NUMBERISH.match(f[self.ct])

    def value(self, c):
        """_cell() of a cell; None when the file does not show what its mark means"""
        if self.mark is None or c is None or not ('.' in c or ',' in c):
            return _cell(c)
        if self.mark == '':
            if _EITHER.match(c) or _DECIMAL_COMMA.match(c):
                self.unsure.append(c)
                return None
            return _cell(c)
        if self.mark == '.' and _EITHER.match(c) and ',' not in c:
            return _cell(c)
        if self.mark == ',' and _DECIMAL_COMMA.match(c):
            return _cell(c.replace(',', '.'))
        g = _OTHER[self.mark]
        return _cell(c.replace(g, '').replace(',', '.') if _GROUPS[g].match(c) else c)


def _shape_of(lines):
    """the file's _Shape; None when it has no column row, so is no log"""
    at = next((i for i, l in enumerate(lines) if not l.startswith('#') and not _NO_CELL.match(l)
               and (not l.startswith('"#') or any(_is_column_row(_cut(l, s)) for s in ',;\t'))), None)
    if at is None:
        return None
    outer = _cut(lines[at], ';')
    packed = len(outer) > 1 and not any(outer[1:]) and _is_column_row(_cut(outer[0], ','))
    sep = ',' if packed else next((s for s in ',;\t' if _is_column_row(_cut(lines[at], s))), None)
    if sep is None:
        return None
    shape = _Shape(at, sep, packed)
    width = len(_cut(lines[at], sep))

    def padded(line):
        f = _cut(line, sep)
        return len(f) >= width and not f[-1]
    shape.ct = _names(shape.cells(lines[at])).index('time_s')
    shape.resaved = packed or sep != ',' or any(
        i != at and l.startswith(('#', '"#')) and (i < at or shape.is_note(l)) and (l[0] == '"' or padded(l)) for i, l in enumerate(lines))
    _decimal_mark(lines, shape)
    return shape


def _decimal_mark(lines, s):
    """finds `mark` and `whole` (decimalMark in src/dataLogCsv.ts says how)"""
    head = _names(s.cells(lines[s.at]))
    cv, cd, cp, cq = [head.index(n) if n in head else -1 for n in ('value', 'device', 'port', 'quantity')]

    def rows():
        for line in lines[s.at + 1:]:
            if not _NO_CELL.match(line) and not s.is_note(line):
                yield s.cells(line)
    cell = lambda f, c: f[c] if 0 <= c < len(f) else ''
    if not s.resaved or s.packed:   # its numbers are as we wrote them, unless its first time with a mark says not
        first = next((t for t in (cell(f, s.ct) for f in rows()) if _MARK.search(t)), '')
        if not _DECIMAL_COMMA.match(first):
            return
        s.resaved = True
    time = either = sample = ''
    zeros = three = decimals = wholes = comma = kept = late = False
    values, last, grows = set(), {}, [True, True]   # read as decimals, read as thousands
    for f in rows():
        t, v = cell(f, s.ct), cell(f, cv)
        time = time or _proves(t)
        if not either and _EITHER.match(t):
            either, sample = _re.search('[.,]', t).group(), t.strip()
        zeros = zeros or bool(_re.match(r'^\s*[0-9]+\.[0-9]{5}0\s*$', t))
        three = three or any(_THREE.search(c) and not _GROUPS['.'].match(c) for c in (t, v))
        decimals = decimals or bool(_MARK.search(t))
        wholes = wholes or bool(_re.match(r'^\s*[1-9][0-9]*\s*$', t))
        comma = comma or bool(_DECIMAL_COMMA.match(v))
        kept = kept or any(_re.match(r'^\s*[-+]?[1-9][0-9]{0,2},[0-9][0-9][1-9]\s*$', c) for c in (t, v))
        late = late or bool(_re.match(r'^\s*[1-9][0-9]{3,}\s*$', t))
        if _proves(v):
            values.add(_proves(v))
        if not time:
            key, now = (cell(f, cd), cell(f, cp), cell(f, cq)), (_float(t.replace(',', '.')), _float(_re.sub('[.,]', '', t)))
            if key in last:
                grows = [grows[k] and now[k] >= last[key][k] for k in (0, 1)]
            last[key] = now
    # a 1.284 says nothing against `whole`: a program with a decimal comma writes 1284 so
    points = any(s.hash_text(l).startswith('kind: points') for l in lines[:s.at])
    s.whole = not s.packed and not three and (zeros or (points and wholes and not decimals))
    if s.whole:   # a point in it is text that program left as it was: no proof
        s.mark = ',' if ',' in values else ''
        return
    value = next(iter(values)) if len(values) == 1 else ''
    s.mark = time
    if not s.mark and not value and either and all(grows) and (s.sep != ',' or either == ','):
        s.doubt = sample
    if not s.mark and either:
        s.mark = (either if grows[0] else _OTHER[either]) if grows[0] != grows[1] else value or (either if grows[0] else '')
    s.mark = s.mark or value or ('.' if s.sep == ',' and not comma else '')
    if not s.packed and (points or late) and (s.sep != ',' or s.mark == ',') and not (kept and s.mark == ','):   # the loss can hide
        s.whole = True


def data(name=None):
    """The path of `name` in the projects folder's Data/ (relative to the notebook's folder when it is in the projects
    folder). Without a name: the newest CSV in Data/ and its subfolders."""
    if name is None:
        best = None
        for d, dirs, files in _os.walk(DATA):
            dirs[:] = [x for x in dirs if not x.startswith('.')]
            for f in files:
                if f.lower().endswith('.csv'):
                    p = _os.path.join(d, f)
                    k = (_os.path.getmtime(p), p)
                    if best is None or k > best:
                        best = k
        if best is None:
            raise FileNotFoundError('Data/ has no CSV yet: download a log from the Board view, or save one into Data/')
        p = best[1]
    else:
        p = _os.path.join(DATA, str(name))
    cwd = _os.getcwd()
    return _os.path.relpath(p, cwd) if (cwd + '/').startswith(PROJECTS + '/') else p


async def copy_in(path):
    """Bring a file (up to 256 MB) or a folder the notebook left out into it; then open() works on it as on any file.
    A path is relative to the notebook's folder, else to the projects folder (`Data/long_run.csv`)."""
    try:
        import _evn_nb_host
    except ImportError:
        raise RuntimeError('copy_in works in the EVN notebook only') from None
    r = _json.loads(await _evn_nb_host.copy_in(str(path), _os.getcwd()))
    if r.get('error'):
        raise FileNotFoundError(r['error'])
    cwd = _os.getcwd()
    return [_os.path.relpath(p, cwd) for p in r.get('copied', [])]


class Channel:
    """One series of a log: its device, port and quantity, unit, times t and values v (in time order), whether any
    value is text, and the samples the file says were taken (`taken`) and the board's halvings, when it says."""

    __slots__ = ('device', 'port', 'quantity', 'unit', 't', 'v', 'text', 'taken', 'halvings')

    def __init__(self, device, port, quantity, unit):
        self.device, self.port, self.quantity, self.unit = device, port, quantity, unit
        self.t, self.v = [], []
        self.text = False
        self.taken = None
        self.halvings = None

    @property
    def key(self):
        return (self.device, self.port, self.quantity)

    def __repr__(self):
        return 'Channel(%r, %r, %r, %d rows%s)' % (self.device, self.port, self.quantity, len(self.t),
                                                  ', unit %r' % self.unit if self.unit else '')


class Log:
    """A data log read by read_log(): .title, .meta (the header's (key, value) lines), .trailer (the `# key: value`
    lines after the column row), .channels, .series(device, port, quantity), .columns (the log() columns, or a plain
    CSV's columns, by name), .notes ((time, note) of points), .runs, .rows, .bad ((line number, line) skipped) and .lost (what the file
    does not say any more, in words, when a spreadsheet saved it again)."""

    def __init__(self, path=''):
        self.path = path
        self.title = ''
        self.meta = []
        self.trailer = []
        self.channels = []
        self.notes = []
        self.columns = {}
        self.runs = [self]
        self.rows = 0
        self.bad = []
        self.lost = []

    def series(self, device, port=None, quantity=None):
        """(t, v) of the one channel matching device (and port and quantity when given)"""
        ps = None if port is None else str(port)
        hits = [c for c in self.channels if c.device == device and (ps is None or c.port == ps)
                and (quantity is None or c.quantity == quantity)]
        if len(hits) == 1:
            return hits[0].t, hits[0].v
        names = ', '.join('%s %s %s' % (c.device, c.port, c.quantity) for c in self.channels) or 'none'
        if not hits:
            raise KeyError('no channel %s %s %s in this log; it has: %s' % (device, '' if port is None else port,
                                                                           quantity or '', names))
        raise ValueError('%d channels match: name the port and quantity (%s)' % (len(hits), names))

    def __repr__(self):
        return 'Log(%r: %d channels, %d rows, %d runs)' % (self.path, len(self.channels), self.rows, len(self.runs))


def _arrays(log):
    """lists -> NumPy arrays (None -> nan) when NumPy is loaded; text channels and text columns stay lists"""
    np = _np()
    if np is None:
        return
    for c in log.channels:
        c.t = np.array(c.t, dtype=float)
        if not c.text:
            c.v = np.array([np.nan if x is None else x for x in c.v], dtype=float)
    for k, col in list(log.columns.items()):
        if all(x is None or _is_num(x) for x in col):
            log.columns[k] = np.array([np.nan if x is None else x for x in col], dtype=float)


def _build(path, rows, title, meta, trailer):
    """A Log from parsed rows (line, t, device, port, quantity, value, unit, note), each channel put in time order"""
    log = Log(path)
    log.title, log.meta, log.trailer = title, meta, trailer
    by = {}
    log_rows = []
    for (line, t, device, port, quantity, value, unit, note) in rows:
        k = (device, port, quantity)
        c = by.get(k)
        if c is None:
            c = by[k] = Channel(device, port, quantity, unit)
            log.channels.append(c)
        if isinstance(value, str):
            c.text = True
        c.t.append(t)
        c.v.append(value)
        log.rows += 1
        if note and not (log.notes and log.notes[-1] == (t, note)):
            log.notes.append((t, note))
        if device == 'log' and port == '':
            log_rows.append((t, quantity, value))
    for c in log.channels:
        if any(c.t[i] < c.t[i - 1] for i in range(1, len(c.t))):
            order = sorted(range(len(c.t)), key=lambda i: c.t[i])
            c.t = [c.t[i] for i in order]
            c.v = [c.v[i] for i in order]
    log.notes.sort(key=lambda n: n[0])
    # the log() columns: one row per call (the same time, each column once), in file order
    if log_rows:
        names, groups = [], []
        for t, q, v in log_rows:
            if q not in names:
                names.append(q)
            if not groups or groups[-1]['time_s'] != t or q in groups[-1]:
                groups.append({'time_s': t})
            groups[-1][q] = v
        log.columns = {'time_s': [g['time_s'] for g in groups]}
        for n in names:
            log.columns[n] = [g.get(n) for g in groups]
    return log


def _count_of(s):
    d = _re.sub(r'[^0-9]', '', s)
    return int(d) if d else None


def _whole_groups(s):
    """is a count's grouping what was written? In a file cut at its commas 1,045,678 comes back as 1,45,678"""
    g = s.strip().split(',')
    return len(g) == 1 or (bool(_re.match('^[0-9]{1,3}$', g[0])) and all(_re.match('^[0-9]{3}$', x) for x in g[1:]))


def _say_lost(path, lost):
    if lost:
        print('%s: lost when another program saved the file: %s' % (_os.path.basename(str(path)), '; '.join(lost)),
              file=_sys.stderr)


def _of_quantity(c, q):
    return c.quantity == q or c.quantity.startswith(q + '.')


def _series_of(label, method, sub):
    pm = _re.match(r'^(Motor|Port)\s+([0-9]+)$', label)
    if pm:
        device = 'Motor' if pm.group(1) == 'Motor' else sub
        return lambda c: c.port == pm.group(2) and (device is None or c.device == device) and _of_quantity(c, method)
    low = label.lower()
    return lambda c: (c.port == '' and bool(c.device) and (low == c.device.lower() or low.endswith(' ' + c.device.lower()))
                      and _of_quantity(c, method))


_TITLE = 'EVN ALPHA data log'   # the first line of a log; after the column row it begins another save


def _first_save(rows, meta):
    """how many rows the save under this header wrote: a save writes its channels one after the other, and the board's
    header says how many rows of each. None when it does not say, or the rows do not stand like that (any more)"""
    at = None
    for k, v in meta:
        if k.lower() != 'channel':
            continue
        f = [x.strip() for x in v.split('|')]
        m = _re.match(r'^([0-9]+) rows of [0-9]+ samples$', f[-1]) if len(f) > 2 else None
        own = _re.match(r'^([0-9]+) columns \| ([0-9]+) rows$', ' | '.join(f[1:])) if f[0] == 'log' else None
        if not m and not own:
            return None
        at = at or 0
        dp = _re.match(r'^(.*?)(?:\s+([0-9]+))?$', f[0])
        mine = lambda r: r[2] == dp.group(1) and r[3] == (dp.group(2) or '') and (own or r[4] == f[1] or r[4].startswith(f[1] + '.'))
        n, parts = (int(own.group(2)), int(own.group(1))) if own else (int(m.group(1)), 0)
        if not own:         # a record is one row for each part of the reading (x, y, z): the same time, another name
            seen = set()
            while at + parts < len(rows) and mine(rows[at + parts]) and rows[at + parts][1] == rows[at][1] and rows[at + parts][4] not in seen:
                seen.add(rows[at + parts][4])
                parts += 1
        part = rows[at:at + n * parts]
        if n and (not part or len(part) < n * parts or not all(map(mine, part)) or any(b[1] < a[1] for a, b in zip(part, part[1:]))):
            return None
        at += n * parts
    return at


def _runs_of(rows, heads):
    """the runs, each (its rows, the number of the header it stands under or None), and is that sure? `heads`:
    (its first row, its lines) of each header in the file, the first one's first. Without a header of its own a run begins
    where a channel comes again after another one, or its time goes back: a save writes each channel once. And at log() rows
    after others: the board makes that channel first. When the first header does not match its rows (a spreadsheet sorted
    them, a recording of the extension), each channel counts its own backward steps, and nothing is sure"""
    out, sure = [], len(heads) > 1
    ends = [h[0] for h in heads[1:]] + [len(rows)]
    for h, ((a, meta), end) in enumerate(zip(heads, ends)):
        if a == end:
            continue
        n = _first_save(rows[a:end], meta)
        if n is None and h == 0:
            counts, last, run_of = {}, {}, []
            for r in rows[a:end]:
                k = (r[2], r[3], r[4])
                if k in last and r[1] < last[k]:
                    counts[k] = counts.get(k, 0) + 1
                last[k] = r[1]
                run_of.append(counts.get(k, 0))
            for i in range(max(run_of) + 1):
                out.append(([r for r, k in zip(rows, run_of) if k == i], h if sure and not max(run_of) else None))
            continue
        starts, last, done, block = [a] if n != 0 else [], {}, set(), None     # a first save may have no rows
        sure = True
        for i in range(end if n is None else a + n, end):
            r = rows[i]
            k, ch = (r[2], r[3], r[4]), (r[2], r[3], '' if r[2] == 'log' else r[4].split('.')[0])
            if i == a + n or (k in last and r[1] < last[k]) or (ch != block and (ch in done or ch[0] == 'log')):
                starts.append(i)
                last, done = {}, set()
            block, last[k] = ch, r[1]
            done.add(ch)
        for i, (s, e) in enumerate(zip(starts, starts[1:] + [end])):
            out.append((rows[s:e], None if i or n == 0 else h))
    return out, sure


def _samples_taken(log, cut):
    """`taken` and `halvings` from the board's `# channel: ... | N rows of M samples` lines and the extension's
    `# samples taken:` and `# rate halved:` lines (src/dataLogCsv.ts samplesTaken, the same rules)"""
    channels = [[x.strip() for x in v.split('|')] for k, v in log.meta if k.lower() == 'channel']
    rows_of = _re.compile(r'^(' + _COUNT + r')\s+rows\s+of\s+(' + _COUNT + r')\s+samples$', _re.I)
    said = set()        # a channel may be in a save twice: its counts add up
    for f in channels:
        m = rows_of.match(f[-1] if f else '')
        if not m or len(f) < 3:
            continue
        dp = _re.match(r'^(.*?)(?:\s+([0-9]+))?$', f[0])
        device = dp.group(1) if dp else f[0]
        port = (dp.group(2) if dp else None) or ''
        taken = _count_of(m.group(2))
        if taken is None:
            continue
        hv = _re.search(r'\(halved\s+([0-9]+)\s+times?\b', ' | '.join(f[3:-1]), _re.I)
        for c in log.channels:
            if c.device == device and c.port == port and _of_quantity(c, f[1]):
                c.taken = taken + (c.taken if c.key in said else 0)
                if hv:
                    c.halvings = max(int(hv.group(1)), c.halvings or 0 if c.key in said else 0)
                said.add(c.key)
    heads = []
    for f in channels:
        m = _re.match(r'^(.*?)\s*\(([^()]*)\)$', f[0] if f else '')
        heads.append({'label': m.group(1).strip(), 'sub': m.group(2).strip(), 'method': f[1] if len(f) > 1 else ''} if m else None)
    for k, v in log.trailer:
        if k.lower() != 'rate halved':
            continue
        m = _re.match(r'^(.*\S)\s+(\S+)\s+is thinned\b.*?([0-9]+)\s+halvings?\)\s*$', v)
        if not m:
            continue
        label = m.group(1).strip()
        sub = next((h['sub'] for h in heads if h and h['label'] == label and h['method'] == m.group(2)), None)
        pick = _series_of(label, m.group(2), sub)
        for c in log.channels:
            if pick(c):
                c.halvings = max(c.halvings or 0, int(m.group(3)))
    line = next((v for k, v in reversed(log.trailer) if k.lower() == 'samples taken'), None)
    if not line:
        return
    entry_re = _re.compile(r"^(.*?[^0-9\s.,'  ])\s+(" + _COUNT + r')$')
    entries = []
    for e in _re.sub(r'\s*\([^()]*\)\s*$', '', line, count=1).split(';'):
        m = entry_re.match(e.strip())
        lm = _re.match(r'^(.*)\s+(\S+)$', m.group(1).strip()) if m else None
        entries.append({'label': lm.group(1).strip(), 'method': lm.group(2), 'taken': _count_of(m.group(2)),
                        'whole': _whole_groups(m.group(2))} if m and lm else None)
    if cut and any(e and ',' in e['label'] for e in entries):   # its `;` were cut too
        log.lost.append('how many samples were taken')
        return
    zipped = len(heads) == len(entries) and all(
        e and heads[k] and heads[k]['label'] == e['label'] and heads[k]['method'] == e['method'] for k, e in enumerate(entries))
    for k, e in enumerate(entries):
        if not e or e['taken'] is None:
            continue
        if cut and not e['whole']:
            log.lost.append('how many samples were taken of %s %s' % (e['label'], e['method']))
            continue
        pick = _series_of(e['label'], e['method'], heads[k]['sub'] if zipped else None)
        for c in log.channels:
            if pick(c):
                c.taken = e['taken']


def _plain(path, lines, start, title, meta):
    """a plain CSV with a header row: its columns by name, each cell typed"""
    log = Log(path)
    log.title, log.meta = title, meta
    rows = list(_csv.reader(lines[start:]))
    while rows and not any(x.strip() for x in rows[-1]):
        rows.pop()
    if not rows:
        return log
    # a repeated header name keeps its own column: a, a.1, a.2 (as pandas names them); an empty one is 'column N'
    head, seen = [], set()
    for i, h in enumerate(rows[0]):
        base = h if h.strip() else 'column %d' % (i + 1)
        name, n = base, 0
        while name in seen:
            n += 1
            name = '%s.%d' % (base, n)
        seen.add(name)
        head.append(name)
    cols = {h: [] for h in head}
    for r in rows[1:]:
        if not any(x.strip() for x in r):
            continue
        for i, h in enumerate(head):
            cols[h].append(_cell(r[i]) if i < len(r) else None)
        log.rows += 1
    log.columns = cols
    return log


def read_log(path):
    """Read a data log or a plain CSV (see the module's help). A name not found beside the notebook is looked for in
    Data/."""
    p = str(path)
    if not _os.path.exists(p) and not _os.path.isabs(p) and _os.path.exists(_os.path.join(DATA, p)):
        p = _os.path.join(DATA, p)
    with open(p, encoding='utf-8-sig', errors='replace', newline='') as f:   # a file not in UTF-8 any more reads as the viewer reads it, and says so below
        text = f.read()
    lines = _re.split(r'\r?\n', text)
    shape = _shape_of(lines)
    is_empty = lambda l: not l.strip() or (shape.resaved and bool(_NO_CELL.match(l)))
    hash_text = shape.hash_text if shape else (lambda l: _re.sub(r'^#\s?', '', l, count=1))
    meta, title, i = [], '', 0
    while i < (shape.at if shape else len(lines)):
        if lines[i].startswith('#') or (shape and lines[i].startswith('"#')):
            body = hash_text(lines[i])
            m = _KEYVAL.match(body)
            if m:
                meta.append((m.group(1).strip(), m.group(2)))
            elif not title:
                title = body.strip()
        elif not shape:   # with one, an empty line in the head
            break
        i += 1
    while not shape and i < len(lines) and not lines[i].strip():
        i += 1
    unread = 'letters such as ° and ² (the file is not in UTF-8 any more)' if '\ufffd' in text else ''
    head = _names(shape.cells(lines[i])) if shape else []
    col = {n: (head.index(n) if n in head else -1) for n in ('time_s', 'device', 'port', 'quantity', 'value', 'unit', 'note')}
    if col['time_s'] < 0 or col['value'] < 0:
        log = _plain(str(path), lines, i, title, meta)
        _arrays(log)
        _say_lost(path, [unread] if unread else [])
        return log
    get = lambda f, n, default='': (f[col[n]] if col[n] < len(f) else default) if col[n] >= 0 else default
    trailer, rows, bad = [], [], []
    heads = [(0, meta, trailer)]           # each header in the file: its first row, its lines, the lines after its rows
    first_trailer = []
    for j in range(i + 1, len(lines)):
        line = lines[j]
        if shape.is_note(line):
            body = hash_text(line)
            m = _KEYVAL.match(body)
            if m:
                trailer.append((m.group(1).strip(), m.group(2).strip()))
                own = first_trailer if len(heads) == 1 else heads[-1][1 if len(rows) == heads[-1][0] else 2]
                own.append(trailer[-1])
            elif body.strip() == _TITLE:
                heads.append((len(rows), [], []))
            continue
        if is_empty(line):
            continue
        f = shape.cells(line)
        t = shape.value(get(f, 'time_s', None))
        if not _is_num(t):
            bad.append((j + 1, line))
            continue
        quantity = get(f, 'quantity', 'value') if col['quantity'] >= 0 else 'value'
        rows.append((j + 1, float(t), get(f, 'device'), get(f, 'port'), quantity, shape.value(get(f, 'value')),
                     get(f, 'unit'), get(f, 'note')))
    log = _build(str(path), rows, title, meta, trailer)
    log.bad = bad
    _samples_taken(log, shape.resaved and not shape.packed)
    if unread:
        log.lost.append(unread)
    if shape.unsure:
        n = len(shape.unsure)
        log.lost.append('%d number%s such as %s (the file does not show if the mark in it is for decimals or for thousands)' % (
            n, '' if n == 1 else 's', shape.unsure[0].strip()))
    if shape.doubt:
        log.lost.append('what numbers such as %s are (they were read as decimals, not as thousands)' % shape.doubt)
    if shape.whole:
        log.lost.append('the point of numbers with three decimals (9.807 may stand in the file as 9807)')
    _say_lost(path, log.lost)
    heads[0] = (0, meta, first_trailer)
    parts, sure = _runs_of(rows, [h[:2] for h in heads])
    if len(parts) > 1 or (sure and parts and (len(heads) > 1 or parts[0][1] is None)):     # one run alone: a save before or after it may have no rows, and that one's counts are not the run's
        for part, h in parts:
            r = _build(str(path), part, title, meta if h is None else heads[h][1], heads[h][2] if h is not None and len(heads) > 1 else trailer)
            r.runs = [r]
            if sure and h is not None:      # its own header says how many samples were taken
                _samples_taken(r, shape.resaved and not shape.packed)
            log.runs = [r] if log.runs == [log] else log.runs + [r]
        for c in log.channels if sure else []:      # the whole log's count is known when every run's is
            own = [d for r in log.runs for d in r.channels if (d.device, d.port, d.quantity) == (c.device, c.port, c.quantity)]
            c.taken = None if any(d.taken is None for d in own) else sum(d.taken for d in own)
            c.halvings = max((d.halvings for d in own if d.halvings), default=None)
        for r in log.runs:
            _arrays(r)
    calls = [len({t for c in r.channels if c.device == 'log' for t in c.t}) for r in log.runs]
    first = parts[0][1] == 0 if parts else False        # has the first save rows?
    known = {tuple(x.strip() for x in v.split('|')[:2]) for k, v in log.meta if k.lower() == 'channel'}     # in the first header, with rows or without
    for i, (r, n, (part, h)) in enumerate(zip(log.runs, calls, parts)):
        has = {((c.device + ' ' + c.port).strip(), '' if c.device == 'log' else c.quantity.split('.')[0]) for c in r.channels}
        new = any(c[0] != 'log' and c not in known for c in has)
        if sure and h is None and (n > 1 and (calls[0] < 2 or not first) or len(has) > 1 and new):
            print('%s: run %d may be more than one run. The file does not show where each run begins. '
                  "Log the run's number too." % (_os.path.basename(str(path)), i + 1), file=_sys.stderr)
            break
    _arrays(log)
    if bad:
        shown = ', '.join(str(n) for n, _ in bad[:5]) + (' and %d more' % (len(bad) - 5) if len(bad) > 5 else '')
        print('%s: %d row%s skipped (the time is not a number): line%s %s' % (
            _os.path.basename(str(path)), len(bad), '' if len(bad) == 1 else 's', '' if len(bad) == 1 else 's', shown),
            file=_sys.stderr)
    return log


def figure_format(fmt):
    """The format of the figures from the next cell on: 'png' (150 dpi, the default) or 'svg'."""
    f = str(fmt).lower()
    if f not in ('png', 'svg'):
        raise ValueError("figure_format takes 'png' or 'svg', not " + repr(fmt))
    _STATE['format'] = f


def table(fig=None):
    """Print the data table of a figure the notebook has shown (the last one, when no figure is given): CSV text, a
    block per line, bar set, scatter or image, up to 2,000 rows each."""
    if fig is None:
        t = _STATE['last']
        if t is None:
            print('No figure has been shown yet: a figure gets its table when the cell that draws it ends.')
            return
    else:
        t = getattr(fig, '_evn_table', None)
        if t is None:
            print('That figure has not been shown yet: it gets its table when the cell that draws it ends.')
            return
    print(t, end='' if t.endswith(chr(10)) else chr(10))
