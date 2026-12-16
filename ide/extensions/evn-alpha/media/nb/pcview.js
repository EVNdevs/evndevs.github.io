/* BCAM-3: the PC program's output view (src/nb/pcOutput.ts; docs/design/BCAM.md §4 "Shows"). The extension posts
 * `start` (a Run began: the text and pictures are cleared), `out` (stdout or stderr text, in order), `end` (the
 * program's last line, whether it ended well, whether Stop ended it), `ask` (input() waits: the box is shown and takes
 * the focus), `picture` (a cv2.imshow window's newest PNG as base64, or null: the window closed) and `focus` (the
 * pictures take the focus); the page posts `ready` once loaded, `stop` from its Stop button, `answer` (the box's line,
 * which is also written into the output, as a terminal echoes it) and `key` (a key pressed on the pictures, as
 * cv2.waitKey's code: a character's code point, Enter 13, Escape 27, Backspace 8; Tab is never taken, so the focus can
 * leave). The text is set as text (never as HTML), and the oldest is dropped past PC_VIEW_MAX_CHARS, a line above the
 * text saying so. */
(function () {
    'use strict';
    const vs = acquireVsCodeApi();
    const $ = (id) => document.getElementById(id);
    const PC_VIEW_MAX_CHARS = 200000;
    let chars = 0;
    let dropped = false;
    /** a stream's text: joined to the last span when that one is of the same stream */
    function add(stream, text) {
        if (!text) { return; }
        const log = $('pcLog');
        const last = log.lastElementChild;
        if (last && last.dataset.stream === stream) { last.textContent += text; }
        else {
            const s = document.createElement('span');
            s.dataset.stream = stream;
            s.className = stream;
            s.textContent = text;
            log.appendChild(s);
        }
        chars += text.length;
        while (chars > PC_VIEW_MAX_CHARS && log.firstElementChild) {
            const first = log.firstElementChild;
            const over = chars - PC_VIEW_MAX_CHARS;
            const t = first.textContent;
            if (t.length > over) { first.textContent = t.slice(over); chars -= over; }
            else { chars -= t.length; first.remove(); }
            dropped = true;
        }
        $('pcDrop').hidden = !dropped;
        const doc = document.scrollingElement || document.documentElement;
        if (doc.scrollHeight - doc.scrollTop - doc.clientHeight < 80) { window.scrollTo(0, doc.scrollHeight); }
    }
    function state(text, running) {
        $('pcState').textContent = text;
        $('pcStop').disabled = !running;
        $('pcSay').textContent = text;
        if (!running) { $('pcAsk').hidden = true; }
    }
    /** a window's picture: one figure a name, its caption the name; the image's URL a blob of the PNG */
    function picture(name, png) {
        const box = $('pcPics');
        let fig = null;
        for (const f of box.children) { if (f.dataset.name === name) { fig = f; } }
        if (png === null || png === undefined) {
            if (fig) { const img = fig.querySelector('img'); if (img.src) { URL.revokeObjectURL(img.src); } fig.remove(); }
            box.hidden = !box.children.length;
            return;
        }
        if (!fig) {
            fig = document.createElement('figure');
            fig.dataset.name = name;
            const img = document.createElement('img');
            img.alt = 'The window ' + name;
            const cap = document.createElement('figcaption');
            cap.textContent = name;
            fig.appendChild(cap);
            fig.appendChild(img);
            box.appendChild(fig);
        }
        const img = fig.querySelector('img');
        const bytes = Uint8Array.from(atob(String(png)), (c) => c.charCodeAt(0));
        const old = img.src;
        img.src = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
        if (old) { URL.revokeObjectURL(old); }
        box.hidden = false;
    }
    function clearPictures() {
        const box = $('pcPics');
        for (const f of [...box.children]) { const img = f.querySelector('img'); if (img && img.src) { URL.revokeObjectURL(img.src); } f.remove(); }
        box.hidden = true;
    }
    window.addEventListener('message', (ev) => {
        const m = ev.data || {};
        if (m.type === 'start') {
            $('pcLog').textContent = '';
            chars = 0;
            dropped = false;
            $('pcDrop').hidden = true;
            $('pcName').textContent = m.name || 'PC program';
            clearPictures();
            state('Running', true);
        } else if (m.type === 'out') {
            add(m.stream === 'stderr' ? 'stderr' : m.stream === 'note' ? 'note' : 'stdout', String(m.text || ''));
        } else if (m.type === 'end') {
            if (m.line) { add(m.ok || m.stopped ? 'note' : 'stderr', String(m.line) + '\n'); }
            state(m.ok ? 'Ended' : m.stopped ? 'Stopped' : 'Ended with an error', false);
        } else if (m.type === 'ask') {
            $('pcAsk').hidden = false;
            $('pcIn').value = '';
            $('pcIn').focus();
            $('pcSay').textContent = 'The program waits for your line.';
        } else if (m.type === 'picture') {
            picture(String(m.name || ''), m.png);
        } else if (m.type === 'focus') {
            if ($('pcAsk').hidden) { $('pcPics').focus(); }
        }
    });
    $('pcAsk').addEventListener('submit', (ev) => {
        ev.preventDefault();
        const text = $('pcIn').value;
        $('pcAsk').hidden = true;
        add('stdout', text + '\n');
        vs.postMessage({ type: 'answer', text });
    });
    const KEYS = { Enter: 13, Escape: 27, Backspace: 8 };
    $('pcPics').addEventListener('keydown', (ev) => {
        if (ev.ctrlKey || ev.metaKey || ev.altKey) { return; }
        const code = ev.key.length === 1 ? ev.key.codePointAt(0) : KEYS[ev.key];
        if (code === undefined) { return; }
        ev.preventDefault();
        vs.postMessage({ type: 'key', code });
    });
    $('pcStop').addEventListener('click', () => { vs.postMessage({ type: 'stop' }); });
    vs.postMessage({ type: 'ready' });
})();
