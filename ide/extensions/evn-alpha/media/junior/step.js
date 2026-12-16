/* The trace on the Junior page (docs/curriculum/JR_DESIGN.md JD-7; increment JR2b; the lane's note:
 * docs/session/2026-11-22_s1122c/jr2b/DESIGN_NOTE.md).
 *
 * The worker traces a Junior Run (src/sim/workerCore.ts `jr`, `jr-at`, `jr-end`; docs/design/JR_J4_TRACE.md) and this
 * module shows it on the page JR2a laid (media/junior/page.js): the running block outlined (Blockly's own highlight, drawn
 * by page.css as a thick dark outline: never colour alone), the pass number on the innermost running *repeat* (`show:
 * counter`), the run's whole simulated seconds (`show: timer`), the LED indicator at a 3 Hz cap (LedShown; always shown),
 * and the step button (`show: step`). The model is src/junior/trace.js' (Trace, Stepper, LedShown, Film); this file holds
 * no rule of the trace's, only the drawing and the route.
 *
 * The Step takes J4d's order (JR_J4D_FILM.md §0, §5): shared memory where the page has `ctl`, else the live path where the
 * worker's `ready` says `stepLive`, else the film. In VS Code's panel today that is the film (no cross-origin isolation, so
 * no `ctl`; JR_STEP_LIVE off). The film: *Step* sends the Run with `film` (page.js runWith), the worker runs it once,
 * unpaced, and this module keeps its messages in a trace.js Film and plays them back through sim.js' own handler
 * (juniorApi.replay): Step plays to the next block and holds, Run plays on at the Speed, Stop ends the worker and starts one
 * from the frame shown (juniorApi.filmStop: sim.js restart(), whose restartState reads the last snapshot played). While a
 * film is out (from its exec's send to its end or a Stop) the extension's messages for the worker and the page's own are
 * held and sent after it, in order (J4d §4 P1, §6a); the page sends the worker nothing of its own but `film-release`.
 * On a film host no Step is offered while a free Run runs (the running program cannot hear it): Step starts a run, it
 * never joins one. A word-blocks file (G2.4, `python_pane`) has no table (page.js runOf), so it shows no highlight and no
 * step button (JD-7's second branch); its timer counts the run's whole simulated seconds from the frames (snapTime).
 *
 * sim.js calls in (each a one-line hunk; this module is absent until the Junior layout's bundle loads, and each call is
 * then a no-op outside a Junior run): worker(m, api) for every worker message (true: taken here), toWorker(m, transfer,
 * api) before each message to the worker (true: held), fromHost(m) before each message from the extension (true: held;
 * it also takes the id of the extension's exec marked `page` as the word-blocks Run's, TODO 8005),
 * interrupt(api) at the top of interrupt() (true: the film's Stop done here).
 *
 * Every word is src/junior/strings.js' by key (JD-14). Node (scripts/test_junior_page.js): require('./step.js') gives
 * the pure parts (stepPath, countAt, HOLD_HOST) and the page module on a jsdom window (boot(window)).
 */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) { module.exports = api; } else { root.evnJuniorStep = api; api.boot(root); }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    /** the playback's and the LED indicator's tick (wall ms): a film's frames are 33 ms of run time apart */
    const TICK_MS = 33;
    /** how long a film's cursor stands before the robot counts as standing still on screen (TODO 2510, review d_r2 B1):
     *  several frame gaps (33-43 ms), so a film that arrives slower than it plays, waiting a frame at a time, keeps its hum */
    const STILL_MS = 150;
    /** the LED indicator's cap (JR_J4_TRACE.md §5, N16) */
    const LED_HZ = 3;
    /** the extension's messages for the worker that a film holds until its end or its Stop (J4d §4 P1): every one that
     *  reaches the worker (sim.js' listener: an exec, a soft reset, a motor, a coast, the files, the robot, a course pick,
     *  Back to start); the rest (the Junior layout's own, interrupt - the film's Stop - and what the worker never sees) pass */
    const HOLD_HOST = new Set(['exec', 'reset', 'motor', 'coast', 'files', 'hw', 'course', 'place']);

    /** which path a Step takes (JD-7, J4d §5): shared memory, else the live step, else the film; null with none */
    function stepPath(h) {
        if (h && h.ctl) { return 'shared'; }
        if (h && h.live && h.stepLive) { return 'live'; }
        if (h && h.film) { return 'film'; }
        return null;
    }
    /** the counter a view shows (JR_J4_TRACE.md §5: entry[inner] on the innermost running loop; 0 shows none) */
    function countAt(view) { return view && view.inner && view.entry ? { id: view.inner, n: view.entry } : null; }

    const S = {
        win: null, doc: null, page: null, api: null, linked: false,
        open: false, show: {}, word: false,
        T: null, trace: null, view: null, record: null,
        stepper: null, path: null, want: null, runOn: false, held: false,
        film: null, filmId: undefined, filmBusy: false, queue: [], flushing: false, replaying: false, rate: 1,
        led: null, ledShown: null,
        snapT: null, offT: null, seconds: 0, wordBusy: false, wordExec: undefined,
        painted: { lit: null, count: null, still: false }, stillSince: null, lit: null, count: null, badge: null, timer: null,
        now: () => (S.win && S.win.performance ? S.win.performance.now() : Date.now()),
    };

    const T = (key, values) => { const st = S.win && S.win.evnJuniorStrings; return st ? st.text(key, values) : key; };
    const $ = (sel) => (S.doc ? S.doc.querySelector(sel) : null);
    const tr = () => (S.win && S.win.evnJuniorTrace) || null;

    function boot(win) {
        S.win = win;
        S.doc = win.document;
        link();
        // page.js may come after this bundle (a page that loads them in another order): look again once it has run
        if (!S.linked && win.setTimeout) { win.setTimeout(link, 0); }
    }
    /** the page's hooks, once page.js is there */
    function link() {
        if (S.linked || !S.win || !S.win.evnJuniorPage) { return; }
        S.linked = true;
        S.page = S.win.evnJuniorPage;
        S.page.on('open', opened);
        S.page.on('close', closed);
        S.page.on('run', ran);
        S.page.on('run-again', runAgain);
        S.page.on('done', ended);
        S.page.on('program', () => { if (!S.runOn) { clearShown(); } });
    }

    /* ---- the layout: the slots JR2a left (timer, step, led) ---- */

    function opened(m) {
        const pl = S.page.plan(m);
        S.open = true;
        S.show = pl.show || {};
        S.word = !!pl.pane;
        S.ledShown = tr() ? new (tr().LedShown)(LED_HZ) : null;
        S.led = null;
        clearShown();
        const timer = S.page.slot('timer');
        if (timer) {
            timer.replaceChildren();
            S.timer = S.doc.createElement('span');
            S.timer.className = 'jr-timer';
            S.timer.setAttribute('role', 'timer');
            timer.append(S.timer);
        }
        const step = S.page.slot('step');
        if (step) {
            step.replaceChildren();
            // a word-blocks file has no table (page.js runOf): no step (JD-7)
            if (!S.word) {
                const b = S.doc.createElement('button');
                b.type = 'button';
                b.id = 'jrStepBtn';
                b.className = 'jr-btn jr-step';
                b.setAttribute('aria-label', T('control.step'));
                b.title = T('control.step');
                b.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 4l10 8-10 8z" fill="#f4f5f6" stroke="#111518" stroke-width="1.4" stroke-linejoin="round"/><rect x="16.5" y="4" width="3" height="16" fill="#111518"/></svg>';
                b.addEventListener('click', stepPress);
                step.append(b);
            }
        }
        drawTimer();
        drawLed();
        drawButtons();
        startTick();
    }
    function closed() {
        // a film out when the layout closes ends with it (the worker started again from the frame shown)
        if (S.film && S.film.out()) { quiet(); stopFilm(); }
        S.open = false;
        S.runOn = false;
        stopTick();
        S.timer = null;
        S.badge = null;
        S.painted = { lit: null, count: null, still: false };
        S.stillSince = null;
    }

    /* ---- the run ---- */

    /** a Run or a Step's run posted (page.js emits 'run' with { source, jr, film }) */
    function ran(r) {
        const TR = tr();
        S.trace = r && r.jr && TR ? new TR.Trace(r.jr) : null;
        S.view = null;
        S.record = null;
        S.runOn = true;
        S.held = false;
        S.seconds = 0;
        S.snapT = null;
        S.offT = null;
        S.wordBusy = false;
        S.wordExec = undefined;
        S.path = S.want;
        S.want = null;
        if (r && r.film && S.path !== 'film') { S.path = 'film'; }
        // shared / live: the press that starts the run writes its mode (Stepper.begin: a Run never inherits a step mode)
        const api = S.api;
        if (TR && api && S.path !== 'film' && S.trace) {
            const ctl = api.ctl && api.ctl();
            const post = !ctl && api.live && api.live() && api.stepLive && api.stepLive() ? (m) => api.send(m) : null;
            if (ctl || post) { S.stepper = (S.stepper || new TR.Stepper()).attach(ctl, post); S.stepper.begin(S.path === 'shared' || S.path === 'live'); } else { S.stepper = null; }
        }
        paint();
    }
    /** the run's end (junior-done): the highlight and the counter go, the timer keeps the run's seconds */
    function ended() {
        S.runOn = false;
        S.held = false;
        S.path = null;
        paint();
    }
    function clearShown() {
        S.trace = null;
        S.view = null;
        S.seconds = 0;
        paint();
    }

    /** Step (JD-7): a run in a hold steps one block; with no run, a run in step mode starts (shared > live > film); on a
     *  film host a free Run is not joined */
    function stepPress() {
        link();
        const api = (S.page && S.page.api && S.page.api()) || S.api;
        if (!S.page || !api) { return; }
        S.api = api;
        const now = S.now();
        if (S.film && S.film.out()) { apply(S.film.step(now)); return; }
        if (S.runOn) {
            // shared / live: a Step joins the run (from free: hold at the next block; in a hold: one block)
            if (S.stepper && S.stepper.step() === 'grant') { S.held = false; }
            drawButtons();
            return;
        }
        const p = stepPath({ ctl: api.ctl && api.ctl(), live: api.live && api.live(), stepLive: api.stepLive && api.stepLive(), film: true });
        S.want = p;
        S.page.runWith(p === 'film' ? { film: true } : {});
        S.want = null;
    }
    /** Run in a step's hold: play on (the page's Run while a run is on) */
    function runAgain() {
        const now = S.now();
        if (S.film && S.film.out()) { apply(S.film.run(now)); return; }
        if (S.stepper && S.held) { S.stepper.run(); S.held = false; drawButtons(); }
    }

    /* ---- sim.js' calls ---- */

    /** a worker message; true when this module took it */
    function worker(m, api) {
        link();
        if (api) { S.api = api; }
        if (!m || S.replaying) { return false; }
        // the film's messages are its exec's, from its own busy on (review jr2b_r1 S1): an exec still running before it (a
        // console line, the console agent's setup, a terminal Run) keeps its own messages, its done ends no film
        if (S.film && S.film.out() && !S.filmBusy && m.type === 'busy' && m.id === S.filmId) { S.filmBusy = true; }
        // the film exec answered with no run (refused before its busy: review jr2b_r2 N1): the film ends, nothing held after
        if (S.film && S.film.out() && !S.filmBusy && m.type === 'done' && m.id === S.filmId) { S.film.stop(); S.film = null; S.held = false; Promise.resolve().then(flush); paint(); return false; }
        if (S.film && S.film.out() && S.filmBusy) {
            const r = S.film.push(m, S.now());
            for (const a of r.apply || []) { replay(a); }
            apply(r);
            return true;
        }
        // TODO 2499 (jr2b review r1 N4; review c_r2 S1): a traced run's busy forgets the newest frame. On a rig course the
        // Run starts the world's clock again after its busy (workerCore: busy, then world.restartRun(), t 0), so a frame
        // from before it is the old clock's. A run whose first trace message is a jr-at (a Step, the live path's hold)
        // reads it before any new frame: its zero was taken from the old frame, far too late (timeAt's max kept it), and
        // the timer moved only at block events. A free run's first jr always follows a new frame
        if (m.type === 'busy' && S.runOn && S.trace) { S.snapT = null; }
        switch (m.type) {
            case 'jr': if (S.trace) { S.view = S.trace.frame(m); timeAt(m.t); paint(); } return true;
            case 'jr-at':
                if (S.trace) { S.view = S.trace.at(m); timeAt(m.t); }
                if (S.stepper) { S.stepper.at(m); }
                S.held = !m.nohold && !!S.stepper;
                if (m.snap) { replay({ type: 'snap', snap: m.snap }); }
                if (typeof m.led === 'boolean') { ledChange(m.led); }
                paint();
                return true;
            case 'jr-end': if (S.trace) { S.view = S.trace.end(m); S.record = S.trace.record; timeAt(m.t); paint(); } return true;
            case 'led': ledChange(m.on); return false;
            case 'snap': snapTime(m.snap); return false;
            // jr-ide5 (TODO "jrc-names' code gaps"): a run with no trace (a word-blocks file: page.js runOf) starts its clock at
            // its own exec's busy (review jr-ide5 r1 S1: never another exec's, a console line's or a setup's), from the newest
            // frame before it, as a trace message's time does for a picture-blocks run
            case 'busy': if (S.runOn && !S.trace && !S.wordBusy && m.id === S.wordExec) { S.wordBusy = true; if (S.snapT !== null) { S.offT = S.snapT; } } return false;
        }
        return false;
    }
    /** a message for the worker; true when held (a film out). A film exec starts the film */
    function toWorker(m, transfer, api) {
        link();
        if (api) { S.api = api; }
        if (!m) { return false; }
        if (m.type === 'exec' && m.film && m.jr && tr()) {
            const TR = tr();
            S.film = new TR.Film();
            S.filmId = m.id;
            S.filmBusy = false;
            S.queue = [];
            S.path = 'film';
            S.rate = api && api.speed ? api.speed() : 1;
            S.film.speed(S.rate, S.now());
            // the press that sent it is a Step: play to the first block and hold there
            apply(S.film.step(S.now()));
            return false;
        }
        if (S.film && S.film.out() && !S.flushing && m.type !== 'film-release') { S.queue.push({ m, transfer }); return true; }
        return false;
    }
    /** a message from the extension; true when held (a film out, P1) */
    function fromHost(m) {
        link();
        // jr-ide5 (review r1 S1): a word-blocks Run's exec, whose busy starts its clock, is the page's own Run's. TODO 8005
        // (jr-code6 review r1 S5): SimHost marks that exec `page` (juniorPage.ts' junior-run, simPanel.ts ExecOpts.page),
        // so an editor Run posted between the press and the page's exec is never taken, whatever its order and its text
        // (by its source, one of the same text was). Read here, from the extension's own message: sim.js makes the
        // worker's exec afresh, without the mark
        if (m && m.type === 'exec' && m.page === true && S.runOn && !S.trace && S.wordExec === undefined) { S.wordExec = m.id; }
        if (!m || S.flushing || !(S.film && S.film.out()) || !HOLD_HOST.has(m.type)) { return false; }
        S.queue.push({ host: m });
        return true;
    }
    /** the panel's interrupt(): a film's Stop is a restart from the frame shown (J4d §4, r3 B1); the shared / live hold is
     *  woken after sim.js has set its Stop (Stepper.stop) */
    function interrupt(api) {
        link();
        if (api) { S.api = api; }
        if (S.film && S.film.out()) { stopFilm(); return true; }
        if (S.stepper && S.runOn) { const st = S.stepper; const c = api && api.ctl ? api.ctl() : null; Promise.resolve().then(() => st.stop(c)); S.held = false; }
        return false;
    }

    /* ---- the film ---- */

    /** a release batch: applied in one go, one draw (J4d §4) */
    /** the note when a Step's film ends early: how much of the run it shows - "up to second S", or, cut inside its first
     *  second, "only the start" (TODO 2500: never "up to second 0") */
    function cutNote(s) { S.page.note('no', s > 0 ? 'page.note.step-cut' : 'page.note.step-cut-start', { S: s }); }
    function apply(r) {
        if (!r) { return; }
        for (const m of r.release || []) {
            switch (m.type) {
                case 'jr': if (S.trace) { S.view = S.trace.frame(m); } break;
                case 'jr-at':
                    if (S.trace) { S.view = S.trace.at(m); }
                    if (m.snap) { replay({ type: 'snap', snap: m.snap }); }
                    if (typeof m.led === 'boolean') { ledChange(m.led); }
                    break;
                case 'jr-end':
                    if (S.trace) { S.view = S.trace.end(m); S.record = S.trace.record; }
                    // a bound ended the film early: the page says how much of the run Step shows (J4d §3)
                    // (review jr2b_r1 B1: its done's KeyboardInterrupt, the bound's, is no error the child is told of)
                    if (m.bound && S.page && S.page.note) { quiet(); cutNote(Math.floor(Number(m.t) || 0)); }
                    break;
                case 'led': ledChange(m.on); replay(m); break;
                default: replay(m);
            }
            if (Number.isFinite(m.rt)) { S.seconds = Math.max(S.seconds, Math.floor(m.rt + 1e-9)); }
        }
        S.held = !!r.held;
        if (r.ended) {
            if (r.stall) { quiet(); if (S.page && S.page.note) { cutNote(S.seconds); } stopFilm(); } else { endFilm(); }
        }
        paint();
    }
    /** the film played to its end: the worker's held world let go, then what was held, in order */
    function endFilm() {
        S.api.send({ type: 'film-release' });
        S.film = null;   // its messages let go (review jr2b_r1 N3: up to FILM_BYTES)
        flush();
    }
    /** the run's end this module made (a bound, a stall): its KeyboardInterrupt is no error the child is told of */
    function quiet() { if (S.page && S.page.quietEnd) { S.page.quietEnd(); } }
    /** Stop while a film is out: the worker ended and started again from the frame shown (sim.js restart(), restartState
     *  of the last snapshot played), the film exec answered with the restart's KeyboardInterrupt, never queued again */
    function stopFilm() {
        S.film.stop();
        S.film = null;
        S.held = false;
        if (S.api && S.api.filmStop) { S.api.filmStop(S.filmId); }
        flush();
    }
    function flush() {
        const q = S.queue;
        S.queue = [];
        S.flushing = true;
        try {
            for (const e of q) {
                if (e.host) { S.win.dispatchEvent(new S.win.MessageEvent('message', { data: e.host })); } else { S.api.send(e.m, e.transfer); }
            }
        } finally { S.flushing = false; }
    }
    /** a message through sim.js' own handler (onWorker), never taken here again */
    function replay(m) {
        if (!S.api || !S.api.replay) { return; }
        S.replaying = true;
        try { S.api.replay(m); } finally { S.replaying = false; }
    }

    function tick() {
        const now = S.now();
        if (S.film && S.film.out()) {
            const s = S.api && S.api.speed ? S.api.speed() : 1;
            if (s !== S.rate) { S.rate = s; apply(S.film.speed(s, now)); }
            if (S.film) { apply(S.film.at(now)); }
        }
        drawLed();
    }
    function startTick() { stopTick(); if (S.win && S.win.setInterval) { S.tickTimer = S.win.setInterval(tick, TICK_MS); } }
    function stopTick() { if (S.tickTimer && S.win) { S.win.clearInterval(S.tickTimer); } S.tickTimer = null; }

    /* ---- the timer: the run's own whole seconds ---- */

    /** a frame's world time: a free run's seconds move with the frames between block events (the trace's `t` moves only at
     *  an event): offT is the world's time at the run's time 0, from the newest frame before a trace message; a run with no
     *  trace (a word-blocks file) takes it at its busy (worker), else from its first frame after the busy, and from any later
     *  frame whose time is earlier (a world whose clock was started again) */
    function snapTime(s) {
        if (!s || !Number.isFinite(s.t)) { return; }
        S.snapT = s.t;
        if (S.runOn && !S.trace && S.wordBusy && !(S.film && S.film.out())) { S.offT = S.offT === null ? s.t : Math.min(S.offT, s.t); }
        if (S.runOn && S.offT !== null && !(S.film && S.film.out())) { S.seconds = Math.max(S.seconds, Math.floor(s.t - S.offT + 1e-9)); drawTimer(); }
    }
    function timeAt(t) {
        if (!Number.isFinite(t)) { return; }
        if (S.snapT !== null) { const off = S.snapT - t; S.offT = S.offT === null ? off : Math.max(S.offT, off); }
        S.seconds = Math.max(S.seconds, Math.floor(t + 1e-9));
    }

    /* ---- the LED indicator (always shown) ---- */

    function ledChange(on) {
        S.led = !!on;
        if (S.ledShown) { S.ledShown.change(!!on, S.now()); }
        drawLed();
    }
    function ledNow() {
        if (S.ledShown) { return S.ledShown.at(S.now()); }
        return { on: !!S.led, label: S.led ? 'on' : 'off' };
    }
    function drawLed() {
        const box = S.open && S.page ? S.page.slot('led') : null;
        if (!box) { return; }
        const v = ledNow();
        box.classList.toggle('jr-led-on', v.on);
        box.classList.toggle('jr-led-flashing', v.label === 'flashing');
        const label = T('page.led.' + v.label);
        if (box.getAttribute('aria-label') !== label) { box.setAttribute('aria-label', label); }
    }

    /* ---- drawing ---- */

    function drawTimer() {
        if (!S.timer) { return; }
        const txt = String(S.seconds);
        if (S.timer.textContent !== txt) { S.timer.textContent = txt; S.timer.setAttribute('aria-label', T('page.timer', { S: S.seconds })); }
    }
    function drawButtons() {
        const st = $('#jrStepBtn');
        // a film host offers no Step while a free Run runs (J4d §0): only before a run, in a film, or on a shared / live run
        if (st) { st.disabled = S.runOn && !(S.film && S.film.out()) && !S.stepper; }
        const run = $('#jrRun');
        if (run && S.runOn) { run.disabled = !S.held; }
        // TODO 2510 (jr5page verify N10; review d_r1 S1): the robot stands still on screen in a Step's hold and while a
        // film's cursor has stood STILL_MS (waiting for a message not yet come, through the stall watch, before its first
        // Step; review d_r2 B1: a wait of a frame or two is a film arriving slower than it plays, the robot still driving):
        // the page is told at each edge, and JR5's hum and motor glow stop there (voice.js), whatever the last frame's wheels
        const stood = !!(S.film && S.film.out() && !S.film.moving());
        if (!stood) { S.stillSince = null; } else if (S.stillSince === null) { S.stillSince = S.now(); }
        const still = S.held || (stood && S.now() - S.stillSince >= STILL_MS);
        if (still !== S.painted.still) { S.painted.still = still; if (S.page && S.page.stepStill) { S.page.stepStill(still); } }
    }
    /** the block the trace lights, the counter on its repeat, the timer, the buttons */
    function paint() {
        const v = S.runOn ? S.view : null;
        const lit = v ? v.lit : null;
        const count = S.show.counter ? countAt(v) : null;
        S.lit = lit;
        S.count = count;
        const ws = S.page && S.page.workspace ? S.page.workspace() : null;
        if (lit !== S.painted.lit) {
            if (ws && ws.highlightBlock) {
                try { ws.highlightBlock(null); if (lit && ws.getBlockById(lit)) { ws.highlightBlock(lit); } } catch (e) { /* a block gone */ }
            }
            S.painted.lit = lit;
        }
        const ck = count ? count.id + ':' + count.n : null;
        if (ck !== S.painted.count) {
            if (S.badge) { S.badge.remove(); S.badge = null; }
            const blk = count && ws && ws.getBlockById ? ws.getBlockById(count.id) : null;
            const g = blk && blk.getSvgRoot ? blk.getSvgRoot() : null;
            if (g) {
                const NS = 'http://www.w3.org/2000/svg';
                const w = blk.getHeightWidth ? blk.getHeightWidth().width : 60;
                const b = S.doc.createElementNS(NS, 'g');
                b.setAttribute('class', 'jr-count');
                b.setAttribute('data-n', String(count.n));
                b.setAttribute('aria-hidden', 'true');
                b.setAttribute('transform', 'translate(' + Math.max(16, w - 16) + ',0)');
                const c = S.doc.createElementNS(NS, 'circle');
                c.setAttribute('r', '15');
                const t = S.doc.createElementNS(NS, 'text');
                t.setAttribute('text-anchor', 'middle');
                t.setAttribute('dy', '0.35em');
                t.textContent = String(count.n);
                b.append(c, t);
                g.append(b);
                S.badge = b;
            }
            S.painted.count = ck;
        }
        drawTimer();
        drawLed();
        drawButtons();
    }

    /** what the page shows now (the block lit, the counter drawn: paint()'s), for rows; `record` the last run's (J4c's
     *  record in Junior ids, for JR3 / JR6) */
    function shown() {
        return { lit: S.lit, count: S.count, seconds: S.seconds, led: ledNow(), held: S.held, path: S.path, film: !!(S.film && S.film.out()), queued: S.queue.length };
    }

    return { TICK_MS, LED_HZ, HOLD_HOST, stepPath, countAt, boot, worker, toWorker, fromHost, interrupt, shown, record: () => S.record, step: stepPress, tick, _state: S };
}));
