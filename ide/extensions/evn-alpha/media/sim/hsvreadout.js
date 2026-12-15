/* BCAM-1: the HSV readout (docs/design/BCAM.md §6). Under a camera picture it keeps one line: the pixel's x, y, R, G, B and
 * OpenCV's H, S, V - what `cv2.cvtColor(img, cv2.COLOR_BGR2HSV)` gives that pixel (G10.1.3: "the frame viewer's H, S, V under
 * the cursor checks a pixel"; the numeric route for a learner who cannot tell the colours apart).
 *
 * - hsv8(r, g, b) is OpenCV 4.11's own 8-bit rule (imgproc color_hsv: RGB2HSV_b, hrange 180): integer tables of 12-bit
 *   fixed point, round half to even when the tables are made. It equals cv2.cvtColor on every one of the 2^24 colours:
 *   scripts/test_bcam_hsv.js hashes the whole table against the hash Pyodide's own cv2 made (scripts/fixtures/bcam_hsv.json).
 * - The pixel is read from the canvas's own backing store (getImageData at canvas pixels, never the CSS-scaled picture):
 *   the panel's preview canvas takes the frame's size (sim.js camPreview), so x, y are the frame's.
 * - Mouse / pen: the line follows the pointer over the picture. Touch (an iPad has no hover): a tap or a drag sets the
 *   crosshair (the page gives the canvas `touch-action: none`, so a drag does not scroll). Keyboard: the picture takes
 *   focus; the arrow keys move the crosshair one pixel (Shift: ten); Home puts it in the middle. The keys are stopped at the
 *   picture: the panel's window-level arrow keys (sim.js robotKey) move the robot or end a WRO run (review bcam_r1_B S2).
 * - Four nudge buttons (opts.pad, a container the page places beside the line): left, up, right, down, one pixel a press,
 *   named for a screen reader and at least 24 px for a fingertip (WCAG 2.5.8). They are the route for a screen reader in
 *   browse mode and VoiceOver on an iPad without a keyboard, which do not pass the arrow keys to a picture (review
 *   bcam_r1_B S2, S3). The crosshair is a separate element over the picture, never drawn into it (a drawn mark would be
 *   read).
 * - Screen readers: the visible line is plain text. A keyboard or touch move says the new line through the page's one live
 *   region (the `say` handed in: card.js's, A11Y_DESIGN's one region), at most once every 250 ms, the last move's line
 *   always said; a mouse move says nothing (it would chatter).
 * - Enter on the picture, or the pad's fifth button (Pause, a toggle with aria-pressed), pauses the picture (WCAG 2.2.2):
 *   the page stops drawing new frames while held() and shows the pause in its status line; release() ends a pause
 *   silently when the page closes the preview (review bcam_r3_read B1, S5).
 * - A new frame under a held crosshair refreshes the line (refresh(), called after the frame is drawn); the line is not
 *   said again for a new frame.
 *
 * No vscode API and no state of sim.js's: a classic script, `EVNHsv` its global (a module.exports under Node), so jsdom and
 * Node load this very file.
 */
