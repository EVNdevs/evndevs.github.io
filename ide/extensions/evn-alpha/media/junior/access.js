/* The Junior page's access pass (docs/curriculum/JR_DESIGN.md JD-13, JD-16 "access (JR-A)"; increment JR-A; the lane's
 * note: docs/session/2026-11-22_s1122c/jr-a/DESIGN_NOTE.md). Best effort (OD-07): no conformance claim.
 *
 * A module of the Junior page (media/junior/page.js, JR2a): it reads the page only through page.js' exports (on(),
 * scanOrder(), scanPick(), scanLit(), post()) and the layout's ids, and writes no rule of the page's.
 *
 *  - **The switch scan (one switch):** a short press of the switch moves the highlight to the next thing the child can
 *    press, in page.js' scanOrder() (each toolbox block, the held block's markers, Run, Stop, the child's other buttons;
 *    the pair picker's pictures while it shows; never the teacher's gear, and nothing while the PIN pad or the teacher
 *    pane is open). A long press (LONG_MS, held) selects it (scanPick: a toolbox block is held as tap-to-place's first
 *    tap, a marker places it, a button is pressed). A switch interface types a key: Space or Enter (SWITCH_KEYS). Off
 *    by default; the teacher turns it on behind the gear (*Switch scan*), and the device keeps it (juniorPage.ts
 *    ACCESS_KEY, sent back in junior-open's `access`). While it is on, those keys are the switch's, never the focused
 *    control's or Blockly's (a text field the teacher types in keeps them), and while the PIN pad is up they do nothing
 *    (the teacher's, by pointer). A lit control of the page takes the focus; a lit part of Blockly (a toolbox block, a
 *    category row) never does, since Blockly 13 opens a category on its row's focus and closes it on the blur
 *    (review jr-a_r1 B1); a category row's select goes on at its first block, as a held block's goes on at its first
 *    marker. With nothing held, the program's own blocks are in the order too (TODO 2496): a select picks one up, the
 *    scan going on at its first marker (move it) or, with none, the bin (remove it). A lit block (the toolbox's or the
 *    program's) is heard instead of focused (TODO 2495, page.js scanLit: voice.js says its name and captions it, the
 *    caption a live region), so a child who cannot read the block hears it before selecting it.
 *  - **Focus:** the gear leaves the Tab order (it takes only a pointer, JD-13 / review r1 S12); an overlay that opens
 *    takes the focus (the pair picker, the PIN pad: their first key; the teacher pane: its Done), keeps it when it is
 *    drawn again (the PIN pad is redrawn at every digit), and gives it back when it closes; the teacher pane (not modal)
 *    takes it only when it opens or loses its focused control, never from a control outside it (review jr-a_r1 S1); Tab stays inside the pair
 *    picker and the PIN pad (aria-modal) while they show.
 *  - **axe** (JD-16: no serious or critical finding on the page): Blockly 13 marks each flyout block's connection
 *    highlights `role="figure"` ("statement position") inside the flyout's `listbox`, which allows only options
 *    (axe aria-required-children, critical; A11Y_DESIGN.md §4.7 found it in the editor). A flyout's connections are no
 *    keyboard stop (its cursor moves between blocks), so on the Junior page they leave the accessibility tree
 *    (`aria-hidden`), at every flyout draw. The page's root is its `main` landmark (axe region).
 *  - **CSS** (media/junior/page.css, its JR-A block): the scan's highlight, a 3 px focus-visible outline on every control
 *    of the page, and reduced motion stopping every animation and transition on the page (the highlight's pulse
 *    among them, JR2b's).
 *
 * Every word is src/junior/strings.js' by key (JD-14): this file writes no user-facing literal.
 *
 * Node (scripts/test_junior_page.js): require('./access.js') gives the pure parts (Press, Scan) and attach(window).
 */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) { module.exports = api; } else { root.evnJuniorAccess = api; api.attach(root); }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    /** a press held this long selects (JD-13: "a long press selects"); a shorter one moves on */
    const LONG_MS = 1000;
    /** the keys a switch interface types (a USB switch adapter's usual ones) */
    const SWITCH_KEYS = [' ', 'Enter'];
    /** the overlays, the top one first (page.css: the PIN pad 1100, the teacher pane 1050, the pair picker 1000) */
    const OVERLAYS = ['jrPin', 'jrTeacher', 'jrNamePad', 'jrPairs'];
    /** the overlays that keep Tab inside while they show (aria-modal; the teacher pane is not: in the simulator's tools it
     *  is a strip under the panel's own controls, which the teacher reaches) */
    const MODAL = ['jrPin', 'jrPairs', 'jrNamePad'];
    const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    /* ---- the pure parts --------------------------------------------------------------------------------------------- */

    /** One switch's press: down(t) when it goes down; due(t) is true once, when it has been held LONG_MS (the select);
     *  up(t) is 'step' for a press let go before that, null after a select or with no press. */
    function Press(ms) { this.ms = ms || LONG_MS; this.at = null; this.fired = false; }
    Press.prototype.down = function (t) { if (this.at === null) { this.at = t; this.fired = false; } };
    Press.prototype.due = function (t) { if (this.at !== null && !this.fired && t - this.at >= this.ms) { this.fired = true; return true; } return false; };
    Press.prototype.up = function (t) {
        if (this.at === null) { return null; }
        const r = this.fired ? null : (t - this.at >= this.ms ? 'select' : 'step');
        this.at = null; this.fired = false;
        return r;
    };

    /** The scan's place in an order of elements: step(order) moves to the next (from none, the first; past the last, the
     *  first again; when the current one has left the order, the one now in its place); at(order, x) puts it on x. */
    function Scan() { this.cur = null; this.ix = -1; }
    /** a slot marker is laid again (new buttons) on any Blockly UI event or resize while a block is held (page.js
     *  layMarkers): the scan keeps its marker by its slot (data-slot-ix), not by the old button (review jr5pagefix_r1 S1,
     *  s1123q: the press after a re-lay lit marker 0 again and the block went in the wrong slot) */
    const slotKey = (x) => (x && x.classList && x.classList.contains('jr-marker') && x.getAttribute ? x.getAttribute('data-slot-ix') : null);
    Scan.prototype.find = function (order) {
        if (!this.cur) { return -1; }
        const i = order.indexOf(this.cur);
        if (i >= 0) { return i; }
        const k = slotKey(this.cur);
        return k === null ? -1 : order.findIndex((y) => slotKey(y) === k);
    };
    Scan.prototype.step = function (order) {
        const n = order.length;
        if (!n) { this.cur = null; this.ix = -1; return null; }
        const i = this.find(order);
        const next = i >= 0 ? (i + 1) % n : (this.ix >= 0 && this.ix < n ? this.ix : 0);
        this.cur = order[next]; this.ix = next;
        return this.cur;
    };
    Scan.prototype.at = function (order, x) { const i = order.indexOf(x); this.cur = i >= 0 ? x : null; this.ix = i; return this.cur; };
    Scan.prototype.reset = function () { this.cur = null; this.ix = -1; };

    /* ---- the page ----------------------------------------------------------------------------------------------- */

    const A = {
        win: null, doc: null, page: null, on: false, mounted: false, scan: new Scan(), press: new Press(LONG_MS), timer: null,
        lit: null, outside: null, inside: {}, observer: null, flyouts: null, attached: false, top: null,
        /** the press's clock: null is the window's (performance.now, setTimeout); a test gives its own { now, setTimeout,
         *  clearTimeout } (scripts/test_junior_page.js JR-A browser rows: a page clock that moves only when the test says, so
         *  a press is timed in the page's own time, never by how late a loaded machine delivers its keyup; jrpage-perf) */
        clock: null,
    };

    function T(key) { const st = A.win && A.win.evnJuniorStrings; return st ? st.text(key) : key; }
    const $ = (id) => A.doc.getElementById(id);
    const openOf = (id) => { const o = $(id); return o && !o.hidden ? o : null; };
    function topOverlay() { for (const id of OVERLAYS) { const o = openOf(id); if (o) { return o; } } return null; }
    function focusables(box) {
        return Array.from(box.querySelectorAll(FOCUSABLE)).filter((x) => !x.closest('[hidden]') && x.getAttribute('aria-hidden') !== 'true');
    }
    /** an element's name across a redraw (the PIN pad's keys, the pictures, the teacher's buttons) */
    function keyOf(x) {
        if (!x || !x.getAttribute) { return null; }
        if (x.id) { return '#' + x.id; }
        for (const a of ['data-digit', 'data-pair', 'data-picture', 'data-remove']) { const v = x.getAttribute(a); if (v !== null) { return '[' + a + '="' + v + '"]'; } }
        return null;
    }
    function focus(x) { if (x && typeof x.focus === 'function') { try { x.focus({ preventScroll: true }); } catch (e) { x.focus(); } } }
    const lost = (a) => !a || a === A.doc.body || !a.isConnected || !!a.closest('[hidden]');

    /* ---- focus (JD-13) ---- */

    /** an overlay that opens takes the focus, keeps it across a redraw, and gives it back when it closes */
    function refocus() {
        if (!A.mounted) { return; }
        const top = topOverlay(), a = A.doc.activeElement;
        const fresh = (top && top.id) !== A.top;
        A.top = top ? top.id : null;
        if (top) {
            if (top.contains(a) && !lost(a)) { return; }
            // a pane that is not modal takes the focus when it opens or loses its own, never from a control outside it
            if (!fresh && MODAL.indexOf(top.id) < 0 && !lost(a)) { return; }
            const k = A.inside[top.id];
            const again = k ? top.querySelector(k) : null;
            focus(again && !again.disabled ? again : focusables(top)[0]);
            return;
        }
        if (lost(a)) {
            const back = A.outside && !lost(A.outside) && !A.outside.disabled ? A.outside : $('jrRun');
            focus(back);
        }
    }
    function onFocusIn(e) {
        const t = e.target;
        const box = OVERLAYS.map((id) => $(id)).find((o) => o && o.contains(t));
        if (box) { const k = keyOf(t); if (k) { A.inside[box.id] = k; } } else if (t && t !== A.doc.body && A.doc.getElementById('jr') && A.doc.getElementById('jr').contains(t)) { A.outside = t; }
    }
    /** Tab stays inside an aria-modal overlay while it shows */
    function trapTab(e) {
        const top = topOverlay();
        if (!top || MODAL.indexOf(top.id) < 0) { return; }
        const f = focusables(top);
        if (!f.length) { return; }
        const i = f.indexOf(A.doc.activeElement);
        const to = i < 0 ? f[0] : e.shiftKey ? (i === 0 ? f[f.length - 1] : null) : (i === f.length - 1 ? f[0] : null);
        if (to) { e.preventDefault(); focus(to); }
    }

    /* ---- the switch scan (JD-13) ---- */

    function light(x) {
        if (A.lit && A.lit !== x) { A.lit.classList.remove('jr-scan-on'); }
        A.lit = x || null;
        if (!x) { return; }
        x.classList.add('jr-scan-on');
        // a control of the page takes the focus too (a screen reader says its name); a toolbox block is Blockly's, and the
        // focus leaves the last control (one mark on the screen, never two)
        const blockly = $('jrBlockly'), act = A.doc.activeElement;
        if (x instanceof A.win.HTMLElement && !(blockly && blockly.contains(x))) { focus(x); } else if (act && act !== A.doc.body && act.blur && !(blockly && blockly.contains(act))) { act.blur(); }
        // TODO 2495: a lit block (the toolbox's, or the program's: TODO 2496), with no focus to name it, is heard (page.js
        // scanLit: its name said and captioned)
        if (x.getAttribute && (x.getAttribute('data-jr-type') !== null || x.getAttribute('data-jr-placed') !== null) && typeof A.page.scanLit === 'function') { A.page.scanLit(x); }
    }
    function unlight() { if (A.lit) { A.lit.classList.remove('jr-scan-on'); } A.lit = null; A.scan.reset(); }
    function step() { light(A.scan.step(A.page.scanOrder())); }
    function select() {
        const order = A.page.scanOrder();
        const fi = A.scan.find(order), x = fi >= 0 ? order[fi] : null;
        if (!x) { step(); return; }
        const placedPick = x.getAttribute('data-jr-placed') !== null;
        const held = x.getAttribute('data-jr-type') !== null || placedPick;
        const cat = x.getAttribute('data-jr-cat') !== null;
        const placed = x.classList.contains('jr-marker');
        if (!A.page.scanPick(x)) { return; }
        const after = A.page.scanOrder();
        // review b1_r2 S1: a picked block selected again is let go (page.js scanPick): nothing held, so the scan stays on it
        // (never on to the bin, whose select would take a block a pointer left selected)
        const still = typeof A.page.holding === 'function' ? A.page.holding() : true;
        if (held && still) {
            // a block is held: the scan goes on at its first marker (the places it can go)
            const m = after.find((y) => y.classList.contains('jr-marker'));
            if (m) { light(A.scan.at(after, m)); return; }
            // TODO 2496: a block of the program picked that can go nowhere else goes on at the bin (page.js puts it next)
            const bin = placedPick ? after.find((y) => y.id === 'jrBin') : null;
            if (bin) { light(A.scan.at(after, bin)); return; }
        }
        if (cat) {
            // a category opened: the scan goes on at its first block
            const b = after.find((y) => y.getAttribute('data-jr-type') !== null);
            if (b) { light(A.scan.at(after, b)); return; }
        }
        if (placed) { unlight(); return; }
        // pressed and gone from the order (Run, disabled while the program runs): the next press lights the one in its place (Stop)
        if (after.indexOf(x) < 0) { if (A.lit) { A.lit.classList.remove('jr-scan-on'); } A.lit = null; return; }
        light(A.scan.at(after, x));
    }
    const isText = (t) => !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ''));
    function mine(e) { return A.on && A.mounted && SWITCH_KEYS.indexOf(e.key) >= 0 && !e.ctrlKey && !e.altKey && !e.metaKey && !isText(e.target) && A.page.scanOrder().length > 0; }
    const now = () => (A.clock ? A.clock.now() : A.win.performance && A.win.performance.now ? A.win.performance.now() : Date.now());
    const later = (f, ms) => (A.clock ? A.clock.setTimeout(f, ms) : setTimeout(f, ms));
    const cancel = (t) => (A.clock ? A.clock.clearTimeout(t) : clearTimeout(t));
    /** the PIN pad is up with the scan on: the switch's keys do nothing (never a digit typed over and over: review N3) */
    function padSwallows(e) {
        if (!(A.on && A.mounted && SWITCH_KEYS.indexOf(e.key) >= 0 && openOf('jrPin'))) { return false; }
        e.preventDefault(); e.stopPropagation();
        return true;
    }
    function onKeyDown(e) {
        if (e.key === 'Tab') { trapTab(e); return; }
        if (padSwallows(e)) { return; }
        if (!mine(e)) { return; }
        e.preventDefault(); e.stopPropagation();
        if (e.repeat) { return; }
        A.press.down(now());
        cancel(A.timer);
        A.timer = later(() => { if (A.press.due(now())) { select(); } }, LONG_MS);
    }
    function onKeyUp(e) {
        if (padSwallows(e)) { return; }
        if (!(A.on && A.mounted && SWITCH_KEYS.indexOf(e.key) >= 0) || isText(e.target)) { return; }
        if (A.press.at === null) { return; }
        e.preventDefault(); e.stopPropagation();
        cancel(A.timer);
        const r = A.press.up(now());
        if (r === 'step') { step(); } else if (r === 'select') { select(); }
    }
    /** keydown's default (a button's click on Space's keyup, a form's submit on Enter) is the switch's while it is on */
    function onKeyPress(e) { if (padSwallows(e)) { return; } if (A.on && A.mounted && SWITCH_KEYS.indexOf(e.key) >= 0 && !isText(e.target) && A.press.at !== null) { e.preventDefault(); e.stopPropagation(); } }

    function setScan(on, quiet) {
        A.on = !!on;
        A.doc.body.classList.toggle('jr-scanning', A.on);
        const b = $('jrScanToggle');
        if (b) { b.setAttribute('aria-pressed', String(A.on)); b.textContent = T(A.on ? 'teacher.scan.on' : 'teacher.scan.off'); }
        if (!A.on) { cancel(A.timer); A.press = new Press(LONG_MS); unlight(); }
        if (!quiet) { A.page.post({ type: 'junior-access', scan: A.on }); }
    }

    /** the teacher's *Switch scan* toggle, in the teacher pane (behind the gear, JD-15) */
    function mountToggle() {
        const pane = $('jrTeacher');
        if (!pane || $('jrScanToggle')) { return; }
        const sec = A.doc.createElement('section');
        sec.className = 'jr-teacher-sec';
        sec.id = 'jrAccess';
        const h = A.doc.createElement('h3');
        h.textContent = T('teacher.scan');
        const b = A.doc.createElement('button');
        b.type = 'button'; b.id = 'jrScanToggle'; b.className = 'jr-tbtn';
        b.addEventListener('click', () => setScan(!A.on));
        const p = A.doc.createElement('p');
        p.className = 'jr-teacher-why';
        p.id = 'jrScanHow';
        p.textContent = T('teacher.scan.how');
        b.setAttribute('aria-describedby', 'jrScanHow');
        sec.append(h, b, p);
        const before = pane.querySelector('#jrTools') ? pane.querySelector('#jrTools').closest('section') : null;
        pane.insertBefore(sec, before);
    }

    /** a flyout's connection highlights out of the accessibility tree (axe aria-required-children; above) */
    function quietFlyout() {
        for (const p of A.doc.querySelectorAll('#jrBlockly .blocklyFlyout .blocklyHighlightedConnectionPath:not([aria-hidden])')) { p.setAttribute('aria-hidden', 'true'); }
    }

    function opened(m) {
        // a layout opened over an open one (page.js closes the old one quietly): tidy the old one first (review N1)
        if (A.mounted) { closed(); }
        A.mounted = true;
        A.top = null;
        A.inside = {}; A.outside = null;
        const root = $('jr');
        if (root) { root.setAttribute('role', 'main'); root.setAttribute('aria-label', T('page.main')); }
        const gear = $('jrGear');
        // the gear takes only a pointer (a 3 s press, JD-15): out of the Tab order, never a stop that does nothing
        if (gear) { gear.setAttribute('tabindex', '-1'); }
        mountToggle();
        setScan(!!(m && m.access && m.access.scan), true);
        A.observer = A.win.MutationObserver ? new A.win.MutationObserver(refocus) : null;
        if (A.observer) {
            for (const id of OVERLAYS) { const o = $(id); if (o) { A.observer.observe(o, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true }); } }
        }
        A.flyouts = A.win.MutationObserver ? new A.win.MutationObserver(quietFlyout) : null;
        if (A.flyouts) { for (const f of A.doc.querySelectorAll('#jrBlockly .blocklyFlyout')) { A.flyouts.observe(f, { childList: true, subtree: true }); } }
        quietFlyout();
        A.doc.addEventListener('focusin', onFocusIn, true);
        A.win.addEventListener('keydown', onKeyDown, true);
        A.win.addEventListener('keyup', onKeyUp, true);
        A.win.addEventListener('keypress', onKeyPress, true);
    }
    function closed() {
        if (A.observer) { A.observer.disconnect(); A.observer = null; }
        if (A.flyouts) { A.flyouts.disconnect(); A.flyouts = null; }
        A.doc.removeEventListener('focusin', onFocusIn, true);
        A.win.removeEventListener('keydown', onKeyDown, true);
        A.win.removeEventListener('keyup', onKeyUp, true);
        A.win.removeEventListener('keypress', onKeyPress, true);
        cancel(A.timer);
        A.press = new Press(LONG_MS);
        unlight();
        A.mounted = false;
        A.doc.body.classList.remove('jr-scanning');
    }

    /** attach to the Junior page of a window (page.js' evnJuniorPage), once */
    function attach(win) {
        const page = win && win.evnJuniorPage;
        if (!page || A.attached) { return false; }
        A.win = win; A.doc = win.document; A.page = page; A.attached = true;
        page.on('open', opened);
        page.on('close', closed);
        // loaded while the layout is already up (a script loaded late): attach to it now
        if (A.doc.getElementById('jr') && page._state && page._state.mounted) { opened(page._state.open); }
        return true;
    }

    return {
        LONG_MS, SWITCH_KEYS, OVERLAYS, MODAL,
        Press, Scan, attach,
        /** tests only: the module's state */
        _state: A,
    };
}));
