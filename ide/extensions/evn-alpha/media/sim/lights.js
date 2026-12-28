/* The robot's lights as the Simulator shows them (lane studio422, docs/SIMULATOR.md "Lights on the robot"): the LED matrices
 * and RGB LED strips of the snapshot's `leds` (src/sim/engine/lights.ts) and the board's own LED.
 *
 * - Shown: the one object that says which lights the page shows NOW. The 2D view, the 3D view and the Lights card draw from
 *   its `at` and from nothing else, so no part of the page can flash faster than another. It changes at most once in GAP_MS
 *   of the page's own clock, all lights and the board's LED together: at most five changes in any second, so at most three
 *   flashes (WCAG 2.3.1; no allowance for a small area is used, so 2.3.2 holds too). A change that comes sooner waits, one
 *   timer draws it, and the last state is always shown in the end. A restart, Stop, another course and the release of Hold
 *   still go through offer() / hold() too, and nothing resets the clock.
 * - fast: the lights changed more than RATE times in one second, so the page shows only some of the changes. A page
 *   that looks 30 times a second cannot see a quicker blink, so the engine counts (the snapshot's `leds.n`). Lights that
 *   change together change once: changes within SAME_MS of the first are one. The note this puts on the page may not flash
 *   either: once true it stays until KEEP_MS have gone by with no such second, so it comes and goes at most once in KEEP_MS.
 * - words(d): a device in words, for a learner who does not see it. LEDs, rows and columns are counted as a program counts
 *   them, from 0.
 * - face(c, d, w, h): a device drawn on a 2D context, its top left at (0, 0): on its own dark face with an outline, so it
 *   looks the same on a light page, a dark page and in high contrast. The 2D view, the card and the 3D view's texture use it.
 * - places(devices, body): where each sits on the robot's top, mm, x forward and y left.
 *
 * No vscode API and no state of sim.js's: a classic script, `EVNLights` its global (a module.exports under Node), so the
 * page and scripts/test_lights_page.js load this very file.
 */
