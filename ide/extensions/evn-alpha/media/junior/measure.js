/* Measure and check on the Junior page (lane jrjunior-1211c, s1211c wave 3; docs/session/2026-12-11_s1211c/needsaudit/
 * PLATFORM_LEFT.md §3 TR-J and §1 CHK-J; docs/curriculum/JR_DESIGN.md JD-7, JD-13, JD-15; the lane's note:
 * docs/session/2026-12-11_s1211c/jrjunior/DESIGN_NOTE.md).
 *
 * TR-J, the Junior screen's own trail tools (the Python panel's are sim.js' Tools pane, behind the gear on this page):
 *   - `show: ruler`: a ruler on the floor, its two ends dragged (a finger or the mouse) or moved by the arrow keys from
 *     their own buttons (1 cm a press, 10 cm with Shift), its length in whole centimetres, big, beside its button and on
 *     the floor, said when an end is put down. It opens on the start line (the robot's front at the course's start),
 *     30 cm along the start's heading (G2.1's "from the start line"; JR_DESIGN.md has no ruler of its own: JD-7's trace is
 *     the step, this is PLATFORM_LEFT §3's TR-J row);
 *   - `show: markers`: a marker put down where the robot's middle is now, numbered (G1.1.7's "mark where it stops each
 *     time"), and taken away together.
 * CHK-J, a check judged on this page (`junior: judge:`, one per lesson; the owner 2026-12-11: the pair taps its picks in,
 * and each judged try is a face for the pair and a line in the teacher's tally behind the gear):
 *   - `square` (G1.2.2): the pair puts its token on a floor square before Run; when the Run ends the robot's middle is in
 *     that square, or not. A token is judged once: the next Run needs a new one;
 *   - `facing` (G1.3.2): the pair picks how the robot will face after the Run (the same way, turned left, turned round,
 *     turned right: from the robot's heading when Run was pressed, so the view's angle never matters); judged within 45°;
 *   - `flags` (G1.4.5): the pair puts its flags (at most six: the teacher drew them on its notebook page) on floor
 *     squares; the Run passes a flag when the robot's middle goes through its square (the path sampled every 20 mm
 *     between snapshots); all passed is right. The flags stay until the pair takes them away, and are judged on the
 *     first Run after the pair was at them (put, taken away, or the flag button pressed): later Runs are plain Runs;
 *   - `face-flag` (G1.3.3): one flag, on the animal the teacher called; the Run is right when it ends facing the flag
 *     (within 45° of the bearing to the flag's middle, and not on the flag's square);
 *   - `reading-cm` (G2.1.2): the pair types the centimetres it wrote; right within 1 cm of the robot's front measured
 *     from the start line along the start's heading, or anywhere between the two 10 cm lines the front is between
 *     (G2.1.2.teacher.md "Checking the tables": the pairs count the blue lines; "accept a reading on the right line, or
 *     between the right two lines"; "Accept 1 cm either way" with a ruler);
 *   - `reading-colour` (G2.3.2): the pair taps the colour it wrote at a place (the robot put there first); right when the
 *     colour sensor sees that colour there now (the *colour* block's word, world.ts chipReading);
 *   - `reading-brightness` (G2.3.4, G2.4.2): the pair types the number it wrote; right within 5 of the sensor's
 *     brightness there now (the *brightness* block's number: hsv's value, as the Sensors box shows it; 5 because a pair
 *     puts the robot back by hand, and the reading near an edge moves with it).
 * Squares are the Junior grid's (sim.js gridOffset: 300 mm, the course's start in the middle of one).
 * Only the page's own Run is judged (its `run` and `done`), never a Run challenge's runs; a Run stopped or failed is not
 * (a Stop is said; an error is the page's own note).
 * The tally lives as long as the panel's page (not kept when VS Code closes: the done-file's `## Left`).
 *
 * The floor: sim.js' juniorApi.overlay(draw) draws this file's marks in the world's frame after the panel's own tools, and
 * juniorApi.floor({down, move, up}) hands it a press on the floor first (a press it does not take still drags the robot
 * or pans). Every word is src/junior/strings.js' by key (page.text); every control a picture with a spoken name, at least
 * 44 px, in the tab order and the switch scan (page.js scanOrder: #jrMeasure's buttons).
 *
 * Node (scripts/test_junior_page.js `--only jrjunior`): require('./measure.js') gives the pure parts (squareOf, judgeSquare,
 * judgeFacing, flagsPassed, judgeFaceFlag, frontCm, judgeReading, rulerCm, rulerAt, JUDGES, TOOLS, the constants) and
 * attach(win, page).
 */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) { module.exports = api; } else {
        root.evnJuniorMeasure = api;
        if (root.evnJuniorPage) { api.attach(root, root.evnJuniorPage); }
    }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    /** a Junior grid square (src/junior/junior.js SQUARE_MM; sim.js gridOffset puts the start in the middle of one) */
    const SQUARE_MM = 300;
    /** the checks a lesson's `junior: judge:` may name (src/junior/manifest.js JUDGES; a row holds the two equal) */
    const JUDGES = ['square', 'facing', 'flags', 'face-flag', 'reading-cm', 'reading-colour', 'reading-brightness'];
    /** the floor tools `show:` may name here (src/junior/manifest.js SHOW holds them too) */
    const TOOLS = ['ruler', 'markers'];
    /** the ruler's length when it opens (mm): one G1 square */
    const RULER_OPEN_MM = 300;
    /** a reading in cm is right within this many cm of the robot's (G2.1.2.teacher.md: "Accept 1 cm either way") */
    const CM_TOL = 1;
    /** ...or anywhere between the two floor lines the front stopped between (lines every LINE_CM: the pairs count the blue
     *  lines, G2.1.2.md "Count the blue lines to the front"; G2.1.2.teacher.md "accept a reading on the right line, or
     *  between the right two lines"; review r1 B2) */
    const LINE_CM = 10;
    /** a brightness reading is right within this much of the sensor's (0-100) */
    const BRIGHT_TOL = 5;
    /** a facing is right within this many degrees (half of a quarter turn) */
    const FACING_TOL = 45;
    const MAX_FLAGS = 6;
    const MAX_MARKS = 20;
    /** a press within this many CSS px of a ruler end takes it (a child's finger: the 44 px target's half and more) */
    const GRAB_PX = 28;
    /** an arrow key moves a ruler end this far (mm), with Shift ten times as far */
    const STEP_MM = 10;
    /** the path between two snapshots is looked at every this many mm for a flag's square */
    const SAMPLE_MM = 20;
    /** the facings, by quarter turns to the left from the heading at Run: 0, +90 (left), 180, -90 (right) */
    const DIRS = ['ahead', 'left', 'round', 'right'];
    const DIR_DEG = { ahead: 0, left: 90, round: 180, right: -90 };
    /** the colours the *colour* block names (word.COLOR.*; the default palette's six) */
    const COLOURS = ['RED', 'YELLOW', 'GREEN', 'BLUE', 'WHITE', 'NONE'];
    const SWATCH = { RED: '#d7262b', YELLOW: '#f2c200', GREEN: '#1f9a3c', BLUE: '#1f5fd1', WHITE: '#ffffff', NONE: '#2b2b2b' };
    /** a number typed: at most this many digits */
    const MAX_DIGITS = 3;

    /* ---- the pure parts ------------------------------------------------------------------------------------------- */

    const wrap180 = (d) => { const a = ((d % 360) + 360) % 360; return a > 180 ? a - 360 : a; };
    const num = (v) => typeof v === 'number' && Number.isFinite(v);
    const isPose = (p) => !!p && num(p.x) && num(p.y);
    /** the square [i, j] holding point p: squares of `mm` on the start's middle (i along x, j along y) */
    function squareOf(p, start, mm) { return [Math.round((p.x - start.x) / mm), Math.round((p.y - start.y) / mm)]; }
    function centreOf(sq, start, mm) { return { x: start.x + sq[0] * mm, y: start.y + sq[1] * mm }; }
    const sameSq = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
    /** the token check: { ok, d } - ok when the robot's middle ends in the token's square; d its distance in squares */
    function judgeSquare(end, token, start, mm) {
        const got = squareOf(end, start, mm);
        const d = Math.max(Math.abs(got[0] - token[0]), Math.abs(got[1] - token[1]));
        return { ok: d === 0, d, got };
    }
    /** the facing check: { ok, got } - the turn from the heading at Run (h0) to the end's (h1), against the guess */
    function judgeFacing(h0, h1, guess) {
        const turn = wrap180(h1 - h0);
        const k = ((Math.round(turn / 90) % 4) + 4) % 4;
        return { ok: Object.prototype.hasOwnProperty.call(DIR_DEG, guess) && Math.abs(wrap180(turn - DIR_DEG[guess])) < FACING_TOL, got: DIRS[k], turn };
    }
    /** which flags the path passes: a flag is passed when a point of the path (each snapshot, and every SAMPLE_MM between
     *  two) is in its square */
    function flagsPassed(path, flags, start, mm) {
        const out = flags.map(() => false);
        const at = (x, y) => { const s = squareOf({ x, y }, start, mm); flags.forEach((f, i) => { if (sameSq(f, s)) { out[i] = true; } }); };
        const pts = (path || []).filter(isPose);
        pts.forEach((p, i) => {
            at(p.x, p.y);
            const q = pts[i + 1];
            if (!q) { return; }
            const n = Math.min(10000, Math.floor(Math.hypot(q.x - p.x, q.y - p.y) / SAMPLE_MM));
            for (let k = 1; k <= n; k++) { at(p.x + (q.x - p.x) * k / (n + 1), p.y + (q.y - p.y) * k / (n + 1)); }
        });
        return out;
    }
    /** the animal-flag check: { ok, off } - ok when the robot ends facing the flag's middle (within FACING_TOL) and is not
     *  on the flag's own square; off the angle in whole degrees */
    function judgeFaceFlag(end, flag, start, mm) {
        const c = centreOf(flag, start, mm);
        const bearing = Math.atan2(c.y - end.y, c.x - end.x) * 180 / Math.PI;
        const off = Math.abs(wrap180(bearing - end.heading));
        return { ok: !sameSq(squareOf(end, start, mm), flag) && off < FACING_TOL, off: Math.round(off) };
    }
    /** the robot's front from the start line (cm): along the start's heading, from where the front was at the start */
    function frontCm(pose, start, front) {
        const h0 = start.heading * Math.PI / 180, h = pose.heading * Math.PI / 180;
        const fx = pose.x + front * Math.cos(h) - (start.x + front * Math.cos(h0));
        const fy = pose.y + front * Math.sin(h) - (start.y + front * Math.sin(h0));
        return (fx * Math.cos(h0) + fy * Math.sin(h0)) / 10;
    }
    /** a written reading against the robot's: cm within CM_TOL or between the two lines the front is between,
     *  brightness within BRIGHT_TOL, a colour the same */
    function judgeReading(kind, entered, truth) {
        if (kind === 'reading-colour') { return typeof entered === 'string' && entered === truth; }
        if (!num(entered) || !num(truth)) { return false; }
        if (kind !== 'reading-cm') { return Math.abs(entered - truth) <= BRIGHT_TOL; }
        const lo = Math.floor(truth / LINE_CM) * LINE_CM;
        return Math.abs(entered - truth) <= CM_TOL || (entered >= lo && entered <= lo + LINE_CM);
    }
    /** the ruler's length in whole cm */
    function rulerCm(r) { return Math.round(Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]) / 10); }
    /** ...and in whole floor squares (Grade 1 reads the ruler in squares: cm is first taught in G2.1.2; review r2 S5) */
    function rulerSq(r) { return Math.round(Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]) / SQUARE_MM); }
    /** the cursor stays within this many squares of the start square */
    const CURSOR_MAX = 10;
    /** the ruler as it opens: from the start line (the front at the start, or the robot's middle with no start) along the
     *  start's heading */
    function rulerAt(start, front, pose) {
        const o = start || pose || { x: 0, y: 0, heading: 0 };
        const h = (num(o.heading) ? o.heading : 0) * Math.PI / 180, f = start && num(front) ? front : 0;
        const a = [Math.round(o.x + f * Math.cos(h)), Math.round(o.y + f * Math.sin(h))];
        return [a, [Math.round(a[0] + RULER_OPEN_MM * Math.cos(h)), Math.round(a[1] + RULER_OPEN_MM * Math.sin(h))]];
    }

    /* ---- the pictures (24-unit paths; marked placeholders with the page's, OQ 685) -------------------------------- */
    const ICON = {
        ruler: '<rect x="2" y="8" width="20" height="8" rx="1.5" fill="#f2c200" stroke="#111518" stroke-width="1.4"/><path d="M5 8v4M8 8v2.5M11 8v4M14 8v2.5M17 8v4M20 8v2.5" stroke="#111518" stroke-width="1.3"/>',
        end1: '<circle cx="12" cy="12" r="9" fill="#fff" stroke="#c2410c" stroke-width="2.4"/><path d="M10.5 8.5l2-1.5v10" fill="none" stroke="#111518" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
        end2: '<circle cx="12" cy="12" r="9" fill="#fff" stroke="#c2410c" stroke-width="2.4"/><path d="M9.3 9.5a2.7 2.7 0 1 1 4.6 2l-4.6 5h5.6" fill="none" stroke="#111518" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
        mark: '<path d="M12 21s-6-6.2-6-10.5a6 6 0 0 1 12 0C18 14.8 12 21 12 21z" fill="#7b2cbf" stroke="#111518" stroke-width="1.3"/><circle cx="12" cy="10.5" r="2.4" fill="#fff"/>',
        clear: '<path d="M12 21s-6-6.2-6-10.5a6 6 0 0 1 12 0C18 14.8 12 21 12 21z" fill="#d9c7ea" stroke="#111518" stroke-width="1.2"/><path d="M4 4l16 16" stroke="#d7263d" stroke-width="2.6" stroke-linecap="round"/>',
        token: '<circle cx="12" cy="12" r="8.5" fill="#f2c200" stroke="#111518" stroke-width="1.6"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="#111518" stroke-width="1.2"/>',
        flag: '<path d="M6 21V3" stroke="#111518" stroke-width="2" stroke-linecap="round"/><path d="M6.8 4h11l-3 4 3 4h-11z" fill="#d7263d" stroke="#111518" stroke-width="1.2" stroke-linejoin="round"/>',
        flagsClear: '<path d="M6 21V3" stroke="#111518" stroke-width="2" stroke-linecap="round"/><path d="M6.8 4h11l-3 4 3 4h-11z" fill="#f2b8c0" stroke="#111518" stroke-width="1.2" stroke-linejoin="round"/><path d="M3 4l17 17" stroke="#d7263d" stroke-width="2.6" stroke-linecap="round"/>',
        put: '<path d="M12 3v12" stroke="#111518" stroke-width="2.4" stroke-linecap="round"/><path d="M7 10.5l5 5 5-5" fill="none" stroke="#111518" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><rect x="5" y="18" width="14" height="3" rx="1" fill="#1e9e4a"/>',
        reading: '<rect x="4" y="3" width="13" height="18" rx="1.5" fill="#fff" stroke="#111518" stroke-width="1.4"/><path d="M7 8h7M7 11.5h7M7 15h4" stroke="#111518" stroke-width="1.3"/><path d="M15 19l5-9 1.8 1-5 9-2.3 1z" fill="#f2c200" stroke="#111518" stroke-width="1.1"/>',
        ok: '<circle cx="12" cy="12" r="10" fill="#1e9e4a" stroke="#111518" stroke-width="1.2"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
        cancel: '<circle cx="12" cy="12" r="10" fill="#f4f5f6" stroke="#111518" stroke-width="1.3"/><path d="M8 8l8 8M16 8l-8 8" stroke="#111518" stroke-width="2.4" stroke-linecap="round"/>',
        del: '<path d="M9 5h11v14H9l-6-7z" fill="#f4f5f6" stroke="#111518" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 9l5 6M17 9l-5 6" stroke="#111518" stroke-width="2" stroke-linecap="round"/>',
        up: '<path d="M12 4l7 8h-4.5v8h-5v-8H5z" fill="#1f6fd1" stroke="#111518" stroke-width="1.3" stroke-linejoin="round"/>',
        happy: '<circle cx="12" cy="12" r="10.5" fill="#f2c200" stroke="#111518" stroke-width="1.3"/><circle cx="8.7" cy="10.5" r="1.3" fill="#111518"/><circle cx="15.3" cy="10.5" r="1.3" fill="#111518"/><path d="M7 14.5q5 5 10 0" fill="none" stroke="#111518" stroke-width="1.8" stroke-linecap="round"/>',
        sad: '<circle cx="12" cy="12" r="10.5" fill="#9db4c9" stroke="#111518" stroke-width="1.3"/><path d="M6.5 8.6l3.2-1.2M17.5 8.6l-3.2-1.2" stroke="#111518" stroke-width="1.4" stroke-linecap="round"/><circle cx="8.7" cy="10.5" r="1.3" fill="#111518"/><circle cx="15.3" cy="10.5" r="1.3" fill="#111518"/><path d="M7.5 17.5q4.5-4.5 9 0" fill="none" stroke="#111518" stroke-width="1.8" stroke-linecap="round"/>',
    };
    /** the cursor's arrows: the up arrow turned (left a quarter turn to the left, and so on) */
    const ARROW_DEG = { up: 0, left: -90, down: 180, right: 90 };
    const arrowIcon = (d) => '<g transform="rotate(' + ARROW_DEG[d] + ' 12 12)">' + ICON.up + '</g>';
    /** the robot's sides as the simulator paints them (media/junior/wristband.js RIGHT / LEFT, #417 r1 S1): Node requires
     *  the file; on the page it is the global evnJuniorWristband, which simPanel.ts loads before the Junior scripts */
    const sideColours = () => {
        const W = typeof module === 'object' && module.exports ? require('./wristband.js') : self.evnJuniorWristband;
        return { right: W.RIGHT, left: W.LEFT };
    };
    /** a facing's picture: the robot (its front the arrow's head, its red side its right) turned by `deg` from facing up;
     *  each side an INK-edged strip (the light left blue is 2.3:1 on the body alone, #417 r1 S3) */
    const facingIcon = (deg) => '<g transform="rotate(' + (-deg) + ' 12 12)"><rect x="6" y="7" width="12" height="12" rx="2" fill="#f4f5f6" stroke="#111518" stroke-width="1.3"/>'
        + '<rect x="16.4" y="9" width="2.4" height="8" fill="' + sideColours().right + '" stroke="#111518" stroke-width="0.6"/><rect x="5.2" y="9" width="2.4" height="8" fill="' + sideColours().left + '" stroke="#111518" stroke-width="0.6"/><path d="M12 2l4.5 5h-9z" fill="#111518"/></g>';
    const svg = (inner) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + inner + '</svg>';

    /* ---- the tally (the teacher's, behind the gear): per lesson and pair, for the page's life ------------------------- */
    const TALLY = new Map();

    /* ---- the page half ---------------------------------------------------------------------------------------------- */

    function attach(win, page) {
        const doc = win.document;
        const T = (k, v) => page.text(k, v);
        const M = { open: null, show: [], judge: null, ruler: null, grab: null, marks: [], token: null, spent: null, flags: [], passed: null,
            facing: null, mode: null, cursor: null, path: [], run0: null, running: false, face: null, entry: null, pair: null, armed: false, was3d: false };
        win.__evnJuniorMeasure = M;
        const api = () => page.api();
        const el = (tag, attrs, ...kids) => {
            const e = doc.createElement(tag);
            for (const [k, v] of Object.entries(attrs || {})) {
                if (v === undefined || v === null || v === false) { continue; }
                if (k.startsWith('on') && typeof v === 'function') { e.addEventListener(k.slice(2), v); } else if (k === 'html') { e.innerHTML = v; } else { e.setAttribute(k, v === true ? '' : String(v)); }
            }
            for (const c of kids) { if (c !== null && c !== undefined) { e.append(c); } }
            return e;
        };
        const btn = (id, icon, key, onclick, extra, values) => el('button', Object.assign({ type: 'button', id, class: 'jr-btn', 'aria-label': T(key, values), title: T(key, values), html: svg(ICON[icon]), onclick }, extra || {}));
        const $ = (id) => doc.getElementById(id);
        const start = () => { const a = api(); const s = a && a.start ? a.start() : null; return isPose(s) ? s : (pose() || { x: 0, y: 0, heading: 90 }); };
        const pose = () => { const a = api(); const p = a && a.pose ? a.pose() : null; return isPose(p) ? p : null; };
        const running = () => M.running || !!(api() && api().running && api().running());
        const redraw = () => { const a = api(); if (a && a.redraw) { a.redraw(); } };
        /* the floor tools draw on the 2D floor: the view goes 2D while the ruler or a place mode is on, and back to 3D after
           if it was 3D (G2.1.3 / G2.1.4 show the wheels in 3D; review r1 S3) */
        const twoD = () => { const a = api(); if (a && a.in3d && a.in3d() && a.set3d) { M.was3d = true; a.set3d(false); } };
        const back3d = () => { if (!M.was3d || M.ruler || M.mode) { return; } M.was3d = false; const a = api(); if (a && a.set3d && a.in3d && !a.in3d()) { a.set3d(true); } };
        const say = (icon, key, values) => page.note(icon.startsWith('<svg') ? icon : svg(ICON[icon]), key, values);
        const floorUsed = () => M.show.includes('ruler') || ['square', 'flags', 'face-flag'].includes(M.judge);
        const flagMax = () => (M.judge === 'face-flag' ? 1 : MAX_FLAGS);
        /** the ruler in squares on a Grade 1 lesson, in cm from Grade 2 */
        const inSquares = () => !!(M.open && Number(M.open.grade) === 1);
        const rulerLen = (r) => (inSquares() ? (rulerSq(r) === 1 ? ['ruler.length.sq1', {}] : ['ruler.length.sq', { N: rulerSq(r) }]) : ['ruler.length', { CM: rulerCm(r) }]);
        const rulerSay = (r) => (inSquares() ? (rulerSq(r) === 1 ? ['ruler.said.sq1', {}] : ['ruler.said.sq', { N: rulerSq(r) }]) : ['ruler.said', { CM: rulerCm(r) }]);
        const sayRuler = () => { const [k, v] = rulerSay(M.ruler); say('ruler', k, v); };
        const key = () => (M.open && M.open.lesson ? M.open.lesson : '') + '|' + (M.pair === null || M.pair === undefined ? '' : M.pair);

        /* the floor: what sim.js draws for this file, in the world's frame (mm, y up) */
        function overlay(ctx, k, dpr) {
            const px = (n) => n * (dpr || 1) / k;
            const text = (s, x, y, size, colour) => {
                ctx.save(); ctx.translate(x, y); ctx.scale(1, -1);
                ctx.font = `bold ${px(size)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.lineWidth = px(4); ctx.strokeStyle = '#ffffff'; ctx.strokeText(s, 0, 0);
                ctx.fillStyle = colour || '#111518'; ctx.fillText(s, 0, 0);
                ctx.restore();
            };
            const st = start(), mm = SQUARE_MM;
            const square = (sq, colour, dash, width) => {
                const c = centreOf(sq, st, mm);
                ctx.save(); ctx.strokeStyle = colour; ctx.lineWidth = px(width || 3); if (dash) { ctx.setLineDash([px(8), px(6)]); }
                ctx.strokeRect(c.x - mm / 2 + px(2), c.y - mm / 2 + px(2), mm - px(4), mm - px(4)); ctx.restore();
            };
            M.flags.forEach((f, i) => {
                const c = centreOf(f, st, mm), ok = !!(M.passed && M.passed[i]), colour = ok ? '#1e9e4a' : '#d7263d', s = mm * 0.32;
                square(f, colour, !ok, 3);
                ctx.save(); ctx.strokeStyle = '#111518'; ctx.lineWidth = px(3);
                ctx.beginPath(); ctx.moveTo(c.x - s / 2, c.y - s); ctx.lineTo(c.x - s / 2, c.y + s); ctx.stroke();
                ctx.fillStyle = colour; ctx.beginPath(); ctx.moveTo(c.x - s / 2, c.y + s); ctx.lineTo(c.x + s * 0.7, c.y + s * 0.6); ctx.lineTo(c.x - s / 2, c.y + s * 0.2); ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.restore();
                if (ok) { text('✓', c.x + s * 0.6, c.y - s * 0.5, 26, '#1e9e4a'); }
            });
            if (M.spent) { square(M.spent, '#8a6d00', true, 2); }
            if (M.token) {
                const c = centreOf(M.token, st, mm);
                ctx.save(); ctx.fillStyle = '#f2c200'; ctx.strokeStyle = '#111518'; ctx.lineWidth = px(3);
                ctx.beginPath(); ctx.arc(c.x, c.y, mm * 0.28, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.arc(c.x, c.y, mm * 0.14, 0, 2 * Math.PI); ctx.stroke(); ctx.restore();
            }
            if (M.mode && M.cursor) { square(M.cursor, '#111518', true, 4); }
            M.marks.forEach(([x, y], i) => {
                ctx.save(); ctx.fillStyle = '#7b2cbf'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = px(2);
                ctx.beginPath(); ctx.arc(x, y, px(13), 0, 2 * Math.PI); ctx.fill(); ctx.stroke(); ctx.restore();
                text(String(i + 1), x, y, 15, '#ffffff');
            });
            const r = M.ruler;
            if (r) {
                const len = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]);
                ctx.save(); ctx.strokeStyle = '#c2410c'; ctx.lineWidth = px(5); ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(r[0][0], r[0][1]); ctx.lineTo(r[1][0], r[1][1]); ctx.stroke();
                if (len > 0) {
                    const ux = (r[1][0] - r[0][0]) / len, uy = (r[1][1] - r[0][1]) / len, nx = -uy, ny = ux;
                    const sq = inSquares(), small = px(4) <= 10;   // a tick every cm while they stand at least 4 px apart
                    ctx.lineWidth = px(2);
                    // Grade 1: a big tick and its number at each square; Grade 2: each 10 cm numbered, 5 cm and 1 cm ticks
                    const unit = sq ? SQUARE_MM : 100;
                    for (let d = 0; d <= len + 0.5; d += sq ? SQUARE_MM : small ? 10 : 100) {
                        const big = Math.round(d) % unit === 0, t = big ? px(14) : Math.round(d) % 50 === 0 ? px(10) : px(6);
                        const x = r[0][0] + ux * d, y = r[0][1] + uy * d;
                        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + nx * t, y + ny * t); ctx.stroke();
                        if (big) { text(String(Math.round(d / unit)), x + nx * px(26), y + ny * px(26), 13, '#c2410c'); }
                    }
                    const [lk, lv] = rulerLen(r);
                    text(T(lk, lv), (r[0][0] + r[1][0]) / 2 - nx * px(26), (r[0][1] + r[1][1]) / 2 - ny * px(26), 22, '#111518');
                }
                ctx.restore();
                r.forEach(([x, y], i) => {
                    ctx.save(); ctx.fillStyle = M.grab === i ? '#f2c200' : '#ffffff'; ctx.strokeStyle = '#c2410c'; ctx.lineWidth = px(3);
                    ctx.beginPath(); ctx.arc(x, y, px(12), 0, 2 * Math.PI); ctx.fill(); ctx.stroke(); ctx.restore();
                    text(String(i + 1), x, y, 14, '#111518');
                });
            }
        }

        /* the floor's presses: a ruler end (dragged), the token's square, a flag's square; anything else is the panel's */
        const floor = {
            down(x, y, mmPerPx) {
                if (M.ruler) {
                    const tol = GRAB_PX * (num(mmPerPx) && mmPerPx > 0 ? mmPerPx : 1);
                    let best = -1, bd = Infinity;
                    // an end on the robot's front (end 1 at the start, end 2 put there by its button): a press on the robot's
                    // body is the robot's (review r1 n11, r2 n6)
                    const p = pose(), f = api() && api().front ? api().front() : 0, onRobot = !!p && num(f) && Math.hypot(x - p.x, y - p.y) < f;
                    if (!onRobot) { M.ruler.forEach(([ex, ey], i) => { const d = Math.hypot(x - ex, y - ey); if (d <= tol && d < bd) { bd = d; best = i; } }); }
                    if (best >= 0) { M.grab = best; redraw(); return true; }
                }
                if (M.mode) { placeAt(squareOf({ x, y }, start(), SQUARE_MM)); return true; }
                return false;
            },
            move(x, y) { if (M.grab !== null && M.ruler) { M.ruler[M.grab] = [Math.round(x), Math.round(y)]; rulerText(); redraw(); } },
            up() { if (M.grab !== null) { M.grab = null; rulerText(); sayRuler(); redraw(); } },
        };

        /* ---- the controls, in slot('measure') ---- */
        function mount(m) {
            M.open = m;
            const man = (m && m.manifest) || {}, res = (m && m.resolved) || {};
            M.show = Array.isArray(res.show) ? res.show.filter((t) => TOOLS.includes(t)) : [];
            M.judge = JUDGES.includes(man.judge) ? man.judge : null;
            Object.assign(M, { ruler: null, grab: null, marks: [], token: null, spent: null, flags: [], passed: null, facing: null, mode: null, cursor: null, path: [], run0: null, running: false, face: null, entry: null, pair: null, armed: false, was3d: false });
            const box = page.slot('measure');
            if (box) { box.replaceChildren(); }
            const a = api();
            if (a && a.overlay) { a.overlay(M.show.length || M.judge ? overlay : null); }
            if (a && a.floor) { a.floor(floorUsed() ? floor : null); }
            if (!box || (!M.show.length && !M.judge)) { tallyDraw(); return; }
            box.setAttribute('role', 'group');
            box.setAttribute('aria-label', T('measure.tools'));
            const row = [];
            if (M.show.includes('ruler')) {
                row.push(btn('jrRuler', 'ruler', 'control.ruler', rulerToggle, { 'aria-pressed': 'false' }),
                    el('span', { id: 'jrRulerRead', class: 'jr-ruler-read', 'aria-hidden': 'true' }),
                    btn('jrRulerA', 'end1', 'control.ruler-end1', () => rulerEnd(0), { hidden: true, 'data-end': '0' }),
                    btn('jrRulerB', 'end2', 'control.ruler-end2', () => rulerEnd(1), { hidden: true, 'data-end': '1' }));
            }
            if (M.show.includes('markers')) {
                row.push(btn('jrMark', 'mark', 'control.mark', markHere), btn('jrMarksClear', 'clear', 'control.marks-clear', marksClear, { hidden: true }));
            }
            if (M.judge === 'square') { row.push(btn('jrToken', 'token', 'control.token', () => setMode(M.mode ? null : 'token'), { 'aria-pressed': 'false' })); }
            if (M.judge === 'flags' || M.judge === 'face-flag') {
                row.push(btn('jrFlag', 'flag', M.judge === 'flags' ? 'control.flag' : 'control.flag-one', () => setMode(M.mode ? null : 'flag'), { 'aria-pressed': 'false' }),
                    btn('jrFlagsClear', 'flagsClear', 'control.flags-clear', flagsClear, { hidden: true }));
            }
            if (M.judge === 'square' || M.judge === 'flags' || M.judge === 'face-flag') {
                row.push(btn('jrPut', 'put', 'control.put', () => { if (M.mode && M.cursor) { placeAt(M.cursor.slice()); } }, { hidden: true }));
                // the cursor's four arrows: a switch or a tap moves it too, not only the arrow keys (review r1 S4)
                for (const d of ['up', 'left', 'down', 'right']) {
                    row.push(el('button', { type: 'button', id: 'jrCur-' + d, class: 'jr-btn jr-cur', 'data-cur': d, hidden: true, 'aria-label': T('cursor.' + d), title: T('cursor.' + d), html: svg(arrowIcon(d)), onclick: () => cursorMove(d) }));
                }
            }
            if (M.judge === 'facing') {
                row.push(el('div', { id: 'jrFacing', class: 'jr-facing', role: 'radiogroup', 'aria-label': T('facing.group') },
                    ...DIRS.map((d) => el('button', { type: 'button', class: 'jr-btn', role: 'radio', 'aria-checked': 'false', 'data-facing': d, 'aria-label': T('facing.' + d), title: T('facing.' + d),
                        html: svg(facingIcon(DIR_DEG[d])), onclick: () => pickFacing(d) }))));
            }
            if (M.judge && M.judge.startsWith('reading-')) { row.push(btn('jrReading', 'reading', 'control.reading', openEntry)); }
            if (M.judge) { row.push(el('span', { id: 'jrJudgeFace', class: 'jr-check-face jr-judge-face', role: 'img', 'aria-label': T('judge.face', { FACE: T('check.face.none') }), 'data-face': 'none' })); }
            box.append(el('div', { class: 'jr-measure' }, ...row), el('div', { id: 'jrReadBox', class: 'jr-readbox', hidden: true }));
            box.addEventListener('keydown', onKey);
            rove();
            tallyDraw();
        }
        function unmount() {
            const a = api();
            if (a && a.overlay) { a.overlay(null); }
            if (a && a.floor) { a.floor(null); }
            M.open = null; M.mode = null; M.grab = null; M.running = false; M.was3d = false; M.entry = null; escapeMine();
        }

        /* ---- the ruler ---- */
        function rulerToggle() {
            M.ruler = M.ruler ? null : rulerAt(api() && api().start ? api().start() : null, api() && api().front ? api().front() : 0, pose());
            M.grab = null;
            if (M.ruler) { twoD(); } else { back3d(); }
            const on = !!M.ruler;
            $('jrRuler').setAttribute('aria-pressed', String(on));
            $('jrRulerA').hidden = !on; $('jrRulerB').hidden = !on;
            rulerText();
            if (on) { sayRuler(); }
            redraw();
        }
        /** an end's button pressed (a tap, Enter, a switch): end 1 back on the start line, end 2 at the robot's front now */
        function rulerEnd(i) {
            if (!M.ruler) { return; }
            const a = api(), f = a && a.front ? a.front() : 0;
            if (i === 0) {
                M.ruler[0] = rulerAt(a && a.start ? a.start() : null, f, pose())[0];
            } else {
                const p = pose();
                if (!p) { return; }
                const h = (num(p.heading) ? p.heading : 0) * Math.PI / 180, ff = num(f) ? f : 0;
                M.ruler[1] = [Math.round(p.x + ff * Math.cos(h)), Math.round(p.y + ff * Math.sin(h))];
            }
            rulerText(); redraw();
            sayRuler();
        }
        function rulerText() { const t = $('jrRulerRead'); if (t) { t.textContent = M.ruler ? T(...rulerLen(M.ruler)) : ''; } }
        /** an arrow key on an end's button: that end 1 cm (Shift: 10 cm) along the floor's axes (up the screen is +y) */
        function rulerKey(i, e) {
            const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
            if (!d || !M.ruler) { return false; }
            // Grade 1: a square a press (the ruler reads squares); Grade 2: 1 cm, 10 cm with Shift
            const s = inSquares() ? SQUARE_MM : STEP_MM * (e.shiftKey ? 10 : 1);
            M.ruler[i] = [M.ruler[i][0] + d[0] * s, M.ruler[i][1] + d[1] * s];
            rulerText(); redraw();
            sayRuler();
            return true;
        }

        /* ---- the markers ---- */
        function markHere() {
            const p = pose();
            if (!p) { return; }
            if (M.marks.length >= MAX_MARKS) { say('mark', 'mark.full', { N: MAX_MARKS }); return; }
            twoD();
            M.marks.push([Math.round(p.x), Math.round(p.y)]);
            $('jrMarksClear').hidden = false;
            say('mark', 'mark.said', { N: M.marks.length });
            redraw();
        }
        function marksClear() { M.marks = []; $('jrMarksClear').hidden = true; const b = $('jrMark'); if (b) { b.focus(); } redraw(); }

        /* ---- the token and the flags: a place mode, a press on a square or the cursor's Put ---- */
        function setMode(mode) {
            if (mode && running()) { say('token', 'page.note.running'); return; }
            M.mode = mode;
            const p = pose();
            M.cursor = mode ? (mode === 'token' && M.token ? M.token.slice() : p ? squareOf(p, start(), SQUARE_MM) : [0, 0]) : null;
            for (const id of ['jrToken', 'jrFlag']) { const b = $(id); if (b) { b.setAttribute('aria-pressed', String(!!mode)); } }
            const put = $('jrPut');
            if (put) { put.hidden = !mode; }
            // the focus on a button the mode's end hides goes to the mode's own button (review r2 n8)
            const had = doc.activeElement && (doc.activeElement === put || (doc.activeElement.hasAttribute && doc.activeElement.hasAttribute('data-cur')));
            doc.querySelectorAll('.jr-measure [data-cur]').forEach((b) => { b.hidden = !mode; });
            if (!mode && had) { const b = $('jrToken') || $('jrFlag'); if (b) { b.focus(); } }
            escapeMine();
            // the flags are judged on the next Run after the pair has been at them (put, taken away, or only looked at)
            if (mode === 'flag') { M.armed = true; }
            if (mode) { twoD(); say(mode === 'token' ? 'token' : 'flag', 'place.how'); } else { back3d(); }
            redraw();
        }
        function placeAt(sq) {
            if (running()) { say('token', 'page.note.running'); return; }
            M.cursor = sq.slice();
            if (M.mode === 'token') {
                M.token = sq.slice(); M.spent = null; faceDraw(null);
                setMode(null);
                say('token', 'token.said');
                const b = $('jrToken'); if (b) { b.focus(); }
                return;
            }
            const i = M.flags.findIndex((f) => sameSq(f, sq));
            if (i >= 0) { M.flags.splice(i, 1); } else if (M.flags.length >= flagMax()) {
                if (flagMax() === 1) { M.flags = [sq.slice()]; } else { say('flag', 'flag.full'); redraw(); return; }
            } else { M.flags.push(sq.slice()); }
            M.passed = null; M.armed = true; faceDraw(null);
            const c = $('jrFlagsClear'); if (c) { c.hidden = !M.flags.length; }
            say('flag', 'flag.said', { N: M.flags.length });
            // the one animal flag is down: the place mode ends (a later press on the floor is the panel's; review r1 S7)
            if (M.judge === 'face-flag' && M.flags.length) { setMode(null); const b = $('jrFlag'); if (b) { b.focus(); } }
            redraw();
        }
        /** page.js' Escape (the robot's drawer, in the capture phase) leaves this group's Escape alone while a place mode or
         *  the reading box is open (review r1 n17, r2 S3) */
        function escapeMine() {
            const box = $('jrMeasure'), on = !!(M.mode || M.entry);
            if (box) { if (on) { box.setAttribute('data-jr-escape', '1'); } else { box.removeAttribute('data-jr-escape'); } }
            // the reading box open: it alone (its own Cancel), so the pad fits the robot's drawer in the shortest window
            if (box) { box.classList.toggle('jr-entry-open', !!M.entry); }
            // ...and the page's note goes to the top while these controls are out, never over them (review r2 B2)
            doc.body.classList.toggle('jr-measure-open', on);
        }
        /** a cursor arrow (its button, or the arrow key in a place mode) */
        function cursorMove(d) {
            if (!M.mode || !M.cursor) { return; }
            const v = { left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1] }[d], lim = (n) => Math.max(-CURSOR_MAX, Math.min(CURSOR_MAX, n));
            M.cursor = [lim(M.cursor[0] + v[0]), lim(M.cursor[1] + v[1])];
            say(svg(arrowIcon(d)), 'cursor.' + d);
            redraw();
        }
        function flagsClear() { M.flags = []; M.passed = null; M.armed = false; faceDraw(null); const c = $('jrFlagsClear'); if (c) { c.hidden = true; } const b = $('jrFlag'); if (b) { b.focus(); } redraw(); }
        /** the arrow keys in the group: an end's button moves its end; with a place mode on, they move the cursor square */
        function onKey(e) {
            // a key taken here is this group's only: not sim.js' window keys (a selected robot moved by the arrows, Escape
            // letting it go) nor the page's (Escape closing the robot's drawer); review r1 B1, n17
            const took = () => { e.preventDefault(); e.stopPropagation(); };
            if (e.ctrlKey || e.metaKey || e.altKey) { return; }
            const t = e.target, end = t && t.getAttribute && t.getAttribute('data-end');
            // Escape ends the reading box or the place mode wherever the focus is in the group (review r3 n5)
            if (e.key === 'Escape' && M.entry) { closeEntry(); took(); return; }
            if (e.key === 'Escape' && M.mode) { setMode(null); took(); return; }
            if (end !== null && end !== undefined && end !== '') { if (rulerKey(Number(end), e)) { took(); } return; }
            const dir = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key];
            if (!dir) { return; }
            // an arrow in the reading box moves nothing, and never the selected robot the reading is of (review r2 S4)
            if (t && t.closest && t.closest('#jrReadBox')) { e.stopPropagation(); return; }
            // the facing pictures, a radio group: the arrows pick the next or the one before (review r1 n16)
            const radio = t && t.closest && t.closest('#jrFacing [data-facing]');
            if (radio) {
                if (running()) { say(svg(ICON.reading), 'page.note.running'); took(); return; }
                const all = [...doc.querySelectorAll('#jrFacing [data-facing]')], i = all.indexOf(radio);
                const next = all[(i + (dir === 'right' || dir === 'down' ? 1 : all.length - 1)) % all.length];
                pickFacing(next.getAttribute('data-facing')); next.focus(); took();
                return;
            }
            if (!M.mode || !M.cursor) { return; }
            cursorMove(dir);
            took();
        }

        /* ---- the facing guess ---- */
        function pickFacing(d) {
            if (running()) { say(svg(facingIcon(DIR_DEG[d])), 'page.note.running'); return; }
            M.facing = d; faceDraw(null);
            doc.querySelectorAll('#jrFacing [data-facing]').forEach((b) => b.setAttribute('aria-checked', String(b.getAttribute('data-facing') === d)));
            rove();
            say(svg(facingIcon(DIR_DEG[d])), 'facing.said');
        }

        /** the facing group is one tab stop: the picked picture's, or the first's with none picked (review r2 n9) */
        function rove() {
            const all = [...doc.querySelectorAll('#jrFacing [data-facing]')], on = all.find((b) => b.getAttribute('aria-checked') === 'true') || all[0];
            all.forEach((b) => b.setAttribute('tabindex', b === on ? '0' : '-1'));
        }

        /* ---- a written reading ---- */
        function openEntry() {
            if (running()) { say('reading', 'page.note.running'); return; }
            const box = $('jrReadBox');
            if (!box) { return; }
            M.entry = { digits: '' };
            const how = M.judge === 'reading-cm' ? 'reading.how.cm' : M.judge === 'reading-colour' ? 'reading.how.colour' : 'reading.how.brightness';
            const cancel = btn('jrReadCancel', 'cancel', 'reading.cancel', () => closeEntry());
            if (M.judge === 'reading-colour') {
                box.replaceChildren(el('p', { class: 'jr-read-how', id: 'jrReadHow' }, T(how)),
                    el('div', { class: 'jr-read-colours', role: 'group', 'aria-labelledby': 'jrReadHow' },
                        // each colour with its word under it: never the colour alone (review r1 S5)
                        ...COLOURS.map((c) => el('button', { type: 'button', class: 'jr-btn jr-swatch', 'data-colour': c, 'aria-label': T('word.COLOR.' + c), title: T('word.COLOR.' + c), onclick: () => judgeEntry(c) },
                            el('span', { class: 'jr-swatch-chip', style: 'background:' + SWATCH[c], 'aria-hidden': 'true' }), el('span', { class: 'jr-swatch-word', 'aria-hidden': 'true' }, T('word.COLOR.' + c))))), cancel);
            } else {
                const shown = el('output', { id: 'jrReadDigits', class: 'jr-read-digits', 'aria-live': 'polite' });
                const keys = el('div', { class: 'jr-read-pad' },
                    ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => el('button', { type: 'button', class: 'jr-btn jr-key', 'data-digit': String(d), onclick: () => digit(d) }, String(d))),
                    btn('jrReadDel', 'del', 'pad.delete', () => { M.entry.digits = M.entry.digits.slice(0, -1); digitsShow(); }, { class: 'jr-btn jr-key' }));
                // the number, OK and Cancel on one row above the keys: the open pad fits the robot's drawer at 125 % (browser row)
                box.replaceChildren(el('p', { class: 'jr-read-how', id: 'jrReadHow' }, T(how)),
                    el('div', { class: 'jr-row' }, shown, btn('jrReadOk', 'ok', 'reading.ok', () => judgeEntry(M.entry.digits === '' ? null : Number(M.entry.digits))), cancel), keys);
                digitsShow();
            }
            box.hidden = false;
            escapeMine();
            const first = box.querySelector('button');
            if (first) { first.focus(); }
        }
        function digit(d) { if (M.entry && M.entry.digits.length < MAX_DIGITS) { M.entry.digits = (M.entry.digits === '0' ? '' : M.entry.digits) + String(d); digitsShow(); } }
        function digitsShow() { const o = $('jrReadDigits'); if (o) { o.textContent = M.entry ? M.entry.digits : ''; } }
        function closeEntry(noFocus) { M.entry = null; escapeMine(); const box = $('jrReadBox'); if (box) { box.hidden = true; box.replaceChildren(); } const b = $('jrReading'); if (b && noFocus !== true) { b.focus(); } }
        function judgeEntry(v) {
            if (v === null) { say('reading', 'reading.empty'); return; }
            if (running()) { say('reading', 'page.note.running'); return; }
            const a = api(), p = pose();
            let truth = null, shown = null;
            if (M.judge === 'reading-cm') {
                const st = a && a.start ? a.start() : null;
                if (p && isPose(st)) { truth = frontCm(p, st, a && a.front ? a.front() : 0); shown = Math.round(truth * 10) / 10; }
            } else {
                const sn = a && a.sensors ? (a.sensors() || [])[0] : null;
                if (M.judge === 'reading-colour' && sn && typeof sn.colour === 'string') { truth = sn.colour; shown = T(COLOURS.includes(sn.colour) ? 'word.COLOR.' + sn.colour : 'reading.colour.unknown'); }
                if (M.judge === 'reading-brightness' && sn && Array.isArray(sn.hsv) && num(sn.hsv[2])) { truth = Math.max(0, Math.min(100, Math.round(sn.hsv[2]))); shown = truth; }
            }
            if (truth === null) { say('reading', 'reading.cannot'); return; }
            const ok = judgeReading(M.judge, v, truth);
            closeEntry();
            verdict(ok, 'tally.' + M.judge, { E: M.judge === 'reading-colour' ? T('word.COLOR.' + v) : v, T: shown });
        }

        /* ---- a Run's check ---- */
        function runStarted() {
            M.running = true;
            if (M.mode) { setMode(null); }
            const p = pose();
            M.run0 = p ? Object.assign({}, p) : null;
            // the path is kept for the flags alone (review r1 n15)
            M.path = p && M.judge === 'flags' ? [p] : [];
            if (M.flags.length && M.armed) { M.passed = M.flags.map(() => false); }
            // a Run the flags will not judge (right already, and not visited since) leaves no old ticks or face (review r2 B1)
            if (M.flags.length && !M.armed) { M.passed = null; faceDraw(null); }
            redraw();
        }
        function onRobot(st) {
            if (!M.running || !st || !isPose(st.pose) || M.judge !== 'flags') { return; }
            M.path.push({ x: st.pose.x, y: st.pose.y, heading: st.pose.heading });
            if (M.flags.length && M.armed) {
                const now = flagsPassed(M.path.slice(-2), M.flags, start(), SQUARE_MM);
                M.passed = (M.passed || M.flags.map(() => false)).map((b, i) => b || now[i]);
                redraw();
            }
        }
        function runEnded(m) {
            const was = M.running;
            M.running = false;
            if (!was || !M.judge || M.judge.startsWith('reading-')) { return; }
            // flags are judged once a visit (review r1 S6): a later Run with the same flags is a plain Run
            const ready = (M.judge === 'square' && M.token) || (M.judge === 'facing' && M.facing) || ((M.judge === 'flags' || M.judge === 'face-flag') && M.flags.length && M.armed);
            if (!ready) { return; }
            // a Stop (KeyboardInterrupt) is said; a program's error is the page's own note (review r1 n12)
            if (m && m.err) { if (/KeyboardInterrupt/.test(String(m.err)) && page._state && page._state.stopped) { say('sad', 'judge.stopped'); } return; }
            const end = pose(), st = start();
            if (!end) { return; }
            if (M.judge === 'square') {
                const r = judgeSquare(end, M.token, st, SQUARE_MM);
                M.spent = M.token; M.token = null;
                verdict(r.ok, 'tally.square', { D: r.d });
            } else if (M.judge === 'facing') {
                if (!M.run0 || !num(M.run0.heading) || !num(end.heading)) { return; }
                const r = judgeFacing(M.run0.heading, end.heading, M.facing);
                const guess = M.facing;
                M.facing = null;
                doc.querySelectorAll('#jrFacing [data-facing]').forEach((b) => b.setAttribute('aria-checked', 'false'));
                rove();
                verdict(r.ok, 'tally.facing', { GUESS: T('facing.' + guess), GOT: T('facing.' + r.got) });
            } else if (M.judge === 'flags') {
                M.passed = flagsPassed(M.path.concat([end]), M.flags, st, SQUARE_MM);
                const n = M.passed.filter(Boolean).length;
                // judged until right: a missed flag's retry is judged too (G1.4.5.md "Missed a flag? ... run again"; r2 B1)
                if (n === M.flags.length) { M.armed = false; }
                verdict(n === M.flags.length, 'tally.flags', { N: n, M: M.flags.length }, { key: 'judge.passed', values: { N: n, M: M.flags.length } });
            } else {
                const r = judgeFaceFlag(end, M.flags[0], st, SQUARE_MM);
                if (r.ok) { M.armed = false; }
                verdict(r.ok, 'tally.face-flag', { DEG: r.off });
            }
            redraw();
        }
        /** a judged try: the face, said (with `extra`'s words for the flags), and a line in the teacher's tally */
        function verdict(ok, tallyKey, values, extra) {
            faceDraw(ok ? 'happy' : 'sad');
            // one note: a wrong flags Run says how many were passed in its own words (review r1 n13)
            if (extra && !ok) { say('sad', extra.key, extra.values); } else { say(ok ? 'happy' : 'sad', ok ? 'judge.right' : 'judge.wrong'); }
            page.cue(ok ? 'happy' : 'sad');
            const k = key(), list = TALLY.get(k) || [];
            list.push({ kind: M.judge, ok, text: T(tallyKey, Object.assign({ SAID: T(ok ? 'teacher.checks.right' : 'teacher.checks.wrong') }, values)) });
            TALLY.set(k, list);
            tallyDraw();
        }
        function faceDraw(face) {
            M.face = face;
            const f = $('jrJudgeFace');
            if (!f) { return; }
            f.innerHTML = face ? svg(ICON[face]) : '';
            f.setAttribute('data-face', face || 'none');
            f.setAttribute('aria-label', T('judge.face', { FACE: T(face ? 'check.face.' + face : 'check.face.none') }));
        }

        /* ---- the teacher's tally, behind the gear (slot('teacher-checks')) ---- */
        function tallyDraw() {
            const box = page.slot('teacher-checks');
            if (!box) { return; }
            if (!M.judge) { box.replaceChildren(); return; }
            const lesson = M.open && M.open.lesson ? M.open.lesson : '';
            const pairs = (M.open && M.open.pairs) || [];
            const rows = [];
            for (const [k, list] of TALLY) {
                if (!k.startsWith(lesson + '|') || !list.length) { continue; }
                const id = k.slice(lesson.length + 1), p = pairs.find((x) => String(x.id) === id);
                const right = list.filter((x) => x.ok).length;
                rows.push(el('li', {}, el('strong', {}, id && p ? T('teacher.checks.pair', { NAMES: p.names, RIGHT: right, N: list.length }) : id ? T('teacher.checks.pair', { NAMES: id, RIGHT: right, N: list.length }) : T('teacher.checks.no-pair', { RIGHT: right, N: list.length })),
                    el('ol', {}, ...list.map((x) => el('li', { 'data-ok': String(x.ok) }, x.text)))));
            }
            box.replaceChildren(el('h3', {}, T('teacher.checks')), el('p', { class: 'jr-teacher-why' }, T('teacher.checks.how')),
                rows.length ? el('ul', { class: 'jr-tally' }, ...rows) : el('p', {}, T('teacher.checks.none')));
        }

        /** the floor's handler as sim.js holds it (rows put it back after a spy of their own) */
        M.floor = floor;
        page.on('open', mount);
        page.on('close', unmount);
        page.on('run', runStarted);
        page.on('robot', onRobot);
        page.on('done', runEnded);
        page.on('program', (m) => {
            const pair = m && m.pair !== undefined ? m.pair : null;
            if (pair === M.pair) { return; }
            // a pair's own picks and face are its own: another pair starts with none (the tally keeps both)
            M.pair = pair; M.token = null; M.spent = null; M.flags = []; M.passed = null; M.armed = false; M.facing = null; M.mode = null; M.cursor = null; M.grab = null;
            faceDraw(null);
            doc.querySelectorAll('#jrFacing [data-facing]').forEach((b) => b.setAttribute('aria-checked', 'false'));
            for (const id of ['jrToken', 'jrFlag']) { const b = $(id); if (b) { b.setAttribute('aria-pressed', 'false'); } }
            for (const id of ['jrPut', 'jrFlagsClear']) { const b = $(id); if (b) { b.hidden = true; } }
            const lost = doc.activeElement && (doc.activeElement.id === 'jrPut' || (doc.activeElement.hasAttribute && doc.activeElement.hasAttribute('data-cur')));
            doc.querySelectorAll('.jr-measure [data-cur]').forEach((b) => { b.hidden = true; });
            if (M.entry) { closeEntry(true); }
            // the Escape mark and the note's top place go with the mode (review r3 S1)
            escapeMine();
            if (lost) { const b = $('jrToken') || $('jrFlag'); if (b) { b.focus(); } }
            back3d();
            redraw();
        });
        // the class's pairs changed behind the gear: the tally's names follow (review r1 n18)
        page.on('pairs', (pairs) => { if (M.open) { M.open.pairs = pairs || []; } tallyDraw(); });
        return M;
    }

    return {
        SQUARE_MM, JUDGES, TOOLS, RULER_OPEN_MM, CM_TOL, LINE_CM, BRIGHT_TOL, FACING_TOL, MAX_FLAGS, MAX_MARKS, GRAB_PX, STEP_MM, SAMPLE_MM, DIRS, COLOURS,
        squareOf, judgeSquare, judgeFacing, flagsPassed, judgeFaceFlag, frontCm, judgeReading, rulerCm, rulerSq, rulerAt, attach, _tally: TALLY,
    };
}));