(function (root) {
    'use strict';
    const SHIFT = 12;
    const HALF = 1 << (SHIFT - 1);
    /** saturate_cast<int>(double): cvRound, round half to even */
    function rint(x) {
        const f = Math.floor(x);
        const d = x - f;
        if (d > 0.5) { return f + 1; }
        if (d < 0.5) { return f; }
        return f % 2 === 0 ? f : f + 1;
    }
    const SDIV = new Int32Array(256);
    const HDIV = new Int32Array(256);
    for (let i = 1; i < 256; i++) {
        SDIV[i] = rint((255 << SHIFT) / i);
        HDIV[i] = rint((180 << SHIFT) / (6 * i));
    }
    /** OpenCV's H (0-179), S, V (0-255) of one 8-bit pixel */
    function hsv8(r, g, b) {
        const v = Math.max(r, g, b);
        const diff = v - Math.min(r, g, b);
        const vr = v === r ? -1 : 0;
        const vg = v === g ? -1 : 0;
        const s = (diff * SDIV[v] + HALF) >> SHIFT;
        let h = (vr & (g - b)) + (~vr & ((vg & (b - r + 2 * diff)) + (~vg & (r - g + 4 * diff))));
        h = (h * HDIV[diff] + HALF) >> SHIFT;
        if (h < 0) { h += 180; }
        return [h, s, v];
    }
    function line(x, y, r, g, b) {
        const [h, s, v] = hsv8(r, g, b);
        return `x ${x}, y ${y}   R ${r} G ${g} B ${b}   H ${h} S ${s} V ${v} (OpenCV: H 0-179, S and V 0-255)`;
    }
    const SAY_MS = 250;
    /**
     * attach(canvas, out, opts): the readout on one picture. `out` is the line's element; opts.say(text) the page's live
     * region; opts.pad the nudge buttons' container; opts.mark the crosshair element (absolutely placed over the canvas by the page's CSS); opts.now a clock (tests).
     * opts.onHold(held) is told when Enter pauses or resumes the picture (the page stops drawing new frames while held).
     * opts.pause === false: a still picture (the frame viewer): no Pause button, and Enter is left to the page.
     * Returns { refresh(), at(x, y), state(), held(), release() }.
     */
    function attach(canvas, out, opts) {
        const o = opts || {};
        const say = o.say || (() => {});
        const now = o.now || (() => Date.now());
        const sched = o.later || ((f, ms) => setTimeout(f, ms));
        const mark = o.mark || null;
        let cur = null;            // {x, y} in canvas pixels, or null
        let lastSaid = -Infinity;
        let pending = false;
        let held = false;          // Enter: the picture paused (WCAG 2.2.2), the readout on the paused frame
        if (!canvas.hasAttribute('tabindex')) { canvas.setAttribute('tabindex', '0'); }
        const still = o.pause === false;   // a still picture (the frame viewer, BCAM-1b): nothing to pause, Enter left to the page
        const hint = still ? 'Arrow keys move the crosshair over the picture (Shift: 10 pixels); the line below reads that pixel.'
            : 'Arrow keys move the crosshair over the picture (Shift: 10 pixels); Enter pauses or resumes the picture; the line below reads that pixel.';
        if (!canvas.getAttribute('aria-describedby') && out.id) { canvas.setAttribute('aria-describedby', out.id); }
        canvas.setAttribute('title', hint);
        function read() {
            if (!cur || !canvas.width || !canvas.height) { return null; }
            const ctx = canvas.getContext('2d');
            if (!ctx) { return null; }
            const d = ctx.getImageData(cur.x, cur.y, 1, 1).data;
            return line(cur.x, cur.y, d[0], d[1], d[2]);
        }
        function place() {
            if (!mark) { return; }
            if (!cur || !canvas.width || !canvas.height) { mark.hidden = true; return; }   // no picture: no crosshair over nothing
            const w = canvas.clientWidth || canvas.width;
            const h = canvas.clientHeight || canvas.height;
            mark.hidden = false;
            mark.style.left = `${canvas.offsetLeft + (cur.x + 0.5) * w / canvas.width}px`;
            mark.style.top = `${canvas.offsetTop + (cur.y + 0.5) * h / canvas.height}px`;
        }
        function show(spoken) {
            const t = read();
            out.textContent = t || '';
            place();
            if (!spoken || !t) { return; }
            const dt = now() - lastSaid;
            if (dt >= SAY_MS) { lastSaid = now(); say(t); return; }
            if (pending) { return; }
            pending = true;
            sched(() => { pending = false; lastSaid = now(); const u = read(); if (u) { say(u); } }, SAY_MS - dt);
        }
        function at(x, y, spoken) {
            const W = canvas.width;
            const H = canvas.height;
            cur = { x: Math.max(0, Math.min(W - 1, Math.round(x))), y: Math.max(0, Math.min(H - 1, Math.round(y))) };
            show(!!spoken);
        }
        function fromEvent(e) {
            const r = canvas.getBoundingClientRect();
            if (!r.width || !r.height) { return null; }
            return [Math.floor((e.clientX - r.left) * canvas.width / r.width), Math.floor((e.clientY - r.top) * canvas.height / r.height)];
        }
        let pauseBtn = null;
        /** the pause (WCAG 2.2.2): Enter on the picture or the pad's Pause button; `spoken` says the change */
        function hold(v, spoken) {
            if (held === !!v) { return; }
            held = !!v;
            if (pauseBtn) { pauseBtn.setAttribute('aria-pressed', held ? 'true' : 'false'); }
            if (o.onHold) { o.onHold(held); }
            if (held && !cur) { cur = { x: canvas.width >> 1, y: canvas.height >> 1 }; }
            show(false);
            if (!spoken) { return; }
            lastSaid = now();
            say(held ? `Picture paused. ${read() || ''}`.trim() : 'Picture live.');
        }
        canvas.addEventListener('pointermove', (e) => {
            if (e.pointerType === 'touch' && !(e.buttons & 1)) { return; }
            const p = fromEvent(e);
            if (p) { at(p[0], p[1], e.pointerType === 'touch'); }
        });
        canvas.addEventListener('pointerdown', (e) => {
            const p = fromEvent(e);
            if (p) { at(p[0], p[1], e.pointerType === 'touch'); }
        });
        canvas.addEventListener('keydown', (e) => {
            const step = e.shiftKey ? 10 : 1;
            const c = cur || { x: canvas.width >> 1, y: canvas.height >> 1 };
            let x = c.x;
            let y = c.y;
            if (e.key === 'Enter' && !still) {
                e.preventDefault();
                e.stopPropagation();
                hold(!held, true);
                return;
            }
            if (e.key === 'ArrowLeft') { x -= step; } else if (e.key === 'ArrowRight') { x += step; } else if (e.key === 'ArrowUp') { y -= step; } else if (e.key === 'ArrowDown') { y += step; } else if (e.key === 'Home') { x = canvas.width >> 1; y = canvas.height >> 1; } else { return; }
            e.preventDefault();
            e.stopPropagation();
            at(x, y, true);
        });
        const ro = {
            /** a new frame drawn: the crosshair kept inside it (a smaller picture; review bcam_1b N3), the line read again */
            refresh() {
                if (!cur) { return; }
                cur = { x: Math.max(0, Math.min(canvas.width - 1, cur.x)), y: Math.max(0, Math.min(canvas.height - 1, cur.y)) };
                show(false);
            },
            at(x, y) { at(x, y, true); },
            state() { return cur ? { x: cur.x, y: cur.y, line: out.textContent, held } : null; },
            held() { return held; },
            /** the picture gone (the frame viewer's failed or refused file; review bcam_1b_r2 N1): no crosshair, no line */
            clear() { cur = null; show(false); },
            /** ends a pause without a word: the page closes the preview (a preview opened again is never silently frozen) */
            release() { hold(false, false); },
        };
        const pad = o.pad || null;
        if (pad && pad.ownerDocument) {
            const d = pad.ownerDocument;
            // words, not arrows: a button of arrow characters alone is one axe cannot judge for contrast, and the words are
            // inside each button's name (WCAG 2.5.3, label in name)
            for (const [label, txt, dx, dy] of [['Crosshair left one pixel', 'Left', -1, 0], ['Crosshair up one pixel', 'Up', 0, -1],
                ['Crosshair right one pixel', 'Right', 1, 0], ['Crosshair down one pixel', 'Down', 0, 1]]) {
                const b = d.createElement('button');
                b.type = 'button';
                b.className = 'btn hsvnudge';   // the panel's own button colours in both themes (a plain button kept the UA's light face in the dark theme: axe)
                b.textContent = txt;
                b.setAttribute('aria-label', label);
                b.addEventListener('click', () => {
                    const c = cur || { x: canvas.width >> 1, y: canvas.height >> 1 };
                    at(c.x + dx, c.y + dy, true);
                });
                pad.appendChild(b);
            }
            // the pause for a pointer or touch learner and VoiceOver without a keyboard (review bcam_r3_read S5): a toggle
            // button, its name fixed and its state in aria-pressed (and drawn by the page's CSS); none on a still picture
            if (still) { return ro; }
            pauseBtn = d.createElement('button');
            pauseBtn.type = 'button';
            pauseBtn.className = 'btn hsvnudge hsvpause';
            pauseBtn.textContent = 'Pause';
            pauseBtn.setAttribute('aria-label', 'Pause the picture');
            pauseBtn.setAttribute('aria-pressed', 'false');
            pauseBtn.addEventListener('click', () => { hold(!held, true); });
            pad.appendChild(pauseBtn);
        }
        return ro;
    }
    const api = { hsv8, line, attach, SAY_MS };
    if (typeof module === 'object' && module.exports) { module.exports = api; } else { root.EVNHsv = api; }
}(typeof self !== 'undefined' ? self : this));