(function (root) {
    'use strict';
    const GAP_MS = 200, RATE = 5, SAME_MS = 50, KEEP_MS = 2000;
    /** switches for the tests' mutants (scripts/test_lights_page.js), all off in the product */
    const MUTANT = { noGap: false, noTimer: false, resets: false, noHold: false, noFast: false, noKeep: false, apart: false };

    const DARK = { led: false, is: [] };
    const fit = (is) => is.map((d) => `${d.kind}${d.port}/${d.n || 8}`).join();
    const sig = (s) => `${s.led ? 1 : 0}${JSON.stringify(s.is)}`;

    class Shown {
        /** opts: changed() after the shown state or `fast` changed; now() ms, later(f, ms) and cancel(id): the page's clock */
        constructor(opts) {
            this.o = opts;
            this.at = DARK; this.sig = sig(DARK);
            this.next = DARK; this.nextSig = this.sig;
            this.last = -Infinity; this.timer = null;
            this.held = false; this.fast = false; this.until = 0;
            this.count = null; this.times = [];
        }
        /** the program's lights now: `leds` the snapshot's ({ n, is }), or undefined on a robot without; `led` the board's LED */
        offer(leds, led) {
            const is = (leds && leds.is) || [], n = leds ? leds.n : null, now = this.o.now();
            if (n !== null && this.count !== null && n > this.count) { this.saw(n - this.count, now); }
            this.count = n;
            if (this.next.led !== !!led) { this.saw(1, now); }
            // other devices than the ones shown: a held picture would be of parts the robot no longer has
            if (this.held && fit(is) !== fit(this.at.is)) { this.held = false; }
            this.next = { led: !!led, is }; this.nextSig = sig(this.next);
            this.turn(now);
        }
        /** the board's LED alone (the worker says it at once, between two snapshots) */
        board(led) { this.offer(this.count === null ? undefined : { n: this.count, is: this.next.is }, led); }
        /** Hold still: the picture stays; let go, it is the program's again */
        hold(on) { this.held = !!on && !MUTANT.noHold; if (MUTANT.resets) { this.last = -Infinity; } this.turn(this.o.now()); if (this.o.changed) { this.o.changed(); } }
        /** `k` changes at `now`; what changes with the change before it (another light, the board's LED) is the same one */
        saw(k, now) {
            const a = this.times[this.times.length - 1];
            if (a && now - a[0] < SAME_MS && !MUTANT.apart) { a[1] = Math.max(a[1], k); return; }
            this.times.push([now, k]); if (this.times.length > 200) { this.times.splice(0, 100); }
        }
        quick(now) {
            // a look comes up to SAME_MS after the change it sees, so a change each GAP_MS, shown whole, is not called quick
            this.times = this.times.filter(([t]) => now - t < 1000 - SAME_MS);
            return !MUTANT.noFast && this.times.reduce((s, [, k]) => s + k, 0) > RATE;
        }
        turn(now) {
            if (this.timer !== null) { this.o.cancel(this.timer); this.timer = null; }
            const wait = MUTANT.noGap ? 0 : this.last + GAP_MS - now, quick = this.quick(now);
            if (quick) { this.until = now + (MUTANT.noKeep ? 0 : KEEP_MS); }
            const fast = quick || (this.fast && now < this.until);
            let told = fast !== this.fast;
            this.fast = fast;
            const due = !this.held && this.nextSig !== this.sig;
            if (due && wait <= 0) {
                this.at = this.next; this.sig = this.nextSig; this.last = now;
                told = true;
            }
            // one timer: for the change that waits, or for the moment at which `fast` may end
            const more = [];
            if (due && wait > 0 && !MUTANT.noTimer) { more.push(wait); }
            if (this.fast) { more.push(Math.max(this.until - now, this.times.length ? 1001 - SAME_MS - (now - this.times[0][0]) : 0)); }
            if (more.length) { this.timer = this.o.later(() => { this.timer = null; this.turn(this.o.now()); }, Math.max(1, Math.ceil(Math.min(...more)))); }
            if (told && this.o.changed) { this.o.changed(); }
        }
    }

    /* ---- colours ---- */
    /** a strip LED on the screen: its colour at the strip's brightness 0..255, brightened as a screen needs it (gamma 2.2: an
     *  LED at a tenth is still plainly lit), or null while it is dark */
    function css(rgb, b) {
        const ch = (v) => Math.round(255 * Math.pow((v * b) / 65025, 1 / 2.2));
        const r = ch(rgb >> 16 & 255), g = ch(rgb >> 8 & 255), bl = ch(rgb & 255);
        return r || g || bl ? `rgb(${r},${g},${bl})` : null;
    }
    /** the colour's name; '' for a dark LED */
    function colourName(rgb) {
        const r = rgb >> 16 & 255, g = rgb >> 8 & 255, b = rgb & 255, max = Math.max(r, g, b), d = max - Math.min(r, g, b);
        if (!max) { return ''; }
        if (d / max < 0.25) { return 'white'; }
        const h = 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
        for (const [to, name] of [[15, 'red'], [45, 'orange'], [70, 'yellow'], [165, 'green'], [200, 'cyan'], [255, 'blue'], [290, 'purple'], [345, 'pink']]) { if (h < to) { return name; } }
        return 'red';
    }

    /* ---- words ---- */
    const list = (a) => a.join(', ');
    function matrixWords(d) {
        const blinks = d.blinks ? ', blinking' : '';
        if (d.says) { return `the ${d.says.k === 'icon' ? 'picture' : d.says.k} ${d.says.v}${blinks}`; }
        const rows = d.rows.map((r) => [0, 1, 2, 3, 4, 5, 6, 7].filter((x) => r & 0x80 >> x)), n = rows.reduce((s, r) => s + r.length, 0);
        // a chip's own blink in its dark half: still a picture, not off
        if (!n) { return blinks ? 'blinking, dark now' : 'off'; }
        if (n === 64) { return `all 64 lights on${blinks}`; }
        return `${n} of 64 lights on${blinks}: ${rows.map((r, y) => (r.length ? `row ${y}, column${r.length > 1 ? 's' : ''} ${list(r)}` : '')).filter(Boolean).join('; ')}`;
    }
    function stripWords(d) {
        const all = d.c.length === 1 ? new Array(d.n).fill(d.c[0]) : d.turned ? [...d.c.slice(0, d.turned).reverse(), ...d.c.slice(d.turned)] : d.c;
        const names = all.map((v) => (d.b ? colourName(v) || 'off' : 'off')), out = [];
        for (let i = 0; i < names.length;) {
            let j = i;
            while (j + 1 < names.length && names[j + 1] === names[i]) { j++; }
            out.push([i, j, names[i]]);
            i = j + 1;
        }
        const blinks = d.blinks !== undefined ? ', blinking' : '';
        if (out.length === 1) { return `${out[0][2] === 'off' ? 'off' : `all ${d.n} ${out[0][2]}`}${blinks}`; }
        return out.map(([i, j, name]) => `${i === j ? i : `${i} to ${j}`} ${name}`).join(', ') + blinks;
    }
    const title = (d) => (d.kind === 'matrix' ? `LED matrix on port ${d.port}` : `RGB LEDs on servo port ${d.port}`);
    const words = (d) => `${title(d)}: ${d.kind === 'matrix' ? matrixWords(d) : stripWords(d)}`;

    /* ---- the picture ---- */
    const FACE = '#14181c', EDGE = '#8b959e', UNLIT = '#2c343b';
    /** a matrix's lit LED: amber, brighter with the brightness 1..16 (never as dim as an unlit one) */
    const matrixCss = (b) => { const k = Math.pow(Math.max(1, b) / 16, 1 / 2.2), c = (v) => Math.round(v * (0.55 + 0.45 * k)); return `rgb(${c(255)},${c(196)},${c(60)})`; };
    function face(c, d, w, h) {
        c.fillStyle = EDGE; c.fillRect(0, 0, w, h);
        const e = Math.min(Math.max(w, h) / 40, Math.min(w, h) / 9), W = w - 2 * e, H = h - 2 * e;
        c.fillStyle = FACE; c.fillRect(e, e, W, H);
        if (d.kind === 'matrix') {
            const p = W / 8, q = H / 8, g = 0.12;
            for (const lit of [false, true]) {
                c.fillStyle = lit ? matrixCss(d.b) : UNLIT;
                for (let y = 0; y < 8; y++) {
                    for (let x = 0; x < 8; x++) {
                        if (!!(d.rows[y] & 0x80 >> x) === lit) { c.fillRect(e + (x + g) * p, e + (y + g) * q, p * (1 - 2 * g), q * (1 - 2 * g)); }
                    }
                }
            }
            return;
        }
        // a strip: LEDs next to each other with the same colour are one box, then the gaps over them
        const n = d.n, p = W / n, at = (i) => d.c[d.c.length === 1 ? 0 : i];
        for (let i = 0; i < n;) {
            let j = i + 1;
            while (j < n && at(j) === at(i)) { j++; }
            c.fillStyle = css(at(i), d.b) || UNLIT;
            c.fillRect(e + i * p, e, (j - i) * p, H);
            i = j;
        }
        c.fillStyle = FACE;
        const gap = Math.min(p * 0.2, H * 0.2);
        for (let i = 1; i < n; i++) { c.fillRect(e + i * p - gap / 2, e, gap, H); }
    }

    /* ---- where they sit on the robot ---- */
    /** body: { front, rear (negative), half }: a matrix 32 mm square at the back (two side by side, as eyes), a strip across the
     *  body at its middle, each smaller where the body is, a matrix 12 mm at the least; [{ d, x, y, w (across), h (along) }] with the top to the front */
    function places(is, body) {
        const m = is.filter((d) => d.kind === 'matrix'), s = is.filter((d) => d.kind === 'strip'), wide = 2 * body.half - 4;
        const size = Math.max(12, Math.min(32, (wide - 2 * (m.length - 1)) / Math.max(1, m.length), -body.rear - 16));
        return [
            ...m.map((d, i) => ({ d, x: body.rear + 3 + size / 2, y: ((m.length - 1) / 2 - i) * (size + 2), w: size, h: size })),
            ...s.map((d, i) => ({ d, x: 2 + 9 * i, y: 0, w: Math.min(wide, Math.max(16, 12 * d.n)), h: 7 })),
        ];
    }
    /** the lights in the 2D view, on a context in the robot's frame (x forward, y left) */
    function paint2d(c, is, body) {
        for (const p of places(is, body)) {
            c.save();
            // the device's right is the robot's right (-y), its down the robot's back (-x)
            c.transform(0, -1, -1, 0, p.x + p.h / 2, p.y + p.w / 2);
            face(c, p.d, p.w, p.h);
            c.restore();
        }
    }

    const api = { Shown, GAP_MS, RATE, MUTANT, css, colourName, words, title, face, places, paint2d };
    if (typeof module === 'object' && module.exports) { module.exports = api; }
    root.EVNLights = api;
})(typeof globalThis === 'object' ? globalThis : this);
