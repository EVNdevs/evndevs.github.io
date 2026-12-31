/* The Simulator panel (src/sim/simPanel.ts): the simulated board's world, drawn, and the robot's configurator.
 *
 * The board itself runs in a Web Worker started here (dist/sim/worker.js: the physics and MicroPython). This page
 *   - relays between the extension (which talks to the board as it would over a serial port) and the worker,
 *   - draws what the worker's snapshots say (the course, the robot, its sensors, the trail),
 *   - lets the robot be picked up and put down, the course chosen, and the hardware configured;
 *   - holds the map builder: tiles of the Rescue Line tile library (cfg.tiles, src/sim/engine/rescueTiles.json) placed
 *     and turned on a 300 mm grid, the line from the start checked by the extension (src/sim/engine/tiles.ts), the
 *     maps saved per user and driven as courses.
 * A program blocks the worker while it runs, so Ctrl-C goes through shared memory when the page has it, else the
 * worker is ended and a new one started from the last snapshot (the program is over either way).
 */
(function () {
    'use strict';
    const vscode = acquireVsCodeApi();
    const cfg = JSON.parse(document.getElementById('cfg').textContent);
    /** ARM-1's panel mutants (ARM_FIXED_BASE.md §1.3; the engine's ARM_TURNTABLE_MUTANT, all false in the product - the panel
     *  host fills them from it; test_simulator.js mechPresetPanel sets them) */
    const AM = cfg.armMutant || {};
    // LIDAR-3's panel (lane lidar3-1211c): test-only switches, never in the product's cfg (scripts/test_lidar3_engine.js row
    // `panel`): relayOff - the worker's `lidar` messages not relayed; formDrop - readForm without the lidar cards; drawOff -
    // the 2D view without the lidars; webNoteOff - the Lidars section without its browser-page line
    const LM = cfg.lidarMutant || {};
    // the page's script nonce: pdf.js (the WRO mat, media/sim/wroMat.js) is loaded with it when a mat is
    const nonce = (document.currentScript && document.currentScript.nonce) || '', ownSrc = (document.currentScript && document.currentScript.src) || '';
    const $ = (s, el = document) => el.querySelector(s);
    const el = (tag, attrs = {}, ...kids) => {
        const e = document.createElement(tag);
        for (const [k, v] of Object.entries(attrs)) {
            if (k === 'class') { e.className = v; } else if (k.startsWith('on')) { e.addEventListener(k.slice(2), v); } else if (v !== undefined && v !== null) { e.setAttribute(k, v); }
        }
        for (const k of kids) { if (k !== null && k !== undefined) { e.append(k.nodeType ? k : String(k)); } }
        return e;
    };

    /* ---- state ------------------------------------------------------------------------------------ */
    let hw = cfg.hw;
    let setupSeq = 0;   // showSetup(): the latest ask for the #setup box's text
    let courseId = cfg.course;
    let speed = cfg.speed || 1;
    /** BTIME (SIMULATOR_FIDELITY §4, §7; owner 2026-12-12 "Panel toggle (Recommended)"): the Board time box, off unless the host
     *  remembered it on; it goes in each worker's init (the Runtime reads it once, boot.py at its import) */
    let btime = cfg.btime === true;
    /** chBusy's lock (the challenge buttons'), which the Board time box shares: btimeGate */
    let chLock = false;
    const BTIME_TITLE = 'Board time: charge Python\'s own time as the board would - each line and print() at the board\'s measured cost (approximate). Off: only board calls take time. A challenge run is always scored with it off. Changing it restarts the simulated board (a few seconds; the robot stays where it is).';
    let worker;
    let ctl;                    // Int32Array over a SharedArrayBuffer (src/sim/engine/runtime.ts CTL_BYTES): [0] Ctrl-C,
                                // [1] Python's interrupt buffer, [2] the Button, [3] the Speed's change count; the
                                // Float64 at byte 16 the Speed
    let live = false;           // the worker hands its event loop turns mid-run (JS Promise Integration): the Button,
                                // the Speed, the Course and Ctrl-C reach a running program as messages
    let stopWatch;              // Ctrl-C by message: the worker is ended if the program does not take it in
    let jrStepLive = false;     // JR2b: the worker's live step is on (its ready's stepLive, JR_STEP_LIVE)
    const STOP_WAIT_MS = 3000;
    /** the cameras' last run id (camera.ts CameraRig): the host's at the panel's start (cfg.camRun), then each `run` the
     *  simulation worker posts; a new worker (a restart) counts on from it, so the host's stream never sees a run id go
     *  back (review rcjcam r1 B2) */
    let camRun = cfg.camRun || 0;
    let ready = false;
    /** CC-8 (lane cc8, LC-13): the line for a practice run still on in the worker (its `practice-on`), null with none - a
     *  worker restart ends the run with the worker, and no message of the old worker's can say so */
    let practiceLost = null;
    /** CC-8 (lane cc8): this Run's practice line, said before its end - the Run's end readout (trailRunEnd) says it with
     *  its own, as a line written at once into the one region would drop the practice line queued for the next frame */
    let practiceSaid = null;
    /** T1 (w9-cc-b, review d1_a S1): the Save truth… ask waiting for its reply, by id; a `truth` message answering no ask (a
     *  program can make the worker post one by calling its handler itself) saves nothing */
    let truthAsk = null, truthSeq = 0;

    let running;                // the id of the exec the worker is running
    const pending = new Map();  // every exec sent and not yet answered: id -> { source, run } (a restart sends them again,
                                // each with its Run mark: docs/SIMULATOR_WRO_DESIGN.md §6)
    let snap;
    /** the last snapshot the worker posted, never written here (a drag writes `snap`'s pose): what a restart starts from
     *  (design §6 the restart path, W3b) */
    let posted;
    /** the last snapshot that carried a rigid course's state bytes (hazards.engine: every bytesEvery(n)-th frame, runtime.ts - every 4th up to 40 objects, every 12th on Senior's 75 bodies;
     *  §1.7 2's cost rule, J3c-2): a restart starts from it when the last posted has none; dropped at a course switch */
    let postedBytes;
    let geom;
    /** M2O-02 (s1113r sim-mech2; simleft r1 N3): `picks` numbers the panel's picks (setCourse; a start's `init` carries the
     *  number its course is), `geomPick` is the number the worker's last `geom` echoes (workerCore.ts pickNo): equal, the
     *  worker has taken the panel's last pick - a same-id pick too, which enters the course afresh (LB4B_DS3B §2.2). A geom
     *  with no number (a row's stand-in worker; workerCore.ts always sends one) is judged by its id alone, as before */
    let picks = 0, geomPick;
    /** LC-31 N3 (simfix r1; s1113r sim-mech2): the soft resets sent to the worker and not answered yet (its `done` id 0, in
     *  order: the worker's chain is FIFO), each with its place among the execs (`seq`, as pending's): restart() sends them
     *  again in that order, so a reset that reached the dead worker behind a running program still runs before the lines
     *  that came after it (before: lost, and the next line kept the names it would have cleared) */
    const resets = [];
    let sendSeq = 0;
    let led = false;
    // the robot's lights and the board's LED as the page shows them: at most five changes a second (lights.js Shown; lane studio422)
    const LT = window.EVNLights;
    const lit = LT ? new LT.Shown({ now: () => performance.now(), later: (f, ms) => setTimeout(f, ms), cancel: (id) => clearTimeout(id), changed: () => { lightCard(); draw(); } }) : undefined;
    let files = {};             // the Board view's uploads (the extension's 'files' message: never a program's file)
    let written = {};           // what programs wrote (bytes) or removed (null) at the top of the flash, as the worker
                                // posted it: a worker started again gets it back with the uploads (vm.seed)
    let restarted = false;      // a worker of this panel was ended and started again (Stop)
    /** LB-4b §2.6 "The page" (lane lb4bw W3): the last interpreter epoch a worker reported (its `robot` message); a new
     *  worker's init carries one above it, so its epochs are above every epoch an exec the old worker queued carries.
     *  The base is this load's (§2.7 C5 (c)): a webview reloaded under the same panel starts above the last load's */
    let robotEpoch = Date.now() * 1000;
    let assets;
    const trail = [];
    /** TR-B (lane jrelegance-1211c): the program's believed path (simtrail.believed): [x, y, gap, true x, true y, heading,
     *  true heading, the truth the program's own] each (a heading undefined where none was given) */
    const believed = [];
    /** TR-1s (lane jrelegance-1211c; G7.4.3's fan of runs): with "Keep earlier trails" on, the trail as it stood each time
     *  the robot was put down, [x, y, gap] each, the oldest first (at most MAX_KEPT) */
    const kept = [];
    /** #420 (lane trail420-1218p; Klee's line as the track of a moving point): the trail keeps when as well as where. Each
     *  trail sample's index 7 is its time, s from the measuring's start (the Run's: the worker's `begin` reading). While a
     *  program runs and the pen is down: `dots` [x, y, whole second, t] - where the robot was at each DOT_S of simulated time
     *  from the start (between two snapshots in proportion: the same moments at any Speed); `stills` [x, y, t0, t1] - each
     *  place it stood (its middle within STILL_MM and its heading within STILL_DEG) for STILL_MIN_S or more. With the pen
     *  down, a program running or not: `turns` [x, y, heading at its start, the turn (deg, + to the left), t] - each turn on
     *  the spot (the middle within the trail's own 3 mm step) of TURN_MIN_DEG or more, so a spin draws. t: the world's time */
    const dots = [], stills = [], turns = [];
    const DOT_S = 0.5, STILL_MM = 1, STILL_DEG = 1, STILL_MIN_S = 0.25, TURN_MIN_DEG = 10, MAX_TIME_MARKS = 4000;
    /** a turn on the spot draws at most its last two times round (review trail420 r1 S1: a frame's cost does not grow with
     *  the run; its words carry the whole turn); the trail's own step, mm, that ends a turn on the spot when the middle moves */
    const TURN_DRAWN_DEG = 720, TURN_STEP_MM = 3;
    /** a turn on the spot is quiet while its heading stays within TURN_QUIET_DEG of where the quiet began: STILL_MIN_S of
     *  that ends it (under 1 degree a second; a stand's STILL_DEG would cut a slow 3 degree a second turn into pieces too
     *  small to draw: review trail420 r2 B1) */
    const TURN_QUIET_DEG = 0.25;
    /** the trail's clock: t0 the measuring's start (world s), next the next dot's time, last the last snapshot's pose and
     *  time ({ x, y, h, t }), still and turn the ones open now (the same shapes as stills' and turns'), end a run's end */
    const TT = { t0: undefined, next: undefined, last: undefined, still: undefined, turn: undefined, end: undefined, ending: false, run: 0, runOf: undefined };
    /** a mark kept, the oldest dropped past MAX_TIME_MARKS (review trail420 r1 N2: every push goes through here) */
    function keepMark(list, m) { list.push(m); if (list.length > MAX_TIME_MARKS) { list.shift(); } }
    let follow = false;
    let starting;
    /** the last start ended before it made a worker (a stored WRO course whose files cannot be had: review lazy r2 verify
     *  SF2 (a)): no worker took any course, so the next course picked starts one on it rather than queue for none */
    let startFailed = false;
    // the map builder
    const LIB = new Map((cfg.tiles || []).map((t) => [t.id, t]));
    // the line tiles that may be laid as a ramp, as one (tiles.ts slopedDef; rules 3.7.5)
    const SLOPED = new Map((cfg.slopedTiles || []).map((t) => [`${t.id}^${t.uphill || 0}`, t]));
    /** a draft tile's ramp way (tiles.ts rampTurn): quarter turns of its uphill from its drawn +y, -1 not a ramp */
    const turnOf = (t) => (t.ramp === true ? 0 : typeof t.ramp === 'number' ? t.ramp : -1);
    /** a placed tile's definition (tiles.ts placedDef): the map's own tile (custOf, the tile editor), its library tile,
     *  or that tile laid as a ramp */
    const defOf = (t) => custOf(t) || (turnOf(t) >= 0 && SLOPED.get(`${t.id}^${turnOf(t)}`)) || LIB.get(t.id);
    /** a draft tile's uphill (a ramp) or drawn +y in the world: an index into ALONG */
    const upOf = (t) => (t.rot + Math.max(0, turnOf(t))) % 4;
    /** is it a ramp (tiles.ts isRamp): one of the set's, or a line tile laid as one - every ramp rule here keys on it */
    const isRamp = (def) => !!def.plan;
    let maps = cfg.maps || [];
    /** the names of the stored maps that this version cannot read */
    let mapsUnread = cfg.mapsUnread || [];
    let draft = { version: 1, name: '', tiles: [] };
    let dirty = false;
    let pick;               // the library tile being placed (its id), or undefined
    let pickRot = 0;
    let sel;                // the selected tile of the draft (its index)
    let hover;              // the grid cell under the mouse { col, row }
    let startMode = false;  // the next click sets the start
    let greenMode = false;  // clicks put green markers down (and take them up)
    let vicSeed = 1, vicFakes = 0;   // the builder's "Randomise victims" seed (the next one after each use) and fakes
    let pickObj;            // the kind of object being placed: 'obstacle', 'bump', 'debris', or undefined
    let selObj;             // the selected object of the draft (its index)
    let zoneMode = false;   // the next click puts the evacuation zone down (moves it, when the draft has one)
    let selZone = false;    // the evacuation zone is selected
    let picCell = { col: 0, row: 0 };   // the cell last typed for a picture or a tile
    let selPic;             // the selected floor picture (its index in draft.pictures); one being placed is pickObj 'picture:<id>'
    let hoverPt;            // the point under the mouse (mm), in the map builder
    let mapInfo;            // what the extension says the draft makes { ok, report, line, start, error }
    let mapSeq = 0;
    let checkTimer;

    /* ---- the worker -------------------------------------------------------------------------------- */
    /* The start's files (#422.5, lane simfirst16-1222q): each from the extension when it holds it already (cfg.held: read
     * while the learner had a program open, src/sim/simWarm.ts), else fetched here, its bytes counted as they come. While they
     * come, #loading says how far they are, and what starts then (loadShow); the page's one live region says each stage once,
     * and a quarter reached at most every LOAD_SAY_MS. The extension hears that they still come (`loading`), so its 30 s
     * are of silence, not of a slow line. */
    const LOAD_SAY_MS = 8000;
    const LOAD_WORDS = { files: 'Loading the simulated board', python: 'Starting Python on the simulated board', levels: 'Loading the challenge', ready: 'The simulated board is ready.' };
    const load = { got: {}, waits: new Map(), stage: '', shown: -1, saidPct: 0, saidAt: 0, toldAt: 0 };
    function loadShow(stage) {
        const box = $('#loading'), now = performance.now(), first = stage !== load.stage;
        if (!box || (box.hidden && !load.stage)) { return; }
        const sizes = cfg.parts || {}, sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
        const total = sum(sizes), pct = total ? Math.min(99, Math.floor((100 * sum(load.got)) / total)) : 0;
        if (first) { load.stage = stage; load.saidAt = now; }
        if (stage === 'files' && now - load.toldAt >= 1000) { load.toldAt = now; vscode.postMessage({ type: 'loading' }); }
        if (!first && pct === load.shown) { return; }
        load.shown = pct;
        $('#loadText').textContent = stage === 'files' && pct ? `${LOAD_WORDS.files}: ${pct} %` : `${LOAD_WORDS[stage]}…`;
        // how far Python is nobody knows: the bar then shows no part of the way (sim.css :indeterminate)
        if (stage === 'files') { $('#loadBar').value = pct; } else { $('#loadBar').removeAttribute('value'); }
        const quarter = 25 * Math.floor(pct / 25);
        if (first) { card.say(`${LOAD_WORDS[stage]}.`); } else if (quarter > load.saidPct && now - load.saidAt >= LOAD_SAY_MS) { load.saidPct = quarter; load.saidAt = now; card.say(`${LOAD_WORDS.files}: ${quarter} percent.`); }
    }
    /** a start after one that failed: the words, the bar and the count from the beginning */
    function loadAgain() {
        Object.assign(load, { got: {}, stage: '', shown: -1, saidPct: 0, toldAt: 0, failed: false });
        waitHide();
        if ($('#loading')) { $('#loading').hidden = false; }
        loadShow('files');
    }
    /** the start is over: the board is up (said once, to a listener who heard it load), or it failed (the note says why) */
    function loadOver(up) {
        const box = $('#loading');
        waitHide();
        load.failed = !up;
        if (box) { box.hidden = true; }
        if (up && load.stage) { card.say(LOAD_WORDS.ready); }
        load.stage = '';
        if (up) { waitShow(); }
    }
    /** a lesson or a link that opens a challenge waits for the challenges, half a minute on a slow computer (simPanel.ts
     *  setCourse): the same place says so once a wait has lasted WAIT_MS. The start's own words go first, and these follow */
    const WAIT_MS = 400;
    const wait = { on: false, shown: false, timer: undefined };
    function courseWait(on) {
        clearTimeout(wait.timer);
        wait.on = on;
        if (on) { wait.timer = setTimeout(waitShow, WAIT_MS); } else { waitHide(); }
    }
    function waitShow() {
        const box = $('#loading');
        if (!wait.on || wait.shown || !box || load.stage || load.failed || !box.hidden) { return; }
        wait.shown = true;
        box.classList.add('wait');
        box.hidden = false;
        $('#loadText').textContent = `${LOAD_WORDS.levels}…`;
        $('#loadBar').removeAttribute('value');
        card.say(`${LOAD_WORDS.levels}.`);
    }
    function waitHide() {
        if (!wait.shown) { return; }
        wait.shown = false;
        $('#loading').classList.remove('wait');
        $('#loading').hidden = true;
    }
    /** a response's body as `how` gives it, its bytes counted in `got` as they come (a failed start's own, once another began) */
    async function counted(r, key, how, got) {
        const reader = r.body && r.body.getReader ? r.body.getReader() : null;
        if (!reader) { return r[how](); }
        const chunks = [];
        let n = 0;
        for (;;) {
            const { done, value } = await reader.read();
            if (done) { break; }
            chunks.push(value); n += value.length;
            got[key] = n;
            if (got === load.got) { loadShow('files'); }   // not a failed start's, still coming
        }
        const all = new Uint8Array(n);
        let at = 0;
        for (const c of chunks) { all.set(c, at); at += c.length; }
        return how === 'text' ? new TextDecoder().decode(all) : all.buffer;
    }
    /** a file the extension holds: its bytes, or nothing when its read failed there (then it is fetched here) */
    function heldPart(key) { return new Promise((r) => { load.waits.set(key, r); }); }
    function onPart(m) {
        const r = load.waits.get(m.key);
        if (r) { load.waits.delete(m.key); r(m.bytes instanceof Uint8Array || m.bytes instanceof ArrayBuffer ? new Uint8Array(m.bytes) : undefined); }
    }
    let loadingAssets;
    function loadAssets() {
        if (assets) { return Promise.resolve(assets); }
        if (!loadingAssets) { loadingAssets = fetchAssets().finally(() => { loadingAssets = undefined; }); }
        return loadingAssets;
    }
    async function fetchAssets() {
        const held = new Set(cfg.held || []), py = cfg.pyodideUrl, got = load.got;
        cfg.held = [];                                  // the extension gives them once
        const get = async (key, url, how) => {
            const b = held.has(key) ? await heldPart(key) : undefined;
            if (b) { got[key] = b.length; if (got === load.got) { loadShow('files'); } return how === 'text' ? new TextDecoder().decode(b) : b.slice().buffer; }
            const r = await fetch(url);
            if (!r.ok) { throw new Error(`${url.split('/').pop()}: ${r.status}`); }
            return counted(r, key, how, got);
        };
        loadShow('files');
        const all = Promise.all([
            get('worker', cfg.workerUrl, 'text'), get('evn', cfg.evnUrl, 'text'), get('boot', cfg.bootUrl, 'text'),
            get('asm', py + 'pyodide.asm.js', 'text'), get('wasm', py + 'pyodide.asm.wasm', 'arrayBuffer'),
            get('stdlib', py + 'python_stdlib.zip', 'arrayBuffer'), get('lock', py + 'pyodide-lock.json', 'text'),
        ]);
        if (held.size) { vscode.postMessage({ type: 'parts' }); }
        const [w, evn, boot, asm, wasm, stdlib, lock] = await all;
        assets = { worker: URL.createObjectURL(new Blob([w], { type: 'text/javascript' })), evn, boot, pyodide: { asm, wasm, stdlib, lock } };
        return assets;
    }
    /** the challenge levels, loaded after the board started (simPanel.ts sendLevels): the Course list's challenges and their
     *  boxes; an own floor opened meanwhile keeps its entry */
    function takeLevels(m) {
        const own = chCfg.levels.filter((l) => String(l.id).startsWith('own-'));
        chCfg.levels = [...((m.challenge && m.challenge.levels) || []), ...own];
        cfg.courses = m.courses || cfg.courses;
        cfg.levelsLate = false;
        cfg.levelsFailed = m.failed === true;
        listWhenShut();
        challengeHeader();
        if (m.failed) { showNote('The challenges could not be loaded. Close the simulator and open it again to try once more.', true); }
    }

    /** the Course list filled again once it is not open: filled while a learner looks for a course in it, it would close.
     *  After LIST_WAITS looks (15 s) it is filled all the same: no browser's word on `:open` may keep the challenges out */
    const LIST_WAITS = 60;
    function listWhenShut(looks = 0) {
        let open = false;
        try { open = $('#course').matches(':open'); } catch { /* a browser that does not know `:open`: at once */ }
        if (open && looks < LIST_WAITS) { setTimeout(() => listWhenShut(looks + 1), 250); } else { courseOptions(); }
    }

    /* ---- the physics engine (J4; SIMULATOR_ENGINE_DESIGN.md §1.3 "Loading"): the Jolt build's two files, fetched lazily
     * when the first rigid course is picked (cfg.rigidCourses: the WRO Junior table) and posted with that course's `init`
     * / `course` only - an RCJ worker is never sent them. The worker hashes both against the pin and refuses a mismatch. */
    let joltBytes;
    /** LB-4b (§2.1 A-S4): the worker's robot on a body rig course (its geom's `bodyRig`: world.hw and the joint motors), null
     *  on any other course - the 2D view draws the rig from it and the snapshot's footprint, never from the configurator */
    let bodyRig = null;
    /** CFD §19.17.4 (OQ 1051 (a), lane eng-g91): the World's robot on a shaft-rig level's course (its geom's `ownRobot`: world.hw,
     *  the bench), null elsewhere; every reader that draws or names the World's robot reads rhw(), the configurator's panel its
     *  own `hw` (the learner's robot, back on another course) */
    let ownHw = null;
    const rhw = () => ownHw || hw;
    /** Junior's sides (JR_DESIGN.md JD-2, JR4): media/junior/wristband.js sides()'s data, or null: none (every robot outside
     *  Junior mode); set by the extension's `junior-sides` (setJuniorSides) */
    let jrSides = null;
    /** LB-4b (SIMULATOR_LB4B_DS3B_DESIGN.md §2.2 "Jolt reaches a rig course"): a body rig course (cfg.bodyRigCourses, the
     *  levels whose robot is a body rig: simPanel.ts) by its id, any version or field key (course.ts bodyRigCourse) */
    const rigCourse = (id) => typeof id === 'string' && (cfg.bodyRigCourses || []).includes(id.replace(/(@v\d+)?(#.*)?$/, ''));
    /** CFD §19.17.4 (OQ 1051 (a)): a shaft-rig level's course (cfg.ownRobotCourses: its robot the course's own, the bench) by
     *  its id, any version or field key - the restart state carries none across a pick into or out of one, as a body rig's */
    const ownRobotCourse = (id) => typeof id === 'string' && (cfg.ownRobotCourses || []).includes(id.replace(/(@v\d+)?(#.*)?$/, ''));
    const needsEngine = (id) => (cfg.rigidCourses || []).includes(id) || rigCourse(id);
    function loadJoltBytes() {
        if (!joltBytes) {
            const get = (url, how) => fetch(url).then((r) => { if (!r.ok) { throw new Error(`${url.split('/').pop()}: ${r.status}`); } return r[how](); });
            // with the engine's code (M2P-95, engineGlue.ts: dist/sim/enginechunk.js), which the worker imports before the engine
            joltBytes = Promise.all([get(cfg.joltUrl + 'jolt.glue.js', 'text'), get(cfg.joltUrl + 'jolt.wasm', 'arrayBuffer'), get(cfg.engineChunkUrl, 'text')]).then(([glue, wasm, chunk]) => ({ glue, wasm, chunk }));
            joltBytes.catch(() => { joltBytes = undefined; });
        }
        return joltBytes;
    }
    /** a copy of the bytes for one message (a worker restarted later needs them again) */
    const joltFor = (j) => ({ jolt: { glue: j.glue, wasm: j.wasm.slice(0), chunk: j.chunk } });

    /* ---- a WRO course's package (D230, owner 2026-11-05 "Load on first use"): its files (cfg.wroPackages: game.json,
     * the mat, the models...) fetched from cfg.wroUrl the first time the course is picked, kept, and posted with that
     * course's `init` / `course` only - no worker is sent a course's files before the course is picked. The worker
     * sha256-checks each file against its pin (wroStore.ts) and refuses a mismatch by name. Each URL carries the file's
     * pin (cfg.wroPins: ?<sha256 16>), so no cache serves another release's copy (review lazy r1 A S1); a text the
     * worker refused is dropped (wroRefused), so the next pick fetches it again. */
    const wroTexts = new Map();
    function wroFor(id) {
        const rels = (cfg.wroPackages || {})[id];
        if (!rels) { return Promise.resolve({}); }
        const get = (rel) => {
            if (!wroTexts.has(rel)) {
                const pin = String((cfg.wroPins || {})[rel] || '').slice(0, 16);
                const p = fetch(cfg.wroUrl + rel + (pin ? `?${pin}` : '')).then((r) => { if (!r.ok) { throw new Error(`${rel}: ${r.status}`); } return r.text(); });
                p.catch(() => { wroTexts.delete(rel); });
                wroTexts.set(rel, p);
            }
            return wroTexts.get(rel);
        };
        return Promise.all(rels.map(get)).then((texts) => ({ wroPkg: { files: Object.fromEntries(rels.map((r, i) => [r, texts[i]])) } }));
    }
    /** a worker's error naming a package file it refused (wroStore.ts WroPackageError): that text is not kept */
    function wroRefused(message) {
        const m = /package file (\S+): /.exec(String(message || ''));
        if (m) { wroTexts.delete(m[1]); }
    }

    /* ---- a challenge level's file (w10-slim, DESIGN_r1.md "The workers"; src/sim/course/courseStore.ts): no worker bundle
     * holds a level; the page fetches the files a course or a job names from cfg.courseUrl (build.js's copy, dist/sim/courses)
     * the first time they are needed, keeps them, and posts them with that course's `init` / `course`, a run's `run` and a
     * frame folder's ask. The worker sha256-checks each against its bundled index pin and refuses a mismatch by name
     * (CourseFileError); each URL carries the pin (cfg.courseFiles: id@version -> [file, sha256 16]), so no cache serves
     * another release's copy; a text the worker refused is dropped (courseRefused), so the next ask fetches it again. */
    const courseTexts = new Map();
    /** offline432-1223p: a level file asked of the extension when the page's own fetch fails. The page has an origin of its own, past
     *  the service worker that holds the browser IDE's files while the network is gone; the extension reads through it. undefined: the
     *  extension has none, or said nothing for 5 s. The worker checks the pin of whatever comes */
    const courseAsks = new Map();
    function courseFromHost(rel) {
        const now = courseAsks.get(rel);
        if (now) { return now.text; }                   // asked for already: one answer serves both
        const ask = {};
        ask.text = new Promise((ok) => {
            ask.done = (text) => { clearTimeout(timer); courseAsks.delete(rel); ok(typeof text === 'string' ? text : undefined); };
            const timer = setTimeout(ask.done, 5000);
        });
        courseAsks.set(rel, ask);
        vscode.postMessage({ type: 'course-text', rel });
        return ask.text;
    }
    /** the level keys (id@version) a course id names: its own version (...@v<n>), else the current one (cfg.courseCurrent) */
    function courseKeys(id) {
        const m = /^challenge:([^@#]+)(?:@v(\d+))?(?:#.*)?$/.exec(String(id || ''));
        if (!m) { return []; }
        return [m[2] !== undefined ? `${m[1]}@${m[2]}` : `${m[1]}@${(cfg.courseCurrent || {})[m[1]]}`];
    }
    /** a job's level keys: a challenge run's version and its level's current one (challengeRun.ts checkJob reads both: review
     *  d1 B1); a check's cases' challenge courses (review r1 B5b) */
    function jobCourseKeys(job) {
        if (!job) { return []; }
        if (typeof job.level === 'string') { return [`${job.level}@${job.version}`, `${job.level}@${(cfg.courseCurrent || {})[job.level]}`]; }
        return Array.isArray(job.cases) ? job.cases.flatMap((c) => courseKeys(c && c.world && c.world.course)) : [];
    }
    /** the files of `keys` ({ coursePkg: { files } }, or {} when none is a level this build has: the worker then says
     *  "unknown challenge" as before) */
    function courseFiles(keys) {
        const files = cfg.courseFiles || {};
        const rels = [...new Set(keys.filter((k) => files[k]).map((k) => files[k][0]))];
        if (!rels.length) { return Promise.resolve({}); }
        const pin = Object.fromEntries(Object.values(files));
        const get = (rel) => {
            if (!courseTexts.has(rel)) {
                const p = fetch(cfg.courseUrl + rel + (pin[rel] ? `?${pin[rel]}` : '')).then((r) => { if (!r.ok) { throw new Error(`${rel}: ${r.status}`); } return r.text(); })
                    .catch((e) => courseFromHost(rel).then((text) => { if (text === undefined) { throw e; } return text; }));
                p.catch(() => { courseTexts.delete(rel); });
                courseTexts.set(rel, p);
            }
            return courseTexts.get(rel);
        };
        return Promise.all(rels.map(get)).then((texts) => ({ coursePkg: { files: Object.fromEntries(rels.map((r, i) => [r, texts[i]])) } }));
    }
    /* ---- CO-E OE-2 (OWN_COURSES.md §4.4-§4.5): an own floor opened from its file. The host posts the file's text with the
     * `course` message (own) and the level's entry in challengeCfg's shape (ownLevel); the text is kept here, keyed by the
     * floor's id, and goes as `own` with that course's `init` and `course` (courseFor), so a worker restart() still has the
     * floor; the entry joins chCfg.levels while the floor is open, so its box shows Run challenge and Save. Another course
     * drops both. */
    const ownTexts = new Map();
    const ownIdOfCourse = (id) => { const m = /^challenge:(own-[0-9a-f]{16})(?:[@#].*)?$/.exec(String(id || '')); return m ? m[1] : null; };
    /** a Rescue Maze course (cfg.maze: { url, levels: { <level id>: its file } }; none in the product yet): its level's file with
     *  every message, and dist/sim/rcjmaze.js, fetched at its first use */
    let mazeCode;
    const isMaze = (id) => /^rcj-maze:/.test(String(id || ''));
    const mazeLevelOf = (id) => String(id || '').slice(9).split('#')[0];
    function mazeFor(id) {
        const M = cfg.maze, level = M && M.levels[mazeLevelOf(id)];
        if (!level) { return Promise.reject(new Error(`${id}: not here`)); }
        mazeCode = mazeCode || fetch(M.url).then((r) => { if (!r.ok) { throw new Error(`rcjmaze.js: ${r.status}`); } return r.text(); });
        mazeCode.catch(() => { mazeCode = undefined; });
        return mazeCode.then((code) => ({ maze: { code, level } }));
    }
    const courseFor = (id) => { const o = ownIdOfCourse(id); return o && ownTexts.has(o) ? Promise.resolve({ own: ownTexts.get(o) }) : isMaze(id) ? mazeFor(id) : courseFiles(courseKeys(id)); };
    /** an own floor opened by the host (its text and challenge entry), or every own floor dropped (another course) */
    function ownFloor(m) {
        const keep = m && typeof m.own === 'string' && m.ownLevel && ownIdOfCourse(m.course) === m.ownLevel.id ? m.ownLevel : null;
        for (let i = chCfg.levels.length - 1; i >= 0; i--) { if (String(chCfg.levels[i].id).startsWith('own-')) { chCfg.levels.splice(i, 1); } }
        ownTexts.clear();
        if (keep) { ownTexts.set(keep.id, m.own); chCfg.levels.push(keep); }
    }
    /** the open own floor as the host's `course` message gave it (ownFloor takes it back), or null */
    function ownOpenNow() {
        const [e] = ownTexts;
        return e ? { course: `challenge:${e[0]}`, own: e[1], ownLevel: chCfg.levels.find((l) => l.id === e[0]) } : null;
    }
    /** a worker's error naming a level file it refused (courseStore.ts CourseFileError: "assets/courses/<file>: ..."): that
     *  text is not kept */
    function courseRefused(message) {
        const m = /assets\/courses\/(\S+?): /.exec(String(message || ''));
        if (isMaze(courseId) && !(geom && isMaze(geom.id))) { mazeCode = undefined; }   // no maze has opened: perhaps a wrong text, so the next pick fetches it again
        if (m) { courseTexts.delete(m[1]); }
    }

    /** four driven wheels do not run on the physics engine's courses, the WRO tables (engine/fourWheels.ts fourRefusal: World
     *  throws, and a worker started on such a pair never answers). The pair is refused here before the host keeps it: at
     *  Apply, at a pick, when a robot comes from the host, and at a start on a stored pair. '' = fine */
    const fourOut = (h, id) => (h && h.driveBase && h.driveBase.four && (cfg.rigidCourses || []).includes(id)
        ? 'Four driven wheels do not run on the WRO tables yet. Choose two wheels in Configure robot, or another course.' : '');

    function start(state) {
        if (fourOut(hw, courseId)) {
            showNote(fourOut(hw, courseId), true);
            courseId = 'empty';
            courseOptions();
            vscode.postMessage({ type: 'course', course: courseId });
        }
        ready = false;
        btimeGate();
        if (startFailed) { loadAgain(); }
        startFailed = false;
        // the course this start is for, read once (review lazy r1 A B2): a course picked while its files load goes as a
        // `course` message after this init, never as this init's id with another course's files
        const id = courseId, pick = picks;
        starting = (async () => {
            const a = await loadAssets();
            const jolt = needsEngine(id) ? joltFor(await loadJoltBytes()) : {};
            const wro = await wroFor(id);
            const crs = await courseFor(id);
            const shared = typeof SharedArrayBuffer !== 'undefined' && self.crossOriginIsolated;
            ctl = shared ? new Int32Array(new SharedArrayBuffer(88)) : undefined;
            if (ctl) { new Float64Array(ctl.buffer, 16, 1)[0] = speed; }
            worker = new Worker(a.worker, { type: 'module', name: 'EVN simulator' });
            const me = worker;
            // T1 (w9-cc-b design): this worker's token, given in its init and held here only; a message it stamps with it
            // is the worker's own, one a program posts itself (`js.postMessage`) has none (SEALED_TYPES)
            const tk = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
            worker.onmessage = (ev) => onWorker(ev.data, me, typeof tk === 'string' && !!ev.data && ev.data.tk === tk);
            worker.onerror = (ev) => { showNote(`The simulator stopped: ${ev.message || 'an error in the worker'}`, true); setStatus('err', 'stopped'); if (me === worker) { workerStopped(ev.message || 'an error in the worker'); } };
            const p = a.pyodide;
            // ...wroFields: a loaded WRO mat's raster (a copy), so a restarted worker has the mat too (§3.2)
            // a restart state with a field (a WRO table): the referee settings too, applied before the restore, so the
            // settings sent at `ready` lay nothing again (W3b, §6); without one (RCJ) the init is as before
            worker.postMessage({ type: 'init', pyodide: { asm: p.asm, wasm: p.wasm.slice(0), stdlib: p.stdlib.slice(0), lock: p.lock }, evn: a.evn, boot: a.boot,
                token: tk, version: cfg.version, hw, course: id, pick, map: mapOf(id), ...(typeof roundFor === 'function' ? roundFor(id) : {}), ctl: ctl ? ctl.buffer : undefined, state, files, written, speed, ...(btime ? { btime } : {}), camRun, ...handInit(), ...wroFields().fields, ...(state && (state.field || state.maze) ? { referee: refSet } : {}), ...jolt, ...wro, ...crs, epoch: robotEpoch + 1 });
            if (load.stage) { loadShow('python'); }
            while (outbox.length) { worker.postMessage(outbox.shift()); }
        })().catch((e) => { startFailed = !worker; loadOver(false); showNote(`The simulator could not start: ${e && e.message || e}`, true); setStatus('err', 'not started'); });
    }

    /** what comes for the board while its worker is (re)starting waits here, in order: the worker queues it behind
     *  its own start (the coast after a stopped run, the next Run) */
    const outbox = [];
    /** the worker each `ready` sent to the extension came from, oldest first: the host answers each with one `link-epoch`,
     *  in order (simPanel.ts linkWorkerReady), which goes to that worker only if it is still the page's (review link r1
     *  N1); nothing new crosses to the host, so the page's posts are as they were */
    const epochFor = [];
    /** how many epochFor entries were ever pushed and shifted (RC-2's drain after a route goes back: chLink) */
    let epochPushed = 0, epochShifted = 0;
    /** while a rigid course's engine files are on their way, its `course` (a slot filled when they come) and everything
     *  after it wait here, in order */
    const held = [];
    function post0(m, transfer) { if (worker) { worker.postMessage(m, transfer || []); } else { outbox.push(m); } }
    function toWorker(m, transfer) { if (globalThis.evnJuniorStep && globalThis.evnJuniorStep.toWorker(m, transfer, juniorApi)) { return; } if (held.length) { held.push({ m, transfer, ready: true }); } else { post0(m, transfer); } }
    function flushHeld() { while (held.length && held[0].ready) { const e = held.shift(); post0(e.m, e.transfer); } }
    /** an exec's stamps as the extension set them (§2.6 B4: `setup` the console agent's names and `console` a command
     *  line's line, each the epoch simPanel last saw), forwarded whole at the relay and at restart()'s re-send. simfix's
     *  page-side run of the setup (setupSrc / own / onOwnRun) is withdrawn (§2.7 C3): every new worker posts `robot`
     *  (cause `start`) and the extension sends the setup for the new interpreter */
    function stamps(m) { return { ...(m.setup !== undefined ? { setup: m.setup } : {}), ...(m.console !== undefined ? { console: m.console } : {}), ...jrOf(m), ...linesOf(m) }; }
    /** #436 (lane run436-1218p): a Run that shows its running line (simPanel.ts ExecOpts.line), carried with the stamps and
     *  re-sent by restart() as it came; the worker then posts `line` frames, relayed to the extension as `run-line` */
    function linesOf(m) { return { ...(m.lines === true ? { lines: true } : {}), ...(m.run && plot.names ? { names: true } : {}) }; }
    /** the page's prefers-reduced-motion (the extension slows the running line to it: runLineCore.ts) */
    const motionQuery = (() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)'); } catch (e) { return null; } })();
    function reduceMotion() { return !!(motionQuery && motionQuery.matches); }
    if (motionQuery && typeof motionQuery.addEventListener === 'function') { motionQuery.addEventListener('change', () => vscode.postMessage({ type: 'motion', reduce: reduceMotion() })); }
    /** a Junior Run's trace table (JR_DESIGN.md JD-6, JR2a: simPanel.ts ExecOpts.jr; the worker reads m.jr), carried with the
     *  stamps: kept in `pending` and re-sent by restart() as they are */
    function jrOf(m) { return m.jr && typeof m.jr === 'object' ? { jr: m.jr, ...(m.film === true ? { film: true } : {}) } : {}; }

    /** T1: the board worker's messages the page takes only with the worker's token (`sealed`: posted by the worker itself, not
     *  by a program through `js.postMessage`): the CC-8 practice path's, which the page shows as the practice line (the card's
     *  line, the one region) or saves as the run's truth. A program that hooks the worker's realm can still choose what the
     *  worker itself posts unless the worker is locked down (T2, worker.ts). The rest are stamped but not checked (design T1) */
    const SEALED_TYPES = new Set(['practice', 'practice-on', 'truth', 'number']);
    function onWorker(m, from, sealed) {
        if (!m || (SEALED_TYPES.has(m.type) && !sealed)) { return; }
        // JR2b: the Junior page's trace and its film (media/junior/step.js): jr / jr-at / jr-end, and a film's messages
        if (globalThis.evnJuniorStep && globalThis.evnJuniorStep.worker(m, juniorApi)) { return; }
        if (m.type === 'led' && lit) { lit.board(!!m.on); }
        switch (m.type) {
            case 'ready':
                ready = true;
                btimeGate();
                live = !!m.live; jrStepLive = !!m.stepLive;
                link.invertedTx = [0, 0];   // a worker started (again): its tap's counts start at 0 (review link verify S-V3)
                loadOver(true);
                setStatus('', 'idle');
                if (m.snap) {
                    // a Run waiting on this start reads from what the board restored, which may be older than `snap` (restartFrame)
                    if ([...pending.values()].some((p) => p.run)) { plotZero(m.snap); } else { plotCarry(m.snap); }
                    onSnap(m.snap);
                }
                toWorker({ type: 'referee', op: 'settings', settings: refSet });
                trailResync();
                wsResync();
                handResync();
                // the worker that sent it (review sim-link2 r1 N1 (b): never undefined, which would let any link-epoch through);
                // the host answers this ready with one link-epoch (linkRoute.ts linkWorkerReady)
                epochFor.push(from || worker);
                epochPushed++;
                vscode.postMessage({ type: 'ready', shared: !!m.sab, live, reduceMotion: reduceMotion() });
                camHw();
                return;
            // §2.6 page item 1: the course's robot (its epoch, rig flag, motors and devices, the snapshot), to the
            // extension at once and whole (never throttled as `tele`)
            case 'robot': robotEpoch = m.epoch; vscode.postMessage(m); return;
            // Save truth… as the worker holds it (review distnext r1): an Apply that moves the start or a re-pick keeps the last
            // practice run's truth (its own level's: the `truth` reply carries it); a geom without the field (an older worker) hides it
            // (`floorWas`: a board started again, or the same course picked again, lays the floor it had: the plot's cursors stay)
            case 'geom': floorWas = JSON.stringify(geom); geomPick = typeof m.pick === 'number' ? m.pick : undefined; { const br = m.bodyRig || null, was = bodyRig; bodyRig = br; if ((was && was.hw) !== (br && br.hw) && JSON.stringify(was && was.hw) !== JSON.stringify(br && br.hw)) { wsRobotChanged(); } } { const nh = (m.ownRobot && m.ownRobot.hw) || null; if (nh !== ownHw) { ownHw = nh; plotHw(); wsRobotChanged(); if (v3) { v3.setHw(rhw(), body3()); } camHw(); } } courseNames = Array.isArray(m.names) ? m.names : null; namesUi(); $('#chTruth').hidden = !m.truth; geom = m.geom; trail.length = 0; believed.length = 0; belText(); kept.length = 0; keptText(); timeClear(); if (JSON.stringify(m.geom) !== floorWas) { plotFloorGone(); } handNewWorld(); toolsNewCourse(geom.id); if (!userView) { fit(); } rigOld = snap; rigBad = false; if (v3) { rig3d(); v3.setGeom(geom); } camGeom(); draw(); return;
            case 'wro-schematic': if (wros) { wros.schematic(m.mat, m.rgb, canvas2d); } return;
            case 'cam': onCam(m); return;
            // LINK (linkTap.ts -> simPanel.ts / linkServer.ts): a bridged header's bytes, the peer's bytes taken
            case 'link-tx': case 'link-ack': vscode.postMessage(m); return;
            // LIDAR-3 (lidarRig.ts -> simPanel.ts -> camServer.ts GET /lidar/<id>/scan.json): a lidar's packets, as they are
            case 'lidar': if (!LM.relayOff) { vscode.postMessage(m); } return;
            case 'link-note': link.invertedTx[m.port - 1] = m.invertedTx; linkStatus(); return;
            // (lane cc8, review r1 V1): an earlier run's line posted before this Run's start is not this Run's
            case 'no-wheel': wheelNote(m); return;
            case 'busy': running = m.id; boltSaid = false; tools.final = false;   // (review trb r3 N3: a console exec's last reading is not this Run's)
                if (pending.get(m.id)?.run) { practiceSaid = null; courseRun = {}; } if (pending.get(m.id)?.run) { errAt = undefined; } if (pending.get(m.id)?.behind) { plotRun(m.id); } setStatus('run', 'running a program'); numBegin(m.id); return;
            case 'out': if (plot.on) { plotOut(m.text); } vscode.postMessage({ type: 'out', id: m.id, text: m.text }); printOut(m.id, m.text); evOut(m.text); return;
            // #436: a `lines` Run's running line (0-based), to the extension (runLine.ts marks it in the editor)
            case 'line': plot.lnNow = m.ln; vscode.postMessage({ type: 'run-line', id: m.id, ln: m.ln }); return;
            // #436 finding 3: a Run's own numbers, ahead of their frame
            case 'names': plotNames(m.v); return;
            // #422 item 6: a number asked for has gone into the program, or not yet
            case 'number': onNumber(m); return;
            case 'interrupting': clearTimeout(stopWatch); return;
            case 'written':
                // a program's files: kept for a worker started again, and to the Board view (SimWorld.programFiles)
                for (const [n, b] of Object.entries(m.files || {})) { written[n] = b; }
                vscode.postMessage({ type: 'written', files: m.files || {} });
                return;
            case 'trail': onTrail(m); return;
            case 'believed': onBelieved(m); return;
            case 'workspace': onWorkspace(m.ws, m.seq); return;
            case 'handPath': onHandPath(m); return;   // TR-1s hand path (ARM_HAND_PATH D3)
            case 'done':
                // §2.6 page item 5: a line the worker answered `stale` (stamped with an older epoch: no busy, not run) goes
                // to the extension marked, which posts it again behind the new setup; nothing here changes but `pending`
                if (m.stale) { pending.delete(m.id); if (!pending.size) { setStatus('', 'idle'); } vscode.postMessage({ type: 'done', id: m.id, err: m.err || '', stale: true }); return; }
                EV.done = m;   // how it ended, for its run events (eventsEnd)
                TT.ending = running === m.id;   // #420: the done's snapshot is the program's end, still the run's (timeSnap)
                if (running === m.id) { running = undefined; clearTimeout(stopWatch); }
                // a reset's answer (id 0; LC-31 N3): the oldest sent
                if (m.id === 0 && !pending.has(0)) { resets.shift(); }
                if (pending.get(m.id)?.run) { errMark(m); }
                if (pending.get(m.id)?.run) { trailRunEnd(m.id); }
                { const wasRun = !!pending.get(m.id)?.run;
                    pending.delete(m.id);
                    if (!pending.size) { setStatus('', 'idle'); }
                    if (m.snap) { onSnap(m.snap); }
                    if (wasRun) { courseRun = undefined; }
                    if (wasRun) { plotEnd(); } }   // #436 finding 4: the plot stops with the program
                vscode.postMessage({ type: 'done', id: m.id, err: m.err || '', ...(m.vals ? { vals: m.vals } : {}) });
                eachDone(m.id, m.err);
                // #420: a stand open at the program's end closes there, and the time line says the run
                if (TT.ending) { TT.ending = false; timeEnd(TT.runOf === m.id); }
                return;
            case 'snap': onSnap(m.snap); return;
            case 'led': led = !!m.on; juniorRobot(); draw(); return;
            // CC-8: a practice Run's line (card.js practice: the one region, the card's line when it is open; a note when it
            // is not), and Save truth… offered once a practice run has a truth log; the log itself, asked for by Save truth…
            case 'practice': practiceLost = null; practiceSaid = m.line; practiceNote(m.line); $('#chTruth').hidden = !m.truth; return;
            // a practice run is on (lane cc8, LC-13): the line a worker restart says for it (restart(): it ends with the worker)
            case 'practice-on': practiceLost = typeof m.lost === 'string' ? m.lost : null; practiceSaid = null; return;
            // CC-9's frame-jobs / report-score replies come from the frame folder's own worker now, never this one (CC-10, design
            // D6: frameFolderAsk): a reply a program posts here is dropped
            case 'truth':
                if (truthAsk === null || m.id !== truthAsk) { return; }
                truthAsk = null;
                if (typeof m.csv === 'string') { vscode.postMessage({ type: 'truth-save', text: m.csv }); } else { showNote('No practice run\'s truth to save: Back to start, then Run.'); }
                return;
            // the referee's 4.2.8 restart at a lack of progress: the extension restarts the board, main.py with it
            case 'referee-restart': vscode.postMessage({ type: 'referee-restart' }); return;
            // a Run on a map whose start cannot keep this robot's front behind the start tile's joint (rules 5.4.1)
            case 'start-warning': showNote(`Start: ${m.text}`); return;
            case 'error':
                wroRefused(m.message);
                courseRefused(m.message);
                if (bodyRig && snap === rigOld) { rigBad = true; rigLine(); }
                showNote(`Simulator: ${m.message}`, true);
                vscode.postMessage({ type: 'error', id: m.id, message: m.message });
                return;
        }
    }

    /** Ctrl-C: through shared memory, else as a message the running program takes in at its next turn (live), else -
     *  or when it takes no turn within STOP_WAIT_MS - end the worker (the program with it) and start again from here */
    function interrupt() {
        // JR2b: while a Junior film is out its Stop is a restart from the frame shown (media/junior/step.js)
        if (globalThis.evnJuniorStep && globalThis.evnJuniorStep.interrupt(juniorApi)) { return; }
        // on a course with game blocks the panel's Stop is the team's STOP (WRO 10.7.5): the referee told first, so the
        // run ends with Stop's reason once the robot stands still (W3a review r1 S2); a Rescue Maze game too (mazeLive.ts), and
        // only while its Run goes on here: where the program holds the worker, this message comes after the program's end
        if (gameCourse()) { toWorker({ type: 'referee', op: 'end', by: 'stop' }); }
        if (isMaze(courseId) && pending.get(running)?.run) { toWorker({ type: 'referee', by: 'stop', op: 'end' }); }
        if (running === undefined) { toWorker({ type: 'coast' }); return; }
        if (ctl) {
            // [0]: the runtime's flag (a wait() wakes on it), set first; [1]: Python's interrupt buffer (2 = SIGINT),
            // which stops pure Python too, a loop that never calls the board. One press is one KeyboardInterrupt:
            // whichever takes it clears [0]
            Atomics.store(ctl, 0, 1); Atomics.store(ctl, 1, 2); Atomics.notify(ctl, 0);
            return;
        }
        if (live) {
            const id = running;
            toWorker({ type: 'interrupt' });
            // the worker answers `interrupting` once it has the press; a program that never hands it a turn (pure
            // Python) is ended with the worker
            clearTimeout(stopWatch);
            stopWatch = setTimeout(() => { if (running === id) { restart(); } }, STOP_WAIT_MS);
            return;
        }
        restart();
    }

    /** the board worker reported an uncaught error (its onerror; simstall review r1 N1) while a program runs: that run ends
     *  here - its caller answered once with the error, `running` cleared so onFrame's live gate lets the simulator go idle
     *  instead of repainting every display frame - and the worker, in a state no one knows (an uncaught error does not stop
     *  a worker: the program may still be driving), is ended and a new one started from the last snapshot (restart(): the
     *  execs queued behind it go to the new one; review sim-panel r1 S1, N4). With no program running the worker goes on as
     *  before: no restart, so a worker failing with nothing to run is never restarted in a loop */
    function workerStopped(why) {
        const id = running;
        if (id === undefined) { return; }
        running = undefined;
        clearTimeout(stopWatch);
        if (pending.get(id)?.run) { EV.done = { id, err: 'the simulator stopped' }; trailRunEnd(id); plotEnd(); }
        pending.delete(id);
        eachDone(id, 'the simulator stopped');
        vscode.postMessage({ type: 'done', id, err: `Traceback (most recent call last):\nRuntimeError: the simulator stopped: ${why}\n` });
        restart();
    }

    /** the last resort: end the worker and the program with it, and start a new one from the last snapshot (`opts.newBtime`:
     *  the Board time box changed, so no WRO referee state is carried: restartState) */
    function restart(opts) {
        const id = running;
        running = undefined;
        courseRun = undefined;      // no Run now: a robot moved by hand is no best
        numEnd();
        if (pending.get(id)?.run) { EV.done = { id, err: 'KeyboardInterrupt' }; const why = eventsEnd(id); if (why) { say(why); } plotEnd(); }
        pending.delete(id);
        try { worker.terminate(); } catch { /* gone */ }
        worker = undefined;
        // workerStopped's restart: its run already answered
        if (id !== undefined) { eachDone(id, 'KeyboardInterrupt'); vscode.postMessage({ type: 'done', id, err: 'Traceback (most recent call last):\n  File "<stdin>", in <module>\nKeyboardInterrupt: \n' }); }
        // a practice run on: no score, said as the worker says a run given up (card.js practice: the one region); the new
        // worker has no truth log to save
        if (practiceLost) { const line = practiceLost; practiceLost = null; practiceNote(line); }
        $('#chTruth').hidden = true;
        // T1 (review r2 S1): an ask the ended worker never answered is no ask of the new one's
        truthAsk = null;
        led = false;
        if (lit) { lit.offer(undefined, false); }
        setStatus('', 'restarting');
        restarted = true;
        // what was queued behind it went down with the worker: the new one runs it. An exec still in `held` (behind a
        // course whose files are on their way) never reached the dead worker: flushHeld sends it, after its course - here
        // it would go twice, a held Run run twice (lb4b3 round 1 B N-1; lane simfix)
        const inHeld = new Set(held.filter((e) => e.m && e.m.type === 'exec').map((e) => e.m.id));
        // each with its stamps (§2.6 B4): the old worker's setup is dropped by the new one (an older epoch), its lines
        // answered `stale`; the new worker's `robot` (cause `start`) has the extension send the setup again. The resets
        // not answered with them, in the order the extension sent them all (LC-31 N3); one still in `held` goes from there
        const o0 = outbox.length;
        for (const [pid, p] of pending) { if (!inHeld.has(pid)) { outbox.push({ type: 'exec', id: pid, source: p.source, ...(p.run ? { run: p.run } : {}), ...stamps(p) }); } }
        const again = outbox.splice(o0).map((m) => ({ seq: pending.get(m.id).seq, m }));
        const heldMsgs = new Set(held.map((e) => e.m));
        for (const r of resets) { if (!heldMsgs.has(r.m)) { again.push(r); } }
        again.sort((a, b) => a.seq - b.seq);
        for (const e of again) { outbox.push(e.m); }
        start(posted ? restartState(posted, opts) : undefined);
    }

    /** the frame a restart starts from (SIMULATOR_ENGINE_DESIGN.md §1.7 2's cost rule; J3c-2): the last one posted, or -
     *  when it has no state bytes and an earlier one of this course had (a rigid course's bytes ride every bytesEvery(n)-th frame, runtime.ts) - that
     *  earlier one, whole (its pose, angles and field with its bytes: at most bytesEvery(n) - 1 frames older - three, ~0.1 s,
     *  up to 40 objects; eleven, ~0.37 s, on Senior's 75 bodies) */
    function restartFrame(last, withBytes) {
        if (!last || (last.hazards && last.hazards.engine) || !withBytes) { return last; }
        return withBytes;
    }

    /** a restarted worker's state from the last snapshot the worker posted (`last`): the pose, the motors' angles, the UARTs; on a
     *  course with game blocks (W3b, design §6 the restart path) also the servos' shafts, the field - the seed it was laid
     *  from (the geometry's, posted before any snap that shows a field laid from another seed) and every game block's pose,
     *  support and hold - and the WRO referee's state. A state "carries a field" only there: RCJ's is as before.
     *  On a rigid course the pose, the angles and the field come from restartFrame's frame (the one with the state bytes,
     *  whole: J3c-2), the UARTs always from `last` - the ports' state is no engine state, and bytes an SBC sent in the
     *  frames since the bytes' would be lost (J3c-2 fix: the uart group's READY-survives-a-restart row) */
    function restartState(last, opts) {
        // LB-4b (§2.2, R3-S2; OQ 369): a pick the stopped worker never took, into or out of a body rig course, carries no
        // state at all - no pose, angles, UARTs, clock or ticks of the old course: the new worker lays the new course afresh
        // (`rig` reads the page's rigCourse; ds1's row evaluates this function on its own, where there is none: no rig course)
        // (CFD §19.17.4: a shaft-rig level's course too - its own robot, the bench: cfg.ownRobotCourses, simPanel.ts)
        const rig = (id) => (typeof rigCourse === 'function' && rigCourse(id)) || (typeof ownRobotCourse === 'function' && ownRobotCourse(id));
        // M2O-02: the course the panel has now is the worker's only when it took the panel's last pick (the numbers equal):
        // a pick it never took - another id, or the same id again (entered afresh, §2.2) - carries none of the old course's
        // clock, dist or field (`picks` absent where a row evaluates this function on its own: the id alone, as before)
        const taken = !!geom && geom.id === courseId && (typeof picks !== 'number' || geomPick === undefined || geomPick === picks);
        if (geom && !taken && (rig(geom.id) || rig(courseId))) { return undefined; }
        const p = restartFrame(last, postedBytes);
        const s = { pose: p.pose, angles: p.motors.map((x) => x.angle), uart: last.uart };
        // the events' clock of a dist in force (World.snapshot's `dist`), only for the course the panel has now (a pick the
        // stopped worker never took starts its course's clock at 0); from `last`, never an older frame
        // (with the pushes it dropped while held: they stay never acted, W1 SF2)
        if (last.dist && taken) { s.dist = { ticks: last.dist.ticks, ...(Array.isArray(last.dist.dropped) ? { dropped: last.dist.dropped } : {}) }; }
        // LB-4b: on the panel's own body rig course the clock too (the worker restores it with `ticks` before its lay); lane
        // cc8 (LC-13, lb4b2 B-N5): on any course of the panel's with a dist in force, the clock with its ticks
        if (taken && (rig(courseId) || s.dist) && typeof last.t === 'number') { s.t = last.t; }
        // G2.3 (inc 2a): a light course's light clock (World.snapshot's `lightsT0`), only for the course the panel has now: the
        // worker's restoreLights() keeps the lights' phase (t - t0) across the restart
        if (taken && typeof last.lightsT0 === 'number' && typeof last.t === 'number') { s.lights = { t0: last.lightsT0, t: last.t }; }
        // sim-defects (s1130c): a crate a claw grips (World.snapshot's `grips`, only while one is held), only for the course
        // the panel has now: the servos and the grips, so the restarted worker's claw still holds it (World.restoreGrips)
        if (taken && Array.isArray(p.grips) && p.grips.length) { s.servos = (p.servos || []).map((v) => ({ port: v.port, angle: v.angle })); s.grips = p.grips; }
        // LIDAR-1 (LIDAR_SCAN.md §2.2 "A worker restart"): the servos too when the robot the panel runs has a panned distance
        // sensor, so the restarted worker's sensor looks where the horn was (World.restoreServos, before place()); LIDAR-4b
        // (§10.8, C-B3): also when a distance sensor rides a mechanism (`on`), so its turntable's servo is where it was and the
        // worker's restore() re-poses the carrier from it before place()
        if (taken && !s.servos && typeof rhw === 'function' && (rhw().distanceSensors || []).some((d) => d.pan || (d.on !== undefined && d.on !== null))) { s.servos = (p.servos || []).map((v) => ({ port: v.port, angle: v.angle })); }
        const games = p.hazards && p.hazards.games;
        // a Rescue Maze game's card (mazeLive.ts keep): Stop ended its program with the worker; not across a Board time change, as below
        if (taken && p.referee && p.referee.kind === 'maze' && p.referee.run !== 'ready' && !(opts && opts.newBtime)) { s.maze = p.referee; }
        // only for the course the panel has now (review r1 N2: a course switch the stopped worker never took gives a
        // state without a field: the new course starts as before); the seed the frame's own referee names first (N1: a
        // geometry of a new seed can come before its snap), else the geometry's
        if (games && games.length && taken) {
            const laid = p.referee && p.referee.kind === 'wro' && typeof p.referee.laidSeed === 'number' ? p.referee.laidSeed : undefined;
            s.servos = (p.servos || []).map((v) => ({ port: v.port, angle: v.angle }));
            s.field = { seed: laid !== undefined ? laid : typeof geom.seed === 'number' ? geom.seed : undefined, games };
            // a rigid course's engine bytes (§1.7 2; J3c-2): the new worker restores them when their header matches
            if (p.hazards.engine) { s.field.engine = p.hazards.engine; }
            // not across a Board time change (review btime switch_r1 B1): the score kept was made under the other setting, and
            // the card's note is the new worker's (the referee starts afresh; the field stays)
            if (p.referee && p.referee.kind === 'wro' && !(opts && opts.newBtime)) { s.referee = p.referee; }
        }
        return s;
    }

    /* ---- the extension ------------------------------------------------------------------------------ */
    window.addEventListener('message', (ev) => {
        const m = ev.data;
        // the Junior layout's messages (JR_DESIGN.md JD-1, JR2a): media/junior/page.js, through juniorApi; `junior-sides` is JR4's, below
        if (m && typeof m.type === 'string' && m.type.startsWith('junior-') && m.type !== 'junior-sides') { if (window.evnJuniorPage) { window.evnJuniorPage.message(m, juniorApi); } return; }
        // JR2b: while a Junior film is out the extension's messages for the worker wait for its end (media/junior/step.js)
        if (globalThis.evnJuniorStep && globalThis.evnJuniorStep.fromHost(m)) { return; }
        switch (m.type) {
            case 'exec':
                // #436 rec 9: one of the runs for a list of values has its value written in; one stopped on its way never starts
                if (eachTake(m) === false) { vscode.postMessage({ type: 'done', id: m.id, err: 'Traceback (most recent call last):\nKeyboardInterrupt: \n' }); return; }
                // a Run behind a course that has not landed, or behind another line, starts in the plot at its `busy`, when the
                // frames are the new course's, or its own
                // #436 finding 5 (lane sim15): Run from start puts the robot at the course's start first, on this message, so a Run
                // refused or never started moves nothing; its plot starts at the `busy`, from the frame after the move
                { const home = m.run === true && m.fromStart === true && !pending.size;
                    if (home) { place(undefined); } else if (m.fromStart) { showNote('Not put back at the start: another line was still running. This Run starts where the robot stands.'); } else if (m.run === true) { goesOn(); }
                    pending.set(m.id, { source: m.source, run: m.run, behind: !!m.run && (home || courseLanding() || [...pending.keys()].some((k) => k !== m.id)), seq: ++sendSeq, ...stamps(m) }); }
                if (m.run) { practiceSaid = null; ckCard.before(); printStart(m.logged === true); }
                if (m.run && !pending.get(m.id).behind) { plotRun(m.id); }
                setStatus('run', 'running a program');
                // the Run mark (§6: simPanel.ts marks the program's Run) goes to the worker as the extension gave it
                // and the stamps `setup` (the console agent's own exec, LB-4b §2.3 "One exec is not a program": the worker
                // runs it without programStart, so the Board view releases no held rig) and `console` (§2.6 B4)
                // a Junior Run (JR2a) carries its trace table with the stamps (jrOf)
                if (m.jr) { toWorker({ type: 'exec', id: m.id, source: m.source, ...(m.run ? { run: m.run } : {}), ...stamps(m) }); return; }
                if (m.setup !== undefined || m.console !== undefined) { toWorker({ type: 'exec', id: m.id, source: m.source, ...(m.run ? { run: m.run } : {}), ...stamps(m) }); return; }
                // #436: a Run that shows its running line carries the mark (its own line, so the plain one below stays as it was)
                // (and one whose own numbers the Plot takes: #436 finding 3)
                if (m.lines === true || (m.run && plot.names)) { toWorker({ type: 'exec', id: m.id, source: m.source, ...(m.run ? { run: m.run } : {}), ...linesOf(m) }); return; }
                toWorker({ type: 'exec', id: m.id, source: m.source, ...(m.run ? { run: m.run } : {}) });
                return;
            case 'reset': { const r = { type: 'reset', id: m.id }; resets.push({ seq: ++sendSeq, m: r }); toWorker(r); return; }
            case 'say-pose': sayPose(); return;
            case 'interrupt': eachHalt(); interrupt(); return;
            case 'press-run': $('#runBtn').click(); return;      // the Run key in the panel is a press of its button, refused as that is
            case 'run-asked': if (!m.ok) { eachStop(each && each.halt ? EACH_STOPPED : 'The program did not start, so the values left were not run.'); } return;
            case 'motor': toWorker(m); return;
            case 'coast': toWorker({ type: 'coast' }); return;
            case 'files':
                files = m.files || {};
                // `written` comes with the board's files when the panel opens again (ports.ts): this panel's first
                // worker takes them as its flash. A worker started again has them from here already, and the execs
                // queued for it may have written since: the extension's copy is not sent over them
                if (m.written && !restarted) { written = m.written; toWorker({ type: 'files', files, changed: [], written }); return; }
                for (const n of m.changed || []) { delete written[n]; }
                toWorker({ type: 'files', files, changed: m.changed || [] });
                return;
            case 'board-hw': onBoardHw(m); return;
            case 'hw': if (fourOut(m.hw, courseId)) { showNote(fourOut(m.hw, courseId), true); setCourse('empty', true); } if (JSON.stringify(m.hw) !== JSON.stringify(hw)) { casterWas = null; } hw = m.hw; plotHw(); boardHw = undefined; buildConfig(); clearErr(); cfgWarn(m.warnings); formUsed(); toWorker({ type: 'hardware', hw }); wsRobotChanged(); trail.length = 0; believed.length = 0; belText(); kept.length = 0; keptText(); timeClear(); handNewWorld(); if (v3) { v3.setHw(rhw(), body3()); } camHw(); return;
            // the list under Configure robot's form alone (simPanel.ts kitAgain): the form and the board stay as they are
            case 'hw-warn': cfgWarn(m.warnings); return;
            case 'cam-server': onCamServer(m); return;
            // LINK: a client's bytes for a bridged header; the bridge's ports and counts for the status line
            // RECORD RC-2: while a linked challenge run runs, its worker takes them (chLink), the board's worker otherwise
            // (on the run's own port, with no token: review rc2 r1 B1); after the route goes back, a stamped byte is dropped until
            // the board's worker has its new epoch (the run's epoch's bytes, sent before the host resynced: review rc2 r1 S1)
            case 'link-rx':
                // PAD-1 (docs/design/LINK_TAG_NAVIGATOR.md §3.2): a padded job's stamp, its answer mark and the host's arrival
                // wall ms go on to the challenge worker, each only when the host sent it (an unpadded link-rx as before)
                if (chal.link) { chal.link.port.postMessage(padRx({ type: 'link-rx', port: m.port, bytes: m.bytes, epoch: m.epoch }, m)); return; }
                if (m.epoch !== undefined && epochShifted < chal.drainUntil) { return; }
                toWorker({ type: 'link-rx', port: m.port, bytes: m.bytes, epoch: m.epoch }); return;
            // the host's epoch after a worker's ready (linkServer.ts resync; review link verify S-V1)
            // - to the worker whose ready it answers only (review link r1 N1: an older worker's, still on its way when
            // restart() started this one, would open this one's gate to an epoch the host writes off at its own ready)
            // (RC-2: a route change's, to the linked run's worker while it is the route's, else to the board's: chLink)
            case 'link-epoch': {
                // counted whenever an entry was there (review rc2 r2 S-n1: an entry may be undefined - a route back while the
                // board's worker restarts - and an uncounted one would hold the drain on for good)
                const had = epochFor.length > 0;
                const to = epochFor.shift();
                if (had) { epochShifted++; }
                if (to && chal.link && to === chal.link.w) { chal.link.port.postMessage({ type: 'link-epoch', epoch: m.epoch }); } else if (to === undefined || to === worker) { toWorker({ type: 'link-epoch', epoch: m.epoch }); }
                return;
            }
            case 'link-server': link.server = m; linkStatus(); return;
            case 'link-stats': link.stats = m.stats; linkStatus(); return;
            case 'hw-error': cfgNo(m.message); return;
            // #351 (review smallfix r1 B1): the form's setup code, as the host's hardware.ts setupCode() writes it; only the
            // answer to the latest ask is shown
            case 'setup-code': if (m.seq === setupSeq) { $('#setup').textContent = String(m.text || ''); } return;
            // #422.3: a track, raced from the builder or opened from its file, closes it, as Drive this map does; the last job's
            // par is no longer on offer (parGone), so Keep's focus goes to Run challenge, as the builder's does
            case 'course': parGone(); ownFloor(m); setCourse(m.course, false); if ((m.raced || m.opened) && document.body.classList.contains('builder')) { setPane(''); $('#chRun')?.focus(); } if (m.raced) { showNote('Your track is open. Open your program, then press Run challenge.'); } return;
            case 'part': onPart(m); return;
            case 'levels': takeLevels(m); return;
            case 'course-text': courseAsks.get(m.rel)?.done(m.text); return;
            case 'course-wait': courseWait(m.on === true); return;
            case 'challenge-job': void runJobLoop(m, challengePresenter(m)); return;
            // P0c-2r §5: a rounds level's loop (challengeHost.ts runRounds): its card, each round, a refused go, a round's
            // runs over, the level's end; a Try's end; each with the level's token (another's ignored)
            case 'challenge-level': chLevelOpen(m); return;
            case 'challenge-round': chRoundStart(m); return;
            case 'challenge-round-refused': chRoundRefused(m); return;
            case 'challenge-round-ran': chRoundRan(m); return;
            case 'challenge-level-end': chLevelEnd(m); return;
            case 'challenge-try-end': boardRoundSet(chRound && chLevelRun ? chLevelRun.level : null, chRound ? chRound.values : null, chRound ? chRound.r : undefined); return;
            // CC-9: the folder the learner picked and the seed the host drew for it (never written there); report.json's text
            // with the folder's level, seed, runs and robot, to the worker that scores it
            // the asks go to a worker of their own that runs no Python (CC-10, design D6; frameFolderAsk), never the board's
            case 'frame-folder-go': frameAsks.add(`f${m.id}`); void frameFolderAsk({ type: 'frame-jobs', id: m.id, level: (chLevel() || {}).id || null, hw, seed: m.seed }); frameTags.set(m.id, m.tag); return;
            case 'report-text': frameAsks.add(`r${m.id}`); void frameFolderAsk({ type: 'report-score', id: m.id, level: m.level, version: m.version, seed: m.seed, runs: m.runs, hw: m.hw, text: m.text }); return;
            // a host's refusal while a job runs (a comparison's pass holds the button: COURSE_FORMAT_DESIGN.md §16.4.4 2) frees nothing
            case 'challenge-cancelled': if (!chal.busy) { chBusy(false); } return;
            case 'challenge-summary': chSummary(m); ckInView('chCard'); return;
            // the host's challenge-best, one case for two lanes' parts (card.js best()): #431 fix 5 (next431), the shown level's kept
            // best (asked by challengeHeader; sent again after a pass); game432 (#432 rec 1), a kept run set's note on the card whose
            // job it names (card.jobId)
            case 'challenge-best': card.best(m); return;
            // OQ 1642 (b): the host's answer to a camera run's camCheck
            case 'challenge-cam-checked': { const k = `${m.id}/${m.run}`, r = camChecks.get(k); if (r) { camChecks.delete(k); r(m); } return; }
            // §16.4.7: the Run's comparison, shown on the card whose job it names (card.jobId), never matched with chal.id
            case 'challenge-compare': card.compare(m); return;
            // LMS_DESIGN §8 L3: the paid re-test's strip (card.js retestStrip); the host sends it only while features.retest is on
            case 'retest-ui': EVNCard.retestStrip(document, el, (x) => vscode.postMessage(x), m); return;
            // a lesson check (src/sim/checkHost.ts; CHK_DESIGN.md §6): the card's states, the job, the host's lines
            case 'check-open': ckCard.open(m); ckInView(); return;
            case 'check-job': void runJobLoop(m, checkPresenter(m)); return;
            case 'check-verdict': ckCard.verdict(m); ckInView(); return;
            case 'check-cannot': ckCard.cannot(m.line, m.id); ckInView(); return;
            case 'place': place(undefined); return;
            // Junior's sides (JR_DESIGN.md JD-2, JR4): the robot's right side red with the wristband's shape, its left blue,
            // in the 2D and 3D views; `shape` a wristband.js SHAPES id (none: its default), `shape: null` or `on: false` off.
            // The extension posts it when the Junior layout opens and closes (src/junior/juniorPage.ts, JR2a)
            case 'junior-sides': setJuniorSides(m); return;
            case 'configure': setPane('config'); return;
            case 'connected': setConn(m.text); return;
            case 'licence': setLicence(m); return;
            case 'maps': onMaps(m); return;
            case 'map-info': if (m.seq === mapSeq) { mapInfo = m; mapReport(); if (draft.customTiles) { palette(); } draw(); } return;
            case 'tile-info': teInfo(m); return;
            case 'map-error': $('#mapErr').textContent = m.message; return;
            case 'map-imported': loadDraft(m.map, true); return;
            case 'map-victims': draft.objects = m.objects; if (!draft.objects.length) { delete draft.objects; } selObj = undefined; edited(); return;
            // the WRO mat (§3.2): a file picked (or the stored one) to render and identify; a pick cancelled or failed
            case 'wro-mat-bytes': void wroLoad(m.bytes, !!m.stored, typeof m.sha256 === 'string' ? m.sha256 : undefined, m.mat); return;
            case 'wro-mat-error': if (m.message) { showNote(`WRO mat${wroOther(m.mat)}: ${m.message}`, true); } wroHeader(); return;
        }
    });

    /* ---- the challenges (docs/SIMULATOR.md "Challenges"; src/sim/challengeHost.ts, challengeWorker.ts) ------------------------- */
    // every run of a job runs in a worker of its own (the board's is untouched; review r3 B1), readied while the run before
    // it runs. A run's worker reports each simulated second it passes (a 'beat') and its result; a program in a loop that
    // never calls the board does not advance simulated time, so the worker is ended after CH_BUDGET_MS of wall time with no
    // beat (review r1 D2: a short fixed budget per run would cut off a slow computer's legitimate run; CH_RUN_MS is only a
    // last bound)
    const CH_BUDGET_MS = 60000;
    // no run gets more than this of the computer's time (a legitimate Level 3 run polling the board took 37 s here)
    const CH_RUN_MS = 5 * 60000;
    const CH_ABORT = new Error('the challenge was stopped');
    // the levels and the runs (simPanel.ts challengeCfg); a host without challenges (an older one, a test's cfg) has none
    const chCfg = cfg.challenge || { runs: 5, min: 1, max: 20, levels: [] };
    // busy from the job's arrival (its assets may still be loading) to its end: one job at a time, a challenge's or a check's
    // (review r1 D10; CHK_DESIGN.md §6); `presenter` the running job's (runJobLoop), `hang` a check case's stall (chRunOne)
    const chal = { busy: false, worker: undefined, next: undefined, cancel: undefined, timer: undefined, deadline: undefined, id: 0, presenter: undefined, hang: undefined, unit: 'run', starts: [], link: undefined, drainUntil: 0, rc: undefined, coursePkg: undefined, from: 0, cam: undefined };
    /* ---- CAM-1 (docs/design/CHALLENGE_CAMERA.md §2.1-§2.2): the cameras of a linked camera job (the host's challenge-job
     * `cam`, sent once its job override of the stream's cameras and bridge is in: simPanel.ts beginCamJob). From the job's
     * start to its end (`chal.cam`, the job span):
     *   - a job camera worker of its own (camWorker.ts, a second instance: the board's draws the panel's robot and course),
     *     given each run's scene (its `cam-scene`: run i's robot, body and drawn field) and the page's models; made at the
     *     job's start, ended at its end (its WebGL contexts count towards Chromium's 16 only then); one without WebGL ends the
     *     job before run 1, saying why (review r3 F S3);
     *   - each run's `go` carries camRun + 1 (ids handed out at go: a run message is posted while the run before still goes),
     *     and camRun rises with every `cam` `run` forwarded, so the ids rise strictly over the board's, the job's and the
     *     board's after it;
     *   - the run's `cam` messages (with its token) are relayed as the board's are: a capture to the job camera worker, a
     *     release and a run to the host; every `cam` message of the board's worker is dropped, and after the job those at or
     *     below the job's last id (camJobLast: one still in flight), so the host's id never steps back (review r2 verify V8);
     *   - at the job's end the board's worker gets `cam-seed {camRun}`: its next id is above every job id, its stream resumes
     *     at once;
     *   - `rendered`: the frames the job camera worker sent back, per (camera, run id), for the sealed `cam` counts (§2.5) */
    let camJobLast = 0;
    /** the job camera worker, started and probed: rejects, naming why, without WebGL */
    function camJobStart(a) {
        return (async () => {
            if (!a.camWorker) {
                const r = await fetch(cfg.camWorkerUrl);
                if (!r.ok) { throw new Error(`camworker.js: ${r.status}`); }
                a.camWorker = URL.createObjectURL(new Blob([await r.text()], { type: 'text/javascript' }));
            }
            const w = new Worker(a.camWorker, { name: 'EVN challenge cameras' });
            // `lastReply`: when the job camera worker last spoke (OQ 1642 (b): a run's frames have settled once it is quiet)
            const J = { worker: w, last: 0, rendered: new Map(), ready: undefined, lastReply: 0 };
            J.ready = new Promise((resolve) => {
                w.onmessage = (ev) => {
                    const d = ev.data || {};
                    if (d.op === 'ready') { resolve(d); return; }
                    if (chal.cam !== J) { return; }
                    J.lastReply = Date.now();
                    if (d.op === 'error') { showNote(`Challenge camera ${d.cam}: ${d.message}`, true); return; }
                    if (d.op !== 'frame') { return; }
                    const key = `${d.cam}/${d.run}`;
                    J.rendered.set(key, (J.rendered.get(key) || 0) + 1);
                    vscode.postMessage({ type: 'cam-frame', cam: d.cam, run: d.run, k: d.k, tExpUs: d.tExpUs, eLenUs: d.eLenUs, tAvailUs: d.tAvailUs, mime: d.mime, bytes: new Uint8Array(d.bytes) });
                };
                w.onerror = (ev) => resolve({ kind: null, reason: ev && ev.message || 'the camera worker did not start' });
            });
            w.postMessage({ op: 'init' });
            w.postMessage({ op: 'models', models: window.EVNModels || {} });
            const ok = await J.ready;
            if (!ok.kind) { w.terminate(); throw new Error(`this challenge's cameras need WebGL in a Web Worker, which this window does not have (${ok.reason || 'none here'})`); }
            return J;
        })();
    }
    /** a linked camera run's own camera messages (its token checked by chRunOne): relayed through the job's route */
    function onChCam(d) {
        const J = chal.cam;
        if (!J) { return; }
        if (d.type === 'cam-scene') {
            // run i's scene to the job camera worker before any capture of the run (the worker posts it before its first tick)
            J.worker.postMessage({ op: 'hw', hw: d.hw, body: d.body, seesaw: cfg.seesaw });
            J.worker.postMessage({ op: 'geom', geom: d.geom });
            return;
        }
        if (d.ev === 'capture') { const { token: _t, type: _y, ...f } = d; J.worker.postMessage({ ...f, op: 'frame' }); return; }
        if (d.ev === 'release') { vscode.postMessage({ type: 'cam-release', cam: d.cam, run: d.run, k: d.k }); return; }
        // `job`: the host takes only the job's runs while its override holds (camJob.ts CamJobGate; review cam1_r1 B1)
        if (d.ev === 'run' && Number.isInteger(d.run)) { camRun = Math.max(camRun, d.run); J.last = Math.max(J.last, d.run); vscode.postMessage({ type: 'cam-run', run: d.run, job: true }); }
    }
    /** the job's camera span ends (chEnd): its worker ended, the board's ids raised above the job's */
    function camJobEnd() {
        const J = chal.cam;
        if (!J) { return; }
        chal.cam = undefined;
        J.worker.terminate();
        camJobLast = Math.max(camJobLast, J.last);
        toWorker({ type: 'cam-seed', camRun });
    }
    /** RECORD RC-2 (docs/design/RECORD.md §9): LINK's bridge routed to a linked run's worker `w` (its `link-ready`, at its
     *  program's start), or back to the board's worker (`w` undefined: the run ended, failed or was stopped). Each change asks
     *  the host to resync (`link-route`: linkRoute.ts linkRouteChanged), whose link-epoch goes to the worker named here. The
     *  run's inbound messages go on `port` (a MessageChannel's, transferred with its run message: review rc2 r1 B1); a route
     *  back drains stamped bytes until its link-epoch is delivered (drainUntil: review rc2 r1 S1) */
    function chLink(w, port) {
        if (w ? chal.link && chal.link.w === w : !chal.link) { return; }
        if (!w && chal.link) { try { chal.link.port.close(); } catch { /* closed */ } }
        chal.link = w ? { w, port } : undefined;
        epochFor.push(w || worker);
        epochPushed++;
        if (!w) { chal.drainUntil = epochPushed; }
        vscode.postMessage({ type: 'link-route' });
    }
    // the card and the one live region are media/sim/card.js's (CHK_DESIGN.md §6, CHK5a)
    const card = new EVNCard.ChallengeCard({ doc: document, el, post: (m) => vscode.postMessage(m), raf: (cb) => requestAnimationFrame(cb),
        tryAt: (start, r) => {
            if (pending.size) { showNote('The robot can be moved when no program is running.'); return; }
            // P0c-2r §5.10: a rounds run's Try - the board on that run's round values, the robot at its start, then the host runs
            // that round's program (challenge-try; read-only beside the editor), the board back on the round shown after
            const rn = r && card.rounds && chSeen && Number.isInteger(r.run) ? Math.floor((r.run - 1) / chSeen.k) + 1 : undefined;
            const rv = rn !== undefined ? chSeen.rounds[rn] : undefined;
            if (rv) { boardRoundSet(chSeen.level, rv, rn); }
            place(start);
            if (rv) { vscode.postMessage({ type: 'challenge-try', level: chSeen.level, run: r.run }); }
        } });
    /** docked, the readouts scroll: the check's card (or a challenge's, `id`) to their top, its title and first lines in view. The
     *  card's own focus does it only while the page has the focus, and a check started from the editor leaves that there (lane
     *  first17, review r1); closed, the readouts go back to their first line */
    function ckInView(id = 'ckCard') {
        const hud = $('.hud'), c = $('#' + id);
        if (c && !c.hidden) { toField(); }
        if (hud && c && !c.hidden && document.body.classList.contains('docked')) { hud.scrollTop += c.getBoundingClientRect().top - hud.getBoundingClientRect().top - 4; }
    }
    // the check card (#ckCard, card.js CheckCard): it speaks through the challenge card's say(), the one region
    const ckCard = new EVNCard.CheckCard({ doc: document, el, post: (m) => vscode.postMessage(m), say: (line) => card.say(line), raf: (cb) => requestAnimationFrame(cb), reduced: reduceMotion });
    const chLevel = () => (courseId.startsWith('challenge:') ? chCfg.levels.find((l) => `challenge:${l.id}` === courseId) : undefined);
    /** a level's own words, what it asks and how it gives points (the box shows them in its title only: record421-1223p) */
    const chBrief = (id) => String((chCfg.levels.find((l) => l.id === id) || {}).brief || '');
    /** keys484: what the level asks, by a press: it was the box's mouse-over title alone, which no keyboard and no touch screen
     *  reaches. Open for the level it was opened on, until it is pressed again or another level is picked */
    let taskOf = null;
    function taskShow(on, l) {
        const b = $('#chTask'), t = $('#chTaskText');
        if (!b || !t) { return; }
        b.hidden = !(l && l.brief);
        taskOf = on ? l.id : null;
        t.textContent = on ? l.brief : '';
        t.hidden = !on;
        toggled(b, on, 'aria-expanded');
    }
    function taskPress() {
        const l = chLevel(), on = !!l && taskOf !== l.id;
        taskShow(on, l);
        if (on) { say(l.brief); }
    }
    function challengeHeader() {
        const l = chLevel();
        const box = $('#chBox');
        if (!box) { return; }
        box.hidden = !l;
        runUi();
        box.title = l ? l.brief : '';
        taskShow(!!l && !!l.brief && l.id === taskOf, l);
        // CFD §13.9 (#439): a kit level's kit at the top of Configure robot, and nothing there on any other level
        { const k = $('#cfgKit'); if (k) { k.hidden = !(l && l.kit); k.textContent = l && l.kit ? `This level's kit: ${l.kit}.` : ''; } }
        // CC-9: Frame folder and Score report on a level scored from a report (challengeHost.ts challengeCfg `report`)
        for (const id of ['#chFrames', '#chReport']) { const b = $(id); if (b) { b.hidden = !(l && l.report); } }
        // route A (CFD §23.11.2): a feed level's Frame folder… (its frames per fed object; no Score report: its Run reads decisions.json)
        { const b = $('#chFrames'); if (b && l && l.feed) { b.hidden = false; } }
        // P0c-2r §5.12: Try a round, on a rounds level's box beside Run challenge
        const tr = $('#chTryRound'); if (tr) { tr.hidden = !(l && l.rounds); }
        // CFD §13.7 (lane eng-g41cal): Calibrate, on a calibrate level's box beside Run challenge
        const cb = $('#chCalibrate'); if (cb) { cb.hidden = !(l && l.calibrate); }
        // #431 fix 5: the level's par now, its kept best asked of the host (answered `challenge-best`)
        if (card.goal(l) && l) { vscode.postMessage({ type: 'challenge-best', level: l.id }); }
        card.at(courseId, chLock || chal.busy);
        card.header(l);
    }
    function chRuns() {
        const n = Math.round(Number($('#chRuns').value));
        return Math.min(chCfg.max, Math.max(chCfg.min, Number.isFinite(n) ? n : chCfg.runs));
    }
    function chRunsChanged() { const n = chRuns(); $('#chRuns').value = String(n); vscode.postMessage({ type: 'challenge-runs', runs: n }); }
    let chFrom = null;      // the button that began the runs, while it is off
    function chBusy(on) {
        // P0c-2r §5: a rounds level holds Run challenge, Check, Try a round and the Course list from its card's opening to its
        // end, its failure or End - never freed between rounds (a job's end calls chBusy(false) through chEnd)
        const lock = on || !!chLevelRun;
        chLock = lock;
        // keys484: a disabled button drops the keyboard's place. The one pressed has it back when the runs end, unless the
        // learner has gone on to something else meanwhile: here, or in the editor beside this frame (review r1 B1)
        const at = document.activeElement;
        if (lock && at && /^(chRun|chTryRound|chCalibrate)$/.test(at.id)) { chFrom = at; }
        const b = $('#chRun'); if (b) { b.disabled = lock; b.textContent = on ? 'Running…' : 'Run challenge'; }
        const k = $('#ckRun'); if (k) { k.disabled = lock; }
        const t = $('#chTryRound'); if (t) { t.disabled = lock; }
        const cb = $('#chCalibrate'); if (cb) { cb.disabled = lock; }
        const c = $('#course'); if (c) { c.disabled = !!chLevelRun; }
        if (!lock && chFrom) { const f = chFrom, now = document.activeElement; chFrom = null; if (document.hasFocus() && (!now || now === document.body)) { f.focus({ preventScroll: true }); } }
        btimeGate();
    }
    /** CFD §13.7: the level's calibration run (the host's calibrateFromPanel: a new robot, unscored, never sealed; the next Run
     *  challenge meets that robot) */
    function chCalibrate() {
        const l = chLevel();
        if (!l || !l.calibrate || chal.busy || chLevelRun) { return; }
        chBusy(true);
        vscode.postMessage({ type: 'challenge-calibrate', level: l.id });
    }
    function chStart() {
        const l = chLevel();
        if (!l || chal.busy) { return; }
        chBusy(true);
        vscode.postMessage({ type: 'challenge-run', level: l.id, runs: chRuns() });
    }
    function chEnd() {
        if (chal.timer) { clearTimeout(chal.timer); chal.timer = undefined; }
        if (chal.deadline) { clearTimeout(chal.deadline); chal.deadline = undefined; }
        if (chal.worker) { chal.worker.terminate(); chal.worker = undefined; }
        if (chal.next) { chal.next.terminate(); chal.next = undefined; }
        chLink(undefined);
        // CAM-1: the job's camera span ends with it
        camJobEnd();
        // RC-2's link / record are the ended job's: a later chReady never inherits them (review rc2 r3b N1)
        chal.rc = undefined;
        chal.busy = false;
        btimeGate();
        chal.hang = undefined;
        chBusy(false);
        // walk20 C21: the course was changed while the job ran: its results go now
        card.at(courseId, false);
    }
    /** the job ends here, its worker terminated: `msg` says why (the presenter's words, and the host's waiter) */
    function chFail(msg) {
        const id = chal.id;
        const cancel = chal.cancel;
        const P = chal.presenter;
        chal.cancel = undefined;
        chEnd();
        cancel?.();
        P?.failed(id, msg, 'stopped');
    }
    function chArm(run) {
        if (chal.timer) { clearTimeout(chal.timer); }
        // a check's case that stalls is that case's FAIL (chal.hang: checkRun.ts hungFacts on the host), a challenge's run ends the job
        chal.timer = setTimeout(() => (chal.hang ? chal.hang() : chFail(`${chal.unit} ${run}'s simulated clock stood still for ${CH_BUDGET_MS / 1000} s of this computer's time: a loop that never waits (no wait(), no board call) stops it`)), CH_BUDGET_MS);
    }
    const chRow = (r, why, plot) => card.row(r, why, plot);
    /** A challenge's presenter for runJobLoop: its card (#chCard), its progress words (#chProg), its note's prefix and its
     *  messages (challenge-progress, -done, -error) */
    function challengePresenter(m) {
        const results = [], output = [];
        // RECORD RC-2: a linked run's sealed record entry and RTF; a replay's verdict (Verify)
        const records = [], rtf = [], replays = [];
        // PAD-1 (§3.4): a padded run's counts (the worker's done `pad`), with its camera run id for the host's join
        const pads = [];
        // CAM-1 (§2.5): a linked camera run's captures per camera and its run id (the worker's done), rendered added at the end
        const camRuns = [];
        // §16.4.7: a comparison's job (purpose 'compare') is shown on the card as it stands: no card.open, no rows - the
        // primary's rows and summary stay; its progress in #chProg in the role's words
        const vs = m.purpose === 'compare';
        // P0c-2r §5.6: a round's job runs only its range [from, to) (the host's challenge-job carries it); its card opened once
        // by the level (challenge-level), so a round adds its heading and its rows
        const rg = m.purpose === 'round' && Number.isInteger(m.from) && Number.isInteger(m.to) && m.to > m.from ? { from: m.from, to: m.to, r: m.from / Math.max(1, m.to - m.from) + 1 } : null;
        // TR-1s batch trails (BATCH_TRAILS D2 "Which runs carry one", D3): each run's true path (the worker's done `path`)
        const fan = fansOf(m), paths = [];
        return Object.assign({
            paths: fan.draw || fan.post,
            prefix: 'challenge',
            unit: 'run',
            busy: 'a challenge is already running in the Simulator panel',
            runs: m.job.runs,
            // the job's own version's limit (the host sends it: an older submission's level may differ from the list's)
            limit: () => { const lv = chCfg.levels.find((l) => l.id === m.job.level); return Number.isFinite(m.limit) ? m.limit : lv ? lv.limit : 90; },
            hangs: false,
            open: () => { chBusy(true); if (!vs) { say(rg ? `Round ${rg.r} has started` : `Running: ${m.job.runs} run${m.job.runs === 1 ? '' : 's'}`); } if (rg) { card.roundHead(chRoundHead(rg.r)); return; } if (vs) { $('#chProg').textContent = `running the ${m.role}…`; } else { card.open({ title: m.title, runs: m.job.runs, purpose: m.purpose, tiles: !!(chCfg.levels.find((l) => l.id === m.job.level) || {}).tiles, noGoal: !!(chCfg.levels.find((l) => l.id === m.job.level) || {}).noGoal }); card.jobOn(m.job.level); card.brief = chBrief(m.job.level); } },
            progress: (i) => { $('#chProg').textContent = rg ? `round ${rg.r}: run ${i + 1} of ${rg.to - rg.from}…` : vs ? `${m.role} run ${i + 1} of ${m.job.runs}…` : `run ${i + 1} of ${m.job.runs}…`; },
            each: (d, i) => {
                results.push(d.result);
                output.push(typeof d.output === 'string' ? d.output : '');
                if (typeof d.record === 'string') { records.push(d.record); rtf.push(typeof d.rtf === 'number' ? d.rtf : null); }
                if (d.cam && typeof d.cam === 'object') { camRuns.push(d.cam); }
                if (d.pad && typeof d.pad === 'object') { pads.push(Object.assign({}, d.pad, { run: d.cam && typeof d.cam === 'object' ? d.cam.run : d.pad.run })); }
                if (d.replay) { replays.push(d.replay); }
                paths.push(Array.isArray(d.path) ? d.path : null);   // TR-1s batch trails
                // #410 finding 4 (lane sim15): what came first in a run that missed (the worker's `why`), on a level with a goal
                if (!vs) { const lv = chCfg.levels.find((l) => l.id === m.job.level); chRow(d.result, (lv && !lv.noGoal && d.why) || (d.noWheel ? { noWheel: d.noWheel } : undefined), fan.draw && Array.isArray(d.path) ? () => { void plotScored(m, i, d.result); } : undefined); }
                vscode.postMessage({ type: 'challenge-progress', id: m.id, done: i + 1, of: m.job.runs });
            },
            done: (rendered) => {
                // CAM-1: one entry a run, one object a camera, the job camera worker's rendered count per (camera, run id)
                const cam = camRuns.length === records.length && camRuns.length ? camRuns.map((c) => ({ run: c.run, cams: (Array.isArray(c.cams) ? c.cams : []).map((x) => ({ cam: x.cam, frames: x.frames, rendered: rendered ? rendered.get(`${x.cam}/${c.run}`) || 0 : 0 })) })) : undefined;
                // a comparison's summary is the host's challenge-compare on a student's card; a verification's or a re-test's
                // gets none, so its line is cleared (r3 F-N3)
                $('#chProg').textContent = vs ? (card.purpose === 'student' ? 'comparing…' : '') : 'scoring…';
                vscode.postMessage({ type: 'challenge-done', id: m.id, results, output, engine: navigator.userAgent.match(/(Chrome|Firefox|Safari|Edg)\/[\d.]+/)?.[0] || '',
                    ...(records.length ? { records, rtf } : {}), ...(replays.length ? { replays } : {}), ...(cam ? { cam } : {}), ...(pads.length ? { pad: pads } : {}),
                    // TR-1s batch trails (D1, D5): the paths go to the host for a verification's re-run and a marked comparison only
                    ...(fan.post ? { paths } : {}) });
                // D3: a learner's own batch (student, rehearse, a round) drawn as a fan; never a verification's (verifyDrawn)
                if (fan.draw) { fansBatch(m.job.level, results, paths); }
            },
            failed: (id, msg, how) => {
                $('#chProg').textContent = how;
                const who = vs ? `Challenge, the ${m.role}` : 'Challenge';
                showNote(how === 'stopped' ? `${who}: ${msg}.` : `${who}: ${msg}`, true);
                vscode.postMessage({ type: 'challenge-error', id, message: msg });
            },
            /** a round's job of a level that has ended (End, a page's other level): its loop stops */
            gone: () => !!rg && (!chLevelRun || chLevelRun.token !== m.token),
        }, rg ? { runs: rg.to - rg.from, from: rg.from } : {});
    }
    /** A lesson check's presenter (CHK_DESIGN.md §6): #ckCard's progress, a case's facts gathered for the host, which judges
     *  (check-progress, -done, -error); a case whose clock stands still is { hung: true }, the host's named FAIL */
    function checkPresenter(m) {
        const facts = [], tapes = [];
        let noWheel;
        const parts = m.job.cases.length;
        return {
            prefix: 'check',
            // the runs' tapes for the card's own picture under a FAIL (docs/design/CHECK_REPLAY.md §7); never posted
            paths: !m.junior,
            unit: 'part',
            busy: 'a challenge or a check is already running in the Simulator panel',
            runs: parts,
            limit: (i) => (Array.isArray(m.limits) && Number.isFinite(m.limits[i]) ? m.limits[i] : 30),
            hangs: true,
            // the header's two job buttons off; Run challenge keeps its words (no challenge runs)
            open: () => { for (const id of ['#chRun', '#ckRun']) { const b = $(id); if (b) { b.disabled = true; } } },
            // jr-code7 (review r1 S1): a Junior check's job (`m.junior`) leaves the panel's card alone: its answer is the page's
            progress: (i) => { if (!m.junior) { ckCard.running(i, parts); } },
            each: (d, i) => {
                facts.push(d.hung ? { hung: true } : d.facts);
                tapes.push((!d.hung && d.tape) || null);
                noWheel = noWheel || d.noWheel;
                vscode.postMessage({ type: 'check-progress', id: m.id, done: i + 1, of: parts });
            },
            done: () => { if (!m.junior) { ckCard.keep(m.id, tapes, noWheel); $('#ckProg').textContent = 'judging…'; } vscode.postMessage({ type: 'check-done', id: m.id, facts }); },
            failed: (id, msg, how) => { if (!m.junior) { $('#ckProg').textContent = how; } vscode.postMessage({ type: 'check-error', id, message: msg }); },
        };
    }
    /** A job's runs (a challenge's) or cases (a check's), each in a worker of its own, through presenter `P` (CHK_DESIGN.md §6:
     *  chRunJob factored, each presenter owning its card, its progress words and its message prefix) */
    async function runJobLoop(m, P) {
        // a challenge refused while a check runs names the check (review chk5b_r1 N1)
        if (chal.busy && chal.presenter && chal.presenter.prefix === 'plot') { vscode.postMessage({ type: `${P.prefix}-error`, id: m.id, message: 'the Simulator panel is opening a run in Plot: try again when it is there' }); return; }
        if (chal.busy) { vscode.postMessage({ type: `${P.prefix}-error`, id: m.id, message: P.prefix === 'challenge' && chal.presenter && chal.presenter.prefix === 'check' ? 'a check is running in the Simulator panel: run the challenge when it ends' : P.busy }); return; }
        chal.busy = true;
        printClear();
        btimeGate();
        chal.id = m.id;
        chal.presenter = P;
        // a watchdog's words name the job's unit: a challenge's run, a check's part (review chk5b_r1 N1)
        chal.unit = P.unit;
        // P0c-2r §5.6: the first run's index in the job (a round's range); 0 for every other job
        chal.from = Number.isInteger(P.from) ? P.from : 0;
        P.open();
        try {
            const a = await loadAssets();
            if (!a.challengeWorker) {
                const t = await fetch(cfg.challengeWorkerUrl).then((r) => { if (!r.ok) { throw new Error(`challengeworker.js: ${r.status}`); } return r.text(); });
                a.challengeWorker = URL.createObjectURL(new Blob([t], { type: 'text/javascript' }));
            }
            // every run in a worker of its own (review r3 B1: nothing a program leaves behind reaches the next run); the
            // runs' results go to the extension host, which sums them up (challenge-summary) or judges them (check-verdict)
            // the next run's worker is readied (its interpreter loads, no program runs) while a run runs (review r4 B1)
            // - where there are the cores for two interpreters at once: on one or two, two compete and it is slower
            // (review r5 S-1), so there a run's worker is readied when its turn comes
            const ahead = (navigator.hardwareConcurrency || 1) >= 4;
            // LB-4b: a body rig level's runs need the Jolt build (challengeWorker.ts loads `m.jolt` before its lockdown), and so
            // does a check whose case runs on one (chkworld-1218p: checkRun.ts lays it in env.engine, refused with none)
            const jolt = m.job && (typeof m.job.level === 'string' ? rigCourse(`challenge:${m.job.level}`) : Array.isArray(m.job.cases) && m.job.cases.some((c) => rigCourse(c && c.world && c.world.course))) ? await loadJoltBytes() : undefined;
            // RECORD RC-2: a linked level's runs run live with the bridge (m.link); Verify's replay takes run i's record (chReady
            // reads chal.rc, the job's)
            chal.rc = (i) => ({ link: m.link === true, record: Array.isArray(m.records) ? m.records[i] : undefined });
            // TR-1s batch trails (D2): the run messages ask for each run's path where the presenter wants them
            chal.path = P.paths === true;
            chal.plot = P.plot === true;     // #426 finding 4: one run again, for the Plot pane
            // w10-slim (review d1 B1, r1 B5b): the job's level files, posted to every run's worker before its lockdown
            chal.coursePkg = await courseFiles(jobCourseKeys(m.job));
            // CAM-1: a linked camera job's span starts before its first run message (the host's `cam`: its override is in)
            if (m.cam === true && m.link === true) { chal.cam = await camJobStart(a); }
            let next = chReady(a, m.job, 0, jolt);
            for (let i = 0; i < P.runs; i++) {
                if (P.gone && P.gone()) { if (next) { next.w.terminate(); } chEnd(); return; }
                P.progress(i);
                const cur = next || chReady(a, m.job, i, jolt);
                next = ahead && i + 1 < P.runs ? chReady(a, m.job, i + 1, jolt) : undefined;
                chal.next = next && next.w;
                let d = await chRunOne(cur, i, P.limit(i), P.hangs);
                // RC-2: a linked run outside the RTF band (0.9-1.1x: linkedRun.ts) is not counted and is run once more; a
                // second miss ends the job (this computer could not run it in real time)
                // PAD-1 (§3.4), OQ 1852 ruled (b): beside it the padding's seam, padCounted - a run with more than 5 % of its
                // answers late is not counted and is run here once more, as the RTF's.
                // OQ 1642 (b), ruled: a camera job's run whose camera published under 90 % of the frames its run released (the
                // host's count, asked once the run's frames have settled: camCheck) is not counted either, and is run once more; a
                // second miss of any of the three ends the job - a run has one re-run, whatever it missed for. The first miss is
                // kept (review lcrerun_r1 S1; review link-build2 r1 S1): the same miss twice keeps its own words, the RTF and the
                // padding's two orders their own words, and any other two name both, in order
                let cc = d.counted === false ? undefined : await camCheck(d, i);
                if (d.counted === false || !padCounted(d.pad) || !cc.counted) {
                    // a first try both outside the band and late keeps both causes (review link-build2 r2 N6, TODO :2146)
                    const first = d.counted === false ? { kind: 'rtf', rtf: d.rtf, pad: padCounted(d.pad) ? undefined : d.pad } : !padCounted(d.pad) ? { kind: 'pad', pad: d.pad } : { kind: 'cam', cc };
                    const late = first.kind === 'rtf' && first.pad ? ` with more than 5 % of its answers late under this level's LINK padding (${first.pad.misses} of ${first.pad.answers})` : '';
                    d = await chRunOne(chReady(a, m.job, i, jolt), i, P.limit(i), P.hangs);
                    if (d.counted === false && first.kind === 'rtf') { throw new Error(`run ${i + 1} ran at ${first.rtf}x${late ? ` real time${late}, and then` : ' and then'} ${d.rtf}x real time, and a linked run counts only at 0.9x to 1.1x: close other programs and run the challenge again`); }
                    if (d.counted === false && first.kind === 'pad') { throw new Error(`run ${i + 1} had more than 5 % of its answers late under this level's LINK padding and then ran at ${d.rtf}x real time, and a linked run counts only at 0.9x to 1.1x: close other programs and run the challenge again`); }
                    if (d.counted !== false && !padCounted(d.pad) && first.kind === 'pad') { throw new Error(`run ${i + 1} had more than 5 % of its answers late under this level's LINK padding twice (${d.pad.misses} of ${d.pad.answers} the second time): close other programs, check your PC program answers each frame within the level's time, and run the challenge again`); }
                    if (d.counted !== false && !padCounted(d.pad) && first.kind === 'rtf') { throw new Error(`run ${i + 1} ran at ${first.rtf}x real time${late} and then had more than 5 % of its answers late under this level's LINK padding (${d.pad.misses} of ${d.pad.answers}): close other programs, check your PC program answers each frame within the level's time, and run the challenge again`); }
                    cc = d.counted === false || !padCounted(d.pad) ? undefined : await camCheck(d, i);
                    if (cc && !cc.counted && first.kind === 'cam') { throw new Error(`run ${i + 1}'s camera could not keep up: ${camWords(first.cc)}, then ${camWords(cc)}, and a camera run counts only at 90 % of the frames its run released or over: close other programs and run the challenge again`); }
                    if (!cc || !cc.counted) { throw new Error(`run ${i + 1} was not counted twice (${missWords(first)}; then ${missWords(d.counted === false ? { kind: 'rtf', rtf: d.rtf } : !padCounted(d.pad) ? { kind: 'pad', pad: d.pad } : { kind: 'cam', cc })}): close other programs and run the challenge again`); }
                }
                P.each(d, i);
            }
            const rendered = chal.cam ? new Map(chal.cam.rendered) : undefined;
            chEnd();
            P.done(rendered);
        } catch (e) {
            if (e === CH_ABORT) { return; }
            chEnd();
            // a level text a run's worker refused is not kept (review w11-slim r1 S2)
            courseRefused(e && e.message);
            P.failed(m.id, String(e && e.message || e), 'did not run');
        }
    }

    /** OQ 1642 (b), ruled 2026-11-22 ("Re-run if under 90 %"; src/sim/camJob.ts CAM_STARVED_POLICY 'rerun'): is a camera
     *  job's run `d` (its worker's done; `i` the job's run, 0-based) counted? The share is the host's (`published`, the count
     *  the job's done seals), so the run's last frames - they come after its done - are let settle first: the job camera worker
     *  quiet CAM_QUIET_MS, at most CAM_SETTLE_MS; then `challenge-cam-check` asks the host (ChallengeHost.camCheck, `index: i`
     *  naming the run robot whose cameras' tails it allows), whose answer `{counted, cams}` comes back as challenge-cam-checked. A run with no camera, or a job that is not a camera job, is counted ({counted: true}). A
     *  stop while it waits rejects with CH_ABORT (chal.cancel), as a run's does; the host's error ends the job */
    const CAM_QUIET_MS = 300, CAM_SETTLE_MS = 5000;
    /** the camCheck answers waited for, keyed `${job id}/${camera run id}` */
    const camChecks = new Map();
    function camCheck(d, i) {
        const J = chal.cam;
        if (!J || !d || !d.cam || typeof d.cam !== 'object') { return Promise.resolve({ counted: true }); }
        const id = chal.id, run = d.cam.run, cams = (Array.isArray(d.cam.cams) ? d.cam.cams : []).map((x) => ({ cam: x && x.cam, frames: x && x.frames }));
        return new Promise((resolve, reject) => {
            const t0 = Date.now();
            let timer;
            chal.cancel = () => { clearTimeout(timer); camChecks.delete(`${id}/${run}`); reject(CH_ABORT); };
            const ask = () => {
                camChecks.set(`${id}/${run}`, (r) => { chal.cancel = undefined; if (r.error) { reject(new Error(String(r.error))); } else { resolve(r); } });
                vscode.postMessage({ type: 'challenge-cam-check', id, run, index: i, cams });
            };
            const wait = () => { if (Date.now() - Math.max(J.lastReply, t0) >= CAM_QUIET_MS || Date.now() - t0 >= CAM_SETTLE_MS) { ask(); } else { timer = setTimeout(wait, 25); } };
            wait();
        });
    }
    /** a camCheck answer's cameras in words: "camera 1 published 80 of 100 frames" (camJob.ts camShareWords) */
    function camWords(r) {
        return (Array.isArray(r.cams) ? r.cams : []).map((x) => `camera ${x.cam} published ${x.published} of ${x.frames} frame${x.frames === 1 ? '' : 's'}`).join(', ');
    }
    /** review lcrerun_r1 S1: one attempt's miss in words, for a run not counted twice for two different reasons (the
     *  re-test's own words, retestRunner.ts runJob): its RTF, its padding or its camera */
    function missWords(x) {
        return x.kind === 'rtf' ? `outside the real-time band, ${x.rtf}x${x.pad ? `, and more than 5 % of its answers late under this level's LINK padding (${x.pad.misses} of ${x.pad.answers})` : ''}` : x.kind === 'pad' ? `more than 5 % of its answers late under this level's LINK padding (${x.pad.misses} of ${x.pad.answers})` : `its camera under 90 %: ${camWords(x.cc)}`;
    }

    /** PAD-1 (docs/design/LINK_TAG_NAVIGATOR.md §3.4), OQ 1852 ruled (b): what a padded run's misses do. 'rerun' (b), built: a
     *  run with more than 5 % of its answers late is not counted and is run once more, a second ending the job (as the RTF
     *  rule); 'report' is (a), the seam's other side (src/sim/padCounts.ts padCounted is this function's model, line for line) */
    const PAD_POLICY = 'rerun';
    /** PAD-1: whether a padded run with these counts (the worker's done `pad`) counts: not when misses x 20 > answers */
    function padCounted(pad) {
        if (PAD_POLICY === 'report' || !pad || typeof pad !== 'object') { return true; }
        return !(pad.misses > 0 && pad.misses * 20 > pad.answers);
    }

    /** PAD-1 (§3.2): a link-rx for the challenge worker with the host's `stamp`, `ans` and `hostMs`, each only when sent */
    function padRx(out, m) {
        if (m.stamp && typeof m.stamp === 'object') { out.stamp = { run: m.stamp.run, cam: m.stamp.cam, k: m.stamp.k }; }
        if (m.ans === true) { out.ans = true; }
        if (typeof m.hostMs === 'number') { out.hostMs = m.hostMs; }
        return out;
    }

    /** A fresh worker for run `i` of `job`, readied: it loads its interpreter and waits for chRunOne's go */
    function chReady(a, job, i, jolt) {
        const w = new Worker(a.challengeWorker, { type: 'module', name: `EVN challenge run ${chal.from + i + 1}` });
        // the run's token: the program under test runs in that worker and can post messages of its own there; only
        // the worker's (they carry this) count (challengeWorker.ts; review r1 C2)
        const token = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
        const p = a.pyodide;
        // RC-2: a linked run's inbound link messages on a port of its own (review rc2 r1 B1); the job's link / record (runJobLoop)
        const rc = chal.rc ? chal.rc(i) : undefined;
        const ch = rc && rc.link ? new MessageChannel() : undefined;
        const rec = { w, token, failed: undefined, port: ch && ch.port1 };
        // a worker that fails while it is readied fails its run when it comes, with its own reason (review r5 N-1)
        w.onerror = (ev) => { rec.failed = ev.message || 'the challenge worker did not start'; };
        // LB-4b (§2.2): a body rig level's run takes the Jolt build's bytes (a copy each: every run's worker is its own)
        w.postMessage({ type: 'run', token, job, index: chal.from + i, pyodide: { asm: p.asm, wasm: p.wasm.slice(0), stdlib: p.stdlib.slice(0), lock: p.lock }, evn: a.evn, boot: a.boot, version: cfg.version, ...(jolt ? joltFor(jolt) : {}),
            ...(rc && rc.link ? { link: true } : {}), ...(rc && rc.record !== undefined ? { record: rc.record } : {}), ...(chal.coursePkg || {}), ...(chal.path ? { path: true } : {}), ...(chal.plot ? { plot: true } : {}) }, ch ? [ch.port2] : []);
        return rec;
    }
    /** Run `i` in its readied worker: the worker's `done` ({ result, output } of a challenge's run, { facts } of a check's case),
     *  or it rejects - with CH_ABORT when the panel ended the job (chFail has said why). `hangs`: a stalled clock ends this run
     *  alone, resolving { hung: true } (a check's case; checkRun.ts hungFacts) */
    function chRunOne({ w, token, failed, port }, i, limit, hangs) {
        return new Promise((resolve, reject) => {
            if (failed) { w.terminate(); reject(new Error(failed)); return; }
            chal.worker = w;
            chal.cancel = () => reject(CH_ABORT);
            // a check's part: a stall after its program began is that part's FAIL; one before (the interpreter still loading) is
            // a could-not-run, never a verdict on a program that did not run (review chk5b_r1 S2; scripts/check_guard.js)
            let begun = false;
            chal.hang = hangs ? () => {
                if (!begun) { chFail(`part ${i + 1}'s Python did not start within ${CH_BUDGET_MS / 1000} s of this computer's time`); return; }
                w.terminate();
                // both watchdogs end with the part: a hang reached by over() leaves its stall timer set (review chk-judge r1 B2)
                clearTimeout(chal.timer);
                clearTimeout(chal.deadline);
                chal.timer = undefined; chal.deadline = undefined; chal.worker = undefined; chal.cancel = undefined; chal.hang = undefined;
                resolve({ hung: true });
            } : undefined;
            const began = Date.now();
            // a run that will not end: the job's end (chFail), but a check's part whose program began is that part's FAIL at its
            // limit (chal.hang: hungFacts), as the gate's wall clock gives it (scripts/check_guard.js; review chk5b_r1 N1)
            const over = (msg) => (hangs && begun && chal.hang ? chal.hang() : chFail(msg));
            chArm(i + 1);
            // no run gets more than CH_RUN_MS of this computer's time, beats or not (review r4 N12)
            chal.deadline = setTimeout(() => over(`${chal.unit} ${i + 1} took more than ${CH_RUN_MS / 60000} minutes of this computer's time`), CH_RUN_MS);
            w.onmessage = (ev) => {
                const d = ev.data;
                if (!d || d.token !== token || chal.worker !== w) { return; }
                if (d.type === 'began') { begun = true; chArm(i + 1); return; }
                // RECORD RC-2: a linked run's program started (the bridge routed here), its bytes and acks out to the host
                if (d.type === 'link-ready') { if (port) { chLink(w, port); } return; }
                if (d.type === 'link-tx' || d.type === 'link-ack') { const { token: _t, ...out } = d; vscode.postMessage(out); return; }
                if (d.type === 'link-note') { link.invertedTx[d.port - 1] = d.invertedTx; linkStatus(); return; }
                // CAM-1: the run's cameras (its token checked above: a forged capture or scene a program posts has none, C1)
                if (d.type === 'cam' || d.type === 'cam-scene') { onChCam(d); return; }
                if (d.type === 'beat') {
                    // a run is over at its time limit, and its program ended GRACE_S (2 s) later (challengeRun.ts): one
                    // still beating past that has escaped the stop (review r2 N1); and no run gets more than
                    // CH_RUN_MS of this computer's time, however slowly its simulated clock moves (review r3 N12)
                    if (!(Number(d.t) <= limit + 3)) { over(`${chal.unit} ${i + 1} went on past its time limit (${limit} s): the program would not stop`); return; }
                    if (Date.now() - began > CH_RUN_MS) { over(`${chal.unit} ${i + 1} took more than ${CH_RUN_MS / 60000} minutes of this computer's time`); return; }
                    chArm(i + 1);
                } else if (d.type === 'done' || d.type === 'error') {
                    w.terminate();
                    if (chal.link && chal.link.w === w) { chLink(undefined); }
                    clearTimeout(chal.deadline);
                    chal.worker = undefined;
                    chal.cancel = undefined;
                    chal.hang = undefined;
                    if (d.type === 'done') { resolve(d); } else { reject(new Error(String(d.message))); }
                }
            };
            w.onerror = (ev) => { if (chal.worker !== w) { return; } chal.cancel = undefined; chal.hang = undefined; reject(new Error(ev.message || 'the challenge worker stopped')); };
            w.postMessage({ type: 'go', token, ...(chal.cam ? { camRun: camRun + 1 } : {}) });
        });
    }
    /** the extension host's summary of the runs (challenge-done): shown, and Save submission ready */
    function chSummary(m) {
        if (m.id !== chal.id) { return; }
        if (!card.summary(m)) { showNote(`Challenge: ${m.error}`, true); }
    }

    /* ---- P0c-2r §5: a rounds level's loop, page side (src/sim/challengeHost.ts runRounds) -------------------------------------
     * challenge-level opens the card once and takes the lock (chBusy: Run challenge, Check, Try a round and the Course list off
     * until challenge-level-end); challenge-round shows the round's banner - "Round r of n", its value per `show` ("number":
     * the value; "field": no number, the field alone), the time left as a draining disc from a deadline (never dots), Ready, End
     * this level (with a confirm) and, where the host allows it, the teacher's call (a button per value, each confirmed) - and
     * draws the board's practice world with the round's values (worker only: never the host's `course`). The go (Ready, or
     * the deadline once) posts challenge-round-go; a refusal shows why and waits for Ready. Each message carries the token */
    /** the rounds level running: { token, level, n, k, rehearsal } (null: none) */
    let chLevelRun = null;
    /** the round shown: { r, n, k, values, show, editS, call, support, deadline, called, going, auto, ran, said } (null: none) */
    let chRound = null;
    /** the last level's rounds the card shows rows of (a Try's values per round): { level, k, rounds: { r: values } } */
    let chSeen = null;
    /** the practice world's round values on the board (a round shown, or a Try's run's): { level, values, r } (null: seed 0's) */
    let boardRound = null;
    /** the round values a course message for `id` carries to the board worker (its practice world, §3), else none. start()
     *  and setCourse() call it through `typeof roundFor` (scripts/test_wro_lazy.js runs those two alone, on stubs) */
    function roundFor(id) { return boardRound && id === `challenge:${boardRound.level}` ? { round: boardRound.values, roundNo: boardRound.r } : {}; }
    /** the board's practice world on `values` of `level`'s round `r` (null: seed 0's), sent again when the panel shows that
     *  level; `r` is the round shown, which a practice run records as roundNo (P0c-2r §2, review build r1 N2) */
    function boardRoundSet(level, values, r) {
        const prev = boardRound;
        boardRound = level && values ? { level, values: { ...values }, r } : null;
        if (JSON.stringify(boardRound) === JSON.stringify(prev)) { return; }
        const lv = level || (prev && prev.level);
        if (lv && courseId === `challenge:${lv}`) { setCourse(courseId, false); }
    }
    const roundShowsNumber = (show) => Object.values(show || {}).every((v) => v === 'number');
    /** a round's words: "house 5" per show "number" (a called value said so), none on a "field" round */
    function roundValueWords(r) {
        const R = chRound && chRound.r === r ? chRound : null;
        const vals = R ? (R.called !== undefined ? { [Object.keys(R.values)[0]]: R.called } : R.values) : chSeen && chSeen.rounds[r];
        const show = R ? R.show : chSeen && chSeen.show;
        if (!vals || !roundShowsNumber(show)) { return ''; }
        return Object.entries(vals).map(([k, v]) => `${k} ${v}`).join(', ') + (R && R.called !== undefined ? ' (called)' : '');
    }
    /** the card's heading for round r: "Round r: house 5", "Round r" on a field round */
    function chRoundHead(r) { const w = roundValueWords(r); return w ? `Round ${r}: ${w}` : `Round ${r}`; }
    function chLevelOpen(m) {
        if (chLevelRun) { return; }
        // jr-rounds: `junior` a level the Junior page runs (its banner, disc and Ready are page.js', drawn from juniorRound())
        chLevelRun = { token: m.token, level: m.level, n: m.n, k: m.k, rehearsal: m.purpose === 'rehearse', junior: m.junior === true };
        chSeen = { level: m.level, k: m.k, rounds: {}, show: undefined };
        card.open({ title: m.title, runs: m.runs, purpose: m.purpose, rounds: true, noGoal: !!(chCfg.levels.find((l) => l.id === m.level) || {}).noGoal });
        card.brief = chBrief(m.level);
        chBusy(true);
    }
    function chRoundStart(m) {
        if (!chLevelRun || m.token !== chLevelRun.token || m.level !== chLevelRun.level) { return; }
        chRound = { r: m.r, n: m.n, k: m.k, values: m.values || {}, show: m.show || {}, editS: Number(m.editS) || 120, call: m.call === true, support: Array.isArray(m.support) ? m.support : [],
            deadline: Date.now() + (Number(m.editS) || 120) * 1000, called: undefined, going: false, auto: false, ran: false, said: {}, why: '' };
        chSeen.rounds[m.r] = { ...chRound.values };
        chSeen.show = chRound.show;
        boardRoundSet(chLevelRun.level, chRound.values, chRound.r);
        roundUi();
        chRoundTick();
    }
    function chRoundRefused(m) {
        if (!chLevelRun || !chRound || m.token !== chLevelRun.token || m.r !== chRound.r) { return; }
        chRound.going = false;
        chRound.why = String(m.why || '');
        showNote(`Round ${chRound.r}: ${chRound.why}. Fix it, then Ready.`, true);
        roundUi();
    }
    function chRoundRan(m) {
        if (!chLevelRun || !chRound || m.token !== chLevelRun.token || m.r !== chRound.r) { return; }
        chRound.ran = true;
        roundUi();
        if (m.r < m.n) { card.say(`Round ${m.r} done. Next round when you are ready.`); }
    }
    function chLevelEnd(m) {
        if (!chLevelRun || m.token !== chLevelRun.token) { return; }
        const level = chLevelRun.level;
        chLevelRun = null;
        chRound = null;
        if (chRoundTimer) { clearTimeout(chRoundTimer); chRoundTimer = undefined; }
        // a round's job still running (End, a closed level): stopped here, its runs never reported
        if (chal.busy && chal.presenter && chal.presenter.gone && chal.presenter.gone()) { const c = chal.cancel; chal.cancel = undefined; chEnd(); if (c) { c(); } }
        boardRoundSet(level, null);
        if (m.why) {
            const line = m.failed ? `Level ended in round ${m.r}: ${m.why}.${m.r > 1 ? ' The earlier rounds are lost.' : ''}` : `Level ended: ${m.why}. Nothing was recorded.`;
            card.levelEnded(m.failed, line);
            showNote(line, true, true);
        }
        roundUi();
        chBusy(false);
    }
    function chTryRound() {
        const l = chLevel();
        if (!l || !l.rounds || chal.busy || chLevelRun) { return; }
        chBusy(true);
        vscode.postMessage({ type: 'challenge-try-round', level: l.id });
    }
    /** the go (Ready, or the deadline once): a practice run still going stopped (r3 N2), the call in the go alone */
    function chRoundGo() {
        const R = chRound;
        if (!chLevelRun || !R || R.going || R.ran) { return; }
        R.going = true;
        R.why = '';
        if (pending.size) { interrupt(); }
        // jr-rounds (OQ 1712 (b)): a Junior level's round runs the Junior page's own program as it stands at the go (Ready, or
        // the deadline): its text rides with the go; none (the page's program makes no text) and the host refuses the go
        const src = chLevelRun.junior ? juniorRoundSource() : null;
        vscode.postMessage({ type: 'challenge-round-go', token: chLevelRun.token, level: chLevelRun.level, r: R.r, ...(R.called !== undefined ? { called: R.called } : {}), ...(src ? { source: src } : {}) });
        roundUi();
    }
    /** jr-rounds: the Junior page's program text for a round's go (page.js roundSource), or null */
    function juniorRoundSource() {
        const J = window.evnJuniorPage;
        try { const s = J && typeof J.roundSource === 'function' ? J.roundSource() : null; return typeof s === 'string' && s ? s : null; } catch (e) { return null; }
    }
    /** Next round (the round card's, or the Junior page's) once round r has run */
    function chRoundNext() {
        if (!(chLevelRun && chRound && chRound.ran && chRound.r < chRound.n) || chRound.next) { return; }
        chRound.next = true;
        vscode.postMessage({ type: 'challenge-round-next', token: chLevelRun.token, level: chLevelRun.level, r: chRound.r });
        roundUi();
    }
    /** jr-rounds: the round as the Junior page draws it (page.js round(view)) - null with none; data only, every word is the
     *  page's strings.js'. Sent at each change and with each tick of the clock, only while the Junior layout is open */
    function juniorRound() {
        const J = window.evnJuniorPage;
        if (!J || typeof J.round !== 'function' || !document.body.classList.contains('junior')) { return; }
        const R = chRound, L = chLevelRun;
        if (!L || !L.junior || !R) { J.round(null); return; }
        const left = Math.max(0, Math.ceil((R.deadline - Date.now()) / 1000));
        J.round({ level: L.level, r: R.r, n: R.n, k: R.k, values: roundShowsNumber(R.show) ? { ...R.values } : null, editS: R.editS, left: R.ran || R.going ? 0 : left,
            going: !!R.going, ran: !!R.ran, next: !!R.next, why: R.why || '' });
    }
    let chRoundTimer;
    /** the time left, from the deadline (not by counting ticks); said at 1 minute, 30 s and 10 s; the go once at 0 (a
     *  Junior level's: none, it waits for Ready) */
    function chRoundTick() {
        if (chRoundTimer) { clearTimeout(chRoundTimer); chRoundTimer = undefined; }
        const R = chRound;
        if (!R || R.ran) { return; }
        const left = Math.max(0, (R.deadline - Date.now()) / 1000);
        // junior444b (review junior444_r1 N1, #444 finding 3 (b)): a Junior level's round says no time warnings to the child
        // (the screen reader's region either): it waits for Ready, and the Junior page's one note at 0 s says so
        const junior = !!(chLevelRun && chLevelRun.junior);
        for (const [at, words] of [[60, '1 minute left'], [30, '30 seconds left'], [10, '10 seconds left']]) {
            if (!junior && left <= at && R.editS > at && !R.said[at]) { R.said[at] = true; if (left > at - 2) { card.say(`Round ${R.r}: ${words}.`); } }
        }
        roundClock(left);
        juniorRound();
        // junior444 (#444 finding 3 (a)): a Junior level's round waits for the pair's Ready (G1-G2: the clock never takes the
        // go from a six-year-old); its disc shows the time is up and Ready stays. A standard level's go comes at 0 as before
        if (left <= 0) { if (!R.auto && !(chLevelRun && chLevelRun.junior)) { R.auto = true; chRoundGo(); } return; }
        chRoundTimer = setTimeout(chRoundTick, 250);
    }
    /** the disc drains with the time left (a conic gradient; its label the time in words) */
    function roundClock(left) {
        const R = chRound, d = $('#chClock');
        if (!d || !R) { return; }
        const f = Math.max(0, Math.min(1, left / R.editS));
        d.style.setProperty('--left', `${(f * 360).toFixed(1)}deg`);
        const s = Math.ceil(left);
        d.setAttribute('aria-label', s > 0 ? `${Math.floor(s / 60) ? `${Math.floor(s / 60)} min ` : ''}${s % 60} s left` : 'time is up');
        d.dataset.left = String(s);
    }
    /** the round's banner card, built once (hidden with no round) */
    function roundCard() {
        return el('div', { class: 'card ref chal', id: 'chRoundCard', hidden: '', role: 'region', 'aria-labelledby': 'chRoundTitle' },
            el('div', { class: 'row' }, el('b', { id: 'chRoundTitle' }), el('span', { class: 'v', id: 'chRoundValue' }), el('span', { class: 'clock', id: 'chClock', role: 'img' })),
            el('div', { class: 'row', id: 'chRoundWhy', hidden: '' }),
            el('div', { class: 'row', id: 'chCall', hidden: '' }),
            el('div', { class: 'row', id: 'chCallAsk', hidden: '' },
                el('span', { id: 'chCallQ' }),
                el('button', { class: 'btn', type: 'button', id: 'chCallYes', onclick: () => { const R = chRound; const a = $('#chCallAsk'); if (R && a.dataset.v !== undefined) { R.called = Number(a.dataset.v); } a.hidden = true; roundUi(); } }, 'Call it'),
                el('button', { class: 'btn', type: 'button', onclick: () => { $('#chCallAsk').hidden = true; } }, 'No')),
            el('div', { class: 'row' },
                el('button', { class: 'btn primary', type: 'button', id: 'chReady', title: 'The program is ready: run this round now (the window ends early)', onclick: () => chRoundGo() }, 'Ready'),
                el('button', { class: 'btn primary', type: 'button', id: 'chNext', hidden: '', title: 'Start the next round', onclick: () => chRoundNext() }, 'Next round'),
                el('button', { class: 'btn', type: 'button', id: 'chEndLevel', title: 'End this level: nothing is recorded or savable', onclick: () => { $('#chEndAsk').hidden = false; } }, 'End this level')),
            el('div', { class: 'row', id: 'chEndAsk', hidden: '' },
                el('span', {}, 'End this level? Nothing is recorded.'),
                el('button', { class: 'btn', type: 'button', id: 'chEndYes', onclick: () => { $('#chEndAsk').hidden = true; if (chLevelRun) { vscode.postMessage({ type: 'challenge-round-end', token: chLevelRun.token, level: chLevelRun.level }); } } }, 'End it'),
                el('button', { class: 'btn', type: 'button', onclick: () => { $('#chEndAsk').hidden = true; } }, 'Keep going')));
    }
    /** the banner from the round's state */
    function roundUi() {
        juniorRound();
        const box = $('#chRoundCard');
        if (!box) { return; }
        const R = chRound;
        box.hidden = !chLevelRun || !R;
        if (box.hidden) { $('#chEndAsk').hidden = true; $('#chCallAsk').hidden = true; return; }
        $('#chRoundTitle').textContent = `${chLevelRun.rehearsal ? 'Try a round' : `Round ${R.r} of ${R.n}`}`;
        const w = roundValueWords(R.r);
        $('#chRoundValue').textContent = w || 'read it off the field';
        $('#chRoundWhy').textContent = R.why;
        $('#chRoundWhy').hidden = !R.why;
        $('#chReady').hidden = R.ran;
        $('#chReady').disabled = R.going;
        $('#chNext').hidden = !(R.ran && R.r < R.n) || !!R.next;
        $('#chClock').hidden = R.ran;
        // the teacher's call (§5.4): a button per value, each with its confirm, until the go
        const c = $('#chCall');
        c.textContent = '';
        c.hidden = !(R.call && R.support.length && !R.going && !R.ran);
        if (!c.hidden) {
            const name = Object.keys(R.values)[0];
            c.append(el('span', {}, `Call a ${name}: `));
            for (const v of R.support) {
                c.append(el('button', { class: 'btn', type: 'button', 'data-v': String(v), onclick: () => { const a = $('#chCallAsk'); a.dataset.v = String(v); $('#chCallQ').textContent = `Call ${name} ${v}?`; a.hidden = false; } }, String(v)));
            }
        }
    }

    /* ---- the header ---------------------------------------------------------------------------------- */
    function setStatus(kind, text) {
        const c = $('#status');
        c.className = 'chip' + (kind ? ' ' + kind : '');
        $('#statusText').textContent = text;
        $('#stopBtn').disabled = !pending.size;
        runUi();
        btimeGate();
        wroHeader();
        // no program runs: a stored mat held for the run goes on the floor now (wroMat.js idle)
        wroWaiting();
    }
    function setConn(text) { $('#conn').textContent = text || ''; }
    /** the licence chip (src/sim/simPanel.ts licenceChip): the trial's days left; empty with a licence */
    function setLicence(l) {
        const c = $('#licence');
        c.textContent = (l && l.text) || '';
        c.title = (l && l.title) || '';
    }
    let noteTimer;
    /** keys484 (WCAG 4.1.3): a note is said as well as shown, from a region of its own that is never hidden (#note is, and a
     *  region that comes with its words is not read); cleared now and written on the next frame, as card.js say() does, so a
     *  note given twice is said twice. `said`: the caller says the same words itself */
    function showNote(text, sticky, said) {
        const n = $('#note'), s = $('#noteSay');
        n.textContent = text;
        n.hidden = !text;
        if (s) { s.textContent = ''; if (text && !said) { requestAnimationFrame(() => { if (n.textContent === text) { s.textContent = text; } }); } }
        clearTimeout(noteTimer);
        if (!sticky) { noteTimer = setTimeout(() => { n.hidden = true; }, 3500); }
    }

    /** walk21 C22 (lane walk487): a Run goes on from where the robot stands (#436 finding 5), and a learner whose robot had driven off thought
     *  that the program was wrong. So the first Run after another that finds the robot away from the course's start says so, once a page: a lesson
     *  that goes on from there on purpose hears it no second time. Not while a referee's game is on or on the card: "Back to start" would wipe it (atStake). The child's own page has its own way back */
    const goesSaid = { ran: false, told: false };
    function goesOn() {
        const s = geom && geom.start, q = snap && snap.pose, again = goesSaid.ran;
        goesSaid.ran = true;
        if (!again || goesSaid.told || !s || !q || !$('#note').hidden || courseLanding() || atStake() || (document.body.classList.contains('junior') && !document.body.classList.contains('jr-tools'))) { return; }
        const turned = Math.abs((((q.heading - s.heading) % 360) + 540) % 360 - 180);
        if (Math.hypot(q.x - s.x, q.y - s.y) < 30 && turned < 10) { return; }
        goesSaid.told = true;
        showNote('This Run starts where the robot stands. "Back to start" puts it back first.');
    }

    /** a practice run's line: the card's when it is open, else a note; none on the child's own page (walk20 L4): no score is on it */
    function practiceNote(line) {
        const child = document.body.classList.contains('junior') && !document.body.classList.contains('jr-tools');
        if (!card.practice(line) && !child) { showNote(line, false, true); }
    }

    /** the map a `map:<name>` course is */
    function mapOf(id) { return id && id.startsWith('map:') ? maps.find((m) => m.name === id.slice(4)) : undefined; }

    /** the Board time box (review btime switchdesign A B1 / B2): usable only while the board is up and idle - started (`ready`:
     *  a restart while a start's loads are pending would make a second worker), no program in flight, and no challenge job,
     *  linked run or rounds level (a restart resyncs the LINK under a scored run: owner 2026-12-12 "Never: always off"), and
     *  no refereed WRO run still on (review btime switch_r1 S2) */
    function btimeGate() {
        const b = $('#btime');
        if (!b) { return; }
        // the challenge lock is chBusy's (review btime switch_r1 S1): from Run challenge, Check, Try a round or Calibrate to the
        // job's end, and a rounds level's whole span; `chal.busy` too (a check job the host starts). A linked run (`chal.link`)
        // is only ever inside a job (chEnd unlinks before it frees `chal.busy`). `chal` is declared further down the page's
        // script: read before it (a status set while the page is built), no challenge runs yet
        let challenge = chLock;
        try { challenge = challenge || !!chal.busy; } catch { /* not declared yet */ }
        // a refereed WRO run still on with its program ended (review btime switch_r1 S2): the restart would cut it short
        const wroOn = !!(posted && posted.referee && posted.referee.kind === 'wro' && posted.referee.run === 'on');
        const why = !ready ? 'the simulated board is starting' : pending.size ? 'a program is running: stop it first'
            : challenge ? 'a challenge is running: wait for it to end' : wroOn ? 'a refereed run is on: end it first' : '';
        if (b.disabled !== !!why) { b.disabled = !!why; }
        const t = why ? `Board time: ${why}` : BTIME_TITLE;
        if (b.parentElement.title !== t) { b.parentElement.title = t; }
    }
    /** the referee card's score with Board time on (owner 2026-12-12: "Score with a note (Recommended)"): the panel's own run,
     *  scored as any, marked so a learner tells it from an off run (a challenge run, scored off, never shows it) */
    function btimeNote() { return btime ? ' · Board time on' : ''; }
    /** the box changed (only while btimeGate allows it): remembered by the host, then the board restarted with it, since the VM
     *  reads it once - Pyodide starts again (a few seconds), the console's Python state and the last practice run's Save truth
     *  go with the old worker; the robot stays where it is (restartState) */
    function setBtime(v) {
        const b = $('#btime');
        // N3: refused while the gate says no, whatever reached the handler (the box put back)
        btimeGate();
        if (b && b.disabled) { b.checked = btime; return; }
        btime = v === true;
        vscode.postMessage({ type: 'btime', on: btime });
        restart({ newBtime: true });
    }

    /** the Speed list: shared memory reaches a running program at its next call, a message at its next turn (live) */
    function setSpeed(v) {
        speed = v;
        if (ctl) { new Float64Array(ctl.buffer, 16, 1)[0] = v; Atomics.add(ctl, 3, 1); }
        toWorker({ type: 'speed', speed });
        vscode.postMessage({ type: 'speed', speed });
    }

    /** the board's user button: to a running program through shared memory or as a message; with none running, a
     *  press and its release start main.py, as the board's do (the extension runs it when the board has one): a hand
     *  that stays on the button starts nothing, and main.py does not start with the button still down */
    let buttonDown = false;
    let pressIdle = false;
    function pressButton(down) {
        if (down === buttonDown) { return; }
        buttonDown = down;
        if (ctl) { Atomics.store(ctl, 2, down ? 1 : 0); }
        toWorker({ type: 'button', down });
        if (down) { pressIdle = !pending.size; return; }
        if (pressIdle && !pending.size) { vscode.postMessage({ type: 'button' }); }
        pressIdle = false;
    }

    /** the same press without a pointer (#423, lane arm423): Space or Enter holds the button for as long as the key is
     *  down; a click that no pointer and no key made (a screen reader's, voice control's) is a press of 200 ms */
    function pressKey(e) {
        if (e.key !== ' ' && e.key !== 'Enter') { return; }
        e.preventDefault();
        pressButton(e.type === 'keydown');
    }
    function pressClick(e) {
        if (e.detail || buttonDown) { return; }
        pressButton(true);
        setTimeout(() => pressButton(false), 200);
    }

    /** the Course list: while a program runs, only where the worker takes it in mid-run (live); else the program has
     *  the worker until it ends, and the list would show a course the robot is not on */
    /** #422.3: the course changes, so the last job's par is no longer on offer (challengeHost.ts setOwnOpen): Keep's button goes,
     *  and the keyboard's focus from it to Run challenge */
    function parGone() { if (card.dropPar()) { setTimeout(() => $('#chRun')?.focus(), 0); } }

    function pickCourse(id) {
        // P0c-2r §5: the Course list is the level's while a rounds level runs (disabled; a pick that comes anyway is refused)
        if (chLevelRun) {
            showNote('A rounds level is running: finish it or end it (End this level), then pick another course.');
            courseOptions();
            return;
        }
        if (pending.size && !live) {
            showNote('The course can be changed when no program is running.');
            courseOptions();
            return;
        }
        parGone(); setCourse(id, true);
    }

    /** a course picked that the worker has not answered yet: its files on their way (`held`) or the worker still taking it.
     *  True for too long only moves a Run's start in the plot to its `busy`, which is right all the same */
    const courseLanding = () => held.length > 0 || (!!geom && geom.id !== courseId);

    function setCourse(id, tell) {
        if (fourOut(hw, id)) {
            // the page and the host stay on the course the worker is on
            showNote(fourOut(hw, id), true);
            courseOptions();
            vscode.postMessage({ type: 'course', course: courseId });
            return;
        }
        /** why a course's files did not come. A fetch that throws in a browser's page never got an answer: the network is why, and
         *  what to do is said (walk21 B5). A file that came with an error, or any failure in VS Code (its files are on the computer), is named */
        const noFiles = (what, e, then) => {
            const net = !!e && e.name === 'TypeError' && location.protocol !== 'vscode-webview:';
            showNote(net ? `${what} could not be fetched: the network does not answer. Connect this computer to the network, then pick the course again${then}`
                : `${what} could not load (${e && e.message || e})${then}`, true);
        };
        // CO-E OE-2: another course drops an open own floor's text and challenge entry (the host's `course` adds them first);
        // kept aside until that course's files load, so a failed load goes back to the floor with its text (review coe2 r1 N2)
        const ownKept = !ownIdOfCourse(id) && ownTexts.size ? ownOpenNow() : null;
        if (ownKept) { ownFloor(null); }
        const before = courseId;
        courseId = id;
        postedBytes = undefined;
        courseOptions();
        userView = false;
        const wf = wroFields();
        const pick = ++picks;
        const msg = { type: 'course', course: id, pick, map: mapOf(id), ...wf.fields, ...(typeof roundFor === 'function' ? roundFor(id) : {}) };
        if (startFailed && !worker) {
            // no worker to send the course to (the start failed): a start on it, which reads courseId and this pick
            start();
        } else if (needsEngine(id) || courseKeys(id).length || isMaze(id)) {
            // w10-slim: a challenge course's level file goes with its course message, as a rigid course's engine files do
            // the engine's files first (once; J4): the course goes with them, and every later message after it
            const slot = { m: msg, transfer: wf.transfer, ready: false };
            held.push(slot);
            // a course whose files cannot be had is not sent: the page and the host go back to the course before it (the
            // worker never left it), the note naming the file (review lazy r1 A N1)
            const wro = wroFor(id).catch((e) => { noFiles("The WRO course's files", e, '. Back on the course before'); return null; });
            const crs = courseFor(id).catch((e) => { noFiles("The challenge level's file", e, '. Back on the course before'); return null; });
            (needsEngine(id) ? loadJoltBytes().then(joltFor, (e) => { noFiles('The physics engine', e, ''); return {}; }) : Promise.resolve({})).then(async (jolt) => {
                const w = await wro, c = await crs;
                if (w === null || c === null) {
                    held.splice(held.indexOf(slot), 1);
                    // never sent: the last pick is the one before it again (M2O-02), unless another pick came after
                    if (picks === pick) { picks = pick - 1; }
                    flushHeld();
                    // back on the course the worker never left: no message to it; the host told whoever started the switch
                    // (its stored id too: review lazy r1 verify N-a)
                    if (courseId === id && before !== id) {
                        if (ownKept && !ownTexts.size && ownIdOfCourse(before) === ownIdOfCourse(ownKept.course)) { ownFloor(ownKept); }
                        courseId = before;
                        courseOptions();
                        vscode.postMessage({ type: 'course', course: before });
                        if (wros) { wros.select(before); }
                        wroHeader();
                        challengeHeader();
                    }
                    return;
                }
                slot.m = { ...msg, ...jolt, ...w, ...c }; slot.ready = true;
                flushHeld();
            });
        } else {
            toWorker(msg, wf.transfer);
        }
        if (tell) { vscode.postMessage({ type: 'course', course: id }); }
        if (wros) { wros.select(id); }
        wroHeader();
        challengeHeader();
    }

    /** the Course list: the named courses, then the maps built here */
    function courseOptions() {
        const s = $('#course');
        if (!s) { return; }
        s.textContent = '';
        // a Rescue Maze level is one entry, whichever of its fields is open
        const listId = isMaze(courseId) ? courseId.split('#')[0] : courseId;
        const opt = (id, label, title) => { const o = el('option', { value: id, title }, label); if (id === listId) { o.selected = true; } return o; };
        // TNAV-1a (LINK_TAG_NAVIGATOR.md §4.2): the browser IDE's linked levels (cfg.linkCourses, empty on the desktop) are listed
        // greyed with the words why (cfg.linkDesktop); still pickable, to see the field - their Run challenge is refused (the host)
        const linked = (id) => (cfg.linkCourses || []).includes(id);
        // names15-1222p (#428 finding 4): a group's courses stand together in cfg.courses, under one heading; a course with none stands bare
        let group = '', box = s;
        for (const c of cfg.courses) {
            const g = c.group || '';
            if (g !== group) { group = g; box = g ? el('optgroup', { label: g }) : s; if (g) { s.append(box); } }
            const o = opt(c.id, linked(c.id) ? `${c.label} (VS Code desktop)` : c.label, linked(c.id) ? `${cfg.linkDesktop}. ${c.detail || ''}` : c.detail);
            if (linked(c.id)) { o.className = 'linkDesktop'; }
            box.append(o);
        }
        // a course no list shows, reached by its id (evn.simulator.setCourse: a `tiles:<codes>` chain), while it is on
        if (!courseId.startsWith('map:') && !cfg.courses.some((c) => c.id === listId)) {
            // #422.5: the stored course is a challenge whose name is not here yet: the list says so, never its id
            const soon = (cfg.levelsLate || cfg.levelsFailed) && courseId.startsWith('challenge:');
            // an own floor or track (#422.3) by its title, as its box says it: its id is a hash
            const mine = courseId.startsWith('challenge:own-') && cfg.challenge && cfg.challenge.levels.find((l) => `challenge:${l.id}` === courseId);
            s.append(mine ? opt(courseId, mine.title, 'Opened from its file (not in the list)') : soon ? opt(courseId, cfg.levelsLate ? 'Your challenge (loading…)' : 'Your challenge (its name did not load)', 'Its name and its task come with the other challenges') : opt(courseId, courseId, 'A course reached by its id (not in the list)'));
        }
        // the challenges come once the board is up (takeLevels); until then the list says so
        if (cfg.levelsLate) { s.append(el('option', { value: '', disabled: '' }, 'The challenges are loading…')); }
        if (maps.length) {
            s.append(el('optgroup', { label: 'Your maps' }, ...maps.map((m) => opt('map:' + m.name, m.name, m.studio ? 'a studio floor (the map builder)' : `${m.tiles.length} tiles (the map builder)`))));
        }
    }

    function place(pose) {
        if (pending.size) { showNote('The robot can be moved when no program is running.'); return; }
        handKeep();   // TR-1s hand path (D5): the last Run's hand path kept with the trail, once
        keepTrail();
        trail.length = 0;
        believed.length = 0; belText();
        timeClear();   // #420: the time marks go with the trail
        said.tipped = false; said.falls = 0;
        // put down where it is dropped, at the level it was picked up at where there is one (under a bridge, on the
        // floor), else on the highest thing there (the world decides)
        toWorker({ type: 'place', pose: pose && { x: pose.x, y: pose.y, heading: pose.heading, z: pose.z } });
    }
    const said = { tipped: false, falls: 0 };

    /* ---- snapshots --------------------------------------------------------------------------------------- */
    let lastTele = 0;
    /** ARM-1 (ARM_FIXED_BASE.md §5.2): a bolted robot without shafts whose wheels turn during a Run - said once a Run, on the
     *  note line only (never the program's output, a snapshot or a record); joined after a note already up (a Run's start
     *  warning, round 3 N3-1) */
    let boltSaid = false;
    function boltNote(s) {
        if (boltSaid || running === undefined || running === null || !hw.rig || !(AM.noteAnyRig || !(hw.rig.shaft && hw.rig.shaft.length))) { return; }
        const d = hw.driveBase, turn = (s.motors || []).some((m) => (m.port === d.leftPort || m.port === d.rightPort) && m.speed !== 0);
        if (!turn) { return; }
        boltSaid = true;
        const text = 'Bolted down: the chassis stays put; DriveBase turns its wheels in the air', n = $('#note');
        showNote(!AM.noteReplace && n && !n.hidden && n.textContent ? `${n.textContent} · ${text}` : text);
    }
    function onSnap(s) {
        posted = s;
        boltNote(s);
        if (s.hazards && s.hazards.engine) { postedBytes = s; }
        if (moved(snap, s)) { liveUntil = performance.now() + LIVE_MS; }
        snap = s;
        if (rigBad) { rigBad = false; rigLine(); }
        const last = trail[trail.length - 1];
        const p = s.pose;
        // a sample: [x, y, gap, left x, left y, right x, right y] - the axle's middle, the pen came up before it (nothing joins
        // it to the sample before), and the wheels' contact points (TRAILFRAC F3, lane jrelegance-1211c: O2.7's wheels' trails;
        // the middle +- axleTrack / 2 across the heading, the simulated robot's track). Pushed when the middle moved 3 mm; with
        // "Wheels too" on, when a wheel did too, so a spin on the spot draws (off: the samples as before the switch, r2 S1)
        // (#420: and its time, s from the measuring's start, and which Run: no start yet, or the clock went back (a worker
        // started again), it starts here, before the sample)
        if (p && Number.isFinite(s.t) && (TT.t0 === undefined || (TT.last && s.t < TT.last.t - 1e-9))) { timeBegin(s.t, p); }
        let pushed = false;
        if (tools.penNow) {
            const th = (p.heading * Math.PI) / 180, hh = ((rhw().driveBase || {}).axleTrack || 0) / 2, sn = Math.sin(th) * hh, cs = Math.cos(th) * hh;
            const lx = p.x - sn, ly = p.y + cs, rx = p.x + sn, ry = p.y - cs;
            const far = (a, b, c, d) => Math.hypot(a - c, b - d) > 3;
            if (!last || far(p.x, p.y, last[0], last[1]) || (tools.wheels && (far(lx, ly, last[3], last[4]) || far(rx, ry, last[5], last[6])))) {
                trail.push([p.x, p.y, tools.gap, lx, ly, rx, ry, Number.isFinite(s.t) && TT.t0 !== undefined ? s.t - TT.t0 : 0, TT.run]);
                tools.gap = false;
                pushed = true;
                if (trail.length > 4000) { trail.shift(); }
            }
        }
        timeSnap(s, pushed);
        eventsSnap(s);
        eachSnap(s);
        if (lit) { lit.offer(s.leds, led); }
        if (follow) { centreOn(s.pose); }
        hud();
        toolsShow();
        if (plot.on) { plotSnap(s); }
        linkRtf(s);
        draw();
        juniorRobot();
        const now = performance.now();
        if (now - lastTele > 100) { lastTele = now; vscode.postMessage({ type: 'tele', snap: teleSnap(s), led }); }
    }
    /** TC-3 (engine-e3 verifier v1 F5): the host's 10 Hz telemetry without a cone sensor's panel `rays` (61 ends and shares,
     *  ~4 KB a sensor; simPanel.ts reads a distance sensor's range and status only), as workerCore.ts filmMessage does */
    function teleSnap(s) {
        const D = s.distance;
        if (s.leds) { const { leds, ...r } = s; void leds; return teleSnap(r); }    // the robot's lights: only this page draws them
        if (!D || !D.some((d) => d.rays)) { return s; }
        return { ...s, distance: D.map(({ rays, ...e }) => { void rays; return e; }) };
    }

    function fmt(v, d = 0) { return Number.isFinite(v) ? v.toFixed(d) : '-'; }

    /** #436 finding 4 (lane sim15): the program's own clock beside the course's - the last Run's seconds from its start, stopped
     *  at its end; '-' with no Run since the robot was put down */
    function programClock() {
        setText($('#hP'), TT.p0 !== undefined && TT.last ? `${fmt((TT.p1 === undefined ? TT.last.t : TT.p1) - TT.p0, 1)} s` : '-');
    }
    /** #432 finding 5 (lane simstate16): the most of each course that one Run has done since the panel opened, beside the live
     *  readout. A Run counts from the course's start (its first tenth; on a loop, just short of the line too, counted from the line on):
     *  one that begins further on, or goes on from where the last one stopped, is no best. Laps count (lap 2, 30 % is 130 %).
     *  Kept by the course and its length, in this panel only: nothing is stored or sent */
    const courseBest = new Map();
    let courseRun;      // the Run in progress: { from: where it began, in courses, set at its first frame }
    function courseDone(pr) {
        const key = `${courseId}/${pr.total}`, at = pr.total ? pr.lap + pr.s / pr.total : 0;
        if (courseRun && pr.total) {
            if (courseRun.from === undefined || courseRun.key !== key) { courseRun.from = at; courseRun.key = key; }
            const near = geom && geom.loop && courseRun.from >= 0.9 && courseRun.from < 1, done = near ? at - 1 : at;
            if ((courseRun.from <= 0.1 || near) && done > (courseBest.get(key) || 0)) { courseBest.set(key, done); }
        }
        const best = pr.total ? courseBest.get(key) || 0 : 0;
        $('#hBestBox').hidden = !(best >= 0.005);
        setText($('#hBest'), geom && geom.loop ? `lap ${Math.floor(best) + 1}, ${fmt((best % 1) * 100, 0)} %` : `${fmt(Math.min(1, best) * 100, 0)} %`);
    }
    function hud() {
        if (!snap) { return; }
        const pr = snap.progress;
        const pct = pr.total ? Math.max(0, Math.min(100, pr.s / pr.total * 100)) : 0;
        setText($('#hT'), fmt(pr.clock, 1) + ' s');
        programClock();
        setText($('#hBat'), (snap.packMv / 1000).toFixed(2) + ' V');
        // a challenge level's judged line (kernel.line: progress.line, lane engine-e7-1204p) has no length on the HUD, only a distance
        setText($('#hLine'), pr.total || pr.line ? fmt(pr.d, 0) + ' mm' : '-');
        setText($('#hProg'), pr.total ? (geom && geom.loop ? `lap ${pr.lap + 1}, ${fmt(pct, 0)} %` : `${fmt(pct, 0)} %`) : '-');
        courseDone(pr);
        // #422 item 6: LIVE.hud = the numbers changed since the robot was last put down. The course's clock runs on over Runs, so a mark does too
        if (pr.clock === 0 && (pr.finished === null || pr.finished === undefined)) { LIVE.hud = LIVE.id === undefined ? [] : [...LIVE.now.keys()]; }
        setText($('#hFin'), pr.finished !== null && pr.finished !== undefined ? `finished in ${fmt(pr.finished, 2)} s${LIVE.hud.length ? ` (${LIVE.hud.join(', ')} changed while it ran)` : ''}` : '');
        const p = snap.pose;
        document.body.classList.toggle('has3d', !!(geom && geom.world3d));
        setText($('#hZ'), `${fmt(p.z || 0, 0)} mm, ${fmt(p.pitch || 0, 1)}° / ${fmt(p.roll || 0, 1)}°`);
        const hz = snap.hazards;
        if (hz) {
            // what happened to the robot, said once
            if (hz.tipped && !said.tipped) { said.tipped = true; showNote('The robot tipped over (Back to start puts it back).', true); }
            else if (hz.falls > said.falls) { said.falls = hz.falls; showNote('The robot went over an edge and dropped.'); }
        }
        // the bars: a row per sensor, range, IMU and moving motor - [label, bar width (or null: the IMU's heading), value]
        const rows = [];
        // jr-code7 (OQ 4883 (a)): on the Junior page a colour sensor's row is what the blocks read - the *colour* block's word
        // and the *brightness* block's number (the snapshot's colour / hsv, world.ts chipReading; page.js reading()), its bar
        // the brightness in the word's colour; the panel's row (the clear channel) everywhere else
        const JP = window.evnJuniorPage;
        // review jr-code7 r1 N4: with the teacher's tools open (body.jr-tools) the panel's own row, as the panel's tools show it
        const jrRead = document.body.classList.contains('junior') && !document.body.classList.contains('jr-tools') && JP && typeof JP.reading === 'function' ? JP.reading : null;
        for (const sn of snap.sensors) {
            const jr = jrRead && jrRead(sn);
            // rest462-1223p (walk20 L4): in the child's words too, no port and no motor numbers
            if (jr) { rows.push([snap.sensors.length > 1 ? `${jr.name} ${sn.port}` : jr.name, `width:${jr.v}%` + (jr.swatch ? `;background:${jr.swatch};box-shadow:inset 0 0 0 1px #111518` : ''), jr.text]); continue; }
            const v = sn.value[0];
            rows.push([`I2C ${sn.port}`, `width:${Math.max(0, Math.min(100, v))}%`, fmt(v, 0)]);
        }
        for (const d of snap.distance || []) {
            rows.push([`I2C ${d.port}`, `width:${d.range === null ? 0 : Math.min(100, d.range / 12)}%`, d.range === null ? '-' : `${d.range} mm`]);
        }
        if (snap.imu) { rows.push([`I2C ${snap.imu.port}`, null, `${fmt(snap.imu.heading, 0)}°`]); }
        for (const m of snap.motors) {
            if (jrRead || (m.mode === 'coast' && Math.abs(m.speed) < 1 && !isWheel(m.port))) { continue; }
            rows.push([`M${m.port}`, `width:${Math.min(100, Math.abs(m.speed) / 15)}%`, fmt(m.speed, 0) + '°/s']);
        }
        // each fitted servo: its shaft over its travel (continuous: its speed), 'stall' while a load holds it
        for (const sv of snap.servos || []) {
            rows.push([`S${sv.port}`, `width:${sv.range ? Math.max(0, Math.min(100, sv.angle / sv.range * 100)) : 0}%`, (sv.range ? fmt(sv.angle, 0) + '°' : fmt(sv.speed, 0) + '°/s') + (sv.stalled ? ' stall' : '')]);
        }
        barsTo($('#bars'), rows);
        const rf = snap.referee;
        refHud(rf && rf.kind !== 'wro' && rf.kind !== 'maze' ? rf : undefined);
        mazeHud(rf && rf.kind === 'maze' ? rf : undefined);
        wroCard(rf && rf.kind === 'wro' ? rf : undefined);
    }

    /* the RCJ Rescue Line referee (referee.ts): the score, the game clock, the lacks of progress, its last events */
    let refSet = { on: true }, refKey = '';
    function refSettings() {
        // merged, not replaced: the seed Randomise drew (refSet.wroSeed) and a run seed typed in #rSeed (refSet.seed) go
        // with every settings message (§6)
        refSet = { ...refSet, on: $('#rOn').checked, ramp: $('#rRamp').value, afterThree: $('#rSkip').value, press: $('#rPress').checked, lopStart: $('#rLopStart').value, calibration: Number($('#rCal').value) || 0 };
        toWorker({ type: 'referee', op: 'settings', settings: refSet });
    }
    /** #rSeed's change - the run's seed (referee.ts `seed`, rules 5.5.6): where victims carried out of the zone are put back
     *  at a lack of progress, the same seed, the same places. A whole number 0..4294967295 (refereeSettings' own bound)
     *  goes into refSet, so with every settings message from then on; anything else keeps the seed in use (1 until one is
     *  given) and the field shows it again (TODO RCJ P0 referee: "the panel has no run-seed control"). Until a seed is
     *  typed no `seed` is sent and the worker keeps REFEREE_DEFAULTS.seed (1): the settings messages of a panel nobody
     *  typed a seed in are bit for bit those before the field (rcjWorkerPin's pins, wroW3a P2) */
    function refSeedChange() {
        const f = $('#rSeed'), was = typeof refSet.seed === 'number' ? refSet.seed : 1;
        const t = String(f.value).trim(), v = Number(t);
        if (t !== '' && /^[0-9]+$/.test(t) && Number.isInteger(v) && v >= 0 && v <= 0xffffffff) { refSet = { ...refSet, seed: v }; } else { f.value = String(was); }
        refSettings();
    }
    function refHud(rf) {
        const card = $('#refCard');
        if (!card || (card.hidden = !rf)) { return; }
        const left = Math.max(0, rf.limit - rf.clock);
        setText($('#rScore'), `${rf.practice ? 'practice ' : ''}${fmt(rf.score, 2)} = (${rf.line} + ${rf.exit}) x ${fmt(rf.mult, 3)}${btimeNote()}`);
        const pr = $('#rPrac');
        if (pr) { pr.hidden = !rf.practice; setText(pr, rf.practice ? `practice: ${rf.practice}` : ''); }
        card.classList.toggle('off', !rf.on);
        setText($('#rClock'), !rf.on ? 'referee off' : rf.ended ? `ended (${rf.ended})` : `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}${rf.started ? '' : ' (from the first move)'}`);
        setText($('#rLop'), `${rf.lops}${rf.zoneLops ? ` (${rf.zoneLops} by the zone)` : ''}, attempt ${rf.attempt}, tile ${rf.step + 1} of ${rf.steps}`);
        // rest462-1223p (walk20 L8): a track with no evacuation zone has no victims to rescue
        { const v = $('#rVicRow'); if (v) { v.hidden = !((geom && geom.tiles) || []).some((t) => t.zone); } }
        setText($('#rVic'), `live ${rf.rescued.live}/2, dead ${rf.rescued.dead}/1`);
        const key = `${rf.game}|${rf.seq}|${rf.started}|${rf.log.length}`;
        if (key === refKey) { return; }
        refKey = key;
        $('#rLog').replaceChildren(...rf.log.slice(-6).map((e) => el('div', {}, `${fmt(e.t, 1)} s  ${e.text}${e.points !== undefined ? `  +${e.points}` : ''}`)));
    }

    /* Rescue Maze's referee (course/mazeLive.ts; docs/design/SIMULATOR_RCJ_MAZE_DESIGN.md section 8) */
    let mazeKey = '', mazeRan = '';
    function mazeHud(rf) {
        const card = $('#mazeCard');
        if (!card || (card.hidden = !rf)) { return; }
        const left = Math.max(0, rf.limit - rf.clock), time = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
        card.classList.toggle('off', !rf.on); card.classList.toggle('played', rf.run !== 'ready');
        $('#mOn').checked = !!refSet.on;
        setText($('#mScore'), `${rf.practice ? 'practice ' : ''}${rf.score} of ${rf.max}${btimeNote()}`);
        setText($('#mClock'), !rf.on ? 'referee off' : rf.run === 'ready' ? `${time} (from Run)` : time);
        setText($('#mField'), String(rf.field));
        setText($('#mLop'), String(rf.lops));
        const why = [rf.ended, rf.practice ? `practice: ${rf.practice}` : ''].filter(Boolean).join('; ');
        $('#mWhy').hidden = !why; setText($('#mWhy'), why);
        if (mazeRan === 'on' && rf.run === 'ended') { say(`The game is over: ${rf.practice ? 'practice, ' : ''}${rf.score} of ${rf.max} points${btimeNote()}. ${rf.ended}.`); }
        mazeRan = rf.run;
        const key = JSON.stringify([rf.field, rf.seq, rf.lines, rf.log, rf.says]);
        if (key === mazeKey) { return; }
        mazeKey = key;
        const n = (v) => (v > 0 ? `+${v}` : String(v));
        $('#mLines').replaceChildren(...rf.lines.map((l) => el('div', {}, `${l.label}: ${l.n === undefined ? '' : `${l.n}, `}${n(l.points)} points`)));
        $('#mLog').replaceChildren(...rf.log.map((e) => el('div', {}, `${fmt(e.t, 1)} s  ${e.text}${e.points !== undefined ? `  ${n(e.points)}` : ''}`)));
        $('#mSays').replaceChildren(...rf.says.map((t) => el('div', {}, t)));
    }
    function mazeRefToggle() { $('#rOn').checked = $('#mOn').checked; refSettings(); }
    /** the level's next field: the walls, tiles and victims drawn again */
    function mazeNext() {
        if (pending.size) { showNote('The field can be changed when no program is running.'); return; }
        const m = /#f(\d+)$/.exec(courseId);
        setCourse(`${courseId.split('#')[0]}#f${(m ? Number(m[1]) : 1) % 999999 + 1}`, true);
    }
    function mazeCard() {
        const v = (id, k, title) => el('span', { title }, el('span', { class: 'k' }, `${k} `), el('span', { class: 'v', id }, '-'));
        return el('div', { class: 'card ref', id: 'mazeCard', hidden: '' },
            el('div', { class: 'row' },
                v('mScore', 'score', 'The game\'s points, and the most that this field can give'),
                v('mClock', 'left', 'What is left of the game\'s 8 minutes'),
                v('mLop', 'LoP', 'Lacks of progress: each puts the robot back on its last checkpoint'),
                v('mField', 'field', 'Which of this level\'s fields is open'),
                foldBtn('mazeFold', 'mazeMore', 'Details', 'Show or hide the points, the last events and the referee\'s switch')),
            el('div', { class: 'v', id: 'mWhy', hidden: '' }),
            el('div', { class: 'log', id: 'mSays' }),
            el('div', { class: 'more', id: 'mazeMore' },
                el('div', { class: 'row' },
                    el('label', { title: 'The referee judges each Run: off, nothing is scored and the robot is never put back' }, el('input', { type: 'checkbox', id: 'mOn', checked: '', onchange: mazeRefToggle }), ' referee'),
                    el('button', { class: 'btn', type: 'button', title: 'Call a lack of progress: the robot is put back on its last checkpoint and the start button is pressed', onclick: () => toWorker({ type: 'referee', op: 'lop' }) }, 'Lack of progress'),
                    el('button', { class: 'btn', type: 'button', title: 'End the game now', onclick: () => toWorker({ type: 'referee', op: 'end' }) }, 'End game'),
                    el('button', { class: 'btn', type: 'button', id: 'mNext', title: 'Another field of this level: other walls, tiles and victims', onclick: mazeNext }, 'Next field')),
                el('div', { class: 'log', id: 'mLines' }),
                el('div', { class: 'log', id: 'mLog', title: 'A linear tile: a robot that follows one wall gets there. A floating tile: it does not, and a victim there pays three times' })));
    }

    /* the WRO RoboMission referee (wroReferee.ts; docs/SIMULATOR_WRO_DESIGN.md §6, §7): its card and its controls */
    /** a course with game blocks (the WRO table) */
    const gameCourse = () => !!(geom && geom.world3d && geom.world3d.games);
    /** the WRO referee checkbox: turning it on is refused while a program runs on a course with game blocks (§6, review
     *  r3 S6: it lays the field and puts the robot at the start); RCJ keeps today's toggle */
    function wroRefToggle() {
        const want = $('#wOn').checked;
        if (want && !refSet.on && pending.size && gameCourse()) {
            $('#wOn').checked = false;
            showNote('The referee can be turned on when no program is running.');
            return;
        }
        $('#rOn').checked = want;
        refSettings();
    }
    /** Randomise: the next seed (as the RCJ victims' builder), laid at the next Back to start, never under a run (§5) */
    function wroRandomise() {
        const rf = snap && snap.referee && snap.referee.kind === 'wro' ? snap.referee : undefined;
        // its own key: RCJ's `seed` (the victims' put-back) is never touched by a WRO Randomise (review r1 int S1)
        const base = typeof refSet.wroSeed === 'number' ? refSet.wroSeed : rf ? rf.laidSeed : 1;
        refSet = { ...refSet, wroSeed: base >= 0xfffffffe ? 0 : base + 1 };
        toWorker({ type: 'referee', op: 'settings', settings: refSet });
        wroSeedChip(rf);
    }
    /** End run (10.7.5, the team's STOP): the run ends once the robot stands still */
    function wroEndRun() { toWorker({ type: 'referee', op: 'end' }); }
    function wroSeedChip(rf) {
        const c = $('#wroSeed');
        if (!c) { return; }
        const laid = rf ? rf.laidSeed : undefined;
        const next = rf && typeof rf.nextSeed === 'number' ? rf.nextSeed : typeof refSet.wroSeed === 'number' ? refSet.wroSeed : laid;
        setText(c, laid === undefined ? `seed ${next === undefined ? 1 : next}` : `seed ${laid}${next !== undefined && next !== laid ? ` (next seed ${next})` : ''}`);
    }
    /** the card's hover notes for the course's mat (cfg.wroMats' `card`: course.ts WRO_MATS; SIMULATOR_WRO_ES_DESIGN.md
     *  §8.2 EL): its score, its missions, what the physics engine does not model there and the referee toggle's rules
     *  (review el r1 S2). Junior's equal the texts
     *  the card is built with below, so its card is unchanged */
    function wroCardNotes() {
        const m = (cfg.wroMats || []).find((w) => w.courses.includes(courseId));
        if (!m || !m.card) { return; }
        const set = (e, t) => { if (e && e.title !== t) { e.title = t; } };
        set($('#wScore') && $('#wScore').parentElement, m.card.score);
        set($('#wLines'), m.card.lines);
        set($('#wroCard .log'), m.card.engine);
        set($('#wOn') && $('#wOn').parentElement, m.card.toggle);
    }
    function wroCard(rf) {
        // the Board time box follows `posted`'s referee on every snap, a course without a WRO card's too (review btime
        // switch_r2 SF2: a pick away from a WRO run still on left it disabled)
        btimeGate();
        const card = $('#wroCard');
        const on = gameCourse();
        for (const id of ['wroRand', 'wroEnd', 'wroSeed']) { const b = $('#' + id); if (b) { b.hidden = !on; } }
        if (!card || (card.hidden = !on)) { return; }
        wroCardNotes();
        wroSeedChip(rf);
        $('#wOn').checked = !!refSet.on;
        card.classList.toggle('off', !rf);
        $('#wroEnd').disabled = !rf || rf.run !== 'on';
        if (!rf) { setText($('#wScore'), 'referee off'); setText($('#wClock'), '-'); setText($('#wLines'), ''); setText($('#wMarks'), ''); return; }
        const sc = rf.score;
        setText($('#wScore'), `${sc.total} / ${sc.max}${rf.run === 'on' ? ' (live)' : rf.run === 'ended' ? '' : ' (the field now)'}${btimeNote()}`);
        const left = Math.max(0, rf.limit - rf.clock);
        setText($('#wClock'), rf.run === 'on' ? `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} left${rf.programEnded || rf.endAsked ? ', ending when the robot stands still' : ''}`
            : rf.run === 'ended' ? `ended: ${rf.end}; time ${rf.time} s` : 'Run starts the 2 minutes');
        setText($('#wLines'), sc.missions.map((m) => `${m.mission} ${m.points}`).join(' · '));
        const marks = [...rf.illegal.map((x) => `illegal start: ${x}`)];
        if (rf.notFresh) { marks.push('not from the start field'); }
        if (rf.outside) { marks.push(rf.outside); }
        if (rf.lastFrame) { marks.push('scored from the last frame before the board was stopped'); }
        if (!rf.verifiable && rf.run === 'ended') { marks.push('not yet verifiable (no run record)'); }
        if (rf.previous) { marks.push(`the run before: ${rf.previous.total} points, ${rf.previous.time} s (${rf.previous.end})`); }
        setText($('#wMarks'), marks.join('; '));
    }

    /* The HUD is updated in place (performance ledger HT-62): a text is written only when it changes, and the bars'
     * rows are made again only when which rows there are changes (a sensor added, a motor starting or stopping) - else
     * each row's width and value are set where they differ. The same elements and attributes as making them anew. */
    function setText(e, text) { if (e && e.textContent !== text) { e.textContent = text; } }
    const barRows = new WeakMap();      // the bars element -> { sig: its rows' labels and kinds, cells: [bar <i>, value] per row }
    function barsTo(bars, rows) {
        if (!bars) { return; }
        const sig = rows.map((r) => (r[1] === null ? 'h:' : 'b:') + r[0]).join('|');
        const had = barRows.get(bars);
        if (had && had.sig === sig) {
            rows.forEach((r, i) => {
                const [bar, val] = had.cells[i];
                if (bar && bar.getAttribute('style') !== r[1]) { bar.setAttribute('style', r[1]); }
                setText(val, r[2]);
            });
            return;
        }
        bars.textContent = '';
        const cells = [];
        for (const [k, style, v] of rows) {
            const val = el('span', { class: 'v' }, v);
            if (style === null) {
                bars.append(el('span', { class: 'k' }, k), el('span', { class: 'v' }, 'heading'), val);
                cells.push([null, val]);
            } else {
                const bar = el('i', { style });
                bars.append(el('span', { class: 'k' }, k), el('div', { class: 'bar' }, bar), val);
                cells.push([bar, val]);
            }
        }
        barRows.set(bars, { sig, cells });
    }
    const isWheel = (p) => p === rhw().driveBase.leftPort || p === rhw().driveBase.rightPort;

    /* ---- drawing ----------------------------------------------------------------------------------------- */
    const canvas = el('canvas', { id: 'c', role: 'img', 'aria-label': 'The simulated robot on its course' });
    const ctx = canvas.getContext('2d');
    const view = { cx: 0, cy: 0, k: 0.5 };
    let userView = false;
    let dpr = 1;

    function resize() {
        if (mode3d) { draw(); }
        dpr = window.devicePixelRatio || 1;
        const r = canvas.getBoundingClientRect();
        canvas.width = Math.max(1, Math.round(r.width * dpr));
        canvas.height = Math.max(1, Math.round(r.height * dpr));
        if (!userView) { fit(); }
        draw();
    }

    function fit() {
        const b = builder() ? draftBounds() : geom && geom.bounds;
        if (!b) { return; }
        const [x0, y0, x1, y1] = b;
        const r = canvas.getBoundingClientRect();
        // walk21 L10: the readouts over the field covered the top of a maze beside an editor. Where the course, drawn over the
        // whole canvas, would reach under them, it is drawn below them or to their right, if that leaves it FIT_KEEP of its
        // size or more; else over the whole canvas, as before (a card of a check or a challenge open)
        const scale = (w, h) => Math.min(w / (x1 - x0), h / (y1 - y0)) * 0.95, whole = scale(r.width, r.height);
        const box = $('.hud') && $('.hud').getBoundingClientRect(), R = box ? box.right - r.left + 4 : 0, B = box ? box.bottom - r.top + 4 : 0;
        let k = whole, left = 0, top = 0;
        hudSeen = box ? box.height : 0;
        if (box && box.width > 0 && box.height > 0 && R > 4 && B > 4 && box.left < r.right && box.top < r.bottom
            && (r.width - (x1 - x0) * k) / 2 < R && (r.height - (y1 - y0) * k) / 2 < B) {
            const under = scale(r.width, r.height - B), beside = scale(r.width - R, r.height), best = Math.max(under, beside);
            if (best >= FIT_KEEP * whole) { k = best; if (under >= beside) { top = B; } else { left = R; } }
        }
        view.k = Math.max(0.02, k);
        view.cx = (x0 + x1) / 2 - left / 2 / view.k;
        view.cy = (y0 + y1) / 2 + top / 2 / view.k;
        if (follow && jrPhone()) {
            view.k = Math.max(view.k, JR_NEAR);
            if (snap) { centreOn(snap.pose); }
        }
    }
    /** phone449-1223p: px a mm on the Junior page in a small window: its robot, 200 mm wide, is 32 px there; a whole street in a
     *  phone's width made it 8. The view goes with it */
    const JR_NEAR = 0.16;
    const jrPhone = () => jrOn() && (document.body.classList.contains('jr-drawer') || (window.innerHeight <= 440 && window.innerWidth <= 940));
    /** the followed robot in the middle of the view. In the Junior page's drawer, or in a window as low as a phone held sideways, the view stays on the course (half of it was empty
     *  floor: phone449-1223p): where all of it (its length, its width) is seen the view does not move, and it stops at the course's
     *  edge; an edge without a wall goes along with a robot that drives past it (review r1 B1). There the picture is the part of
     *  the canvas below the readouts, which lay over the robot (S4), or beside them, where that is JR_ROOM or more */
    function centreOn(p) {
        const b = jrPhone() && !builder() && geom && geom.bounds;
        if (!b) { view.cx = p.x; view.cy = p.y; return; }
        const W = canvas.width / dpr, H = canvas.height / dpr, box = $('.hud') && $('.hud').getBoundingClientRect(), r = canvas.getBoundingClientRect();
        const low = box && box.height > 0 ? Math.max(0, box.bottom - r.top + 4) : 0, far = low ? Math.max(0, box.right - r.left + 4) : 0;
        const top = H - low >= JR_ROOM ? low : 0, left = !top && W - far >= JR_ROOM ? far : 0;
        const on = (v, lo, hi, px) => { const a = Math.min(lo, v - JR_PAST), z = Math.max(hi, v + JR_PAST), w = px / view.k / 2; return 2 * w >= z - a ? (a + z) / 2 : Math.min(z - w, Math.max(a + w, v)); };
        view.cx = on(p.x, b[0], b[2], W - left) - left / 2 / view.k;
        view.cy = on(p.y, b[1], b[3], H - top) + top / 2 / view.k;
    }
    const JR_PAST = 150;       // mm of floor kept beyond a robot's middle
    const JR_ROOM = 44;        // px: the least room for the robot, 32 px, and a little floor round it
    /** the readouts' box changed after the fit (another course's referee, a line more): fitted again, never while a card is
     *  open, the learner's own view kept. While a program runs only when it grew, so a number's width does not move the
     *  floor to and fro */
    const FIT_KEEP = 0.65;
    let hudSeen = 0;
    function hudSized() {
        if (userView || follow || mode3d || $('.hud .chal:not([hidden]), .hud .chk:not([hidden])')) { return; }
        const d = $('.hud').getBoundingClientRect().height - hudSeen;
        if (d > 1 || (d < -1 && !pending.size)) { fit(); draw(); }
    }

    /** world mm -> canvas px (y up in the world, down on the screen) */
    function sx(x) { return (canvas.width / 2 + (x - view.cx) * view.k * dpr); }
    function sy(y) { return (canvas.height / 2 - (y - view.cy) * view.k * dpr); }
    function wx(px) { return (px * dpr - canvas.width / 2) / (view.k * dpr) + view.cx; }
    function wy(py) { return view.cy - (py * dpr - canvas.height / 2) / (view.k * dpr); }

    let raf = 0;
    /* simstall (2026-11-12): a page that presents below the display's rate (a frame a snapshot, every ~33 ms) has its
     * Present held ~0.4 s every 1-4 s by Chromium's DirectComposition swap chain on some GPUs (the Razer's Iris Plus;
     * VS Code's webview and the hosted IDE alike; a bare canvas page at 34 ms does it, one at every vsync never does).
     * So while the world is live - a program running, or the robot or a motor moved in the last LIVE_MS (onSnap) - the
     * panel draws on every display frame; an idle panel stays idle. Timed by the frame's own clock: a frame time of 0
     * (a test's stand-in requestAnimationFrame) never asks for the next one */
    const LIVE_MS = 250;
    let liveUntil = 0;
    function draw() { if (!raf) { raf = requestAnimationFrame(onFrame); } }
    function onFrame(t) {
        raf = 0;
        if (mode3d && !builder()) { v3.setSnap(snap); grid3d(); if (lit) { v3.setLights(lit.at.is); } v3.render(); } else { paint(); }
        if (t > 0 && (running !== undefined || t < liveUntil)) { draw(); }
    }
    /** a snapshot that moved the robot by more than this (mm, deg) or a motor by more than MOVED_DEG is live; a motor
     *  holding after run_angle (then=HOLD) hunts by up to ~0.15 deg a snapshot, and both wheels held right after dc() move
     *  the pose by up to ~0.06 mm a snapshot (review r1 S1, r2 S1'): neither may keep an idle panel live */
    const MOVED_POSE = 0.1, MOVED_DEG = 0.5;
    /** the snapshot moved something the panel draws (the robot's pose, a motor's angle): the next LIVE_MS are live */
    function moved(a, b) {
        if (!a || !b) { return true; }
        const p = a.pose, q = b.pose, far = (u, v, d) => Math.abs((u || 0) - (v || 0)) > d;
        if ([p.x - q.x, p.y - q.y, p.heading - q.heading, (p.z || 0) - (q.z || 0), (p.pitch || 0) - (q.pitch || 0), (p.roll || 0) - (q.roll || 0)].some((d) => Math.abs(d) > MOVED_POSE)) { return true; }
        const m = a.motors || [], n = b.motors || [];
        return m.length !== n.length || m.some((x, i) => far(x.angle, n[i].angle, MOVED_DEG));
    }

    /** the wheels' width, mm: hardware.ts TYRE_MM (OQ 507: the LEGO 32019's 20 mm) - the 3D view's body (body3) and the plan's
     *  wheels; test_simulator.js simModels pins it to TYRE_MM */
    const TYRE_MM = 20;
    /* ---- the 3D view (media/sim/view3d.js) ---- */
    const canvas3d = el('canvas', { id: 'c3', role: 'img', 'aria-label': 'The simulated robot on its course, in 3D', hidden: '' });
    const v3 = window.EVN3D ? window.EVN3D.create(canvas3d) : undefined;
    let mode3d = false;
    if (v3 && v3.ok) { v3.seesawDeg = (cfg.seesaw || {}).deg; v3.seesawT = (cfg.seesaw || {}).t; v3.onChange = draw; v3.onFollowOff = () => { follow = false; toggled($('#followBtn'), follow); }; }
    /** the body as the 3D view draws it (hardware.ts bodyOf) */
    function setJuniorSides(m) {
        const W = window.evnJuniorWristband;
        if (!W) { return; }
        try { jrSides = m.on === false || m.shape === null ? null : W.sides(m.shape); } catch (e) { jrSides = null; showNote(`Junior's sides: ${e && e.message || e}`, true); }
        if (v3) { v3.setHw(rhw(), body3()); }
        if (cams.worker) { camHw(); }
        draw();
    }
    /** The Junior layout's view of the panel (JR_DESIGN.md JD-1, JD-6, JD-4's `show`; JR2a: media/junior/page.js): the
     *  panel's own functions, nothing of the page's in here */
    const juniorApi = {
        post: (m) => vscode.postMessage(m),
        place: (pose) => place(pose),
        // jr-code7 (`show: nudge-pad`, OQ 6481): `mm` along the robot's own heading (+ forward), `deg` of heading (+ to the
        // left), from where the robot is: putRobot's path (a running program refused, the course's bounds), as TRAIL's nudges
        nudge: (mm, deg) => {
            if (!snap) { return false; }
            const p = snap.pose, h = p.heading * Math.PI / 180;
            return putRobot({ x: p.x + mm * Math.cos(h), y: p.y + mm * Math.sin(h), heading: p.heading + deg }, true);
        },
        start: () => (geom && geom.start ? { x: geom.start.x, y: geom.start.y, heading: geom.start.heading } : null),
        running: () => pending.size > 0,
        set3d: (on) => set3d(on),
        in3d: () => mode3d,
        follow: (on) => { follow = !!on; toggled($('#followBtn'), follow); if (v3) { v3.follow = follow; } if (!follow) { userView = false; fit(); } draw(); },
        following: () => follow,
        /** the view as the page opened it (walk21 C19: a slide of the finger moves the floor away from the robot, and turns
         *  Follow off): the whole course, Follow as `on` says, the 3D camera on the start; the robot is place()'s */
        viewHome: (on) => {
            juniorApi.follow(!!on);
            userView = false; fit();
            if (v3 && v3.ok && v3.geom && geom) { v3.home(geom.start); }
            draw();
        },
        // review pub-g2 r1 S4: the Tools pane's *Grid every* box and spacing follow the grid the Junior page sets (a lesson's
        // show: [grid], and the panel's own grid put back at close), so the box never reads ticked with no lines drawn
        // jr-ide5: `squares` (the Junior page's show: grid) puts the start in the middle of a square (gridOffset)
        grid: (mm, squares) => { tools.grid = Number(mm) || 0; tools.gridSquares = !!squares && tools.grid > 0; gridBoxes(); draw(); },
        gridMm: () => tools.grid || 0,
        // ARM-4 (ARM_FIXED_BASE.md §3 "When it shows"): the Tools pane's *Workspace* box, ticked or not, as a click on it
        workspace: (on) => { if (!AM.apiOff) { setWs(!!on); } },
        workspaceOn: () => tools.ws.on,
        pen: (down) => { tools.pen = tools.penNow = !!down; toWorker({ type: 'trail', op: 'pen', down: !!down }); },
        penDown: () => !!tools.pen,
        sides: (m) => setJuniorSides(m),
        // JR2b (media/junior/step.js): the trace's and the film's route through the panel's own functions
        replay: (m) => onWorker(m, worker, true),
        send: (m, transfer) => toWorker(m, transfer),
        // a film's Stop: its exec out of every queue it may still wait in (held behind a course landing, the outbox of a
        // starting worker: review jr2b_r1 S2), answered once; the worker started again from the frame shown (restart()). An
        // exec still running before the film's own (S1) is the one restart() answers and stops, as the panel's Stop does
        // (review jr2b_r2 S2): an exec found still queued with nothing running never reached a worker: it is answered here
        // and no worker is started again (a start already under way would make a second)
        filmStop: (id) => {
            let queued = false;
            for (const q of [held, outbox]) { for (let i = q.length - 1; i >= 0; i--) { const x = q[i] && q[i].m ? q[i].m : q[i]; if (x && x.type === 'exec' && x.id === id) { q.splice(i, 1); queued = true; } } }
            const ki = 'Traceback (most recent call last):\n  File "<stdin>", in <module>\nKeyboardInterrupt: \n';
            if (running === undefined && queued) { pending.delete(id); if (!pending.size) { setStatus('', 'idle'); } vscode.postMessage({ type: 'done', id, err: ki }); return; }
            if (running === undefined) { running = id; } else if (running !== id) { pending.delete(id); vscode.postMessage({ type: 'done', id, err: ki }); }
            restart();
        },
        ctl: () => ctl,
        live: () => live,
        stepLive: () => jrStepLive,
        speed: () => speed,
        // jr-rounds (OQ 1712 (b)): the Junior page's Ready and Next round on a Junior rounds level, the panel's own round loop
        roundGo: () => { if (chLevelRun && chLevelRun.junior) { chRoundGo(); } },
        roundNext: () => { if (chLevelRun && chLevelRun.junior) { chRoundNext(); } },
        // jrjunior-1211c (TR-J, CHK-J; media/junior/measure.js): the robot's pose now, its front (mm ahead of the axle), the
        // colour sensors' snapshot entries; the page's marks drawn on the floor after the panel's own tools (overlay(draw):
        // draw(ctx, device px per mm, dpr) in the world's frame, null to stop), and a press on the floor offered to the page
        // first (floor({ down(x, y, mm per CSS px) -> true to take it, move(x, y), up(x, y) }), null to stop)
        pose: () => (snap && snap.pose ? { x: snap.pose.x, y: snap.pose.y, heading: snap.pose.heading } : null),
        front: () => robotShape().front,
        sensors: () => (snap && Array.isArray(snap.sensors) ? snap.sensors.map((sn) => ({ port: sn.port, colour: sn.colour, hsv: Array.isArray(sn.hsv) ? sn.hsv.slice() : null })) : []),
        overlay: (fn) => { jrOverlay = typeof fn === 'function' ? fn : null; draw(); },
        floor: (h) => { jrFloor = h && typeof h.down === 'function' ? h : null; if (drag && drag.mode === 'jr') { drag = undefined; } },
        redraw: () => draw(),
        // lane jrplay-1218p (media/junior/play.js, JR_DESIGN.md JD-17): a point of the page (clientX, clientY) on the 2D floor,
        // in the world's frame (mm, y up), or null off the floor's canvas or in the 3D view: where a thing dragged from the
        // play floor's tray is put down
        toWorld: (clientX, clientY) => {
            if (mode3d || canvas.hidden) { return null; }
            const r = canvas.getBoundingClientRect();
            const ox = Number(clientX) - r.left, oy = Number(clientY) - r.top;
            if (!(r.width > 0 && r.height > 0) || !(ox >= 0 && oy >= 0 && ox <= r.width && oy <= r.height)) { return null; }
            return { x: wx(ox), y: wy(oy) };
        },
    };
    /** jrjunior-1211c: the Junior page's floor marks and floor presses (juniorApi.overlay / floor), only in its layout */
    let jrOverlay = null, jrFloor = null;
    const jrOn = () => document.body.classList.contains('junior');
    /** JR5 (JR_DESIGN.md JD-9; media/junior/voice.js): the robot's wheel speeds (deg/s) and LED to the Junior page, for
     *  the motor hum and the tone with each flash; only while the Junior layout is open */
    function juniorRobot() {
        const J = window.evnJuniorPage;
        if (!J || typeof J.robot !== 'function' || !document.body.classList.contains('junior')) { return; }
        J.robot({ led, wheels: snap && snap.motors ? snap.motors.filter((m) => isWheel(m.port)).map((m) => m.speed) : [],
            // jrjunior-1211c (media/junior/measure.js): the pose of each snapshot, for a Run's path through the pair's flags
            pose: snap && snap.pose ? { x: snap.pose.x, y: snap.pose.y, heading: snap.pose.heading } : null });
    }
    function body3() {
        const sh = robotShape(), c = rhw().chassis || {};
        const b = { front: sh.front, rear: -sh.rear, width: 2 * sh.half, height: c.height ?? 100, clearance: c.clearance ?? 10, caster: sh.caster, tyre: TYRE_MM };
        // Junior's sides in 3D (JR4): wristband.js parts3d's panels and mark, drawn by render3d.js robot() (the cameras too)
        if (jrSides && window.evnJuniorWristband) { b.sides = window.evnJuniorWristband.parts3d(b, jrSides, sh.db.wheelDiameter); }
        return b;
    }
    /** a body rig course's machine in 3D (media/sim/rig3d.js, beside this file): read the first time 3D is open on one; the line
     *  under the view says what it does not draw. `rigOld`: the snapshot of the course before (view3d.js setRig); `rigBad`: the pick of this
     *  course, or the worker's start on it, failed, so no snapshot says where its machine stands (until one comes) */
    let rigLate = null, rigOld = null, rigBad = false;
    function rig3d() {
        if (!v3 || !v3.ok) { return; }
        v3.setRig(bodyRig, rigOld);
        if (bodyRig && mode3d && !window.EVNRig3D && !rigLate) {
            rigLate = new Promise((res, rej) => {
                const s = document.createElement('script');
                if (nonce) { s.nonce = nonce; }
                s.src = ownSrc.replace(/sim\.js(?=$|[?#])/, 'rig3d.js');
                s.onload = res; s.onerror = rej;
                document.head.append(s);
            }).catch(() => { rigLate = null; }).then(() => { rigLine(!window.EVNRig3D); draw(); });
        }
        rigLine();
    }
    function rigLine(failed) {
        const n = $('#rigLine'), R = window.EVNRig3D;
        n.textContent = !bodyRig ? '' : rigBad ? 'This course did not start, so its machine is not drawn. Pick another course, then this one again.' : R ? R.line(bodyRig) : failed ? 'This machine could not be drawn in 3D. The 2D view shows where it stands.' : 'Loading the machine…';
        n.hidden = !bodyRig;
    }
    /** the grid overlay in the 3D view (rest462-1223p): the 2D view's own lines (gridDraw), handed over when they change */
    let grid3dWas = '';
    function grid3d() {
        const g = tools.grid && geom && geom.bounds ? { mm: tools.grid, at: gridOffset(tools.grid), bounds: geom.bounds } : null, key = JSON.stringify(g);
        if (key !== grid3dWas) { grid3dWas = key; v3.setGrid(g); }
    }
    function set3d(on) {
        if (on && !(v3 && v3.ok)) { showNote('The 3D view needs WebGL, which this window does not have.'); }
        mode3d = !!on && !!v3 && v3.ok;
        canvas.hidden = mode3d; canvas3d.hidden = !mode3d;
        toggled($('#view3dBtn'), mode3d);
        if (mode3d) { v3.setHw(rhw(), body3()); rig3d(); v3.setSnap(snap); if (geom) { v3.setGeom(geom, snap && snap.pose); } v3.follow = follow; }
        document.body.classList.toggle('in3d', mode3d);
        timeText();   // its words name the view the mark is in (errText)
        draw();
    }

    /* ---- the virtual cameras (docs/SIMULATOR_SBC_DESIGN.md §2-§3) ----
     * Their worker (dist/sim/camworker.js: the 3D view's scene, media/sim/render3d.js, drawn from each camera and JPEG /
     * PNG encoded there) renders each frame the simulation worker captured at its simulated time; the bytes go on to the
     * extension, whose HTTP stream (src/sim/camServer.ts) publishes a frame once the simulation has released it (its
     * t_avail passed). The preview shows the first camera's newest frame, the stream's address is in the configurator. */
    const cams = { worker: null, starting: null, kind: undefined, reason: '', server: null, stats: new Map(), preview: false, pvBusy: false, pv: [], pvRel: null, hsv: null };
    /** the previewed camera's frames rendered and not yet released: the preview shows a frame at its release (its
     *  simulated t_avail), as the stream publishes it, never earlier (review rcjcam r1 should-fix 5); at most PV_MAX */
    const PV_MAX = 64;
    /** WebGL in an OffscreenCanvas as this page has it (the camera worker's own probe replaces it once it has run).
     *  Probed once per page and its context released at once (WEBGL_lose_context): Chromium keeps 16 live WebGL
     *  contexts and drops the oldest - the 3D view's - past that, and Configure's every rebuild asks (review rcjcam r1 B1) */
    let camGl;
    function camGlHere() {
        if (camGl !== undefined) { return camGl; }
        camGl = null;
        try {
            if (typeof OffscreenCanvas === 'undefined') { return camGl; }
            for (const kind of ['webgl2', 'webgl']) {
                const gl = new OffscreenCanvas(4, 4).getContext(kind);
                if (!gl) { continue; }
                const lose = gl.getExtension('WEBGL_lose_context');
                if (lose) { lose.loseContext(); }
                camGl = kind;
                break;
            }
        } catch (e) { /* no WebGL here */ }
        return camGl;
    }
    /** why a robot's cameras cannot be applied in this window, or '' (design §2.4: no WebGL, no cameras) */
    function camRefusal(h) {
        if (!(h.cameras || []).length) { return ''; }
        const kind = cams.kind !== undefined ? cams.kind : camGlHere();
        return kind ? '' : `Cameras need WebGL in a Web Worker, which this window does not have${cams.reason ? ` (${cams.reason})` : ' (a blocklisted GPU or a remote desktop)'}: remove the cameras to apply.`;
    }
    /** Frame folder… (CC-9, course/frameFolder.ts): the worker's frame jobs rendered one at a time through a camera worker of the
     *  folder's own (camWorker.ts, the live cameras' untouched), each frame's PNG and job.json to the host, which writes them.
     *  The camera worker's FrameSlot drops a request a newer one replaces, so each frame is asked only after the last came */
    /** the frame-jobs / report-score asks on their way to the worker (f<id>, r<id>): a reply is taken once, and only for these */
    const frameAsks = new Set();
    // route A (CFD §23.11.2): each Frame folder ask's folder tag (the host's), for its feed level's job.json - set just after
    // frameFolderAsk is called (its first await comes before the tag is read), so the frame-folder-go case's text is CC-10's
    const frameTags = new Map();
    /** a frame not back in this long fails the folder (camWorker.ts drops a frame whose camera could not be made: r1 S2) */
    const FRAME_MS = 30000;
    /** a frame folder's worker answering nothing in this long fails its ask (it builds ten Worlds: well under a second) */
    const FRAME_ASK_MS = 60000;
    /** CC-10 (design D6; review c1-measure r1 S1's real fix): one Frame folder… / Score report… ask in a fresh worker of its own
     *  (src/sim/frameFolderWorker.ts: no Python, one message), its reply taken only from that worker, with that ask's random
     *  token and a live ask id (frameAsks); then the worker ends */
    let frameWorkerBlob;
    async function frameFolderAsk(ask) {
        let w, timer;
        const end = () => { clearTimeout(timer); if (w) { w.terminate(); w = undefined; } };
        const fail = (why) => {
            end();
            frameTags.delete(ask.id);
            courseRefused(why);
            if (ask.type === 'frame-jobs') { if (frameAsks.delete(`f${ask.id}`)) { vscode.postMessage({ type: 'frame-folder-write', id: ask.id, error: why }); } }
            else if (frameAsks.delete(`r${ask.id}`)) { showNote(`PRACTICE: no score - ${why}`); }
        };
        try {
            // the bundle fetched and made a blob URL once, as the challenge worker's (review c1-cc10 r1 S2)
            if (!frameWorkerBlob) {
                const r = await fetch(cfg.frameFolderWorkerUrl);
                if (!r.ok) { throw new Error(`framefolderworker.js: ${r.status}`); }
                frameWorkerBlob = URL.createObjectURL(new Blob([await r.text()], { type: 'text/javascript' }));
            }
            const token = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
            w = new Worker(frameWorkerBlob, { type: 'module', name: 'EVN frame folder jobs' });
            const me = w;
            timer = setTimeout(() => fail(`the frame folder's worker sent nothing for ${FRAME_ASK_MS / 1000} s`), FRAME_ASK_MS);
            w.onerror = (ev) => fail(ev.message || 'the frame folder\'s worker did not start');
            w.onmessage = (ev) => {
                const m = ev.data;
                if (w !== me || !m || m.token !== token || m.id !== ask.id) { return; }
                end();
                switch (m.type) {
                    // the folder's frame jobs, rendered here and written by the host; Score report's line (CC-9)
                    // a refused level text named in the reply is not kept (review w11-slim r1 S2)
                    case 'frame-jobs': if (frameAsks.delete(`f${m.id}`)) { void frameFolderRender(m); } courseRefused(m.error); return;
                    case 'report-score': if (frameAsks.delete(`r${m.id}`)) { practiceNote(m.line); } courseRefused(m.line); return;
                }
            };
            // w10-slim: the ask's level files (Frame folder: the current version; Score report: the report's and the current)
            const crs = await courseFiles(ask.type === 'report-score' ? jobCourseKeys({ level: ask.level, version: ask.version }) : courseKeys(`challenge:${ask.level}`));
            if (w !== me) { return; }
            const tag = ask.type === 'frame-jobs' ? frameTags.get(ask.id) : undefined;
            frameTags.delete(ask.id);
            w.postMessage({ ...ask, token, ...crs, ...(typeof tag === 'string' ? { tag } : {}) });
        } catch (e) { fail(String(e && e.message || e)); }
    }
    async function frameFolderRender(m) {
        const fail = (why) => { vscode.postMessage({ type: 'frame-folder-write', id: m.id, error: why }); };
        if (m.error) { fail(m.error); return; }
        let fw;
        try {
            const r = await fetch(cfg.camWorkerUrl);
            if (!r.ok) { throw new Error(`camworker.js: ${r.status}`); }
            fw = new Worker(URL.createObjectURL(new Blob([await r.text()], { type: 'text/javascript' })), { name: 'EVN frame folder' });
            let waiting = null;
            fw.onmessage = (ev) => { const w = waiting; if (w && w(ev.data)) { waiting = null; } };
            const next = (want) => new Promise((resolve, reject) => {
                const timer = setTimeout(() => { waiting = null; reject(new Error(`the frame folder's camera sent nothing for ${FRAME_MS / 1000} s`)); }, FRAME_MS);
                waiting = (d) => {
                    if (d.op === 'error' || d.op === 'held' || want(d)) { clearTimeout(timer); }
                    if (d.op === 'error') { reject(new Error(`the frame folder's camera: ${d.message}`)); return true; }
                    if (d.op === 'held') { reject(new Error('the frame folder\'s camera held the frame')); return true; }
                    if (!want(d)) { return false; }
                    resolve(d); return true;
                };
            });
            fw.postMessage({ op: 'init' });
            const ready = await next((d) => d.op === 'ready');
            if (!ready.kind) { throw new Error(`cameras need WebGL in a Web Worker: ${ready.reason || 'none here'}`); }
            fw.postMessage({ op: 'models', models: window.EVNModels || {} });
            const frames = [];
            for (const j of m.jobs) {
                // route A (CFD §23.11.2): a feed folder's frames - without the robot's body, the run's geometry once, matched by k
                fw.postMessage({ op: 'hw', hw: j.hw, body: j.body, seesaw: cfg.seesaw, bodyless: j.bodyless === true });
                if (j.geom) { fw.postMessage({ op: 'geom', geom: j.geom }); }
                fw.postMessage({ op: 'frame', ...j.frame });
                const f = await next((d) => d.op === 'frame' && d.run === j.frame.run && (m.objects === undefined || d.k === j.frame.k));
                if (f.mime !== 'image/png') { throw new Error(`frame ${j.run} came as ${f.mime}, not PNG`); }
                frames.push({ name: j.name, bytes: new Uint8Array(f.bytes) });
            }
            vscode.postMessage({ type: 'frame-folder-write', id: m.id, level: m.level, version: m.version, runs: m.runs, ...(m.objects !== undefined ? { objects: m.objects } : {}), hw: m.hw, job: m.job, frames });
        } catch (e) { fail(String(e && e.message || e)); }
        finally { if (fw) { fw.terminate(); } }
    }
    /** the robot's cameras changed (or the board started): the camera worker started, told, or ended */
    function camHw() {
        const on = (rhw().cameras || []).length > 0;
        const b = $('#camBtn');
        if (b) { b.hidden = !on; }
        if (!on) { camStop(); return; }
        if (!cams.worker) {
            if (cams.starting) { return; }
            cams.starting = fetch(cfg.camWorkerUrl).then((r) => { if (!r.ok) { throw new Error(`camworker.js: ${r.status}`); } return r.text(); }).then((text) => {
                cams.starting = null;
                if (!(rhw().cameras || []).length) { return; }
                cams.worker = new Worker(URL.createObjectURL(new Blob([text], { type: 'text/javascript' })), { name: 'EVN cameras' });
                cams.worker.onmessage = (ev) => onCamWorker(ev.data);
                cams.worker.postMessage({ op: 'init' });
                // the robot's models the page loaded (simPanel.ts SIM_MODELS): the cameras draw them (OQ 493)
                cams.worker.postMessage({ op: 'models', models: window.EVNModels || {} });
                camHw();
            }).catch((e) => { cams.starting = null; showNote(`The cameras could not start: ${e && e.message || e}`, true); });
            return;
        }
        cams.worker.postMessage({ op: 'hw', hw: rhw(), body: body3(), seesaw: cfg.seesaw });
        camGeom();
    }
    function camStop() {
        if (cams.worker) { cams.worker.terminate(); cams.worker = null; }
        cams.stats.clear();
        cams.preview = false;
        // the cameras gone closes the preview: its pause ends with it (review bcam_r3_read B1)
        if (cams.hsv) { cams.hsv.release(); }
        camStLine();
        const pv = $('#camPv');
        if (pv) { pv.hidden = true; }
        const b = $('#camBtn');
        toggled(b, false);
    }
    function camGeom() {
        if (!cams.worker) { return; }
        // the WRO floor's texture first (render3d.js Scene3D.setFloor), then the course
        const wro = wroCur();
        if (wro) { const f = wro.link.current(); cams.worker.postMessage({ op: 'floor', floor: f ? f.texture : null }); }
        if (geom) { cams.worker.postMessage({ op: 'geom', geom }); }
    }

    /* ---- the WRO mat (docs/SIMULATOR_WRO_DESIGN.md §3.2; media/sim/wroMat.js) ----
     * Load WRO mat... (the extension's file picker) and Forget, on a WRO course only, refused while a program runs;
     * the stored mat rendered again when the panel first shows that course. One loader and FloorLink per mat
     * (cfg.wroMats; SIMULATOR_WRO_ES_DESIGN.md §2.1, EN4 part 2: Junior's two ids share Junior's): the floor's copies - the
     * simulation worker's raster, the 3D view's and the cameras' texture, the 2D image - follow the current course's.
     * Every message to and from the host and the simulation worker names its mat (`mat`, `wroMat`). */
    function canvas2d(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    const wros = window.EVNWroMat && cfg.wroMats ? new window.EVNWroMat.WroCourses(cfg.wroMats, (w, others, active, othersBusy) => {
        const mat = new window.EVNWroMat.WroMat({
            wro: w, others, othersBusy, urls: { pdf: cfg.pdfUrl, worker: cfg.pdfWorkerUrl, nonce }, canvas2d,
            // the engine's own scale check (dist/sim/wroscale.js) on the raster, before any copy of the floor changes
            checkRaster: window.EVNWroScale ? (r) => window.EVNWroScale.scaleEnds(r, w.size[0], w.size[1], w.scaleBoxes) : undefined,
            running: () => pending.size > 0,
            host: {
                keep: (sha256) => vscode.postMessage({ type: 'wro-mat-keep', mat: w.key, sha256 }),
                refused: (sha256) => vscode.postMessage({ type: 'wro-mat-refused', mat: w.key, sha256 }),
                forget: () => vscode.postMessage({ type: 'wro-mat-forget', mat: w.key }),
            },
            onChange: () => link.changed(),
        });
        const link = new window.EVNWroMat.FloorLink(mat, {
            post: (m, transfer) => toWorker({ ...m, mat: w.key }, transfer), view3d: () => (v3 && v3.ok !== false ? v3 : null), camWorker: () => cams.worker,
            redraw: () => draw(), active,
        });
        return { mat, link };
    }) : undefined;
    // the starting course's mat, without touching the 3D view or the cameras (not made yet): their floor comes with the schematic
    if (wros) { wros.cur = wros.of(courseId); }
    /** the current course's mat entry ({ cfg, mat, link, hello }) or undefined */
    function wroCur() { return wros ? wros.of(courseId) : undefined; }
    function wroFields() { return wros ? wros.fields(courseId) : { fields: {}, transfer: [] }; }
    /** a note's prefix for a mat not the current course's (review en4_p2 r1 N1 / N2): " (WRO Junior 2026)"; '' for the current */
    function wroOther(key) {
        const e = wros && wros.entries.get(key || 'junior-2026'), cur = wroCur();
        return e && e !== cur ? ` (${e.cfg.short})` : '';
    }
    /** every mat whose stored render waits (a program ran, or another mat rendered) once nothing renders or runs */
    function wroWaiting() { if (!pending.size && wros && !wros.busy) { for (const e of wros.entries.values()) { if (e.mat.waiting) { void wroIdle(e); return; } } } }
    /** a load's outcome in the note and the header. The loader forgets a stored mat only when the file is not the mat
     *  (identity, size, pages); any other refusal keeps it and says so; one held for a run waits for wroIdle */
    function wroShow(r, e) {
        const pre = e ? wroOther(e.cfg.key) : '';
        if (r) { showNote(r.ok ? `${r.message}${pre}` : `WRO mat${pre}: ${r.message}`, !r.ok && !r.held); }
        wroHeader();
        wroWaiting();
    }
    async function wroLoad(bytes, stored, sha256, key) {
        const wro = wros && wros.entries.get(key || 'junior-2026');
        if (!wro) { return; }
        const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
        showNote(stored ? 'Rendering the mat (the one you loaded before)...' : 'Rendering the mat...', true);
        // the load first (it is busy from its first line), then the header: Load and Forget disabled while it renders
        const p = wro.mat.load(b, { stored, picked: sha256 });
        wroHeader();
        wroShow(await p, wro);
    }
    /** the stored mat held for a run (or not started for one) once no program runs */
    async function wroIdle(wro) {
        const p = wro.mat.idle();
        wroHeader();
        wroShow(await p, wro);
    }
    /** the header's mat controls: on the WRO course only; disabled while a program runs or a mat renders */
    function wroHeader() {
        const wro = wroCur(), on = !!wro;
        const load = $('#wroLoad'), chip = $('#wroChip'), forget = $('#wroForget');
        if (!load) { return; }
        const st = on ? wro.mat.state : null;
        load.hidden = !on || !!st; chip.hidden = !st; forget.hidden = !st;
        const busy = pending.size > 0 || (on && wros.busy);
        load.disabled = busy; forget.disabled = busy;
        if (st) {
            chip.textContent = st.note ? `Mat: ${wro.cfg.short} (not the traced file)` : `Mat: ${wro.cfg.short}`;
            chip.title = st.note || 'The WRO mat you loaded is on the floor: the sensors read its print.';
        }
        // review lazy r2 verify SF2 (b): a WRO course (cfg.wroPackages lists it) with no mat entry - cfg.wroMats empty, the
        // install's mat file unreadable - says so on the page, not only in the host's log: the chip, its title the store's
        // words (cfg.wroMatsError, naming the file) and what the course lacks
        if (!on && (cfg.wroPackages || {})[courseId]) {
            chip.hidden = false;
            chip.textContent = 'No WRO mat: this install\'s mat file could not be read';
            chip.title = `${cfg.wroMatsError ? `${cfg.wroMatsError}. ` : ''}The course runs with no mat print on the floor and no Load WRO mat; reinstalling EVN ALPHA puts the file back.`;
        }
        // the stored mat, rendered again the first time the panel shows this course (§3.2)
        if (on) { load.title = `Load WRO's printing file of the ${wro.cfg.name.replace(/^WRO /, '')} mat (the PDF you downloaded from wro-association.org): the sensors then read its print. It stays on this computer, kept for the next time.`; }
        if (on && !wro.hello) { wro.hello = true; vscode.postMessage({ type: 'wro-mat-hello', mat: wro.cfg.key }); }
    }
    function wroPick() {
        if (pending.size) { showNote('A mat can be loaded when no program is running.'); return; }
        const wro = wroCur();
        if (!wro) { return; }
        if (wros.busy) { showNote('A mat is being rendered: load another when it is done.'); return; }
        vscode.postMessage({ type: 'wro-mat-pick', mat: wro.cfg.key });
    }
    function wroForget() {
        const wro = wroCur();
        if (!wro) { return; }
        const r = wro.mat.forget();
        showNote(r.message);
        wroHeader();
    }
    /** the 2D view's WRO floor: the mat's (or the schematic's) image over the mat's rect, through the smallest level of
     *  its mipmaps at least as wide as it is drawn */
    function wroFloor2d() {
        const wro = wroCur();
        const f = geom && geom.floor && wro ? wro.link.current() : null;
        if (!f) { return; }
        const [x0, y0, x1, y1] = geom.floor;
        const want = (x1 - x0) * view.k * dpr;
        let img = f.mips[0];
        for (const l of f.mips) { if (l.width >= want) { img = l; } }
        ctx.save();
        ctx.transform(1, 0, 0, -1, 0, y0 + y1);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(img, x0, y0, x1 - x0, y1 - y0);
        ctx.restore();
    }
    /** the simulation worker's camera events (camera.ts CameraRig): a capture to render, a release and a new run to the
     *  extension */
    function onCam(m) {
        // CAM-1 (§2.2): the board's cameras are held for a linked camera job's span, and one of its messages still in flight
        // at the job's end (an id at or below the job's last) is dropped too
        if (chal.cam || !(Number(m.run) > camJobLast)) { return; }
        if (m.ev === 'capture') { if (cams.worker) { cams.worker.postMessage({ ...m, op: 'frame' }); } return; }
        if (m.ev === 'release') { vscode.postMessage({ type: 'cam-release', cam: m.cam, run: m.run, k: m.k }); camPvRelease(m); return; }
        if (m.ev === 'run') { cams.pv.length = 0; cams.pvRel = null; camRun = Math.max(camRun, m.run); vscode.postMessage({ type: 'cam-run', run: m.run }); }
    }
    function onCamWorker(m) {
        if (m.op === 'ready') {
            cams.kind = m.kind; cams.reason = m.reason || '';
            if (!m.kind) { showNote(`The cameras are off: ${m.reason}. Remove them in Configure.`, true); }
            return;
        }
        if (m.op === 'error') { showNote(`Camera ${m.cam}: ${m.message}`, true); return; }
        if (m.op !== 'frame') { return; }
        // CAM-1: the board's camera worker's frames are held for a camera job's span (the host's gate drops them too)
        if (chal.cam) { return; }
        const bytes = new Uint8Array(m.bytes);
        vscode.postMessage({ type: 'cam-frame', cam: m.cam, run: m.run, k: m.k, tExpUs: m.tExpUs, eLenUs: m.eLenUs, tAvailUs: m.tAvailUs, mime: m.mime, bytes });
        // per camera: frames in the last second of wall time, the drops, the render + encode time (smoothed)
        let st = cams.stats.get(m.cam);
        if (!st) { st = { times: [], ms: 0, dropped: 0 }; cams.stats.set(m.cam, st); }
        const now = performance.now();
        st.times.push(now);
        while (st.times.length && now - st.times[0] > 1000) { st.times.shift(); }
        st.ms = st.ms ? 0.9 * st.ms + 0.1 * m.ms : m.ms;
        st.dropped = m.dropped;
        if (cams.preview && m.cam === ((rhw().cameras || [])[0] || {}).id) {
            camStLine();
            // released already (a render slower than readout + latency): shown now; else it waits for its release
            const r = cams.pvRel;
            if (r && r.run === m.run && r.k >= m.k) { camPreview(m, bytes); } else { cams.pv.push({ run: m.run, k: m.k, mime: m.mime, bytes }); if (cams.pv.length > PV_MAX) { cams.pv.shift(); } }
        }
    }
    /** the preview's status line, its one writer: the first camera's figures once a frame has come, and "Picture paused."
     *  while held (review bcam_r3_read S5: a paused preview is not a stalled one). Each previewed frame writes it, and the
     *  readout's onHold at once: a pause while no frame comes (a browser without OffscreenCanvas, whose camera worker draws
     *  none; a run between frames) says so too. A closed preview or no cameras: empty, no figures or pause left behind */
    function camStLine() {
        const s = $('#camSt');
        if (!s) { return; }
        const id = ((rhw().cameras || [])[0] || {}).id;
        const st = cams.preview ? cams.stats.get(id) : null;
        const figs = st ? `Camera ${id}: ${st.times.length} fps, ${st.dropped} dropped, ${st.ms.toFixed(1)} ms a frame` : '';
        const paused = cams.preview && cams.hsv && cams.hsv.held() ? 'Picture paused.' : '';
        s.textContent = figs && paused ? `${figs}. ${paused}` : figs || paused;
    }
    /** a release of the previewed camera: the newest of its run's frames it covers is shown, the older ones go */
    function camPvRelease(m) {
        if (!cams.preview || m.cam !== ((rhw().cameras || [])[0] || {}).id) { return; }
        cams.pvRel = { run: m.run, k: m.k };
        let pick, n = 0;
        for (let i = 0; i < cams.pv.length; i++) { const f = cams.pv[i]; if (f.run !== m.run || f.k <= m.k) { n = i + 1; if (f.run === m.run) { pick = f; } } }
        cams.pv.splice(0, n);
        if (pick) { camPreview(pick, pick.bytes); }
    }
    function camPreview(m, bytes) {
        // the readout's Enter: the picture paused (WCAG 2.2.2). Tested before pvBusy is set: only the decode's finally clears
        // it, so a frame turned away after setting it would latch the preview shut (review bcam_r3_verify NB-1)
        if (cams.hsv && cams.hsv.held()) { return; }
        if (cams.pvBusy || typeof createImageBitmap !== 'function') { return; }
        cams.pvBusy = true;
        // the options BCAM.md §3.4 measured equal to the desktop's cv2.imread (no colour management, no premultiply)
        createImageBitmap(new Blob([bytes], { type: m.mime }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }).then((bm) => {
            const c = $('#camPvC');
            if (c.width !== bm.width || c.height !== bm.height) { c.width = bm.width; c.height = bm.height; }
            c.getContext('2d').drawImage(bm, 0, 0);
            bm.close();
            camHsvOn().refresh();
        }).catch(() => { /* a frame the page could not decode: the next one */ }).finally(() => { cams.pvBusy = false; });
    }
    /** BCAM-1 (docs/design/BCAM.md §6): the HSV readout under the preview, made on the preview's first use (the canvas exists
     *  by then); its keyboard and touch moves are said through the card's one live region */
    function camHsvOn() {
        if (!cams.hsv) { cams.hsv = EVNHsv.attach($('#camPvC'), $('#camHsv'), { say: (line) => card.say(line), mark: $('#camX'), pad: $('#camHsvPad'), onHold: () => camStLine() }); }
        return cams.hsv;
    }
    function camPreviewToggle() {
        cams.preview = !cams.preview && (rhw().cameras || []).length > 0;
        cams.pv.length = 0; cams.pvRel = null;
        $('#camPv').hidden = !cams.preview;
        // a closed preview ends its pause: opened again it shows live frames (review bcam_r3_read B1)
        if (cams.hsv && !cams.preview) { cams.hsv.release(); }
        if (cams.preview) { camHsvOn(); }
        camStLine();
        toggled($('#camBtn'), cams.preview);
    }
    function onCamServer(m) { cams.server = m && m.off ? null : m; const s = $('#camAddr'); if (s) { s.textContent = camAddrText(); } }
    function camAddrText() {
        const s = cams.server;
        if (!s) { return 'The stream starts when a camera is applied.'; }
        if (s.error) { return s.error; }
        return `Stream: http://127.0.0.1:${s.port}/cam/<id>/stream.mjpg (or frame.jpg), with your token (?token=...) from ${s.endpoints || 'the panel'}.`;
    }
    /* ---- LINK, the serial bridge (docs/SIMULATOR_SBC_DESIGN.md §4.2; the configurator's Serial bridge rows) ---- */
    const link = { server: null, stats: null, invertedTx: [0, 0], rtf: { samples: [], factor: null, outSince: null, warned: false } };
    /** design §5.3, the free-run warning: the measured real-time factor (simulated over wall time over the last second,
     *  from the snapshots) while a program runs with a client connected; outside 0.9-1.1 for 2 s it is said once per
     *  excursion - the PC's program runs on the wall clock, so it is 1/factor times faster relative to the robot */
    function linkRtf(s) {
        const r = link.rtf, now = Date.now();
        const connected = (link.stats || []).some((x) => x && x.connected);
        if (running === undefined || !connected || typeof s.t !== 'number') { r.samples.length = 0; r.factor = null; r.outSince = null; r.warned = false; return; }
        const last = r.samples[r.samples.length - 1];
        if (last && s.t < last[1]) { r.samples.length = 0; }   // the clock went back (a new world): start again
        r.samples.push([now, s.t]);
        while (r.samples.length > 2 && now - r.samples[1][0] >= 1000) { r.samples.shift(); }
        const a = r.samples[0];
        if (now - a[0] < 500) { return; }
        r.factor = (s.t - a[1]) / ((now - a[0]) / 1000);
        const out = r.factor < 0.9 || r.factor > 1.1;
        if (!out) { r.outSince = null; r.warned = false; linkStatus(); return; }
        if (r.outSince === null) { r.outSince = now; }
        if (!r.warned && now - r.outSince >= 2000) {
            r.warned = true;
            const rel = r.factor < 1 ? `${(1 / Math.max(r.factor, 1e-3)).toFixed(1)}x faster relative to it than on a robot` : `${r.factor.toFixed(1)}x slower relative to it than on a robot`;
            showNote(`Serial bridge: the robot runs at ${r.factor.toFixed(2)}x real time, so your program on this computer is ${rel}. Keep Speed at 1x.`, false);
        }
        linkStatus();
    }
    /** the bridge's line under the configurator's rows: each header's socket, its client, its counts, why it is quiet */
    function linkText() {
        const on = [(hw.sbcLink || {}).serial1 === 'socket', (hw.sbcLink || {}).serial2 === 'socket'];
        if (!on[0] && !on[1]) { return 'Off: what the board writes on Serial1 / Serial2 goes nowhere, as with nothing on the header.'; }
        const s = link.server;
        if (!s) { return 'The bridge opens when the robot is applied.'; }
        if (s.error) { return s.error; }
        const parts = [];
        for (let i = 0; i < 2; i++) {
            if (!on[i]) { continue; }
            const port = (s.ports || [])[i];
            const st = (link.stats || [])[i] || {};
            let t = port ? `Serial${i + 1}: socket://127.0.0.1:${port}` : `Serial${i + 1}: no port`;
            t += st.connected ? ' (connected)' : ' (no program connected)';
            if (st.nowhere) { t += `, ${st.nowhere} bytes sent with nothing connected`; }
            if (st.dropped) { t += `, ${st.dropped} bytes dropped: your program read too slowly (4 KB buffer)`; }
            if (st.refusedHttp) { t += `, ${st.refusedHttp} web requests refused`; }
            if (link.invertedTx[i]) { t += `, inverted TX (invert=UART.INV_TX): ${link.invertedTx[i]} bytes not forwarded - a PC reads them as noise`; }
            parts.push(t);
        }
        for (const e of s.errors || []) { parts.push(e); }
        if (link.rtf.factor !== null) { parts.push(`the robot runs at ${link.rtf.factor.toFixed(2)}x real time${link.rtf.factor < 0.9 || link.rtf.factor > 1.1 ? ' (keep it near 1x: your program runs on the wall clock)' : ''}`); }
        // OQ 240: without JS Promise Integration no message reaches a running program
        if (!live) { parts.push('This window has no JS Promise Integration: bytes from your PC reach a program only between runs'); }
        return parts.join('. ') + '. Open it with pyserial: serial.serial_for_url("socket://127.0.0.1:<port>").';
    }
    function linkStatus() { const e = $('#linkAddr'); if (e) { e.textContent = linkText(); } }
    function linkConfig(f) {
        const sel = (k) => {
            const c = el('input', { type: 'checkbox', id: `fLink${k}` });
            c.checked = (hw.sbcLink || {})[`serial${k}`] === 'socket';
            return el('label', { title: `Bridge Serial${k} to a TCP port on this computer (127.0.0.1 only) that a Python program opens with pyserial` }, c, ` Serial${k}`);
        };
        f.append(
            el('h2', {}, 'Serial bridge'),
            el('p', { class: 'sub' }, 'Connect the board\'s serial headers to a program on this computer, as a Raspberry Pi wired to Serial1 would be: what evn.UART writes reaches it at the wire\'s speed, what it writes reaches evn.UART. Bytes are timed by the simulation\'s clock; your program runs on the wall clock, so keep Speed at 1x.'),
            el('div', { class: 'actions' }, sel(1), sel(2)),
            el('p', { class: 'sub', id: 'linkAddr' }, linkText()),
        );
    }
    function readLink() {
        const v = (k) => ($(`#fLink${k}`) && $(`#fLink${k}`).checked ? 'socket' : 'off');
        const l = { serial1: v(1), serial2: v(2) };
        return l.serial1 === 'off' && l.serial2 === 'off' ? undefined : l;
    }
    /** OpenCV lines that open camera `id`'s stream (the port and token from the endpoints file) */
    function camCode(id) {
        const s = cams.server && !cams.server.error ? cams.server : undefined;
        const file = s && s.endpoints ? s.endpoints.replace(/\\/g, '/') : '~/.evn/sim-endpoints.json';
        return ['import json, os', 'import cv2', '',
            // the path as a JSON string, which is a Python string literal too (a profile path with a quote in it: review r1)
            `with open(os.path.expanduser(${JSON.stringify(file)})) as f:`, '    ep = json.load(f)',
            `cap = cv2.VideoCapture(f"http://127.0.0.1:{ep['http']}/cam/${id}/stream.mjpg?token={ep['token']}", cv2.CAP_FFMPEG)`,
            'while True:', '    ok, frame = cap.read()', '    if not ok:', '        break',
            `    cv2.imshow('EVN camera ${id}', frame)`, '    if cv2.waitKey(1) == 27:   # Esc', '        break', '',
            // PAD-1 (docs/design/LINK_TAG_NAVIGATOR.md §3.1): a padded level refuses stream.mjpg (409), so the grab() form
            // beside it (G10.md's loop: a frame newer than the one you have, from frame.jpg)
            '# Or fetch each frame (a level that pads LINK answers stream.mjpg with 409: use this):',
            'import urllib.request', 'import numpy as np', '',
            `def grab(cam=${id}, after=None, run=None):`,
            '    """A frame newer than frame `after` of run `run` (or the newest): (image, run, frame number), or None."""',
            '    url = f"http://127.0.0.1:{ep[\'http\']}/cam/{cam}/frame.jpg"',
            '    if after is not None:', '        url += f"?after={after}&wait=200"', '        if run is not None:', '            url += f"&run={run}"',
            '    req = urllib.request.Request(url, headers={"Authorization": "Bearer " + ep["token"]})',
            '    with urllib.request.urlopen(req) as r:', '        if r.status == 204:', '            return None   # no newer frame yet: ask again',
            '        img = cv2.imdecode(np.frombuffer(r.read(), np.uint8), cv2.IMREAD_COLOR)',
            '        return img, int(r.headers["X-EVN-Run"]), int(r.headers["X-EVN-Frame"])', '',
            // review link-build r1 N5: the first call long-polls too (after=-1: any frame of the current run), so the loop
            // waits for run 1's first frame instead of spinning on 204s
            'run, k = None, -1   # after=-1: wait for the first frame', 'while True:', '    g = grab(after=k, run=run)', '    if g is None:', '        continue',
            '    frame, run, k = g', `    cv2.imshow('EVN camera ${id}', frame)`, '    if cv2.waitKey(1) == 27:   # Esc', '        break', ''].join('\n');
    }

    /* The floor that does not move, drawn once and its pixels copied in each frame after (performance ledger HT-61):
     * the white floor, the grid, the tiles under the robot with their paint and marks, the paint off the tiles, the
     * speed bumps - what the frame drew first, with the same calls, on the panel's canvas, then its pixels kept. It is
     * drawn again when the canvas, the view, the course, the tiles over the robot or a seesaw's tilt change (its key),
     * and kept again only once the new key has held for a second frame: while the view moves (Follow, a drag, a zoom)
     * or a seesaw tilts, each frame draws the floor as before and keeps nothing (review r1 B1); the rest (the debris, the start,
     * the trail, the beams, the robot, the obstacles, the tiles over the robot) is drawn over it each frame as before. */
    // G2.3 (DESIGN_r2.md §1.3): `lights`, the course's light paint entries - kept out of the floor (their colour changes in a run)
    // and drawn each frame by lights2d() in the snapshot's colour; none on every other course
    const floor = { canvas: null, key: null, last: null, geom: null, order: [], byTile: new Map(), loose: [], lights: [] };
    /** two floor keys the same (compared as numbers: a key turned into a string each frame cost Follow its frames) */
    const sameKey = (a, b) => !!a && a.length === b.length && a.every((v, i) => v === b[i]);
    function paintIndex() {
        if (floor.geom === geom) { return; }
        const tiles = geom.tiles || [];
        floor.geom = geom; floor.key = null; floor.last = null;
        floor.order = tiles.map((t, i) => i).sort((a, b) => (tiles[a].span ? tiles[a].span[1] : 0) - (tiles[b].span ? tiles[b].span[1] : 0));
        floor.byTile = new Map();
        floor.loose = [];
        floor.lights = [];
        for (const p of geom.paint) {
            if (p.light !== undefined) { floor.lights.push(p); continue; }
            if (p.tile === undefined || p.tile === null) { floor.loose.push(p); continue; }
            if (!floor.byTile.has(p.tile)) { floor.byTile.set(p.tile, []); }
            floor.byTile.get(p.tile).push(p);
        }
    }

    function paint() {
        const W = canvas.width, H = canvas.height;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, W, H);
        if (builder()) { paintBuilder(); return; }
        if (!geom) { return; }
        paintIndex();
        // the world transform: mm, y up
        const world = [view.k * dpr, 0, 0, -view.k * dpr, W / 2 - view.cx * view.k * dpr, H / 2 + view.cy * view.k * dpr];
        // a map's tiles, lowest first: what is over the robot (a bridge it is under) is drawn after it, see-through
        const tiles = geom.tiles || [];
        const top = snap ? (snap.pose.z || 0) + chassisHeight() : Infinity;
        const reach = snap ? Math.max(robotShape().front, -robotShape().rear, robotShape().half) + 20 : 0;
        const over = (i) => {
            const t = tiles[i];
            if (!t || !t.span || !(t.span[0] - 10 > top)) { return false; }
            const r = t.rect, p = snap.pose;
            return p.x > r[0] - reach && p.x < r[2] + reach && p.y > r[1] - reach && p.y < r[3] + reach;
        };
        const overs = floor.order.filter((i) => over(i));
        const layer = (upper) => {
            for (const i of floor.order) {
                if (over(i) !== upper) { continue; }
                tileBase(tiles[i], i);
                for (const p of floor.byTile.get(i) || []) { paintOne(p); }
                tileMarks(tiles[i], seesawTilt(i) * seesawMax(i));
            }
        };
        const w3 = W3();
        const wroC = wroCur();
        const key = [W, H, ...world, overs.join(' '), w3 ? w3.seesaws.map((q) => seesawTilt(q.tile)).join(' ') : '', wroC ? `${wroC.cfg.key} ${wroC.link.ver}` : 0];
        if (sameKey(floor.key, key)) {
            ctx.drawImage(floor.canvas, 0, 0);
            ctx.setTransform(...world);
        } else {
            // drawn on the panel's own canvas, as the frame always drew it, then its pixels kept (drawn on a canvas of its
            // own, the edges came out differently)
            {
                ctx.setTransform(...world);
                const [x0, y0, x1, y1] = geom.bounds;
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
                // the tile grid, faint (a map's tiles sit on it; the named courses' line runs through the middle of its squares)
                const g = geom.grid || { pitch: 300, offset: 150 };
                ctx.strokeStyle = 'rgba(0,0,0,0.06)';
                ctx.lineWidth = 1 / view.k / dpr;
                ctx.beginPath();
                for (let x = Math.ceil((x0 - g.offset) / g.pitch) * g.pitch + g.offset; x < x1; x += g.pitch) { ctx.moveTo(x, y0); ctx.lineTo(x, y1); }
                for (let y = Math.ceil((y0 - g.offset) / g.pitch) * g.pitch + g.offset; y < y1; y += g.pitch) { ctx.moveTo(x0, y); ctx.lineTo(x1, y); }
                ctx.stroke();
                wroFloor2d();
                layer(false);
                for (const p of floor.loose) { paintOne(p); }
                // OQ 2392 (b): the pictures printed on the floor's squares (media/junior/floor_pictures.js; a look, in the cache)
                if (geom.studio) { studioPaper(geom.studio); }
                if (geom.pictures && self.evnFloorPictures) { self.evnFloorPictures.paintAll(ctx, geom.pictures); }
                bumps3d();
            }
            // kept only once its key has held for a frame (B1 above), in a canvas read back from (willReadFrequently): one
            // the GPU draws (Edge 155) changed how the panel's canvas drew the robot and the trail over it afterwards
            // never while Follow moves the view: a frame between two snapshots (an LED message) would keep a floor the
            // next snapshot's view throws away (review r2 S3: 26 copies a second, the GPU process +7 %)
            if (!follow && sameKey(floor.last, key)) {
                if (!floor.canvas) { floor.canvas = document.createElement('canvas'); }
                const fc = floor.canvas;
                if (fc.width !== W || fc.height !== H) { fc.width = W; fc.height = H; }
                const fx = fc.getContext('2d', { willReadFrequently: true });
                fx.setTransform(1, 0, 0, 1, 0, 0);
                fx.globalCompositeOperation = 'copy';
                fx.drawImage(canvas, 0, 0);
                fx.globalCompositeOperation = 'source-over';
                floor.key = key;
            }
        }
        floor.last = key;
        // (a frame that drew the floor is in the world transform still: the same calls as before the cache)
        // EN2: the decals over the floor (kept out of the floor's cache: they change with the seed), under every body
        decals2d();
        victims2d();
        lights2d();
        debris3d();
        if (geom.start) { startMark(geom.start); }
        gridDraw();
        // the trail
        if (trail.length > 1) {
            ctx.strokeStyle = 'rgba(42,120,214,0.75)';
            ctx.lineWidth = Math.max(1.5, 2 / view.k / dpr);
            ctx.beginPath();
            trail.forEach(([x, y, gap], i) => (i && !gap ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
            ctx.stroke();
            // TRAILFRAC F3: the wheels' strokes, thinner - the left dashed, the right dotted (the switch "Wheels too")
            if (tools.wheels) {
                ctx.lineWidth = Math.max(1, 1.2 / view.k / dpr);
                for (const [ix, dash] of [[3, [8, 5]], [5, [2, 4]]]) {
                    ctx.setLineDash(dash.map((d) => d / view.k / dpr));
                    ctx.beginPath();
                    trail.forEach((s, i) => (i && !s[2] ? ctx.lineTo(s[ix], s[ix + 1]) : ctx.moveTo(s[ix], s[ix + 1])));
                    ctx.stroke();
                }
                ctx.setLineDash([]);
            }
        }
        // #420: the turns on the spot, and the time on the trail (a dot each 0.5 s, a ring where it stood)
        timeDraw();
        // TR-1s: the earlier trails kept, faint and thin, drawn after the trail now (the line under the box says how many and how
        // far their ends spread: not by the drawing alone)
        if (kept.length) {
            ctx.strokeStyle = 'rgba(42,120,214,0.3)';
            ctx.lineWidth = Math.max(1, 1.2 / view.k / dpr);
            ctx.beginPath();
            for (const k of kept) { k.forEach(([kx, ky, kg], i) => (i && !kg ? ctx.lineTo(kx, ky) : ctx.moveTo(kx, ky))); }
            ctx.stroke();
            // sim15: each one's Run at its end, the number the plot gives it (the names under the box)
            for (const k of kept) { if (k.runs && !k.err) { const q = k[k.length - 1]; worldText(`run ${k.runs[1]}`, q[0], q[1]); } }
        }
        // TR-1s batch trails (BATCH_TRAILS D3): a challenge batch's fans, a layer of their own (fansDraw)
        fansDraw();
        // TR-B: the program's believed path, beside the true one (orange, dash-dot: not by its colour alone, A11Y_DESIGN W5,
        // review trb r1 S1; the wheels are dashed and dotted; a new piece where simtrail.believed() broke it)
        if (believed.length > 1) {
            ctx.strokeStyle = 'rgba(214,110,20,0.85)';
            ctx.lineWidth = Math.max(1.5, 2 / view.k / dpr);
            ctx.setLineDash(BEL_DASH.map((d) => d / view.k / dpr));
            ctx.beginPath();
            believed.forEach(([bx, by, cut], i) => (i && !cut ? ctx.lineTo(bx, by) : ctx.moveTo(bx, by)));
            ctx.stroke();
            ctx.setLineDash([]);
        }
        // review trb r2 B1: the true path a program gave itself (truth=: G11.3.1's model, which the simulated robot does not
        // follow), green and long-dashed, a new piece where the believed path broke or a point came without one
        if (believed.some((b) => b[7])) {
            ctx.strokeStyle = 'rgba(30,150,70,0.85)';
            ctx.lineWidth = Math.max(1.5, 2 / view.k / dpr);
            ctx.setLineDash(OWN_DASH.map((d) => d / view.k / dpr));
            ctx.beginPath();
            let up = true;
            for (const [, , cut, tx, ty, , , own] of believed) {
                if (!own) { up = true; continue; }
                if (up || cut) { ctx.moveTo(tx, ty); } else { ctx.lineTo(tx, ty); }
                up = false;
            }
            ctx.stroke();
            ctx.setLineDash([]);
        }
        ghostsDraw();
        if (snap) { beams(snap); robot(snap.pose, snap); }
        hazards3d(true);
        if (overs.length) { ctx.globalAlpha = 0.45; layer(true); ctx.globalAlpha = 1; }
        namesDraw();
        errDraw();
        toolsDraw();
        // jrjunior-1211c: the Junior page's own marks (media/junior/measure.js), over the panel's tools
        if (jrOverlay && jrOn()) { ctx.save(); try { jrOverlay(ctx, view.k * dpr, dpr); } catch (e) { /* the page's fault is its own */ } ctx.restore(); }
    }

    /* ---- the 3D elements, seen from above ------------------------------------------------------------------ */
    // A tile's height shows as its shading and a shadow on the floor (raised tiles), a ramp's as a gradient and chevrons
    // up it, a seesaw's tilt as its gradient (its low end darker) and its hinge; obstacles, pillars, speed bumps and
    // debris as what they are, each obstacle with its height. The snapshots say where the moving ones are now.
    function chassisHeight() { return (rhw().chassis && rhw().chassis.height) || 100; }
    const W3 = () => geom && geom.world3d;
    const ALONG = [[0, 1], [-1, 0], [0, -1], [1, 0]];

    function tileBase(t, i) {
        const [x0, y0, x1, y1] = t.rect;
        const z = t.span ? t.span[1] : 0;
        if (z > 0.5 && !t.ramp && !t.seesaw) {
            // a raised tile's shadow on the floor, down and to the right, longer the higher it is
            const d = Math.min(60, 4 + z * 0.12);
            ctx.fillStyle = 'rgba(0,0,0,0.13)';
            ctx.fillRect(x0 + d, y0 - d, x1 - x0, y1 - y0);
        }
        let fill = '#ffffff';
        if (t.ramp || t.seesaw) {
            const a = ALONG[(t.up ?? t.rot) % 4];
            const k = t.seesaw ? seesawTilt(i) : 1;
            const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = (x1 - x0) / 2 * a[0], hy = (y1 - y0) / 2 * a[1];
            const g = ctx.createLinearGradient(cx - hx * k, cy - hy * k, cx + hx * k, cy + hy * k);
            g.addColorStop(0, '#d9dadc'); g.addColorStop(1, '#ffffff');
            fill = g;
        } else if (z > 0.5) {
            fill = '#fbfbf7';
        }
        ctx.fillStyle = fill;
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.strokeStyle = z > 0.5 || t.ramp || t.seesaw ? 'rgba(80,70,50,0.55)' : 'rgba(0,0,0,0.16)';
        ctx.lineWidth = z > 0.5 || t.ramp ? Math.max(1.5, 1.5 / view.k / dpr) : 1 / view.k / dpr;
        ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    }

    /** a seesaw's whole tilt either way (degrees: tiles.ts Seesaw.deg, absent cfg.seesaw.deg) */
    function seesawMax(i) {
        const w = W3(), q = w && w.seesaws.find((s) => s.tile === i);
        return (q && q.deg) || S3.deg;
    }

    /** a seesaw's tilt now, as -1..1 of its whole (1: its drawn bottom end down, as it starts) */
    function seesawTilt(i) {
        const w = W3();
        if (!w) { return 1; }
        const k = w.seesaws.findIndex((q) => q.tile === i), max = seesawMax(i);
        const th = snap && snap.hazards && k >= 0 ? (snap.hazards.seesaws[k] ?? max) : max;
        return Math.max(-1, Math.min(1, th / max));
    }

    /** CC-8's Show names (COURSE_CONTENT_DESIGN.md §6): each named item's name where it truly is, from the worker's `names`
     *  (workerCore.ts courseNames; a challenge course only); the 2D view and the 3D view draw them (view3d.js setNames: lane
     *  cc8, the Scene3D `names` option), never a camera */
    let courseNames = null, showNames = false;
    function namesUi() {
        const b = $('#namesBtn');
        if (v3 && v3.ok) { v3.setNames(courseNames, showNames); }
        if (!b) { return; }
        b.hidden = !(courseNames && courseNames.length);
        b.classList.toggle('on', showNames && !b.hidden);
        b.setAttribute('aria-pressed', String(showNames && !b.hidden));
    }
    function namesDraw() {
        if (!showNames || !courseNames) { return; }
        for (const n of courseNames) { label(n.name, n.x, n.y, n.kind === 'area' ? '#1d4f91' : '#1a1a1a', 12, 'rgba(255,255,255,0.85)'); }
    }

    /** `halo`: a rim of this colour behind the letters (rest462-1223p, walk20 L13: a name on a dark table) */
    function label(text, x, y, color, px = 11, halo = '') {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1 / view.k / dpr, -1 / view.k / dpr);
        ctx.font = `${px * dpr}px sans-serif`;
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (halo) { ctx.strokeStyle = halo; ctx.lineWidth = 4 * dpr; ctx.lineJoin = 'round'; ctx.strokeText(text, 0, 0); }
        ctx.fillText(text, 0, 0);
        ctx.restore();
    }

    /** a tile's 3D marks: a ramp's chevrons up it and its heights, a seesaw's hinge and tilt (th degrees), a raised
     *  tile's height */
    function tileMarks(t, th) {
        const [x0, y0, x1, y1] = t.rect;
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
        if (t.zone) {
            label('Evacuation zone', cx, cy, 'rgba(127,113,92,0.6)', 13);
            if (t.span[1] > 0.5) { label(`${Math.round(t.span[1])} mm`, cx, cy - 60, '#7f715c'); }
        } else if (t.ramp) {
            // chevrons up the slope, and the heights at its ends
            const a = ALONG[(t.up ?? t.rot) % 4], len = a[0] ? x1 - x0 : y1 - y0;
            ctx.strokeStyle = 'rgba(120,110,90,0.55)';
            ctx.lineWidth = 4;
            for (let f = -0.3; f <= 0.31; f += 0.3) {
                const px = cx + a[0] * len * f, py = cy + a[1] * len * f;
                for (const side of [-1, 1]) {
                    const qx = px - a[0] * 22 + side * a[1] * 40, qy = py - a[1] * 22 - side * a[0] * 40;
                    if (side < 0) { ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(px, py); } else { ctx.lineTo(qx, qy); ctx.stroke(); }
                }
            }
            label(`${Math.round(t.span[0])} → ${Math.round(t.span[1])} mm`, cx + a[1] * 95, cy - a[0] * 95, '#7f715c');
        } else if (t.seesaw) {
            const a = ALONG[t.rot % 4];
            ctx.strokeStyle = 'rgba(80,70,50,0.8)';
            ctx.lineWidth = 3;
            ctx.setLineDash([10, 8]);
            ctx.beginPath(); ctx.moveTo(cx - a[1] * 150, cy + a[0] * 150); ctx.lineTo(cx + a[1] * 150, cy - a[0] * 150); ctx.stroke();
            ctx.setLineDash([]);
            label(`seesaw ${th >= 0 ? '' : '-'}${Math.abs(th).toFixed(0)}°`, cx + a[1] * 95, cy - a[0] * 95, '#7f715c');
        } else if (t.span && t.span[1] > 0.5) {
            label(`${Math.round(t.span[1])} mm`, (x0 + x1) / 2 + 70, y1 - 40, '#7f715c');
        }
        // a checkpoint's marker (rules 3.4.4: a disc up to 70 mm across), in a corner off the line
        if (t.checkpoint) {
            ctx.fillStyle = 'rgba(50,100,190,0.35)';
            ctx.beginPath(); ctx.arc(x0 + 55, y0 + 55, 35, 0, 2 * Math.PI); ctx.fill();
            label('CP', x0 + 55, y0 + 55, '#24467f');
        }
    }

    /** a maze's victims: a face beside its wall */
    function victims2d() {
        for (const v of (geom && geom.victims) || []) {
            const x = v.x + 22 * v.nx, y = v.y + 22 * v.ny;
            ctx.save();
            ctx.lineWidth = 3; ctx.strokeStyle = '#111111'; ctx.fillStyle = '#ffd54a';
            ctx.beginPath(); ctx.arc(x, y, 18, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#111111';
            for (const d of [-6, 6]) { ctx.beginPath(); ctx.arc(x + d, y + 5, 2.5, 0, 2 * Math.PI); ctx.fill(); }
            ctx.beginPath(); ctx.arc(x, y, 10, 1.2 * Math.PI, 1.8 * Math.PI); ctx.stroke();
            ctx.restore();
        }
    }
    /** EN2 (ES §4.4, D176): a WRO package's decals (the Senior pattern paper), flat on the floor under every body - the
     *  geometry's, which carries them with its seed (a new seed's paper comes with its field's geometry) */
    function decals2d() {
        for (const d of (geom && geom.decals) || []) { ctx.fillStyle = `rgb(${d.rgb[0]},${d.rgb[1]},${d.rgb[2]})`; poly(d.poly); ctx.fill(); }
    }

    /** G2.3 (DESIGN_r2.md §1.3): each light's paint in its colour now - `lightCss[snap.lights[k]]` (its course's first
     *  colour while no snapshot of it has come) - over the floor and its cache, under every body */
    function lights2d() {
        const ls = snap && snap.lights;
        for (const p of floor.lights) {
            const css = (ls && p.lightCss[ls[p.light]]) || p.css;
            paintOne(p, css);
            const m = lampMark(p.pts, css);
            if (m) { ctx.fillStyle = '#ffffff'; poly(m); ctx.fill(); }
        }
    }
    /** which light is on, without its colour (lane figures5-1222q; #415: red and green are one colour to many eyes): the
     *  outline of the white mark in the middle of a lit area, as the Stop and Run buttons have it - a square on red, a
     *  triangle on green; null for any other paint. On the screen only: the paint, so every sensor's reading, has no mark.
     *  tools/check_colours.py reads LAMP_MARK; render3d.js has the same table */
    const LAMP_MARK = { '#e8231e': 'square', '#2e9e4a': 'triangle' };
    function lampMark(pts, css) {
        const kind = LAMP_MARK[css], xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        const x = (x0 + x1) / 2, y = (y0 + y1) / 2, r = 0.3 * Math.min(x1 - x0, y1 - y0);
        return kind === 'square' ? [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]]
            : kind === 'triangle' ? [[x - 0.8 * r, y - 1.1 * r], [x + 1.2 * r, y], [x - 0.8 * r, y + 1.1 * r]] : null;
    }

    /** a studio floor's thing from above (studio.ts): a small drawing on its block's top, `local` its outline, and its name */
    function lookTop(look, x, y, a, local) {
        const xs = local.map((p) => p[0]), ys = local.map((p) => p[1]), w = Math.max(...xs), d = Math.max(...ys);
        const line = (...p) => { ctx.beginPath(); p.forEach(([u, v], i) => (i ? ctx.lineTo(u, v) : ctx.moveTo(u, v))); ctx.stroke(); };
        const disc = (u, v, q, css) => { ctx.fillStyle = css; ctx.beginPath(); ctx.arc(u, v, q, 0, 2 * Math.PI); ctx.fill(); };
        ctx.save();
        ctx.translate(x, y); ctx.rotate(a * Math.PI / 180);
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(2, Math.min(w, d) / 12);
        if (look === 'tree') { for (const [u, v] of [[0.4, 0.3], [-0.45, 0.15], [0.05, -0.45]]) { disc(u * w, v * w, 0.36 * w, '#4f9c6c'); } }
        else if (look === 'house') { line([-w, 0], [w, 0]); line([-w, -d], [-0.7 * w, 0], [-w, d]); line([w, -d], [0.7 * w, 0], [w, d]); }
        else if (look === 'person') { disc(0, 0, 0.6 * w, '#f0c9a4'); disc(0.25 * w, 0.2 * w, 0.09 * w, '#222'); disc(0.25 * w, -0.2 * w, 0.09 * w, '#222'); }
        else if (look === 'table') { ctx.strokeRect(-0.8 * w, -0.75 * d, 1.6 * w, 1.5 * d); }
        else if (look === 'present') { line([-w, 0], [w, 0]); line([0, -d], [0, d]); }
        ctx.restore();
        const L = cfg.studio && cfg.studio.looks[look];
        if (L) { label(L.name, x, y - Math.max(w, d) - 26, '#5a4f40', 11); }
    }

    /** bumps and debris (under the robot), obstacles and pillars (`tall`: drawn over it, they stand above it) */
    function hazards3d(tall) {
        if (!tall) { bumps3d(); debris3d(); return; }
        const w = W3();
        if (!w) { return; }
        const hz = snap && snap.hazards;
        w.blocks.forEach((b, i) => {
            // where it is now (a snapshot of another course can come in between: then where the map put it)
            const at = (hz && hz.blocks.length === w.blocks.length && hz.blocks[i]) || b.at || [0, 0, 0, 0];
            const x = at[0], y = at[1], a = at[2];
            const pts = b.local.map(([u, v]) => { const c = Math.cos(a * Math.PI / 180), sn = Math.sin(a * Math.PI / 180); return [x + u * c - v * sn, y + u * sn + v * c]; });
            const d = Math.min(50, 3 + b.h * 0.1);
            ctx.fillStyle = 'rgba(0,0,0,0.18)';
            poly(pts.map(([px, py]) => [px + d, py - d])); ctx.fill();
            ctx.fillStyle = b.color || (b.kind === 'pillar' ? '#8d9196' : b.fixed ? '#7d3b30' : '#b5523b');
            ctx.strokeStyle = '#2b1b17';
            ctx.lineWidth = Math.max(1, 1.2 / view.k / dpr);
            poly(pts); ctx.fill(); ctx.stroke();
            if (b.look) { lookTop(b.look, x, y, a, b.local); }
            else if (b.kind === 'obstacle') { label(`${Math.round(b.h)}`, x, y, '#ffffff', 10); }
        });
        // EN1 (G§2.7): the fixtures (a WRO package's, the Senior frame), static: each piece's base and top outlines filled in its
        // colour, lowest pieces first, no stroke (the pieces abut: their seams are no edge of the frame)
        (w.fixtures || []).forEach((fx) => {
            const a = fx.at[2] * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
            const place = (P) => P.map(([u, v]) => [fx.at[0] + u * c - v * sn, fx.at[1] + u * sn + v * c]);
            ctx.fillStyle = `rgb(${fx.colour[0]},${fx.colour[1]},${fx.colour[2]})`;
            fx.pieces.slice().sort((p1, p2) => p1.z[1] - p2.z[1]).forEach((p) => { poly(place(p.base)); ctx.fill(); poly(place(p.top)); ctx.fill(); });
        });
        // the WRO game objects (W2a, games.ts): each part's outline filled in its top colour, lowest parts first, where the
        // snapshot says the object is (docs/SIMULATOR_WRO_DESIGN.md §4.4; the 3D view's boxes and meshes come later)
        if (w.games) { gamesPlan2d(w.games, hz); }
        // the loose balls (bodies.ts): a shaded disc each, where the snapshot says it is
        (w.balls || []).forEach((bl, k) => {
            const at = (hz && hz.balls && hz.balls.length === w.balls.length && hz.balls[k]) || [bl.x, bl.y, bl.z];
            const g = ctx.createRadialGradient(at[0] - bl.r / 3, at[1] + bl.r / 3, bl.r / 8, at[0], at[1], bl.r);
            g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, bl.color); g.addColorStop(1, '#202020');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(at[0], at[1], bl.r, 0, 2 * Math.PI); ctx.fill();
        });
        // CC-6 (CCD §4): each print's outline - its quiet rectangle's corners seen from above (a tag on a post's face: a line
        // along the face; a print lying on the floor: its rectangle); the 3D view and the cameras draw the pattern
        (w.prints || []).forEach((p) => {
            const y = p.yaw * Math.PI / 180, q = p.pitch * Math.PI / 180, n = [Math.cos(q) * Math.cos(y), Math.cos(q) * Math.sin(y), Math.sin(q)];
            const u = [-Math.sin(y), Math.cos(y)], v = [-n[2] * u[1], n[2] * u[0]], hw = p.size[0] / 2 + p.quiet, hh = p.size[1] / 2 + p.quiet;
            const pts = [[-hw, hh], [hw, hh], [hw, -hh], [-hw, -hh]].map(([s, t]) => [p.at[0] + s * u[0] + t * v[0], p.at[1] + s * u[1] + t * v[1]]);
            ctx.strokeStyle = '#1b1b1b';
            ctx.lineWidth = Math.max(2, 3 / view.k / dpr);
            poly(pts); ctx.stroke();
        });
    }

    /** the WRO game objects in the 2D view (hazards3d; SP-c review spc r1 S1: a named function, so a row drives it on a
     *  recording canvas): each block where the snapshot hz says it is - a frame with q drawn by gamePlan, else each
     *  part placed at x, y, a by gameFlat, lowest parts first, filled in its top colour */
    function gamesPlan2d(games, hz) {
        const gz = hz && hz.games && hz.games.length === games.length ? hz.games : null;
        games.forEach((g, i) => {
            const q = gz ? gz[i] : null, x = q ? q.x : g.at[0], y = q ? q.y : g.at[1], a = (q ? q.a : g.at[2]) * Math.PI / 180;
            const c = Math.cos(a), sn = Math.sin(a), place = (P) => P.map(([u, v]) => [x + u * c - v * sn, y + u * sn + v * c]);
            ctx.lineWidth = Math.max(1, 1 / view.k / dpr);
            ctx.strokeStyle = 'rgba(0,0,0,0.55)';
            // an engine body's frame (a rigid course, §2.7: x, y, z, q): each part's world vertices to the plan, hulled
            const tilted = q ? gamePlan(g.parts, q) : null;
            if (tilted) {
                tilted.forEach((t) => { ctx.fillStyle = `rgb(${t.fill[0]},${t.fill[1]},${t.fill[2]})`; planShape(t); ctx.fill(); ctx.stroke(); });
                return;
            }
            g.parts.slice().sort((p1, p2) => p1.z[1] - p2.z[1]).forEach((pt) => {
                ctx.fillStyle = `rgb(${pt.top[0]},${pt.top[1]},${pt.top[2]})`;
                planShape(gameFlat(pt, place)); ctx.fill(); ctx.stroke();
            });
        });
    }
    /** a game part's plan shape where its block lies (`place`: model-frame points to the plan, from x, y, a) - SP-c (S-C8,
     *  ES D207): a sphere part (gameMesh.ts gamesGeom3d's `sphere` [cx, cy, cz, r]) its disc, radius r round its placed
     *  centre, not its envelope's 16-gon; every other part its outline placed, as before */
    function gameFlat(pt, place) {
        if (pt.sphere) { const c = place([[pt.sphere[0], pt.sphere[1]]])[0]; return { disc: [c[0], c[1], pt.sphere[3]] }; }
        return { pts: place(pt.outline) };
    }
    /** a plan shape's path (gameFlat's / gamePlan's): a disc's circle, else its polygon (poly) */
    function planShape(t) {
        if (t.disc) { ctx.beginPath(); ctx.arc(t.disc[0], t.disc[1], t.disc[2], 0, 2 * Math.PI); ctx.closePath(); return; }
        poly(t.pts);
    }

    /** the 2D plan of a game object whose snapshot frame carries `q` (SIMULATOR_ENGINE_DESIGN.md §2.7; J3c-2): each part's
     *  prism vertices (its outline at its z band, in the model frame) turned by q about the frame's origin (x, y, z) and
     *  projected to the plan, the convex hull filled in the part's top colour, the parts sorted by their highest world z
     *  (lowest first). null for a frame without a usable q (four finite numbers, not all zero) or without a finite x, y,
     *  z: today's drawing from x, y, a then runs, unchanged. A sphere part (SP-c, ES D207) is its disc: its centre turned
     *  by q to the plan, radius r (a ball's plan is a disc at any attitude), its top the centre's world z + r */
    function gamePlan(parts, f) {
        const t = f && f.q;
        if (!t || t.length !== 4 || !Number.isFinite(f.x) || !Number.isFinite(f.y) || !Number.isFinite(f.z)) { return null; }
        const n = t[0] * t[0] + t[1] * t[1] + t[2] * t[2] + t[3] * t[3];
        if (!(n > 0 && Number.isFinite(n))) { return null; }
        const s = 2 / n, w = t[0], qx = t[1], qy = t[2], qz = t[3];
        const R = [1 - s * (qy * qy + qz * qz), s * (qx * qy - w * qz), s * (qx * qz + w * qy),
            s * (qx * qy + w * qz), 1 - s * (qx * qx + qz * qz), s * (qy * qz - w * qx),
            s * (qx * qz - w * qy), s * (qy * qz + w * qx), 1 - s * (qx * qx + qy * qy)];
        const out = parts.map((pt) => {
            if (pt.sphere) {
                const [u, v, h, r] = pt.sphere;
                return { fill: pt.top, disc: [f.x + R[0] * u + R[1] * v + R[2] * h, f.y + R[3] * u + R[4] * v + R[5] * h, r], top: f.z + R[6] * u + R[7] * v + R[8] * h + r };
            }
            const P = [];
            let top = -Infinity;
            for (const [u, v] of pt.outline) {
                for (const h of pt.z) {
                    P.push([f.x + R[0] * u + R[1] * v + R[2] * h, f.y + R[3] * u + R[4] * v + R[5] * h]);
                    top = Math.max(top, f.z + R[6] * u + R[7] * v + R[8] * h);
                }
            }
            // the hull (monotone chain), counter-clockwise
            P.sort((p1, p2) => p1[0] - p2[0] || p1[1] - p2[1]);
            const cr = (o, p1, p2) => (p1[0] - o[0]) * (p2[1] - o[1]) - (p1[1] - o[1]) * (p2[0] - o[0]);
            const lo = [], hi = [];
            for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) { lo.pop(); } lo.push(p); }
            for (let k = P.length - 1; k >= 0; k--) { const p = P[k]; while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) { hi.pop(); } hi.push(p); }
            return { fill: pt.top, pts: lo.slice(0, -1).concat(hi.slice(0, -1)), top };
        });
        return out.sort((p1, p2) => p1.top - p2.top);
    }

    /** the speed bumps (they do not move: drawn with the floor) */
    function bumps3d() {
        const w = W3();
        if (!w) { return; }
        for (const s of w.surfaces) {
            // P0c-3t-1 (P0C3T §6): a challenge arena's ramp or platform (no tiles), outlined, a ramp shaded, its top's height
            if ((s.kind === 'ramp' || s.kind === 'tile') && !(geom.tiles || []).length) {
                ctx.fillStyle = 'rgba(160,160,160,0.22)';
                ctx.strokeStyle = 'rgba(90,90,90,0.9)';
                ctx.lineWidth = Math.max(1, 1.2 / view.k / dpr);
                poly(s.poly); if (s.kind === 'ramp') { ctx.fill(); } ctx.stroke();
                const hz = Math.max(...s.poly.map(([x, y]) => s.a + s.bx * x + s.by * y));
                label(`${Math.round(hz)}`, s.poly.reduce((u, p) => u + p[0], 0) / s.poly.length, s.poly.reduce((u, p) => u + p[1], 0) / s.poly.length, '#444444', 10);
            }
            if (s.kind === 'bump') {
                ctx.fillStyle = 'rgba(160,160,160,0.28)';
                ctx.strokeStyle = 'rgba(90,90,90,0.8)';
                ctx.lineWidth = Math.max(1, 1.2 / view.k / dpr);
                poly(s.poly); ctx.fill(); ctx.stroke();
                // its crest
                ctx.setLineDash([6, 5]);
                ctx.beginPath(); ctx.moveTo((s.poly[0][0] + s.poly[3][0]) / 2, (s.poly[0][1] + s.poly[3][1]) / 2); ctx.lineTo((s.poly[1][0] + s.poly[2][0]) / 2, (s.poly[1][1] + s.poly[2][1]) / 2); ctx.stroke();
                ctx.setLineDash([]);
            }
        }
    }

    /** the debris, where the snapshot says it is now (a wheel kicks it) */
    function debris3d() {
        const w = W3();
        if (!w) { return; }
        const hz = snap && snap.hazards;
        const debS = w.surfaces.filter((s) => s.kind === 'debris');
        const deb = hz && hz.debris.length === debS.length ? hz.debris : debS.map((s) => s.poly);
        ctx.fillStyle = '#b8935a';
        ctx.strokeStyle = '#7a5a2e';
        ctx.lineWidth = Math.max(0.6, 0.8 / view.k / dpr);
        for (const p of deb) { poly(p); ctx.fill(); ctx.stroke(); }
    }

    function poly(pts) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); }

    /** the distance sensors' beams: to where the range was measured, or as far as they reach; a cone sensor's rays first
     *  (TC-3: the snapshot's `rays`, each to where it met something, the lit ones stronger) */
    function beams(s) {
        for (const d of s.distance || []) {
            if (!d.from || !d.to) { continue; }
            if (d.rays) { coneRays(d); }
            ctx.strokeStyle = d.range === null ? 'rgba(235,104,52,0.25)' : 'rgba(235,104,52,0.85)';
            ctx.lineWidth = Math.max(1.5, 2 / view.k / dpr);
            ctx.setLineDash([8, 6]);
            ctx.beginPath(); ctx.moveTo(d.from[0], d.from[1]); ctx.lineTo(d.to[0], d.to[1]); ctx.stroke();
            ctx.setLineDash([]);
            if (d.range !== null) {
                ctx.fillStyle = '#eb6834';
                ctx.beginPath(); ctx.arc(d.to[0], d.to[1], Math.max(3, 4 / view.k / dpr), 0, 2 * Math.PI); ctx.fill();
            }
        }
    }

    /** TC-3: a cone sensor's rays from its mount, in two strokes: those that brought light back, then the rest fainter */
    function coneRays(d) {
        const r = d.rays;
        ctx.lineWidth = Math.max(0.5, 0.8 / view.k / dpr);
        for (const lit of [true, false]) {
            ctx.strokeStyle = lit ? 'rgba(235,104,52,0.45)' : 'rgba(235,104,52,0.12)';
            ctx.beginPath();
            for (let i = 0; i + 3 < r.length; i += 4) {
                if ((r[i + 3] > 0) !== lit) { continue; }
                ctx.moveTo(d.from[0], d.from[1]); ctx.lineTo(r[i], r[i + 1]);
            }
            ctx.stroke();
        }
    }

    /** one piece of the course's paint: a stroke (round or mitred corners), a filled polygon or an arc, clipped to its tile */
    function paintOne(p, css = p.css) {
        ctx.save();
        if (p.clip) { ctx.beginPath(); ctx.rect(p.clip[0], p.clip[1], p.clip[2] - p.clip[0], p.clip[3] - p.clip[1]); ctx.clip(); }
        ctx.strokeStyle = css;
        ctx.fillStyle = p.shine && window.EVN3DCore ? window.EVN3DCore.shine(ctx, p) : css;
        ctx.lineWidth = p.w;
        ctx.lineCap = p.cap || 'butt';
        ctx.lineJoin = p.join || 'round';
        ctx.beginPath();
        if (p.kind === 'arc') { ctx.arc(p.c[0], p.c[1], p.r, p.a0, p.a1, p.a1 < p.a0); }
        else { p.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); }
        if (p.kind === 'fill') { ctx.fill(); } else { ctx.stroke(); }
        ctx.restore();
    }

    function startMark(s) {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.heading * Math.PI / 180);
        ctx.strokeStyle = 'rgba(95,158,136,0.9)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, -60); ctx.lineTo(0, 60); ctx.stroke();
        ctx.restore();
    }

    /** every switch's feeler on the robot (peripherals.ts switchContacts) */
    function swContacts() {
        const out = [];
        for (const t of rhw().touchArrays || []) { for (const e of t.electrodes || []) { if (e.contact) { out.push(e.contact); } } }
        for (const a of rhw().adcs || []) { for (const i of a.inputs || []) { if (i.contact) { out.push(i.contact); } } }
        return out;
    }

    /** a body rig course's robot (LB-4b §2.1): the rig's footprint() box (world points, the worker's) and its heading from
     *  world.pose; the rig's IMU (geom's world.hw) as the class robot's is drawn */
    function rigRobot(pose, fp) {
        ctx.save();
        ctx.fillStyle = 'rgba(17,21,24,0.18)';
        ctx.strokeStyle = 'rgba(17,21,24,0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        fp.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        const h = pose.heading * Math.PI / 180, ahead = Math.max(...fp.map(([x, y]) => (x - pose.x) * Math.cos(h) + (y - pose.y) * Math.sin(h)));
        ctx.strokeStyle = '#a8977b';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(pose.x, pose.y); ctx.lineTo(pose.x + Math.cos(h) * Math.max(0, ahead - 6), pose.y + Math.sin(h) * Math.max(0, ahead - 6)); ctx.stroke();
        if (bodyRig.hw && bodyRig.hw.imu) {
            ctx.translate(pose.x, pose.y); ctx.rotate(h);
            ctx.strokeStyle = '#5f9e88'; ctx.lineWidth = 2; ctx.strokeRect(-12, -12, 24, 24);
        }
        ctx.restore();
    }

    /** the body as the configurator sets it (hardware.ts bodyOf: null members worked out from the drive base and the
     *  sensors); rear is negative here */
    function robotShape() {
        const db = rhw().driveBase, c = rhw().chassis || {};
        // a switch's feeler origin is on the body's outline, a set front / rear / width included (bodyOf, review r1 B1,
        // r2 S7)
        const sw = swContacts();
        // LIDAR-4b (hardware.ts bodyOf, LIDAR_SCAN.md §10.4, OQ 7632): a sensor riding a mechanism (`on`) never grows the
        // body - its forward / left are in its carrier's frame - so only the chassis' distance sensors count below
        const fixedDs = (rhw().distanceSensors || []).filter((s) => s.on === undefined || s.on === null);
        // LIDAR-1 (hardware.ts bodyOf, LIDAR_SCAN.md §2.1 "The body"): a panned sensor's reach (its arm + 10 mm about its axis)
        const pans = fixedDs.filter((s) => s.pan), reach = (s) => ((s.pan && s.pan.arm) || 0) + 10;
        // a floor eye on an ADC, as a colour sensor (bodyOf)
        const eyes = (rhw().adcs || []).flatMap((a) => (a.inputs || []).flatMap((i) => i.floor || []));
        const front = Math.max(c.front ?? Math.max(40, ...[...rhw().colorSensors, ...eyes].map((s) => s.forward + 12), ...fixedDs.map((s) => s.forward + 10)), ...sw.map((s) => s.forward), ...pans.map((s) => s.forward + reach(s)));
        const rear = -Math.max(c.rear ?? (db.four ? 0 : Math.max(50, db.wheelDiameter / 2 + 30)), ...sw.map((s) => -s.forward), ...pans.map((s) => -(s.forward - reach(s))));
        const reachOut = db.four ? (db.four.wheelbase + db.wheelDiameter) / 2 : 0;   // hardware.ts bodyOf: four wheels are inside front and rear
        const half = Math.max(20, Math.max(c.width ?? Math.max(40, db.axleTrack - 28), ...sw.map((s) => 2 * Math.abs(s.left)), ...pans.map((s) => 2 * (Math.abs(s.left) + reach(s)))) / 2);
        const caster = c.caster ?? Math.min(-30, rear + 18);
        return { front: Math.max(front, reachOut), rear: Math.min(rear, -reachOut), half, db, caster };
    }

    /** LIDAR-2 (docs/design/LIDAR_SCAN.md §3; owner 2026-12-04: "Last sample's look"): where a distance sensor's box is drawn
     *  - [look (deg left of ahead), forward, left (mm)]. A fixed sensor: its mount. A panned one: the snapshot's `look` of the
     *  sensor on its port (World.snapshot: its last look, the one its beam was measured from), else (no snapshot yet, or one
     *  of a robot without the pan) its start look, the arm along `angle` (hardware.ts moduleBoxes' place). LIDAR-4b
     *  (§10.7): the guard reads the entry's `look` - 3 numbers for a panned chassis sensor, 6 ([yaw, forward, left, up, pitch,
     *  roll], its last whole sample's origin and frame in the chassis) for one riding a mechanism - not the config's `pan`; a
     *  riding sensor before its first sample (or a preview with no snapshot): null, not drawn (as the mechanisms' boxes),
     *  never its tip offsets on the chassis */
    function sensorLook(d, s) {
        const r = s && Array.isArray(s.distance) ? s.distance.find((x) => x.port === d.port) : null;
        if (r && Array.isArray(r.look) && r.look.length === 6) { return [r.look[0], r.look[1], r.look[2]]; }
        if (d.on !== undefined && d.on !== null) { return null; }
        if (!d.pan) { return [d.angle, d.forward, d.left]; }
        if (r && Array.isArray(r.look) && r.look.length === 3) { return r.look; }
        const arm = d.pan.arm || 0, a = d.angle * Math.PI / 180;
        return [d.angle, d.forward + arm * Math.cos(a), d.left + arm * Math.sin(a)];
    }

    function robot(pose, s) {
        if (bodyRig && s && Array.isArray(s.rigFp)) { rigRobot(pose, s.rigFp); return; }
        const { front, rear, half, db } = robotShape();
        ctx.save();
        ctx.translate(pose.x, pose.y);
        ctx.rotate(pose.heading * Math.PI / 180);
        // body (x forward, y left)
        ctx.fillStyle = 'rgba(17,21,24,0.18)';
        ctx.strokeStyle = 'rgba(17,21,24,0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.rect(rear, -half, front - rear, 2 * half);
        ctx.fill(); ctx.stroke();
        // Junior's sides (JR_DESIGN.md JD-2, JR4): the right red with the wristband's shape, the left blue (jrSides: the
        // extension's `junior-sides`; media/junior/wristband.js paint2d)
        if (jrSides && window.evnJuniorWristband) { window.evnJuniorWristband.paint2d(ctx, { front, rear, half }, jrSides, typeof Path2D === 'function' ? Path2D : null); }
        // wheels
        ctx.fillStyle = 'rgba(17,21,24,0.85)';
        for (const x of db.four ? [db.four.wheelbase / 2, -db.four.wheelbase / 2] : [0]) {
            for (const side of [1, -1]) { ctx.fillRect(x - db.wheelDiameter / 2, side * db.axleTrack / 2 - TYRE_MM / 2, db.wheelDiameter, TYRE_MM); }
        }
        // caster
        if (!db.four) { ctx.beginPath(); ctx.arc(robotShape().caster, 0, 8, 0, 2 * Math.PI); ctx.stroke(); }
        // distance sensors: a box looking its way; a panned one (LIDAR-2) at its look (sensorLook)
        for (const d of rhw().distanceSensors || []) {
            const lk = sensorLook(d, s);
            if (!lk) { continue; }
            ctx.save();
            ctx.translate(lk[1], lk[2]);
            ctx.rotate(lk[0] * Math.PI / 180);
            ctx.fillStyle = '#eb6834';
            ctx.fillRect(-6, -9, 10, 18);
            ctx.restore();
        }
        // LIDAR-3 (LIDAR_SCAN.md §8.8): each lidar a disc the LD06's size (38 mm across) at its mount, a tick to its 0 mark (yaw)
        // and its id; drawn only when the robot has one (a robot without draws the frame it drew before)
        if (!LM.drawOff) {
            for (const l of rhw().lidars || []) {
                const a = l.yaw * Math.PI / 180;
                ctx.save();
                ctx.translate(l.forward, l.left);
                ctx.strokeStyle = '#7a4fb5'; ctx.fillStyle = 'rgba(122,79,181,0.25)'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(0, 0, 19, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(19 * Math.cos(a), 19 * Math.sin(a)); ctx.stroke();
                ctx.scale(1, -1);
                ctx.fillStyle = '#7a4fb5'; ctx.font = '11px sans-serif';
                ctx.fillText(`L${l.id}`, 21, -21);
                ctx.restore();
            }
        }
        // the mechanisms (src/sim/engine/mechanisms.ts): each part's outline seen from above
        for (const [f, l, , yaw, pitch, sx, sy, sz] of (s && s.mech && s.mech.boxes) || []) {
            const len = Math.abs(sx * Math.cos(pitch * Math.PI / 180)) + Math.abs(sz * Math.sin(pitch * Math.PI / 180));
            ctx.save(); ctx.translate(f, l); ctx.rotate(yaw * Math.PI / 180);
            ctx.strokeStyle = '#4a6fa5'; ctx.lineWidth = 1.5; ctx.strokeRect(-len / 2, -sy / 2, len, sy);
            ctx.restore();
        }
        wsDraw2d(s);
        if (rhw().imu) {
            ctx.strokeStyle = '#5f9e88';
            ctx.lineWidth = 2;
            ctx.strokeRect(-12, -12, 24, 24);
        }
        // heading
        ctx.strokeStyle = '#a8977b';
        ctx.lineWidth = 3;
        // jr-ide5: in Junior mode (the layout open: body.junior, as juniorRound / juniorRobot read it) an arrowhead at the line's
        // end - G1.1.3's "Find the arrow on the robot. The arrow shows its front.", PHY.MOT.forward-and-back - drawn as the
        // micro pictures draw it (micro-pics-b's plans.js arrow(): length `ah`, half-width 0.45 ah). Junior mode only: the
        // pages that name the arrow are Junior's, and every other grade's 2D frame stays the one test_simulator.js' G2.3 R14
        // row pins call for call against 8605b2454's sim.js. jr-code6 (jr-ide5 r1 N1): the head's tip (front - 6) is the
        // furthest painted point, so in Junior mode the 3 mm line stops inside the head, where its half-width (0.45 of the
        // distance back from the tip) covers the line's 1.5: at least 1.5 / 0.45 mm back, half the head when that is more,
        // never past its base; the line's butt end then shows nowhere past the head's sides (for a head of at least
        // 1.5 / 0.45 mm: front - 6 >= 10 mm; a shorter head, no robot's, keeps only the tip first)
        const jrArrow = document.body.classList.contains('junior');
        const ah = jrArrow ? Math.min(18, (front - 6) / 3) : 0;
        const lineEnd = jrArrow ? front - 6 - Math.min(ah, Math.max(ah / 2, 1.5 / 0.45)) : front - 6;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(lineEnd, 0); ctx.stroke();
        if (jrArrow) {
            ctx.fillStyle = '#a8977b';
            ctx.beginPath(); ctx.moveTo(front - 6, 0); ctx.lineTo(front - 6 - ah, 0.45 * ah); ctx.lineTo(front - 6 - ah, -0.45 * ah); ctx.closePath(); ctx.fill();
        }
        // the robot's lights on its top, and the board's LED
        if (lit && lit.at.is.length) { LT.paint2d(ctx, lit.at.is, { front, rear, half }); }
        ctx.fillStyle = (lit ? lit.at.led : led) ? '#5fd06b' : 'rgba(17,21,24,0.35)';
        ctx.beginPath(); ctx.arc(rear + 40, half - 12, 5, 0, 2 * Math.PI); ctx.fill();
        // sensors: their patch, coloured by what they read
        for (const c of rhw().colorSensors) {
            const r = s && s.sensors.find((x) => x.port === c.port);
            const v = r ? Math.max(0, Math.min(100, r.value[0])) : 100;
            const g = Math.round(40 + v * 2.1);
            ctx.fillStyle = `rgb(${g},${g},${g})`;
            ctx.strokeStyle = '#eb6834';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.rect(c.forward - 6, c.left - 6, 12, 12); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = 'rgba(235,104,52,0.45)';
            ctx.lineWidth = 1;
            // a downward sensor's patch; a forward-facing one's look ahead (an arrow to its 30 mm range)
            if (c.facing === 'forward') {
                ctx.beginPath(); ctx.moveTo(c.forward + 6, c.left); ctx.lineTo(c.forward + 30, c.left);
                ctx.moveTo(c.forward + 24, c.left - 5); ctx.lineTo(c.forward + 30, c.left); ctx.lineTo(c.forward + 24, c.left + 5); ctx.stroke();
            } else { ctx.beginPath(); ctx.arc(c.forward, c.left, c.height, 0, 2 * Math.PI); ctx.stroke(); }
            ctx.save();
            ctx.translate(c.forward, c.left);
            ctx.scale(1, -1);
            ctx.fillStyle = '#eb6834';
            ctx.font = '11px sans-serif';
            ctx.fillText(String(c.port), 8, -8);
            ctx.restore();
        }
        // selected: the arrow keys move it (the tools pane's Select robot, or a click on it)
        if (tools.selected) {
            ctx.strokeStyle = '#2a78d6';
            ctx.lineWidth = Math.max(1.5, 2 / view.k / dpr);
            ctx.setLineDash([12, 8]);
            ctx.strokeRect(rear - 8, -half - 8, front - rear + 16, 2 * half + 16);
            ctx.setLineDash([]);
        }
        // the rotate handle
        if (!pending.size) {
            ctx.fillStyle = 'rgba(168,151,123,0.9)';
            ctx.beginPath(); ctx.arc(front + 22, 0, 7, 0, 2 * Math.PI); ctx.fill();
        }
        ctx.restore();
    }

    /* ---- the mouse: pan, zoom, pick up the robot --------------------------------------------------------- */
    let drag;
    canvas.addEventListener('pointerdown', (e) => {
        canvas.setPointerCapture(e.pointerId);
        const x = wx(e.offsetX), y = wy(e.offsetY);
        if (builder()) {
            if (e.button === 2) { return; }
            const col = Math.floor(x / 300), row = Math.floor(y / 300);
            if (startMode) { setStart(x, y); return; }
            if (greenMode) { toggleMarker(x, y); return; }
            if (zoneMode) { placeZone(col, row); return; }
            // with a tile (or an object) picked, a click places it and a drag still pans
            if (pick || pickObj) { drag = { mode: 'pan', x: e.offsetX, y: e.offsetY, cx: view.cx, cy: view.cy, place: { col, row, x, y, low: e.shiftKey } }; return; }
            // an object over the tiles first, then the tile under the mouse (Shift: the lower one of a bridge)
            const o = objectAt(x, y);
            if (o >= 0) {
                selObj = o; sel = undefined; selZone = false;
                const ob = draft.objects[o];
                drag = { mode: 'obj', i: o, dx: x - ob.x, dy: y - ob.y, from: { x: ob.x, y: ob.y } };
                mapPane(); draw();
                return;
            }
            // the evacuation zone (no tile lies on its cells)
            if (zoneHas(col, row)) {
                const z = draft.zone;
                selZone = true; sel = undefined; selObj = undefined;
                drag = { mode: 'zone', dc: col - z.col, dr: row - z.row, from: { col: z.col, row: z.row } };
                mapPane(); draw();
                return;
            }
            const pi = picAt(col, row);
            if (pi >= 0) {
                sel = undefined; selObj = undefined; selZone = false; selPic = pi;
                drag = { mode: 'pic', i: pi, from: { col, row } };
                mapPane(); draw();
                return;
            }
            const i = tileAt(col, row, e.shiftKey);
            if (i >= 0) {
                sel = i; selObj = undefined; selZone = false;
                const t = draft.tiles[i];
                drag = { mode: 'tile', i, dc: col - t.col, dr: row - t.row, from: { col: t.col, row: t.row } };
                mapPane();
                draw();
                return;
            }
            if (sel !== undefined || selObj !== undefined || selZone || selPic !== undefined) { sel = undefined; selObj = undefined; selZone = false; selPic = undefined; mapPane(); draw(); }
            drag = { mode: 'pan', x: e.offsetX, y: e.offsetY, cx: view.cx, cy: view.cy };
            return;
        }
        if (tools.pick) { pickPoint(x, y); return; }
        // jrjunior-1211c: the Junior page takes a press on a ruler end, or the square of its token or flag
        if (jrFloor && jrOn()) { let took = false; try { took = jrFloor.down(x, y, 1 / view.k) === true; } catch (err) { took = false; } if (took) { drag = { mode: 'jr' }; return; } }
        if (snap && !pending.size) {
            const p = snap.pose, h = p.heading * Math.PI / 180;
            const lx = (x - p.x) * Math.cos(h) + (y - p.y) * Math.sin(h);
            const ly = -(x - p.x) * Math.sin(h) + (y - p.y) * Math.cos(h);
            const { front, rear, half } = robotShape();
            if (Math.hypot(lx - (front + 22), ly) < 14 / Math.min(1, view.k)) { drag = { mode: 'rotate', pose: { ...p }, clicked: true, px: e.offsetX, py: e.offsetY }; return; }
            if (lx >= rear && lx <= front && Math.abs(ly) <= half + 12) { drag = { mode: 'move', dx: x - p.x, dy: y - p.y, pose: { ...p }, clicked: true, px: e.offsetX, py: e.offsetY }; return; }
        }
        drag = { mode: 'pan', x: e.offsetX, y: e.offsetY, cx: view.cx, cy: view.cy };
    });
    /** is the press on the robot still a click? A hand's wobble under CLICK_PX stays one, and past it the press is a
     *  drag for good, even when it comes back: only a drag puts the robot down */
    function stillClick(e) {
        if (drag.clicked) { drag.clicked = Math.hypot(e.offsetX - drag.px, e.offsetY - drag.py) < clickPx(e); }
        return drag.clicked;
    }
    canvas.addEventListener('pointermove', (e) => {
        const x = wx(e.offsetX), y = wy(e.offsetY);
        if (builder()) {
            const h = { col: Math.floor(x / 300), row: Math.floor(y / 300) };
            if (!hover || hover.col !== h.col || hover.row !== h.row) { hover = h; if (pick || startMode || zoneMode) { draw(); } }
            if (drag && drag.mode === 'zone') {
                const z = draft.zone, col = h.col - drag.dc, row = h.row - drag.dr;
                if (z.col !== col || z.row !== row) { z.col = col; z.row = row; draw(); }
                return;
            }
            hoverPt = [x, y];
            if (pickObj) { draw(); }
            if (drag && drag.mode === 'pic') {
                const q = draft.pictures[drag.i];
                if (q.col !== h.col || q.row !== h.row) { q.col = h.col; q.row = h.row; draw(); }
                return;
            }
            if (drag && drag.mode === 'tile') {
                const t = draft.tiles[drag.i];
                const col = h.col - drag.dc, row = h.row - drag.dr;
                if (t.col !== col || t.row !== row) { t.col = col; t.row = row; draw(); }
                return;
            }
            if (drag && drag.mode === 'obj') {
                const o = draft.objects[drag.i];
                o.x = snap5(x - drag.dx); o.y = snap5(y - drag.dy);
                draw();
                return;
            }
        }
        if (!drag) { return; }
        if (drag.mode === 'jr') { if (jrFloor) { try { jrFloor.move(x, y); } catch (err) { /* the page's */ } } return; }
        if (drag.mode === 'pan') {
            view.cx = drag.cx - (e.offsetX - drag.x) / view.k;
            view.cy = drag.cy + (e.offsetY - drag.y) / view.k;
            userView = true;
            follow = false; toggled($('#followBtn'), false);
            draw();
        } else if (pending.size) {
            // a program started mid-drag: the robot is not moved, and the last snapshot is not written over (§6)
            drag = undefined; draw();
            showNote('The robot can be moved when no program is running.');
        } else if (stillClick(e)) {
            // not a drag yet: the robot stays where it stands
        } else if (drag.mode === 'move') {
            drag.pose.x = x - drag.dx; drag.pose.y = y - drag.dy;
            // a new object: the worker's snapshot (`posted`, a restart's state) is never written
            snap = { ...snap, pose: { ...drag.pose } }; draw();
        } else {
            drag.pose.heading = Math.atan2(y - drag.pose.y, x - drag.pose.x) * 180 / Math.PI;
            if (e.shiftKey) { drag.pose.heading = Math.round(drag.pose.heading / 15) * 15; }
            snap = { ...snap, pose: { ...drag.pose } }; draw();
        }
    });
    canvas.addEventListener('pointerup', (e) => {
        if (drag && drag.mode === 'jr') { drag = undefined; if (jrFloor && jrFloor.up) { try { jrFloor.up(wx(e.offsetX), wy(e.offsetY)); } catch (err) { /* the page's */ } } return; }
        if (drag && drag.mode === 'tile') { dropTile(drag.i, drag.from);
        } else if (drag && drag.mode === 'pic') {
            const q = draft.pictures[drag.i], to = { col: q.col, row: q.row };
            q.col = drag.from.col; q.row = drag.from.row;
            if (to.col !== q.col || to.row !== q.row) { movePic(drag.i, to.col, to.row); }
        } else if (drag && drag.mode === 'zone' && zoneBlocked(draft.zone)) {
            draft.zone.col = drag.from.col; draft.zone.row = drag.from.row;
            $('#mapErr').textContent = ZONE_FULL;
            draw();
        } else if (drag && drag.mode === 'zone') {
            const z = draft.zone;
            if (z.col !== drag.from.col || z.row !== drag.from.row) {
                // what lies in it goes with it
                const dx = (z.col - drag.from.col) * 300, dy = (z.row - drag.from.row) * 300;
                const r = zoneRect({ ...z, col: drag.from.col, row: drag.from.row });
                for (const o of draft.objects || []) { if (o.x > r[0] && o.x < r[2] && o.y > r[1] && o.y < r[3]) { o.x += dx; o.y += dy; } }
                edited();
            }
        } else if (drag && drag.mode === 'obj') {
            const o = draft.objects[drag.i];
            // it lies on what is under it, at the level it was at where there is one (under a bridge: the floor tile)
            if (draft.studio) { if (o.x !== drag.from.x || o.y !== drag.from.y) { moveThing(o, o.x, o.y, drag.from); } }
            else if (o.x !== drag.from.x || o.y !== drag.from.y) { o.z = Math.abs(supportZ(o.x, o.y, true) - (o.z || 0)) < 21 ? supportZ(o.x, o.y, true) : supportZ(o.x, o.y); edited(); }
        } else if (drag && drag.mode === 'pan' && drag.place && Math.hypot(e.offsetX - drag.x, e.offsetY - drag.y) < clickPx(e) && (pick || pickObj)) {
            if (pick) { placeTile(pick, drag.place.col, drag.place.row, pickRot); } else { placeObject(pickObj, drag.place.x, drag.place.y, drag.place.low); }
        } else if (drag && drag.clicked) { selectRobot(true);   // a click, no move: the arrow keys take it from here
        } else if (drag && drag.mode === 'pan' && tools.selected && !builder() && Math.hypot(e.offsetX - drag.x, e.offsetY - drag.y) < clickPx(e)) { selectRobot(false);   // a click on the floor lets go
        } else if (drag && drag.mode === 'pan' && plot.on && !builder() && Math.hypot(e.offsetX - drag.x, e.offsetY - drag.y) < clickPx(e)) { trailClick(wx(e.offsetX), wy(e.offsetY), clickPx(e));   // sim15: cursor A there
        } else if (drag && drag.mode !== 'pan') { place(drag.pose); }
        drag = undefined;
    });
    canvas.addEventListener('pointerleave', () => { if (builder() && hover) { hover = undefined; draw(); } });
    // in the map builder a right click turns the tile under the mouse (or the one being placed)
    canvas.addEventListener('contextmenu', (e) => {
        if (!builder()) { return; }
        e.preventDefault();
        if (pick) { pickRot = (pickRot + 1) % 4; draw(); return; }
        const o = objectAt(wx(e.offsetX), wy(e.offsetY));
        if (o >= 0) { selObj = o; sel = undefined; selZone = false; rotateObject(o, 1); return; }
        if (zoneHas(Math.floor(wx(e.offsetX) / 300), Math.floor(wy(e.offsetY) / 300))) { selZone = true; sel = undefined; selObj = undefined; rotateZone(); return; }
        const i = tileAt(Math.floor(wx(e.offsetX) / 300), Math.floor(wy(e.offsetY) / 300), e.shiftKey);
        if (i >= 0 && picAt(Math.floor(wx(e.offsetX) / 300), Math.floor(wy(e.offsetY) / 300)) < 0) { sel = i; selObj = undefined; selZone = false; rotateTile(i, 1); }
    });
    window.addEventListener('keydown', (e) => {
        if (robotKey(e)) { e.preventDefault(); return; }
        if (!builder() || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) { return; }
        // review r2 S3: with the tile editor open the keys are the editor's (Delete / Backspace take off its selected
        // piece), never the placed map tile behind it (`sel` stays set while "Edit tile" is open)
        if (TE.on) {
            if ((e.key === 'Delete' || e.key === 'Backspace') && TE.tile.elements[TE.sel]) { const k = TE.sel; TE.sel = -1; teChange(() => TE.tile.elements.splice(k, 1)); e.preventDefault(); }
            return;
        }
        if (e.key === 'r' || e.key === 'R') {
            const d = e.shiftKey ? 3 : 1;
            if (pick) { pickRot = (pickRot + d) % 4; draw(); } else if (selObj !== undefined) { rotateObject(selObj, e.shiftKey ? -1 : 1); } else if (selZone) { rotateZone(); } else if (sel !== undefined) { rotateTile(sel, d); }
        } else if ((e.key === 'Delete' || e.key === 'Backspace') && selObj !== undefined) {
            removeObject(selObj);
        } else if ((e.key === 'Delete' || e.key === 'Backspace') && selZone) {
            removeZone();
        } else if ((e.key === 'Delete' || e.key === 'Backspace') && sel !== undefined) {
            removeTile(sel);
        } else if ((e.key === 'Delete' || e.key === 'Backspace') && selPic !== undefined) {
            removePic(selPic);
        } else if (e.key === 'Escape') {
            // first the tile being placed (or the start being set), then the selection
            if (pick || pickObj || startMode || greenMode || zoneMode) { pick = undefined; pickObj = undefined; startMode = false; greenMode = false; zoneMode = false; } else { sel = undefined; selObj = undefined; selZone = false; selPic = undefined; }
            palette(); mapPane(); draw();
        } else { return; }
        e.preventDefault();
    });
    canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const x = wx(e.offsetX), y = wy(e.offsetY);
        const f = Math.exp(-e.deltaY * 0.0015);
        view.k = Math.max(0.02, Math.min(20, view.k * f));
        // keep the point under the mouse where it is
        view.cx = x - (e.offsetX * dpr - canvas.width / 2) / (view.k * dpr);
        view.cy = y + (e.offsetY * dpr - canvas.height / 2) / (view.k * dpr);
        userView = true;
        draw();
    }, { passive: false });
    new ResizeObserver(resize).observe(canvas);
    window.addEventListener('resize', printTell);

    /* ---- the trail and measuring tools (docs/curriculum/README.md §9 TRAIL; docs/SIMULATOR.md "The tools pane") ----
     * The route that needs no mouse: every tool here works from the keyboard and states its values as text. What is said
     * goes to #trSay (role=status), outside the pane, so an arrow key's move is announced with the pane shut. */
    const tools = { selected: false, typed: false, pen: true, penNow: true, gap: false, reading: undefined, final: false, text: '', target: undefined,
        keep: false,        // TR-1s (lane jrelegance-1211c; G7.4.3): "Keep earlier trails" - each trail kept, faint, when the robot is put down
        endMarks: false,    // TR-1s (lane jrelegance-1211c; G8.2.1): "Mark each run's end" - a marker where each Run ended
        wheels: false,      // TRAILFRAC F3 (lane jrelegance-1211c): "Wheels too" - the pen draws the wheels' contact points as well
        time: null,         // #420 (lane trail420-1218p): "Time on the trail" - null: the default, on in this panel, off on the Junior page
        grid: 0,            // the grid overlay's spacing in mm, 0 off
        gridSquares: false, // jr-ide5: the Junior page's grid (juniorApi.grid(mm, true)): its lines put the start mid-square
        ruler: undefined,   // [a, b], each [x, y]
        prot: undefined,    // [vertex, arm 1, arm 2]
        marks: [],          // the markers dropped: [x, y] each, in order
        ws: { on: false, ans: null, why: null, seq: 0, took: 0 },   // ARM-4's workspace overlay: the box, the worker's answer, a refusal's reason, the last request's number, the last number answered
        pick: undefined };  // the tool taking clicks on the floor: { tool, i }, the point `i` of it next
    /** the measuring tools: their points' labels and ids, and each tool's line of text */
    const TOOLS = {
        ruler: { id: 'trR', points: ['A', 'B'], text: ([a, b]) => {
            const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
            return `Ruler: ${fmt(d, 1)} mm from (${fmt(a[0], 0)}, ${fmt(a[1], 0)}) to (${fmt(b[0], 0)}, ${fmt(b[1], 0)}), bearing ${fmt(wrap180(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI), 1)}°.`;
        } },
        prot: { id: 'trP', points: ['Vertex', 'Arm 1', 'Arm 2'], text: ([v, a, b]) => {
            const d = wrap180((Math.atan2(b[1] - v[1], b[0] - v[0]) - Math.atan2(a[1] - v[1], a[0] - v[0])) * 180 / Math.PI);
            return `Protractor: ${fmt(Math.abs(d), 1)}° at (${fmt(v[0], 0)}, ${fmt(v[1], 0)}), from arm 1 (${fmt(a[0], 0)}, ${fmt(a[1], 0)}) ${d >= 0 ? 'to the left' : 'to the right'} to arm 2 (${fmt(b[0], 0)}, ${fmt(b[1], 0)}).`;
        } },
    };
    const POSE_FIELDS = ['trX', 'trY', 'trH'];
    /** a press that moves less than this (CSS px) is a click; a finger rolls further than a mouse in a tap, and on RCJ or WRO
     *  a tap taken for a put-down costs the game. TAP_PX is a choice, not measured: no touch device has run this */
    const CLICK_PX = 5, TAP_PX = 12;
    const clickPx = (e) => (e.pointerType === 'touch' ? TAP_PX : CLICK_PX);
    /** enough for a class's stops; a list a screen reader can still walk */
    const MAX_MARKS = 50;
    /** G7.4.3's batch is 10 runs */
    const MAX_KEPT = 10;
    /** TR-B: the believed path's dash-dot (CSS px; the wheels' dashes are [8, 5] and [2, 4]) */
    const BEL_DASH = [10, 3, 2, 3];
    /** review trb r2 B1: the program's own true path's long dashes */
    const OWN_DASH = [16, 6];
    const toolsOpen = () => document.body.classList.contains('tools');
    /** a heading as the panel states it: above -180, up to 180 */
    function wrap180(d) { const a = ((d % 360) + 360) % 360; return a > 180 ? a - 360 : a; }
    /** a pose as the panel says it (A11Y_DESIGN §5 W3's words): card.js's, one text for the pane, its lines and W3 */
    const poseText = (p) => EVNCard.poseText(p);
    /** into the live region: the same words twice are said twice */
    function say(text) { const e = $('#trSay'); if (e) { e.textContent = ''; e.textContent = text; } }
    /** A11Y_DESIGN §5 W3: the command "EVN: Say the robot's position" (simPanel.ts posts say-pose): the pose the 2D and
     *  3D views draw (the last snapshot, or where a hand move put it), and the course's nearest named item, said through
     *  the one region whichever view is shown, by the card's say() (cleared now, written on the next frame, so a second
     *  press is a change a screen reader hears; review plannext3 r1 S6). Page only: nothing is posted to the worker or the host */
    function sayPose() {
        if (!snap) { card.say('The simulator is still starting.'); return; }
        // P0c-2r §2 (r2 S4; review build r1 N3): on a show "field" round's board the value is read off the field, so the nearest
        // named item's distance is not said by default (the access arrangement that would turn it on is not built)
        if (fieldRoundShown()) { card.say(`Robot at ${EVNCard.poseText(snap.pose)}.`); return; }
        card.say(`Robot at ${EVNCard.poseSentence(snap.pose, { names: namesNow() })}${lineWords()}.`);
    }
    /* the Lights card (lane studio422): each light large, on a robot that has some; drawn from what the page shows (lit), when
     * that changed. Its words are asked for (Say the lights), never said by themselves: a blink would talk without end */
    let lightRows = [];
    function lightCard() {
        const box = $('#lightBox');
        if (!box) { return; }
        const is = lit.at.is;
        box.hidden = !is.length;
        toggled($('#lightHold'), lit.held);
        $('#lightFast').hidden = !lit.fast;
        const key = is.map((d) => `${d.kind}${d.port}/${d.n || 8}`).join();
        if (key !== lightRows.key) {
            lightRows = is.map((d) => ({ cv: el('canvas', { class: d.kind, role: 'img', width: d.kind === 'matrix' ? 192 : 512, height: d.kind === 'matrix' ? 192 : 40 }), d: null }));
            lightRows.key = key;
            $('#lightPics').replaceChildren(...lightRows.map((r, i) => el('figure', {}, r.cv, el('figcaption', {}, LT.title(is[i])))));
            $('#lightWords').hidden = true;
        }
        is.forEach((d, i) => {
            const r = lightRows[i];
            if (r.d === d) { return; }
            r.d = d;
            const c = r.cv.getContext('2d');
            if (c) { LT.face(c, d, r.cv.width, r.cv.height); }
            r.cv.setAttribute('aria-label', LT.words(d));
        });
    }
    function sayLights() {
        const text = 'When you asked: ' + lit.at.is.map((d) => `${LT.words(d)}.`).join(' ') + (lit.fast ? ' The lights change faster than this page shows.' : '');
        card.say(text);
        // seen too, for a learner who cannot tell the colours apart; it stays, so it says of when it is
        const p = $('#lightWords');
        p.textContent = text; p.hidden = false;
    }
    /** #440 finding 6 (lane sim15): the readout's "off the line" and "course", in the sentence's words; '' on a course without
     *  a line (as hud() shows '-') */
    function lineWords() {
        const pr = snap.progress;
        if (!pr || !(pr.total || pr.line) || !Number.isFinite(pr.d)) { return ''; }
        const mm = Math.round(Math.abs(pr.d)), done = pr.total ? Math.round(Math.max(0, Math.min(1, pr.s / pr.total)) * 100) : null;
        return `; ${mm === 0 ? 'on the line' : `${mm} mm off the line`}${done === null ? '' : `, ${done} % of ${geom && geom.loop ? `lap ${pr.lap + 1}` : 'the course'} done`}`;
    }
    /** the board is on a rounds level's round whose values the panel never shows as a number (a show "field" round) */
    function fieldRoundShown() { return !!(boardRound && chSeen && chSeen.level === boardRound.level && !roundShowsNumber(chSeen.show)); }
    /** CC-8's names where the panel draws them now: a loose ball where the snapshot says it is (the 2D view's rule: the
     *  snapshot's balls in the course's order, used when there are as many; review plannext3 r1 B1), the rest as laid */
    function namesNow() {
        if (!courseNames) { return null; }
        const hb = snap && snap.hazards && snap.hazards.balls, nb = courseNames.filter((n) => n.kind === 'ball').length;
        if (!hb || !nb || hb.length !== nb) { return courseNames; }
        let k = 0;
        return courseNames.map((n) => (n.kind === 'ball' ? { ...n, x: hb[k][0], y: hb[k++][1] } : n));
    }
    /** why the robot cannot stand at (x, y), or '': the course's bounds */
    function offCourse(x, y) {
        if (!geom || !geom.bounds) { return 'The course is still loading.'; }
        const [x0, y0, x1, y1] = geom.bounds;
        return x < x0 || x > x1 || y < y0 || y > y1 ? `That is off the course: x runs ${fmt(x0, 0)} to ${fmt(x1, 0)} mm, y ${fmt(y0, 0)} to ${fmt(y1, 0)} mm.` : '';
    }
    /** the robot put down at `pose` by the typed fields, a nudge or an arrow key: place()'s path, as a drag's (so a run on
     *  a WRO table ends the same way), the refusals said. True when it moved */
    function putRobot(pose, quiet) {
        // review jr-code7 r2 S3: `quiet` (the Junior page's nudge pad): nothing said or noted here - the page says its own words
        const refuse = (why) => { if (!quiet) { say(why); } return false; };
        if (!snap) { return refuse('The simulator is still starting.'); }
        // a quiet put (the Junior pad) refuses a running program without a word; the page has said it (review jr-code7 r2 S3)
        if (quiet && pending.size) { return false; }
        if (pending.size) { const why = 'The robot can be moved when no program is running.'; showNote(why, false, true); return refuse(why); }
        if (!Number.isFinite(pose.x) || !Number.isFinite(pose.y) || !Number.isFinite(pose.heading)) { return refuse('Type a number in each of x, y and heading.'); }
        const off = offCourse(pose.x, pose.y);
        if (off) { return refuse(off); }
        // a new object: the worker's snapshot (`posted`, a restart's state) is never written
        const p = { ...snap.pose, x: pose.x, y: pose.y, heading: wrap180(pose.heading) };
        snap = { ...snap, pose: p };
        place(p);
        tools.typed = false;
        if (!quiet) { say(`Robot at ${poseText(p)}.`); }
        toolsShow();
        draw();
        return true;
    }
    /** a nudge: mm along the floor's x and y, degrees of heading (+ is to the left), from where the robot is */
    function nudge(dx, dy, dh) {
        if (!snap) { say('The simulator is still starting.'); return; }
        const p = snap.pose;
        putRobot({ x: p.x + dx, y: p.y + dy, heading: p.heading + dh });
    }
    /** the typed start pose: an empty field is no number, never a 0 */
    function placeTyped() {
        const v = POSE_FIELDS.map((id) => { const t = $('#' + id).value.trim(); return t === '' ? NaN : Number(t); });
        putRobot({ x: v[0], y: v[1], heading: v[2] });
    }
    function selectRobot(on) {
        tools.selected = on;
        const b = $('#trSel');
        if (b) { b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); }
        $('#trCue').hidden = !on;
        say(on ? 'Robot selected: arrow keys move it 10 mm, Shift with left or right turns it 5°, Escape or a click on the floor lets go.' : 'Robot not selected.');
        draw();
    }
    /** what an arrow key would throw away, in words, or '': a put-down starts a new RCJ game (`Referee.placed`) and ends a
     *  WRO run that is on (`beforePlace`). A key can be a slip, so it never does that; a drag, a typed pose and the
     *  buttons are meant, and still do. A game not yet started has nothing to lose: the keys set its start */
    function atStake() {
        const rf = snap && snap.referee;
        if (!rf) { return ''; }
        if (rf.kind === 'wro') { return rf.run === 'on' ? 'A WRO run is on, and an arrow key would end it. To end it, drag the robot or type its pose.' : ''; }
        if (rf.kind === 'maze') { return rf.run === 'on' ? 'A Rescue Maze game is on, and an arrow key would end it. To end it, drag the robot or use End game.' : rf.run === 'ended' ? 'A Rescue Maze score is on the card, and an arrow key would wipe it. For a new game, use Back to start.' : ''; }
        return rf.on && (rf.started || rf.ended) ? 'An RCJ game is on the card, and an arrow key would wipe it. For a new game, use Back to start, drag the robot or type its pose.' : '';
    }
    /** the arrow keys while the robot is selected: true when the key was taken */
    function robotKey(e) {
        if (e.ctrlKey || e.metaKey || e.altKey) { return false; }
        if (tools.pick && e.key === 'Escape' && !builder()) { tools.pick = undefined; say('Stopped picking points.'); return true; }
        if (tools.selected && e.key === 'Escape' && !builder()) { selectRobot(false); return true; }   // from a field too: the cue promises it
        if (!tools.selected || builder() || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) { return false; }
        if (e.key === 'm' || e.key === 'M') { dropAtRobot(); return true; }
        const k = { ArrowLeft: [-10, 0, 5], ArrowRight: [10, 0, -5], ArrowUp: [0, 10, 0], ArrowDown: [0, -10, 0] }[e.key];
        if (!k) { return false; }
        const stake = atStake();
        if (stake) { say(stake); showNote(stake, false, true); return true; }
        if (e.shiftKey) { if (k[2]) { nudge(0, 0, k[2]); } } else { nudge(k[0], k[1], 0); }
        return true;
    }
    /** the worker's `trail`: the pen (a program's too) and the errors, at each change and before a run's done */
    function onTrail(m) {
        // a pen that went down starts a new piece of the trail: nothing joins it to where the pen came up
        if (m.reading.pen && !tools.penNow) { tools.gap = true; }
        tools.penNow = m.reading.pen; tools.reading = m.reading; tools.text = m.text;
        tools.final = !!m.final;   // a program's last reading (TR-1s, review trb r2 S1): the one a run's end marker may use
        // #420: a new start for the measuring (a Run, a robot put down, a new course): the trail's clock starts at its time
        // `run` counts the Runs (a begin while a program runs, once a Run id), not the starts: the first Run is 1 (review
        // trail420 r2 N1)
        if (m.begin && Number.isFinite(m.t) && m.reading.end) {
            const isRun = running !== undefined && TT.runOf !== running;
            if (isRun) { TT.runOf = running; }
            timeBegin(m.t, m.reading.end, isRun);
        }
        const b = $('#trPen');
        if (b) { b.setAttribute('aria-pressed', String(tools.penNow)); b.textContent = tools.penNow ? 'Pen is down' : 'Pen is up'; }
        setText($('#trErr'), m.text);
    }
    function togglePen() {
        tools.pen = !tools.penNow;
        toWorker({ type: 'trail', op: 'pen', down: tools.pen });
        say(tools.pen ? 'Pen down.' : 'Pen up.');
    }
    /** the typed target; all empty clears it, a heading may be left out */
    function setTarget() {
        const v = ['trTx', 'trTy', 'trTh'].map((id) => $('#' + id).value.trim());
        if (!v[0] && !v[1] && !v[2]) { tools.target = undefined; toWorker({ type: 'trail', op: 'target' }); say('No target: errors are from the start.'); return; }
        const [x, y, heading] = v.map((t) => (t === '' ? NaN : Number(t)));
        if (!Number.isFinite(x) || !Number.isFinite(y) || (v[2] && !Number.isFinite(heading))) { say('Type a number in target x and y (the heading may be left empty).'); return; }
        tools.target = { x, y, ...(v[2] ? { heading } : {}) };
        toWorker({ type: 'trail', op: 'target', target: tools.target });
        say(`Target x ${fmt(x, 0)} mm, y ${fmt(y, 0)} mm${v[2] ? `, heading ${fmt(heading, 0)}°` : ''}.`);
    }
    /** the path as text (A11Y_DESIGN §5 W2): x_mm,y_mm, a blank line where the pen came up; with "Wheels too" on, each
     *  sample's left and right wheel points after the middle's (TRAILFRAC F3); then each sample's time t_s, s from the
     *  measuring's start (#420: the Run's start, or where the robot was put down), to the ms, and `run`, that start's
     *  number since the trail was cleared (1, 2, ...): t_s starts again at 0 at each, and the file says where (review
     *  trail420 r1 S2; the Plot's CSV has its own run column). x and y stay the first two */
    function trailCsv() {
        const f = (v) => v.toFixed(1), ft = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
        return (tools.wheels ? 'x_mm,y_mm,left_x_mm,left_y_mm,right_x_mm,right_y_mm,t_s,run\n' : 'x_mm,y_mm,t_s,run\n')
            + trail.map(([x, y, gap, lx, ly, rx, ry, t, run]) => `${gap ? '\n' : ''}${f(x)},${f(y)}${tools.wheels ? `,${f(lx)},${f(ly)},${f(rx)},${f(ry)}` : ''},${ft(t)},${run || 0}`).join('\n') + '\n';
    }
    /** TR-B (lane jrelegance-1211c; G11.1.1, G11.3.1): the worker's `believed` - a point the program believes the robot at,
     *  with the true pose at that moment; drawn as the second trail, the gap in the line under the errors */
    function onBelieved(m) {
        if (!Number.isFinite(m.x) || !Number.isFinite(m.y) || !m.truth || !Number.isFinite(m.truth.x) || !Number.isFinite(m.truth.y)) { return; }
        const deg = (v) => (Number.isFinite(v) ? v : undefined);
        believed.push([m.x, m.y, !!m.gap, m.truth.x, m.truth.y, deg(m.heading), deg(m.truth.heading), !!m.own]);
        if (believed.length > 4000) { believed.shift(); }
        belText();
        draw();
    }
    /** the believed path's line (text, not live: Copy says it): how many points, and the last one's gap to the true pose */
    function belText() {
        const e = $('#trBel');
        if (!e) { return; }
        const last = believed[believed.length - 1];
        // the truth named as it came: the program's own (truth=), or the simulated robot at the call (review trb r1 B1)
        setText(e, last ? `Believed path (orange, dash-dot): ${believed.length} point${believed.length === 1 ? '' : 's'}, the last ${fmt(Math.hypot(last[0] - last[3], last[1] - last[4]), 0)} mm from ${last[7] ? 'the true point the program gave' : 'where the robot really was'}.`
            + (believed.some((b) => b[7]) ? ' The true path the program gave: green, long dashes.' : '')
            : 'No believed path: a program draws one with simtrail.believed(x, y).');
    }
    /** the believed path as text: believed and true x, y and heading (empty where none), where the truth came from (the
     *  program's truth=, or the simulated robot), a blank line where the path broke */
    function believedCsv() {
        const f = (v) => (v === undefined ? '' : v.toFixed(1));
        return 'believed_x_mm,believed_y_mm,believed_heading_deg,true_x_mm,true_y_mm,true_heading_deg,true_from\n'
            + believed.map(([x, y, gap, tx, ty, h, th, own]) => `${gap ? '\n' : ''}${f(x)},${f(y)},${f(h)},${f(tx)},${f(ty)},${f(th)},${own ? 'program' : 'robot'}`).join('\n') + '\n';
    }
    /** TR-1s (G7.4.3): the trail as it stands goes to the kept ones when the robot is put down (Back to start, a drag, the
     *  fields), with "Keep earlier trails" on and a trail of two samples or more */
    function keepTrail() {
        if (!tools.keep || trail.length < 2) { return; }
        const k = trail.map(([x, y, gap]) => [x, y, gap]);
        if (RUNS.from) { k.runs = [RUNS.from, RUNS.n]; }
        k.err = errAt;
        kept.push(k);
        if (kept.length > MAX_KEPT) { kept.shift(); }
        keptText();
    }
    /** the kept trails' line: how many, and the widest gap between two of their ends (the fan at the far end) */
    function keptText() {
        const e = $('#trKeepOut');
        if (!e) { return; }
        if (!tools.keep) { setText(e, ''); return; }
        const ends = kept.map((k) => k[k.length - 1]);
        let w = 0;
        ends.forEach((a, i) => ends.slice(i + 1).forEach((b) => { w = Math.max(w, Math.hypot(a[0] - b[0], a[1] - b[1])); }));
        setText(e, !kept.length ? 'No earlier trail kept yet: put the robot back to keep this one.'
            : kept.length === 1 ? 'Earlier trails (faint): 1 kept.'
                : `Earlier trails (faint): ${kept.length} kept, their ends at most ${fmt(w, 0)} mm apart.`);
        const named = kept.filter((k) => k.runs).map((k) => `${k.runs[0] === k.runs[1] ? runName(k.runs[1]) : `runs ${k.runs[0]} to ${k.runs[1]} (one trail${[...RUNS.changed.keys()].some((n) => n >= k.runs[0] && n <= k.runs[1]) ? ', a number changed while it ran' : ''})`}${k.err ? `, stopped by an error on ${k.err.line}` : ''}`);
        if (named.length) { setText(e, `${e.textContent} Numbered at their ends: ${named.join('; ')}.`); }
    }
    function setKeep(on) {
        tools.keep = !!on;
        if (!tools.keep) { kept.length = 0; }
        if (!tools.keep) { handKeptClear(); }   // TR-1s hand path (D5): Keep off clears the kept hand paths too
        keptText();
        say(tools.keep ? `Earlier trails are kept when the robot is put back, up to ${MAX_KEPT}.` : 'Earlier trails cleared and no longer kept.');
        draw();
    }
    /* ---- TR-1s batch trails (BATCH_TRAILS D2, D3; lane trails-1218p): a challenge batch's runs' true paths, drawn together ----
     * Which jobs ask for paths (fansOf): the learner's own batches (student, rehearse, a round), drawn here; a verification's
     * re-run and a comparison the host marks (`paths: true`), posted to the host for the report and never drawn (a challenge
     * job changes no course, so a teacher's Verify would draw on whatever course is shown). Never a check, a calibration, a
     * re-test, a linked run or a replay. The layer is its own, never Keep earlier trails: at most FANS_MAX batches (the newest
     * full, the one before faint, a third pushes the oldest out), each run a thin solid line numbered at its end (it is
     * where the robot really went: #419 finding 1), with a cross there where a level with a goal was not reached (none on a no-goal
     * level), each batch's start boxes drawn once. It clears on a new
     * course, a new robot and a batch on another level; the Fans box hides it. Drawn only on the batch's own course. */
    const FANS_MAX = 2;
    /** test-only mutants (false in the product; scripts/test_challenge.js group batchTrails turns each on in the text) */
    const FANS_MUTANT = { fanInKept: false, verifyDrawn: false, pathAlways: false };
    /** the batches drawn, the oldest first: { level, noGoal, runs: [{ path: [x, y, ...] | null, reached, start }] } */
    const fans = [];
    let fansOn = true;
    /** the course the fans were drawn for (a geom of another clears them) */
    let fansCourse;
    function fansOf(m) {
        const plain = m.link !== true && !Array.isArray(m.records) && m.job && m.job.kind !== 'check';
        if (FANS_MUTANT.pathAlways) { return { draw: true, post: true }; }
        const learner = m.purpose === 'student' || m.purpose === 'rehearse' || m.purpose === 'round';
        return { draw: plain && (learner || (FANS_MUTANT.verifyDrawn && m.purpose === 'verify')), post: plain && (m.purpose === 'verify' || (m.purpose === 'compare' && m.paths === true)) };
    }
    function fansBatch(level, results, paths) {
        const lv = chCfg.levels.find((l) => l.id === level);
        const runs = results.map((r, i) => ({ path: Array.isArray(paths[i]) && paths[i].length >= 4 ? paths[i] : null, reached: !!(r && r.reached), start: r && r.start }));
        if (!runs.some((r) => r.path)) { return; }
        if (FANS_MUTANT.fanInKept) {
            for (const r of runs) { if (r.path) { const t = []; for (let k = 0; k + 1 < r.path.length; k += 2) { t.push([r.path[k], r.path[k + 1], false]); } kept.push(t); } }
            keptText(); draw(); return;
        }
        if (fans.length && fans[fans.length - 1].level !== level) { fans.length = 0; }
        fans.push({ level, noGoal: !!(lv && lv.noGoal), ownMaze: !!(lv && lv.ownMaze), runs });
        while (fans.length > FANS_MAX) { fans.shift(); }
        fansCourse = geom ? geom.id : courseId;
        fansText();
        draw();
    }
    function fansClear() { if (fans.length) { fans.length = 0; fansText(); draw(); } }
    /** the layer's line, under the Fans box: what is drawn, in words (the drawing is not the only way to read it) */
    function fansText() {
        const e = $('#trFansOut');
        if (!e) { return; }
        const last = fans[fans.length - 1];
        setText(e, !last ? 'No challenge batch drawn yet: Run challenge draws its runs here.'
            // rest462-1223p (walk20 L7): on this maze their paths went through its walls
            : last.ownMaze ? 'Not drawn: each run had a maze of its own, so its path does not fit the maze on this floor.'
            : `${fansOn ? 'Drawn' : 'Hidden'}: ${fans.length === 1 ? 'one batch' : `${fans.length} batches, the older faint`}, the newest ${last.runs.length} run${last.runs.length === 1 ? '' : 's'} on ${last.level}${last.noGoal ? '' : ', a cross at the end of a run that did not reach the goal'}.`);
    }
    function setFans(on) {
        fansOn = !!on;
        fansText();
        say(fansOn ? 'Fans shown: your last two challenge batches.' : 'Fans hidden.');
        draw();
    }
    function fansDraw() {
        // a new course (the board worker's geom, drawn next) clears them, read here so the geom case stays as it was
        if (geom && geom.id !== fansCourse) { fansCourse = geom.id; if (fans.length) { fans.length = 0; fansText(); } }
        if (!fansOn || !fans.length || !ctx) { return; }
        const thin = Math.max(1, 1.2 / view.k / dpr);
        fans.forEach((b, bi) => {
            if (courseId !== `challenge:${b.level}` || b.ownMaze) { return; }
            const newest = bi === fans.length - 1;
            ctx.strokeStyle = newest ? 'rgba(170,40,150,0.9)' : 'rgba(170,40,150,0.3)';
            ctx.fillStyle = ctx.strokeStyle;
            ctx.lineWidth = thin;
            b.runs.forEach((r, i) => {
                if (r.start && Number.isFinite(r.start.x)) {
                    // the start box, once a run: 40 mm square turned to the start heading
                    const h = (Number(r.start.heading) || 0) * Math.PI / 180, c = Math.cos(h), sn = Math.sin(h);
                    ctx.setLineDash([]);
                    ctx.beginPath();
                    [[-20, -20], [20, -20], [20, 20], [-20, 20]].forEach(([u, v], k) => { const x = r.start.x + u * c - v * sn, y = r.start.y + u * sn + v * c; if (k) { ctx.lineTo(x, y); } else { ctx.moveTo(x, y); } });
                    ctx.closePath();
                    ctx.stroke();
                }
                if (!r.path) { return; }
                ctx.setLineDash([]);
                ctx.beginPath();
                for (let k = 0; k + 1 < r.path.length; k += 2) { if (k) { ctx.lineTo(r.path[k], r.path[k + 1]); } else { ctx.moveTo(r.path[k], r.path[k + 1]); } }
                ctx.stroke();
                const ex = r.path[r.path.length - 2], ey = r.path[r.path.length - 1];
                if (!b.noGoal && !r.reached) {
                    const c = Math.max(8, 5 / view.k / dpr);
                    ctx.lineWidth = 2 * thin;
                    ctx.beginPath();
                    ctx.moveTo(ex - c, ey - c); ctx.lineTo(ex + c, ey + c); ctx.moveTo(ex - c, ey + c); ctx.lineTo(ex + c, ey - c);
                    ctx.stroke();
                    ctx.lineWidth = thin;
                }
                worldText(String(i + 1), ex, ey);
            });
            ctx.setLineDash([]);
        });
    }
    // a new robot (the host's hw) clears them: their own listener, so the hw case stays as it was
    window.addEventListener('message', (ev) => { if (ev.data && ev.data.type === 'hw') { fansClear(); } });
    /** TRAILFRAC F3: the "Wheels too" switch, said on change */
    function setWheels(on) {
        tools.wheels = !!on;
        say(tools.wheels ? 'Wheels too: the pen draws the left wheel (dashed) and the right wheel (dotted) as well.' : 'Wheels off: the pen draws the middle of the axle only.');
        draw();
    }
    /* ---- #420 (lane trail420-1218p): time on the trail, and a turn on the spot drawn ----------------------------------
     * Klee's line as the track of a moving point keeps the movement's character: where it hurried, paused and turned. The
     * dots are DOT_S of simulated time apart (close where the robot went slowly), a ring is where it stood (larger the
     * longer, its seconds beside it), an arc with an arrow head is where it turned on the spot (its degrees beside it; a
     * second time round further out). The line under the box says the same in words (A11Y_DESIGN W2: not by the drawing
     * alone). Everything here is from the snapshots and the worker's `begin`: no tick of the physics is touched */
    /** the time marks drawn: the box, or by default on in this panel and off on the Junior page (Grades 1-2) */
    function timeOn() { return tools.time === null ? !document.body.classList.contains('junior') : tools.time; }
    function timeClear() {
        dots.length = 0; stills.length = 0; turns.length = 0;
        TT.still = undefined; TT.turn = undefined; TT.end = undefined; TT.run = 0; TT.runOf = undefined;
        TT.p0 = undefined; TT.p1 = undefined;
        errAt = undefined;
        RUNS.from = 0;   // sim15: the trail begins again, so the Runs it holds do too
        programClock();
        timeText();
    }
    /* ---- the error's place (#436 finding 8, lane after17-1222q): where the robot was when the last Run stopped with an error,
     * a red cross in a ring over the robot, its line beside it, and the same in words (first in what the run's end says, and
     * in the Tools pane's line): { x, y, line }. It goes with the trail, and a new Run takes it away; a trail kept keeps its
     * own. None for a Stop, for a program that never began (its own SyntaxError: that traceback alone has no "in"), nor on
     * the Junior page, whose child never sees a line number */
    let errAt;
    /** the line of the learner's that an error's text ends on: the program's, or a file's of theirs that it imported, by its
     *  name; a library's never: [all, file, line, " in"], and its words */
    const errSpot = (err) => [...err.slice(Math.max(0, err.lastIndexOf('Traceback (most recent call last)'))).matchAll(/^\s*File "(<stdin>|\/flash\/(?!lib\/)[^"\n]*\.py)", line (\d+)(, in)?/gm)].pop();
    const spotWords = (at) => `line ${at[2]}${at[1] === '<stdin>' ? '' : ` of ${at[1].split('/').pop()}`}`;
    function errMark(m) {
        const err = String(m.err || ''), last = err.trim().split('\n').pop(), q = (m.snap || snap || {}).pose;
        const at = errSpot(err);
        if (!at || !q || /^(?:KeyboardInterrupt|SystemExit)\b/.test(last) || (/^SyntaxError\b/.test(last) && at[1] === '<stdin>' && !at[3]) || document.body.classList.contains('junior')) { return; }
        errAt = { x: Math.round(q.x), y: Math.round(q.y), line: spotWords(at) };
        draw();
    }
    const errText = (what = 'An error') => (errAt ? `${what} on ${errAt.line} stopped the program with the robot at x ${errAt.x} mm, y ${errAt.y} mm (${mode3d ? 'marked in the 2D view' : 'the red cross in a ring'}).` : '');
    /** where a mark's words stand: `box` is what the canvas shows [left, bottom, right, top], `taken` the words there already.
     *  Beside the ring, else over or under it, else a row further, whole inside the canvas and over no other words: a line
     *  number cut short or half covered is another line. undefined: no such place, or the ring is out of view */
    function errPlace(e, w, wide, high, box, taken) {
        const [l, b, r, t] = box, x = Math.max(l, Math.min(e.x + w * 1.6, r - wide));
        if (e.x < l || e.x > r || e.y < b || e.y > t) { return undefined; }
        for (let k = 0; k < 2 * MAX_KEPT + 4; k++) {
            const up = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * high;
            for (const [tx, ty] of [[e.x + w * 1.6, e.y + up], [e.x - w * 1.6 - wide, e.y + up], [x, e.y + w * 1.3 + Math.abs(up)], [x, e.y - w * 1.3 - high - Math.abs(up)]]) {
                if (tx >= l && (tx + wide <= r || tx === l) && ty >= b && ty + high <= t && !taken.some(([a, c, d, f]) => tx < d && tx + wide > a && ty < f && ty + high > c)) { return [tx, ty]; }
            }
        }
        return undefined;
    }
    /** over the robot, so that it is seen while the robot still stands there; a kept trail's with a dashed ring and its run's
     *  number. White under the red: the robot that follows a line stops on black, and a mat has any colour */
    function errDraw() {
        const all = [errAt, ...kept.filter((k) => k.err).map((k) => ({ ...k.err, run: k.runs && k.runs[1], old: true })).reverse()].filter(Boolean);
        if (!all.length) { return; }
        const px = 1 / view.k, w = Math.max(14, 9 * px / dpr), c = w * 0.6, W = canvas.width / 2 * px / dpr, H = canvas.height / 2 * px / dpr, high = 17 * px;
        ctx.save();
        ctx.font = `${12 * px}px sans-serif`;   // worldText's, for its width
        for (const e of all) {
            const lw = e.old ? Math.max(1.5, 1.5 * px / dpr) : Math.max(3, 2.5 * px / dpr);
            ctx.beginPath(); ctx.arc(e.x, e.y, w, 0, 2 * Math.PI);
            ctx.moveTo(e.x - c, e.y - c); ctx.lineTo(e.x + c, e.y + c); ctx.moveTo(e.x - c, e.y + c); ctx.lineTo(e.x + c, e.y - c);
            ctx.setLineDash([]); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = lw * 2.4; ctx.stroke();
            ctx.setLineDash(e.old ? [w * 0.4, w * 0.3] : []); ctx.strokeStyle = '#b3261e'; ctx.lineWidth = lw; ctx.stroke();
        }
        // the numbers of the good kept trails are there already
        const taken = kept.filter((k) => k.runs && !k.err).map((k) => { const [x, y] = k[k.length - 1]; return [x, y - 4 * px, x + ctx.measureText(`run ${k.runs[1]}`).width, y + 13 * px]; });
        for (const e of all) {
            const text = `${e.run ? `run ${e.run}: ` : ''}error, ${e.line}`, wide = ctx.measureText(text).width + 6 * px;
            const at = errPlace(e, w, wide, high, [view.cx - W, view.cy - H, view.cx + W, view.cy + H], taken);
            if (!at) { continue; }
            taken.push([at[0], at[1], at[0] + wide, at[1] + high]);
            ctx.fillStyle = '#ffffff'; ctx.fillRect(at[0], at[1], wide, high);
            ctx.fillStyle = '#b3261e'; worldText(text, at[0] + 3 * px, at[1] + 4 * px);
        }
        ctx.restore();
    }
    /* ---- the Runs' numbers (#426 finding 4, #436 finding 7; lane sim15-1222p): one count from the panel's opening, so the plot's
     * earlier Runs and the floor's kept trails call the same Run by the same number, with the numbers its program sets at its
     * top ("run 3 (SPEED = 240, kp = 3.0)"): what was tried, beside what it did */
    const RUNS = { n: 0, from: 0, consts: new Map(), changed: new Map() };
    const RUN_CONSTS = 4;
    /** the program's first RUN_CONSTS top-level `name = number` lines, as [name, number] in its own spelling */
    function programNumbers(source, max = RUN_CONSTS) {
        const out = [];
        for (const line of String(source || '').split('\n')) {
            const q = /^([A-Za-z_]\w{0,31})\s*=\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|True|False)\s*(?:#.*)?\r?$/.exec(line);
            if (q && !out.some(([n]) => n === q[1])) { out.push([q[1], q[2]]); if (out.length === max) { break; } }
        }
        return out;
    }
    /** a Run starts (`p` its own entry: another may wait behind it): its number, and the first Run on this trail */
    function runCount(p) {
        RUNS.n++;
        if (!RUNS.from) { RUNS.from = RUNS.n; }
        // a run for one of a list of values is named by that value first, wherever its line stands
        const c = programNumbers(eachCode(p && p.source), 99), of = each && p && p.source === each.now ? c.filter(([k]) => k === each.name) : [];
        RUNS.consts.set(RUNS.n, [...of, ...c.filter((x) => !of.includes(x))].slice(0, RUN_CONSTS));
        if (!of.length) { RUNS.src = p && p.source; }
        eachUi();
        if (RUNS.consts.size > 50) { const old = RUNS.consts.keys().next().value; RUNS.consts.delete(old); RUNS.changed.delete(old); }
    }
    const runName = (n) => { const c = RUNS.consts.get(n) || []; return `run ${n}${c.length ? ` (${c.map(([k, v]) => `${k} = ${v}`).join(', ')})` : ''}`; };
    /* ---- run once for each value (#436 finding 7, recommendation 9; lane maps16-1222q; docs/SIMULATOR.md "Try several values")
     * One press runs the editor's program from the start once for each value of one number it sets at its top. Each is a Run
     * like any other (the extension's evn.runFile, so its prints are in the terminal); only the text that the simulated
     * board gets has the value written in, on the same line, so every line keeps its number. The learner's file is never
     * changed. Each run's path stays on the floor, numbered, and a line says how it went. A run that goes on is stopped
     * at the learner's limit, and at the course's finish */
    const EACH_MAX = 8;
    /** the wait between two runs: past the extension's same-press second (extension.ts SAME_PRESS_MS), so each is a new Run */
    const EACH_GAP_MS = 1300;
    /** a Run asked for that never came to this board (the extension's RUN_START_MAX_MS is 30 s) */
    const EACH_START_MS = 45000;
    const EACH_NUM = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
    const EACH_STOPPED = 'Stopped: the values left were not run.';
    let each;               // the runs under way: { name, values, i, limit, course, src, now, id, wait, halt, cut, sum, dur, last, timer }
    const eachRows = [];    // how each went, side by side: [run, value, how far, off the line, seconds, how it ended]
    let eachName = '', eachOn = '';     // the number they changed, and the course's name
    /** `source` with its texts, its comments and what stands in brackets as spaces, each other character at its own place */
    function eachCode(source) {
        let s = String(source || '').replace(/("""|''')[\s\S]*?(?:\1|$)|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|#[^\n]*/g, (q) => q.replace(/[^\n]/g, ' ')).replace(/\\\r?\n/g, (q) => ' '.repeat(q.length));
        for (let was; was !== s;) { was = s; s = s.replace(/\(([^()[\]{}]*)\)(\s*=(?!=))?|[[{][^()[\]{}]*[\]}]/g, (q, a, eq) => (eq ? ` ${a} ${eq}` : ' '.repeat(q.length))); }
        return s;
    }
    /** the numbers that can be tried: set at the program's top level, and set or bound nowhere else in it */
    function eachNames(source) {
        const code = eachCode(source), set = [];
        for (const line of code.split(/[\n;]/)) {
            const at = line.replace(/<<=|>>=/g, '=').replace(/[=!<>]=/g, ' ').replace(/(?:\/\/|\*\*|[-+*/%&|^@:])=/g, '=').split('=');
            const to = at.length > 1 ? at.slice(0, -1).join(' ').replace(/^\s*(?:if|elif|else|while|for|with|try|except|finally|def|class)\b.*:/, ' ') : '';
            const bound = [.../\bfor\s+(.+?)\s+in\b/.exec(line)?.slice(1) || [], .../^\s*(?:global|del|def|class|import|from\s+\S+\s+import)\s+(.+)/.exec(line)?.slice(1) || [], ...(line.match(/\bas\s+\w+/g) || []).map((q) => q.slice(3))].join(' ');
            for (const q of `${to} ${bound}`.matchAll(/(?:^|[^.\w])([A-Za-z_]\w*)/g)) { set.push(q[1]); }
        }
        return programNumbers(code, 99).filter(([k, v]) => EACH_NUM.test(v) && set.filter((n) => n === k).length === 1);
    }
    /** `source` with `name`'s number written as `value`, its line otherwise as it is */
    function eachSource(source, name, value) {
        if (!eachNames(source).some(([k]) => k === name)) { return undefined; }
        const q = new RegExp(`^(${name}\\s*=(?!=)\\s*)(\\S+)`, 'm').exec(eachCode(source)), at = q.index + q[1].length;
        return source.slice(0, at) + value + source.slice(at + q[2].length);
    }
    function eachPress() {
        if (each) { const run = each.id !== undefined; eachHalt(); if (run) { interrupt(); } return; }
        if (runsNow()) { return; }
        const name = $('#eaName').value, values = $('#eaVals').value.split(/[\s,;]+/).filter(Boolean), limit = Number($('#eaLimit').value), bad = values.find((v) => !EACH_NUM.test(v));
        const no = !name ? 'Press Run once first: then the simulator knows which numbers your program sets at its top.'
            : bad !== undefined ? `"${bad}" is not a number. Write the values with a comma or a space between them, such as 120, 180, 240.`
                : values.length < 2 || values.length > EACH_MAX ? `Write 2 to ${EACH_MAX} values, such as 120, 180, 240.`
                    : !(limit >= 1 && limit <= 600) ? 'The most seconds for each run is a number from 1 to 600.' : '';
        if (no) { eachSay(no); return; }
        eachRows.length = 0; eachName = name; eachOn = $('#course').selectedOptions[0]?.textContent || 'this course';
        if (!tools.keep) { $('#trKeep').checked = true; setKeep(true); }
        each = { name, values, i: 0, limit, course: courseId, src: undefined, now: undefined, id: undefined, wait: false };
        eachNext();
    }
    function eachNext() {
        if (!each) { return; }
        if (pending.size) { eachStop('Stopped: another program is running.'); return; }
        if (each.course !== courseId) { eachStop('Stopped: the course was changed.'); return; }
        Object.assign(each, { wait: true, id: undefined, cut: false, sum: 0, dur: 0, last: undefined });
        clearTimeout(each.timer);
        each.timer = setTimeout(() => eachStop(each && each.halt ? EACH_STOPPED : 'The program did not start, so the values left were not run.'), EACH_START_MS);
        eachSay(`Run ${each.i + 1} of ${each.values.length}: ${each.name} = ${each.values[each.i]}.`);
        vscode.postMessage({ type: 'run-program', each: true, fromStart: true });
    }
    /** the learner's Stop. A Run asked for and not here yet cannot be called back: these runs stay until it comes, so that
     *  eachTake answers it and it never starts */
    function eachHalt() {
        if (!each || !each.wait) { eachStop(EACH_STOPPED); return; }
        each.halt = true;
        eachSay('Stopping…');
    }
    /** the Run asked for is here (or the learner's own, in between: theirs goes on, these end); false: it must not start */
    function eachTake(m) {
        if (!each || !m.run) { return; }
        // these runs are asked for from the start; the editor's own Run is not, and it takes the place of one on its way
        if (!each.wait || !m.fromStart) { eachStop('Stopped: another Run was started.'); return; }
        if (each.halt) { eachStop(EACH_STOPPED); return false; }
        clearTimeout(each.timer);
        each.wait = false;
        if (each.src === undefined) { each.src = m.source; }
        const s = each.src === m.source ? eachSource(m.source, each.name, each.values[each.i]) : undefined;
        if (s === undefined) { eachStop(`Stopped: the program in the editor is not the one these runs began with, or it no longer sets ${each.name} once at its top. It runs with its own numbers.`); return; }
        each.now = m.source = s;
        each.id = m.id;
    }
    function eachSnap(s) {
        if (!each || each.id === undefined || running !== each.id || TT.p0 === undefined || TT.p1 !== undefined) { return; }
        // its numbers would be of two courses
        if (each.course !== courseId) { eachStop('Stopped: the course was changed.'); interrupt(); return; }
        const pr = s.progress || {}, dt = each.last === undefined ? 0 : s.t - each.last;
        each.last = s.t;
        if (dt > 0 && (pr.total || pr.line) && Number.isFinite(pr.d)) { each.sum += Math.abs(pr.d) * dt; each.dur += dt; }
        const over = Number.isFinite(pr.finished) && pr.finished !== null ? 'finish' : s.t - TT.p0 >= each.limit ? 'limit' : '';
        if (over && !each.cut) { each.cut = over; interrupt(); }
    }
    function eachDone(id, err) {
        if (!each || each.id !== id) { return; }
        const pr = (snap && snap.progress) || {}, E = each, t = TT.p0 !== undefined && TT.last ? fmt(TT.last.t - TT.p0, 1) : '-', done = Number.isFinite(pr.finished) && pr.finished !== null;
        // a course with no way along it (the empty floor): how far from its start the robot ended, by the worker's reading
        const R = tools.reading && tools.reading.start && tools.reading.end ? tools.reading : undefined;
        const far = done ? 'finished' : pr.total ? `${geom && geom.loop ? `lap ${pr.lap + 1}, ` : ''}${fmt(Math.max(0, Math.min(1, pr.s / pr.total)) * 100, 0)} %` : R ? `${fmt(Math.hypot(R.end.x - R.start.x, R.end.y - R.start.y), 0)} mm` : '-';
        eachRows.push([RUNS.n, E.values[E.i], far, E.dur > 0 ? `${fmt(E.sum / E.dur, 0)} mm` : '-', done ? fmt(pr.finished, 1) : E.cut === 'limit' ? fmt(E.limit, 1) : t,
            done ? 'at the finish' : E.cut === 'limit' ? 'stopped at the limit' : err ? 'by an error' : 'by itself']);
        E.id = undefined;
        if (err && !E.cut) { eachStop('Stopped by an error, so the values left were not run: the terminal says where.'); return; }
        if (++E.i >= E.values.length) { eachStop(`Done: ${E.values.length} runs, side by side in the table below. Each path is on the floor, numbered at its end; your file is as it was.`); return; }
        eachUi();
        clearTimeout(E.timer);
        E.timer = setTimeout(eachNext, EACH_GAP_MS);
    }
    function eachStop(why) {
        if (!each) { return; }
        clearTimeout(each.timer);
        each = undefined;
        eachSay(why);
    }
    function eachSay(text) { const e = $('#eaOut'); if (e) { e.textContent = ''; e.textContent = text; } eachUi(); if (e) { numUi(); numSay(); } }
    function eachUi() {
        const s = $('#eaName');
        if (!s) { return; }
        const names = eachNames(RUNS.src), was = s.value;
        if (!each) { s.textContent = ''; s.append(...(names.length ? names.map(([k, v]) => el('option', { value: k }, `${k} (now ${v})`)) : [el('option', { value: '' }, 'Press Run once first')])); if (names.some(([k]) => k === was)) { s.value = was; } }
        $('#eaBtn').textContent = each ? 'Stop these runs' : 'Run each value';
        $('#eaBtn').setAttribute('aria-disabled', String(!!(each && each.halt)));
        const l = $('#eaList'), away = eachRows.some((q) => / mm$/.test(q[2])), rows = [['Run', eachName, away ? 'From the start' : 'Course', 'Off the line', 'Seconds', 'Ended'], ...eachRows];
        l.textContent = ''; l.hidden = !eachRows.length;
        if (l.hidden) { return; }
        // a column with nothing to say on this course (no line, no finish) is left out
        const cols = rows[0].map((_, i) => i).filter((i) => eachRows.some((q) => q[i] !== '-'));
        l.append(el('table', { class: 'plTable' },
            el('caption', {}, `The same program with each ${eachName}, on ${eachOn}.${away ? ' From the start: how far away the robot was at the end.' : cols.includes(2) ? ' Course: how far along it the robot was at the end.' : ''}${cols.includes(3) ? ' Off the line: on average.' : ''}`),
            el('thead', {}, el('tr', {}, ...cols.map((i) => el('th', { scope: 'col' }, rows[0][i])))),
            el('tbody', {}, ...eachRows.map((q) => el('tr', {}, ...cols.map((i) => el(i === 1 ? 'th' : 'td', i === 1 ? { scope: 'row' } : {}, String(q[i]))))))));
    }
    /* ---- a number changed while the program runs (#422 item 6; lane live422; docs/SIMULATOR.md "Change a number while it runs") ----
     * A plain `SPEED = 180` at the program's top, moved by a slider: the worker puts the value into the running program inside
     * a robot call, and answers when the program has it. Nothing here is a change until that answer: from then on the Run says so
     * wherever it is named or judged. One value is on its way at a time; the newest of each name waits */
    const LIVE = { src: undefined, names: [], id: undefined, n: 0, now: new Map(), want: new Map(), range: new Map(), sent: undefined, hud: [], end: '', timer: undefined, again: undefined };
    const NUM_REST_MS = 400;
    /** how a number is written: whole, and one unit of the next decimal place (0.2 -> 0.01), a whole one's step 1 */
    function numKind(text) {
        const q = /^[+-]?\d*(?:(\.)(\d*))?(?:[eE]([+-]?\d+))?$/.exec(text) || [], whole = q[1] === undefined && q[3] === undefined;
        const places = Math.max(0, (q[2] || '').length - Number(q[3] || 0));
        return { whole, step: whole ? 1 : Number(`1e-${places + 1}`) };
    }
    /** the numbers a slider can change: set once at the top (eachNames' rule; a blocks program's own `SPEED = None` ahead of it and its
     *  `global` lines are no second setting), and read again while the program runs - in a `while` line or on an indented one,
     *  as a name of its own: not `hub.speed`, `run(speed=1)` or a parameter */
    function numNames(source) {
        const text = String(source || ''), blank = (q) => q.replace(/[^\n]/g, ' ');
        const own = text.replace(/^([A-Za-z_]\w*) = None[ \t]*\r?$/gm, (q, n, i) => (new RegExp(`^${n}\\s*=`, 'm').test(text.slice(0, i)) ? q : blank(q))).replace(/^[ \t]+global [^\n]*$/gm, blank);
        const code = text.replace(/("""|''')[\s\S]*?(?:\1|$)|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|#[^\n]*/g, blank);
        const again = code.split('\n').filter((l) => /^\s/.test(l) || /\bwhile\b/.test(l)).join('\n');
        const params = new Set([...code.matchAll(/\bdef\s+\w+\s*\(([^)]*)\)|\blambda\b([^:]*):/g)].flatMap((q) => (q[1] || q[2] || '').split(',').map((s) => (/\w+/.exec(s) || [''])[0])));
        return eachNames(own).filter(([k, v]) => Number.isFinite(Number(v)) && !params.has(k) && new RegExp(`(?<![\\w.])${k}(?!\\w)(?!\\s*=(?!=))`).test(again));
    }
    const numOf = (name) => LIVE.names.find(([k]) => k === name);
    /** why the slider does nothing now, '' when it does */
    function numOff() {
        if (!ctl && !live && worker && geom) { return 'This browser cannot change a number while a program runs. Change it in the program, then press Run.'; }
        if (!LIVE.names.length) { return LIVE.src === undefined ? 'Press Run first: then the simulator knows which numbers your program sets at its top.' : 'This program has no number to change. Set one on a line of its own at the top, such as SPEED = 180, and use SPEED inside the loop.'; }
        if (each) { return 'Not while Run each value is on: its table would be wrong.'; }
        return LIVE.id === undefined ? 'Press Run, then change the number while the program runs.' : '';
    }
    /** a Run's program starts (its `busy`) */
    function numBegin(id) {
        const p = pending.get(id);
        if (!p || !p.run || p.jr || document.body.classList.contains('junior')) { return; }
        const was = LIVE.names.map((q) => q.join('=')).join();
        LIVE.src = each && p.source === each.now ? each.src : p.source;
        LIVE.names = numNames(LIVE.src);
        LIVE.now.clear(); LIVE.want.clear(); LIVE.range.clear(); LIVE.sent = undefined; LIVE.end = '';
        LIVE.id = each ? undefined : id; LIVE.n = RUNS.n;
        // the list built again only when its names changed: the keyboard's place in it stays
        if (was !== LIVE.names.map((q) => q.join('=')).join()) { const s = $('#nuName'), k = s.value; s.textContent = ''; s.append(...LIVE.names.map(([n, v]) => el('option', { value: n }, `${n} (${v} in your program)`))); if (numOf(k)) { s.value = k; } }
        numPick();
        numSay();
    }
    /** the Run is over, or its worker is: what its end line says of the numbers changed ('' with none) */
    function numEnd(id) {
        if (LIVE.id === undefined || (id !== undefined && LIVE.id !== id)) { return ''; }
        LIVE.id = undefined; LIVE.sent = undefined; LIVE.want.clear();
        clearTimeout(LIVE.again);
        // a number moved back to the program's own has nothing to keep
        const to = [...LIVE.now], kept = to.filter(([k, v]) => Number(v) !== Number((numOf(k) || [])[1])), had = kept.map(([k]) => (numOf(k) || [])[1]);
        LIVE.end = kept.length ? `The run ended with ${kept.map(([k, v]) => `${k} = ${v}`).join(', ')}. Your program still says ${kept.map(([k], i) => (kept.length > 1 ? `${k} = ${had[i]}` : had[i])).join(', ')}: to keep a new number, change it there.` : '';
        numUi(); numSay();
        return to.length ? `${to.map(([k, v]) => `${k} was changed to ${v}`).join(' and ')} while the program ran.` : '';
    }
    /** the number picked in the list: the slider's range around it, and what the program holds now */
    function numPick() {
        const q = numOf($('#nuName').value), r = $('#nuSlide'), b = $('#nuVal');
        if (q) {
            const v = Number(q[1]), k = numKind(q[1]), now = Number(LIVE.want.get(q[0]) ?? (LIVE.sent && LIVE.sent.name === q[0] ? LIVE.sent.value : undefined) ?? LIVE.now.get(q[0]) ?? q[1]), far = 10 * k.step;
            const lo = v > 0 ? k.step : v < 0 ? 2 * v : -far, hi = v > 0 ? Math.max(2 * v, v + far) : v < 0 ? -k.step : far;
            // a value typed past an end widens the slider, for the rest of the Run: an end that moved back would move under the finger
            const was = LIVE.range.get(q[0]) || [lo, hi], ends = [Math.min(was[0], now), Math.max(was[1], now)];
            LIVE.range.set(q[0], ends);
            r.step = String(k.step); r.min = String(ends[0]); r.max = String(ends[1]); r.value = String(now);
            b.step = String(k.step); b.value = String(now);
        }
        numUi();
    }
    function numUi() { const off = String(!!numOff()); for (const i of ['nuSlide', 'nuVal']) { $(`#${i}`).setAttribute('aria-disabled', off); } }
    /** the one line of words, once the value has rested: a drag is not read out step by step */
    function numSay(wait) {
        clearTimeout(LIVE.timer);
        if (wait) { LIVE.timer = setTimeout(numSay, NUM_REST_MS); return; }
        const k = $('#nuName').value, q = numOf(k), on = LIVE.sent || LIVE.want.size;
        setText($('#nuOut'), LIVE.end || numOff() || (on ? `Waiting for the program: it takes ${LIVE.sent ? LIVE.sent.name : [...LIVE.want.keys()][0]} at its next robot call.`
            : LIVE.now.has(k) ? `${k} is ${LIVE.now.get(k)} in the program now (it began at ${q[1]}). If nothing changes, the program does not read ${k} again.` : `${k} is ${q[1]}. Move the slider, or type a new value.`));
    }
    /** a new value from the slider or the box */
    function numSet(text) {
        const q = numOf($('#nuName').value), v = Number(text), why = numOff();
        const bad = why || (String(text).trim() === '' || !Number.isFinite(v) ? 'Type a number.' : numKind(q[1]).whole && !Number.isInteger(v) ? `${q[0]} is a whole number, so it cannot be ${text}.` : '');
        if (bad) { numPick(); clearTimeout(LIVE.timer); setText($('#nuOut'), bad); return; }
        LIVE.want.set(q[0], v);
        numPick(); numSend(); numSay(true);
    }
    function numSend() {
        clearTimeout(LIVE.again);
        if (LIVE.sent || !LIVE.want.size || LIVE.id === undefined) { return; }
        const [name, value] = LIVE.want.entries().next().value;
        LIVE.want.delete(name);
        LIVE.sent = { name, value };
        if (!ctl) { toWorker({ type: 'number', id: LIVE.id, name, value }); return; }
        // the shared block (src/sim/engine/runtime.ts CTL_NUM_BYTES): the count odd while this is written
        Atomics.add(ctl, 8, 1);
        Atomics.store(ctl, 9, LIVE.id); Atomics.store(ctl, 10, name.length);
        new Float64Array(ctl.buffer, 48, 1)[0] = value;
        new Uint8Array(ctl.buffer, 56, 32).set([...name].map((c) => c.charCodeAt(0)));
        Atomics.add(ctl, 8, 1);
    }
    /** the worker's answer: the program has the value (`v`, as it writes it), or not yet ('': asked again in a moment) */
    function onNumber(m) {
        if (LIVE.id === undefined || m.id !== LIVE.id) { return; }
        LIVE.sent = undefined;
        if (!m.v) {
            if (!LIVE.want.has(m.name)) { LIVE.want.set(m.name, m.value); }
            clearTimeout(LIVE.again);
            LIVE.again = setTimeout(numSend, 100);
            return;
        }
        LIVE.now.set(m.name, m.v);
        // the Run is no longer its program's text alone: its name, the best of the course and a finish say so
        const c = RUNS.consts.get(LIVE.n) || [], q = numOf(m.name);
        RUNS.consts.set(LIVE.n, [[m.name, `${q ? q[1] : '?'} then ${m.v}`], ...c.filter(([k]) => k !== m.name)].slice(0, RUN_CONSTS));
        RUNS.changed.set(LIVE.n, [...LIVE.now.keys()]);
        courseRun = undefined;
        const pr = (snap && snap.progress) || {};
        if ((pr.finished === null || pr.finished === undefined) && !LIVE.hud.includes(m.name)) { LIVE.hud.push(m.name); }
        numSend();
        numSay(true);
    }
    /* ---- say events (#440 finding 6, second half; lane maps16-1222q; docs/SIMULATOR.md "Hearing a run"): off until the
     * learner turns it on; then, for a Run, a short line when the program starts, when the robot leaves or rejoins the line,
     * passes a gate (or reaches a place that the course asks it to visit), touches something or stops, and how the program
     * ended (lane heard17-1222q: the start, the gates, the reasons) - said in the one live region and printed with the program's time in the terminal, at most one line a second */
    const EV_GAP_MS = 1000;
    /** mm from the line's middle (it is 20 mm wide): off past one line's width, on again over the line itself; so a robot that
     *  weaves along the edge is not said at each sway */
    const EV_OFF_MM = 20, EV_ON_MM = 10;
    /** s: a touch that goes on is one touch until it lets go this long; a stop is this long without 2 mm or 2 degrees */
    const EV_QUIET_S = 0.5;
    const EV_START = 'The program starts.';
    const EV = { id: undefined, at: -Infinity, nl: true, q: [], hold: '', in: {}, t: 0 };
    /** the program printed: a line of ours waits for the end of a line that it prints in parts */
    function evOut(text) { if (text) { EV.nl = /[\r\n]$/.test(text); if (EV.nl) { evPrint(''); } } }
    /* ---- what the program printed (lane fit401: docs/session/2026-12-23_s1223p/design/fit401.md): the last line of a Run, under the
     * field, so that the terminal need not cover the lower half of the window while the robot drives. The page tells the
     * extension (simPanel.ts, `prints`) whether this line is in view and whether the program printed more than it shows:
     * the terminal then opens by itself (platform/web/terminal.ts). When in doubt: not in view, and more */
    const PRINT_MIN_W = 240, PRINT_MIN_H = 160, PRINT_LONG = 400;
    const PR = { n: 0, cur: '', last: '', long: false, due: false, told: '', logged: false };
    /** `logged`: a challenge's Try, whose output goes to the EVN log and to no terminal: nothing here points to one */
    function printStart(logged = false) {
        Object.assign(PR, { n: 0, cur: '', last: '', long: false, logged });
        $('#printAll').hidden = logged;
        setText($('#printEnd'), '');
        printDraw();
        toField();
    }
    /** a check or a challenge begins: what an older Run printed goes, until the next Run; one that still goes keeps its line and its count */
    function printClear() {
        if ([...pending.values()].some((p) => p.run)) { return; }
        Object.assign(PR, { n: 0, cur: '', last: '', long: false });
        $('#prints').hidden = true;
        printTell();
    }
    /** a low panel's page scrolls (sim.css): to its foot, the field and the cards over it */
    function toField() { const app = $('#app'); app.scrollTop = app.scrollHeight; }
    function printOut(id, text) {
        if (!pending.get(id)?.run) { return; }
        // a line that writes over itself (\r) shows what it says last; one at the end may yet be half of a \r\n
        const parts = (PR.cur + text).split(/\r?\n/).map((s) => s.slice(s.length > 1 ? s.lastIndexOf('\r', s.length - 2) + 1 : 0));
        PR.long = PR.long || parts.some((p) => p.length > PRINT_LONG);
        PR.cur = parts.pop().slice(0, PRINT_LONG + 1);
        PR.n += parts.length;
        for (let i = parts.length; i--;) { if (parts[i].trim()) { PR.last = parts[i].slice(0, PRINT_LONG); break; } }
        if (!PR.due) { PR.due = true; requestAnimationFrame(() => { PR.due = false; printDraw(); }); }
    }
    const printLine = () => PR.cur.trim() ? PR.cur : PR.last, printLines = () => PR.n + (PR.cur ? 1 : 0);
    function printDraw() {
        const n = printLines();
        $('#prints').hidden = document.body.classList.contains('junior');
        setText($('#printText'), printLine() || (n ? 'a blank line' : 'nothing yet'));
        setText($('#printNo'), n > 1 ? `line ${n}` : '');
        printTell();
    }
    /** a Run's end: its end line too, which the terminal has under the output (endPrinted) */
    function printEnd() {
        printDraw();
        if (!printLines()) { setText($('#printText'), 'nothing'); }
        setText($('#printEnd'), endPrinted() && tools.text || '');
        printTell();
    }
    /** for the one line said at a Run's end */
    function printWords() {
        const n = printLines();
        return !n || document.body.classList.contains('junior') ? '' : n === 1 && !PR.long ? `Printed: ${printLine().trim() || 'a blank line'}.` : `Printed ${n} ${n === 1 ? 'line' : 'lines'}${PR.logged ? '' : ', all in the terminal'}.`;
    }
    function printTell() {
        const box = $('#prints'), t = $('#printText');
        if (!box) { return; }
        const r = box.getBoundingClientRect();
        const ok = !document.body.classList.contains('junior') && innerWidth >= PRINT_MIN_W && innerHeight >= PRINT_MIN_H && (box.hidden || r.top >= 0 && r.bottom <= innerHeight + 1);
        const more = printLines() > 1 || PR.long || layout.events === true || !box.hidden && t.scrollHeight > t.clientHeight + 1;
        if (PR.told !== `${ok} ${more}`) { PR.told = `${ok} ${more}`; vscode.postMessage({ type: 'prints', ok, more, width: innerWidth }); }
    }
    function evPrint(line, end) {
        EV.hold += line;
        if (!EV.hold || !(EV.nl || end)) { return; }
        vscode.postMessage({ type: 'out', id: EV.id, text: `${EV.nl ? '' : '\n'}${EV.hold}` });
        EV.hold = ''; EV.nl = true;
    }
    function setEvents(on) {
        layout.events = !!on; keepLayout({ events: layout.events });
        toggled($('#evBtn'), layout.events);
        EV.id = undefined; EV.q = []; EV.hold = '';
        EV.mid = running;      // a Run that is on already: its start is over, so it is not said
        say(layout.events ? 'Events on: while a program runs, you hear when it starts and how it ends, and when the robot passes a gate, leaves or rejoins the line, touches something or stops.' : 'Events off.');
    }
    /** does the way from (x, y) to (u, v) meet the area `a`: a rectangle's four numbers, or a circle's three */
    function evMeets(a, x, y, u, v) {
        const dx = u - x, dy = v - y;
        if (a.length === 3) {
            const k = dx || dy ? Math.max(0, Math.min(1, ((a[0] - x) * dx + (a[1] - y) * dy) / (dx * dx + dy * dy))) : 0;
            return Math.hypot(x + k * dx - a[0], y + k * dy - a[1]) <= a[2];
        }
        let lo = 0, hi = 1;
        for (const [p, d, m, n] of [[x, dx, a[0], a[2]], [y, dy, a[1], a[3]]]) {
            const near = Math.min(m, n), far = Math.max(m, n);
            if (!d) { if (p < near || p > far) { return false; } continue; }
            const e = [(near - p) / d, (far - p) / d];
            lo = Math.max(lo, Math.min(...e)); hi = Math.min(hi, Math.max(...e));
        }
        return lo <= hi;
    }
    /** how a Run ended, from its done: the exception is the first line after the last traceback's frames (its text may have
     *  lines of its own). A program that ended by itself, by sys.exit() too, has no error text: it "ends" */
    function evWhy(err) {
        if (!err) { return 'The program ends.'; }
        const text = String(err), tb = text.slice(Math.max(0, text.lastIndexOf('Traceback (most recent call last)'))), lines = tb.trim().split('\n');
        const last = lines.find((l, i) => (i || !/^Traceback /.test(l)) && /^\S/.test(l)) || '', kind = (/^[A-Za-z_][\w.]*(?=:|$)/.exec(last) || [])[0];
        if (kind === 'KeyboardInterrupt') { return 'The program is stopped.'; }
        const at = errSpot(text);
        return kind ? `The program stops on an error: ${kind}${at ? `, ${spotWords(at)}` : ''}.` : `The program stops: ${last}.`;
    }
    /** a place that a course asks for, in the words of its task: wp_1 "waypoint 1", ring2 "buoy 2", lion "the lion", zoneA "zone A" */
    const EV_PLACES = { wp: 'waypoint', near: 'treasure', ring: 'buoy', e: 'mark', leg: 'the end of leg', turnReached: 'the turn-back line' };
    function evPlace(name) {
        const [, base, no] = /^(.*?)[ _]*(\d*|(?<=[a-z])[A-Z])$/.exec(name), word = EV_PLACES[base] || base.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
        return base === 'exit' || !no && !word.startsWith('the ') ? `the ${word}` : no ? `${word} ${no}` : word;
    }
    /** a Run's end: what waits and how it ended, printed; gives their words for the one line said at the end. `told`: gives the
     *  words that tell the end already (an error's place), said in the reason's place with the error's kind; with events off they
     *  are all there is */
    function eventsEnd(id, told = () => '') {
        const { err, snap: s } = EV.done && EV.done.id === id ? EV.done : {};
        EV.done = undefined;
        if (layout.events !== true || document.body.classList.contains('junior')) { eventsFlush(true); return told(); }
        const text = evWhy(err), kind = (/^The program stops on an error: ([\w.]+)/.exec(text) || [])[1];
        if (EV.id === undefined) { EV.t = 0; if (EV.mid !== id) { EV.q.push({ kind: 'start', text: EV_START, t: 0 }); } }      // a Run over before its first frame
        EV.id = id;
        const words = [...EV.q.map((e) => e.text), told(kind && `${/^(?:[AEIO]|Unb)/.test(kind) ? 'An' : 'A'} ${kind}`) || text].join(' ');
        EV.q.push({ kind: 'end', text, t: s && Number.isFinite(s.t) && TT.p0 !== undefined ? Math.max(0, s.t - TT.p0) : EV.t });
        eventsFlush(true);
        return words;
    }
    function eventsSnap(s) {
        // the Junior page has no button to turn them off, and its output is the child's own program's (as endPrinted)
        if (layout.events !== true || document.body.classList.contains('junior') || running === undefined || !pending.get(running)?.run || TT.p0 === undefined || !Number.isFinite(s.t)) { return; }
        const p = s.pose, pr = s.progress || {}, hit = s.hazards ? s.hazards.contact : -1, t = s.t - TT.p0, d = (pr.total || pr.line) && Number.isFinite(pr.d) ? Math.abs(pr.d) : undefined;
        const put = (kind, text) => { EV.q = EV.q.filter((e) => e.kind !== kind); EV.q.push({ kind, text, t }); };
        if (EV.id !== running) { Object.assign(EV, { id: running, q: [], hold: '', on: d === undefined ? undefined : d <= EV_OFF_MM, saidOn: undefined, hit: s.t - hit <= EV_QUIET_S ? -1 : hit, x: p.x, y: p.y, h: p.heading, moveT: s.t, moving: false, at: -Infinity, in: {}, at0: [p.x, p.y, s.t] }); EV.saidOn = EV.on; if (EV.mid !== running) { put('start', EV_START); } }
        EV.t = t;
        if (d !== undefined && (EV.on ? d > EV_OFF_MM : d <= EV_ON_MM)) {
            EV.on = !EV.on;
            if (EV.on === EV.saidOn) { EV.q = EV.q.filter((e) => e.kind !== 'line'); } else { put('line', EV.on ? 'The robot is back on the line.' : 'The robot leaves the line.'); }
        }
        if (hit > EV.hit) { if (hit - EV.hit > EV_QUIET_S) { put('touch', 'The robot touches something.'); } EV.hit = hit; }
        // the way since the last frame, so that a gate is not missed at a high Speed; a robot put somewhere else passes nothing
        const [ox, oy, ot] = EV.at0, drove = Math.hypot(p.x - ox, p.y - oy) <= 2000 * (s.t - ot) + 20;
        EV.at0 = [p.x, p.y, s.t];
        for (const n of courseNames || []) {
            if (!n.at) { continue; }
            if (EV.in[n.name] === false && drove && evMeets(n.at, ox, oy, p.x, p.y)) { put(`at ${n.name}`, `The robot ${/^gate/i.test(n.name) ? 'passes' : 'reaches'} ${evPlace(n.name)}.`); }
            EV.in[n.name] = evMeets(n.at, p.x, p.y, p.x, p.y);
        }
        if (Math.hypot(p.x - EV.x, p.y - EV.y) > 2 || Math.abs(wrap180(p.heading - EV.h)) > 2) { Object.assign(EV, { x: p.x, y: p.y, h: p.heading, moveT: s.t, moving: true }); EV.q = EV.q.filter((e) => e.kind !== 'stop'); }
        else if (EV.moving && s.t - EV.moveT >= EV_QUIET_S) { EV.moving = false; put('stop', EV.hit >= 0 && s.t - EV.hit <= EV_QUIET_S ? 'The robot stops: it is against something.' : 'The robot stops.'); }
        eventsFlush(false);
    }
    /** the events waiting, in one line; `end`: the program ended, so its last ones are printed (the run's end is said then) */
    function eventsFlush(end) {
        const now = performance.now();
        if (!EV.q.length || EV.id !== running && !end || (!end && now - EV.at < EV_GAP_MS)) { if (end) { evPrint('', true); EV.id = undefined; EV.q = []; EV.nl = true; } return; }
        const q = EV.q;
        EV.q = []; EV.at = now;
        if (q.some((e) => e.kind === 'line')) { EV.saidOn = EV.on; }
        if (!end) { card.say(q.map((e) => e.text).join(' ')); }
        evPrint(`${q.map((e) => `[${fmt(e.t, 1)} s] ${e.text}`).join(' ')}\n`, end);
        if (end) { EV.id = undefined; EV.nl = true; }   // the next Run's output starts a line of its own
    }
    /** a new start for the measuring at world time t, the robot at `pose` (the worker's reading): the dots count from it;
     *  `isRun`: a Run's own start, counted in `run` */
    function timeBegin(t, pose, isRun) {
        timeClose();
        TT.t0 = t; TT.next = t + DOT_S; TT.end = undefined;
        if (isRun) { TT.run++; }
        // the program's own clock: from a Run's start (the learner's program, not a console line), whatever starts the measuring
        // again after it; a board started again leaves it where the Run got to
        if (isRun && pending.get(running)?.run) { TT.p0 = t; TT.p1 = undefined; } else if (TT.p0 !== undefined && TT.p1 === undefined && TT.last && t < TT.last.t) { TT.p1 = TT.last.t; }
        TT.last = { x: pose.x, y: pose.y, h: pose.heading, t };
    }
    /** the stand and the turn open now end (kept when long enough) */
    function timeClose() {
        const S = TT.still, T = TT.turn;
        if (S && S[3] - S[2] >= STILL_MIN_S) { keepMark(stills, S); }
        if (T && Math.abs(T[3]) >= TURN_MIN_DEG) { keepMark(turns, T); }
        TT.still = undefined; TT.turn = undefined;
    }
    /** a snapshot: its dots, the stand and the turn on the spot. `pushed`: the trail took a sample (the middle or, with
     *  "Wheels too", a wheel moved 3 mm; read by none of these: review trail420 r1 B2) */
    function timeSnap(s, pushed) {
        const p = s.pose, t = s.t, L = TT.last;
        if (!p || !Number.isFinite(t)) { return; }
        // (no start yet, or the clock went back: onSnap started it, before the sample)
        if (TT.t0 === undefined) { return; }
        const run = (running !== undefined || TT.ending) && tools.penNow;
        // the dots: each DOT_S from the start, where the robot was then - between the last snapshot and this one in
        // proportion (a straight line between two frames: at 4x Speed a frame is 132 ms of the run). Off the run, the
        // grid moves on without a dot
        if (L && t > L.t) {
            if (!run) { TT.next = Math.max(TT.next, TT.t0 + DOT_S * (Math.floor((t - TT.t0) / DOT_S + 1e-9) + 1)); }
            while (TT.next <= t + 1e-9) {
                const f = Math.min(1, Math.max(0, (TT.next - L.t) / (t - L.t))), k = Math.round((TT.next - TT.t0) / DOT_S);
                keepMark(dots, [L.x + f * (p.x - L.x), L.y + f * (p.y - L.y), k % 2 === 0, TT.next]);
                TT.next += DOT_S;
            }
        }
        // the stand: the middle within STILL_MM and the heading within STILL_DEG of where it began, while the program runs
        // (the robot idling after its end is not a stand in the run)
        const S = TT.still;
        if (run) {
            if (S && Math.hypot(p.x - S[0], p.y - S[1]) <= STILL_MM && Math.abs(wrap180(p.heading - S[4])) <= STILL_DEG) { S[3] = t; } else {
                if (S && S[3] - S[2] >= STILL_MIN_S) { keepMark(stills, S); }
                TT.still = [p.x, p.y, t, t, p.heading];
            }
        } else if (S) {
            if (S[3] - S[2] >= STILL_MIN_S) { keepMark(stills, S); }
            TT.still = undefined;
        }
        // the turn on the spot: the heading's change between frames (the smaller way round: a frame turns far less than
        // 180 degrees), added up while the middle stays within TURN_STEP_MM (the trail's own step) of where the turn began;
        // the middle moving on ends it there. Not the trail's sample (`pushed`): with "Wheels too" on a wheel's 3 mm takes one
        // each 1.9 degrees of a spin, and the turn would never reach TURN_MIN_DEG (review trail420 r1 B2). A frame that moves
        // the middle a step or more opens none. Each one-way rotation is its own turn (review trail420 r2 B1): turning back
        // more than STILL_DEG from its furthest ends it there, and the way back is a new turn from there (a settling of a
        // degree is not); STILL_MIN_S quiet (TURN_QUIET_DEG) ends it too. The open turn: [x, y, h0, the turn, t, the turn
        // where its quiet began, the quiet's start, its furthest]
        if (tools.penNow && L) {
            const T = TT.turn, dh = wrap180(p.heading - L.h);
            if (T && Math.hypot(p.x - T[0], p.y - T[1]) > TURN_STEP_MM) {
                if (Math.abs(T[3]) >= TURN_MIN_DEG) { keepMark(turns, T); }
                TT.turn = undefined;
            } else if (T) {
                T[3] += dh;
                if (Math.abs(T[3]) > Math.abs(T[7])) { T[7] = T[3]; }
                if (Math.abs(T[3] - T[5]) > TURN_QUIET_DEG) { T[5] = T[3]; T[6] = t; }
                if (Math.abs(T[7]) - Math.sign(T[7]) * T[3] > STILL_DEG + 1e-6) {
                    const back = T[3] - T[7];
                    T[3] = T[7];
                    if (Math.abs(T[3]) >= TURN_MIN_DEG) { keepMark(turns, T); }
                    TT.turn = [p.x, p.y, T[2] + T[7], back, t, back, t, back];
                } else if (t - T[6] >= STILL_MIN_S - 1e-9) {
                    if (Math.abs(T[3]) >= TURN_MIN_DEG) { keepMark(turns, T); }
                    TT.turn = undefined;
                }
            } else if (dh !== 0 && Math.hypot(p.x - L.x, p.y - L.y) <= TURN_STEP_MM) { TT.turn = [L.x, L.y, L.h, dh, L.t, dh, t, dh]; }
        } else if (TT.turn) {
            if (Math.abs(TT.turn[3]) >= TURN_MIN_DEG) { keepMark(turns, TT.turn); }
            TT.turn = undefined;
        }
        TT.last = { x: p.x, y: p.y, h: p.heading, t };
    }
    /** a program's end: a stand open then ends there; the line says the run */
    /** `isRun`: what ended is what the measuring began with (its begin). A console line's end closes a stand and moves neither the last Run's end nor its clock (sim15_r1 2) */
    function timeEnd(isRun) {
        const S = TT.still;
        if (S) { if (S[3] - S[2] >= STILL_MIN_S) { keepMark(stills, S); } TT.still = undefined; }
        if (isRun && TT.last && TT.t0 !== undefined) { TT.end = TT.last.t; }
        if (isRun && TT.last && TT.p0 !== undefined && TT.p1 === undefined) { TT.p1 = TT.last.t; }
        timeText();
    }
    /** for each turn, whether a later one stands nearer than `r`. Squares of side r / sqrt 2: two in one square are always that
     *  near, so only the last turn of a square looks at the squares round it */
    function laterBeside(all, r) {
        const side = r / Math.SQRT2, at = new Map(), late = [];
        for (let i = all.length - 1; i >= 0; i--) {
            const [x, y] = all[i], cx = Math.floor(x / side), cy = Math.floor(y / side), own = `${cx},${cy}`;
            late[i] = at.has(own);
            for (let k = 0; k < 25 && !late[i]; k++) { late[i] = (at.get(`${cx + k % 5 - 2},${cy + Math.floor(k / 5) - 2}`) || []).some((o) => Math.hypot(o[0] - x, o[1] - y) < r); }
            if (at.has(own)) { at.get(own).push(all[i]); } else { at.set(own, [all[i]]); }
        }
        return late;
    }
    /** the turns on the spot, and with the box on the dots and the stands, over the trail */
    function timeDraw() {
        const px = (n) => n / view.k / dpr, open = TT.turn && Math.abs(TT.turn[3]) >= TURN_MIN_DEG ? [TT.turn] : [];
        const S = TT.still && TT.still[3] - TT.still[2] >= STILL_MIN_S ? [TT.still] : [];
        // nothing to draw: no canvas call at all, so a frame without time marks is a frame as before #420 (int11-1219p:
        // G2.3 R14's "every course without lights makes the canvas calls of 8605b2454's sim.js")
        if (!turns.length && !open.length && !(timeOn() && (dots.length || stills.length || S.length))) { return; }
        const jr = document.body.classList.contains('junior');
        ctx.strokeStyle = ctx.fillStyle = 'rgba(20,70,150,0.9)';
        ctx.lineWidth = Math.max(1.2, px(1.5));
        // a turn on the spot: an arc about the middle at the heading's angle, from where it began round to where it ended,
        // an arrow head at its end; each time round further out (a spiral), its degrees and way beside it (not on Junior)
        const R0 = Math.max(30, px(18)), G = Math.max(8, px(6)), HS = Math.max(8, px(7));
        // walk21 L9: many turns near one place were one blot, their words on top of each other. A turn with a later one beside
        // it (nearer than its arc) is faint; the latest turn's words are placed first, others' up to two lines lower where
        // words are already, or left out (the line under the box says every turn)
        // (each turn looks at the few squares of the floor round it, and each word at the lines beside it, never at every turn: a
        // program left running keeps thousands, and this is drawn each frame; review simfix428_r1 S3)
        const all = [...turns, ...open], words = [], said = new Map(), late = laterBeside(all, R0);
        for (let i = all.length - 1; i >= 0; i--) {
            const [x, y, h0, sw] = all[i];
            // past TURN_DRAWN_DEG only its last two times round are drawn, from where they began (the words say the whole turn)
            const d = Math.sign(sw) * Math.min(Math.abs(sw), TURN_DRAWN_DEG), hs = h0 + sw - d;
            const n = Math.max(2, Math.ceil(Math.abs(d) / 5)), at = (i) => {
                const a = (hs + (d * i) / n) * Math.PI / 180, r = R0 + (G * Math.abs(d) * i) / n / 360;
                return [x + r * Math.cos(a), y + r * Math.sin(a), a, r];
            };
            ctx.beginPath();
            for (let i = 0; i <= n; i++) { const [ax, ay] = at(i); if (i) { ctx.lineTo(ax, ay); } else { ctx.moveTo(ax, ay); } }
            const [ex, ey, ea] = at(n), sg = sw > 0 ? 1 : -1, tx = -Math.sin(ea) * sg, ty = Math.cos(ea) * sg;
            if (late[i]) { ctx.globalAlpha = 0.25; }
            ctx.moveTo(ex - tx * HS - ty * HS * 0.5, ey - ty * HS + tx * HS * 0.5); ctx.lineTo(ex, ey); ctx.lineTo(ex - tx * HS + ty * HS * 0.5, ey - ty * HS - tx * HS * 0.5);
            ctx.stroke();
            if (late[i]) { ctx.globalAlpha = 1; }
            if (!jr) {
                const [, , ma, mr] = at(n / 2), text = `${fmt(Math.abs(sw), 0)}° ${sw > 0 ? 'left' : 'right'}`, tx0 = x + mr * 1.3 * Math.cos(ma), ty0 = y + mr * 1.3 * Math.sin(ma);
                // 12 px high (worldText), about 7 px a letter
                const w = 7 * text.length / view.k, hgt = 14 / view.k;
                const at0 = [0, 1, 2].map((l) => ty0 - l * hgt).find((yy) => ![-1, 0, 1].some((l) => (said.get(Math.floor(yy / hgt) + l) || []).some(([a, b, c]) => tx0 < a + c && a < tx0 + w && Math.abs(yy - b) < hgt * 0.99)));
                if (at0 !== undefined) {
                    const row = Math.floor(at0 / hgt);
                    if (!said.has(row)) { said.set(row, []); }
                    said.get(row).push([tx0, at0, w]); words.push([text, tx0, at0]);
                }
            }
        }
        for (const q of words.reverse()) { worldText(...q); }
        if (!timeOn()) { return; }
        // the dots: larger each whole second
        ctx.beginPath();
        for (const [x, y, whole] of dots) { const r = whole ? Math.max(3, px(3)) : Math.max(2, px(2)); ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 2 * Math.PI); }
        ctx.fill();
        // the stands: a ring, larger the longer (its radius 1 + the square root of its seconds, in 6 mm), its seconds beside it
        for (const [x, y, t0, t1] of [...stills, ...S]) {
            const d = t1 - t0, r = Math.max(6, px(5)) * (1 + Math.sqrt(d));
            ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.stroke();
            worldText(`${fmt(d, 1)} s`, x + r * 0.75, y + r * 0.75);
        }
    }
    /** the line under the box: the last run's time, its stands and its turns on the spot, in words */
    function timeText() {
        const e = $('#trTimeOut');
        if (!e) { return; }
        const box = $('#trTime');
        if (box && document.activeElement !== box) { box.checked = timeOn(); }
        const t0 = TT.t0, open = TT.turn && Math.abs(TT.turn[3]) >= TURN_MIN_DEG ? [TT.turn] : [];
        const turnsNow = [...turns, ...open].filter((q) => t0 === undefined || q[4] >= t0 - 1e-9);
        const turned = turnsNow.length ? ` Turned on the spot ${turnsNow.length === 1 ? 'once' : `${turnsNow.length} times`}: ${turnsNow.map((q) => `${fmt(Math.abs(q[3]), 0)}° ${q[3] > 0 ? 'left' : 'right'}`).join(', ')}.` : '';
        const err = errAt ? ` ${errText()}` : '';
        if (!timeOn()) { setText(e, (turned + err).trim()); return; }
        if (TT.end === undefined || t0 === undefined) { setText(e, `Run a program: a dot each ${DOT_S} s of the run (larger each second), close together where the robot went slowly; a ring where it stood still.${turned}${err}`); return; }
        const st = stills.filter((q) => q[2] >= t0 - 1e-9), still = st.reduce((a, q) => a + q[3] - q[2], 0);
        setText(e, `The last run: ${fmt(TT.end - t0, 1)} s, a dot each ${DOT_S} s (larger each second). `
            + (st.length ? `Stood still ${fmt(still, 1)} s in ${st.length === 1 ? '1 place' : `${st.length} places`} (the rings).` : 'It never stood still.') + turned + err);
    }
    function setTime(on) {
        tools.time = !!on;
        say(tools.time ? `Time on the trail: a dot each ${DOT_S} s, a ring where the robot stood still.` : 'Time off the trail: the line only.');
        timeText();
        draw();
    }
    /** walk21 C1: the program made a DriveBase on a port with no wheel (card.js noWheelText): shown and printed as the DriveBase is
     *  made, once a Run, and again as the Run's last line; never on the Junior page, whose blocks name no port */
    let wheelSaid = { id: 0, text: '' };   // of that Run or console line only: another's end never says it (review simfix428_r2 N2)
    const wheelOf = (id) => (wheelSaid.id === id ? wheelSaid.text : '');
    function wheelNote(m) {
        const t = document.body.classList.contains('junior') ? '' : EVNCard.noWheelText(m);
        if (!t || t === wheelOf(m.id)) { return; }
        wheelSaid = { id: m.id, text: t };
        showNote(t, false, true);
        say(t);
        wheelLine(m.id);
    }
    function wheelLine(id) { if (wheelOf(id)) { vscode.postMessage({ type: 'out', id, text: `Simulator: ${wheelOf(id)}\n` }); } }
    /** #437 finding 5 (b) (lane sim15): the end line is printed under a Run's output unless the box is unticked (remembered with the
     *  layout); never on the Junior page, whose output is the child's own program's */
    function endPrinted() { return layout.endLine !== false && !document.body.classList.contains('junior'); }
    /** a Run's end: the line said, and printed (endPrinted) */
    function trailRunEnd(id) {
        const nw = numEnd(id);   // #422 item 6: the numbers changed while it ran, in the same line
        if (nw && tools.text) { tools.text = `${tools.text} ${nw}`; }
        const er = [printWords(), eventsEnd(id, errText), tools.text ? '' : nw].filter(Boolean).join(' ');   // #440: the events that wait and how it ended, before the Run's own end line
        printEnd();
        const pl = practiceSaid;
        practiceSaid = null;
        const em = [endMark(), wheelOf(id)].filter(Boolean).join(' ');
        if (!tools.text) { if (er || em) { say([er, em].filter(Boolean).join(' ')); } wheelLine(id); return; }
        // the Run's practice line with it (lane cc8): written at once, the readout alone would drop that line, queued
        // (the end marker's words last; the one line below stays as cc8's rows find it)
        if (er || em) { say([er, tools.text, pl, em].filter(Boolean).join(' ')); } else
        say(pl ? `${tools.text} ${pl}` : tools.text);
        if (endPrinted()) { vscode.postMessage({ type: 'out', id, text: `${tools.text}\n` }); }
        wheelLine(id);
    }
    /** TR-1s (G8.2.1, CHK_DESIGN §12 "a drawn end marker"): with "Mark each run's end" on, a numbered marker where the
     *  robot really was when the Run ended (the worker's reading, sent before its done); its words join the run-end line,
     *  one say, so a second say does not overwrite the readout. Off by default: markers stay the user's */
    function endMark() {
        // only the reading the worker sent just before this Run's done, and once: a Run answered on an error path (the
        // worker's catch, a stopped worker) has none, and its end is not marked where the last Run or this one began
        const e = tools.endMarks && tools.final && tools.reading && tools.reading.end;
        tools.final = false;
        if (!e || !Number.isFinite(e.x) || !Number.isFinite(e.y)) { return ''; }
        if (tools.marks.length >= MAX_MARKS) { return `Run's end not marked: there are ${MAX_MARKS} markers.`; }
        tools.marks.push([e.x, e.y]);
        marksShow();
        draw();
        return `Run's end: marker ${tools.marks.length} at x ${fmt(e.x, 0)} mm, y ${fmt(e.y, 0)} mm.`;
    }
    function setEndMarks(on) {
        tools.endMarks = !!on;
        say(tools.endMarks ? "Each run's end gets a marker." : "Runs' ends are not marked.");
    }
    /** a worker started again (no shared memory, Stop) has the panel's settings back; none changed, nothing is sent */
    function trailResync() {
        if (!tools.pen) { toWorker({ type: 'trail', op: 'pen', down: false }); }
        if (tools.target) { toWorker({ type: 'trail', op: 'target', target: tools.target }); }
    }
    /** the Tools pane's grid box and spacing as tools.grid stands (a spacing the list lacks is left as it is) */
    function gridBoxes() {
        const box = $('#trGrid'), mm = $('#trGridMm');
        if (box) { box.checked = tools.grid > 0; }
        if (mm && tools.grid > 0 && [...mm.options].some((o) => o.value === String(tools.grid))) { mm.value = String(tools.grid); }
    }
    function setGrid() {
        tools.grid = $('#trGrid').checked ? Number($('#trGridMm').value) : 0;
        tools.gridSquares = false;    // the Tools pane's grid: its lines through 0 (jr-ide5)
        say(tools.grid ? `Grid on: a line every ${tools.grid} mm, labelled in mm.` : 'Grid off.');
        draw();
    }
    /* ---- ARM-4: the workspace overlay (docs/design/ARM_FIXED_BASE.md §3, §4 ARM-4; docs/SIMULATOR.md "The tools pane") ----
     * The places the arm's hand reaches, from the worker's answer (Mechanisms.workspace on copies of the configured
     * mechanisms: a view only). Asked when the box is ticked and again after a configure while ticked - never per tick.
     * Drawn top-down on the 2D view (the turntable's sector, the arm's plane now, the claw-down extent) and standing in
     * the arm's plane in the 3D view (render3d.js, after the cameras' guard: no camera frame holds it); said as text. */
    /** the reason the box is off, or '' (a robot with no arm, or the worker's `why`) */
    /** the robot the worker's world runs: a body rig course's (LB-4b: geom's bodyRig.hw), else the panel's (review arm4 r1 S3) */
    function wsHw() { return bodyRig && bodyRig.hw ? bodyRig.hw : rhw(); }
    function wsOffWhy() {
        if (!(wsHw().mechanisms || []).some((m) => m.type === 'arm')) { return 'the robot has no arm'; }
        return tools.ws.why || '';
    }
    /** the box as tools.ws stands: ticked, or off with its reason as its title and its text */
    function wsBox() {
        const box = $('#trWs'), lab = $('#trWsLabel'), out = $('#trWsOut');
        if (!box) { return; }
        const why = wsOffWhy();
        if (why) { tools.ws.on = false; tools.ws.ans = null; }
        box.disabled = !!why;
        box.checked = tools.ws.on;
        const title = why ? `Workspace: ${why}` : 'Where the arm\'s hand reaches over its joints\' limits: top-down on the 2D view, in the arm\'s plane in 3D';
        box.title = title;
        if (lab) { lab.title = title; }
        if (why) { setText(out, `Workspace: ${why}.`); } else if (!tools.ws.on) { setText(out, ''); }
    }
    /** the box ticked (or not): one request to the worker, answered by onWorkspace */
    function setWs(on) {
        if (on && wsOffWhy()) { wsBox(); say(`Workspace: ${wsOffWhy()}.`); return; }
        tools.ws.on = !!on;
        tools.ws.ans = null;
        if (v3) { v3.setWorkspace(null); }
        wsBox();
        if (on) { setText($('#trWsOut'), 'Workspace: working it out.'); wsAsk(); } else { say('Workspace off.'); }
        if (tools.marks.length && $('#trMarks')) { marksText(); }
        draw();
    }
    /** a configure (Apply, Defaults, a course's own robot): the answer is the old robot's - asked again while ticked */
    function wsRobotChanged() {
        tools.ws.why = null;
        if (tools.ws.on && !AM.staleDraw) { tools.ws.ans = null; if (v3) { v3.setWorkspace(null); } }
        wsBox();
        if (tools.ws.on) { wsAsk(); }
        if (tools.marks.length && $('#trMarks')) { marksText(); }
        draw();
    }
    /** one request, numbered: only the last request's answer is taken (review arm4 r1 S1: an answer for the robot before a
     *  configure, asked while the worker could not answer at once, comes after the new request) */
    function wsAsk() { toWorker({ type: 'workspace', seq: ++tools.ws.seq }); }
    /** a worker started again (Stop) lost a request it had not answered (review arm4 r1 S2): the last one asked again */
    function wsResync() { if (tools.ws.on && !tools.ws.ans) { toWorker({ type: 'workspace', seq: tools.ws.seq }); } }
    /** the worker's answer: drawn, shown and said; a `why` turns the box off with its reason */
    function onWorkspace(ans, seq) {
        if (!tools.ws.on || !ans) { return; }
        // ticked before the worker's first `ready`: the request and its ready re-ask both answered under one number - the
        // second dropped, not drawn and said again (review arm4 r2 N1)
        if ((seq !== tools.ws.seq || seq === tools.ws.took) && !AM.staleSeq) { return; }
        tools.ws.took = seq;
        if (ans.why) {
            tools.ws.why = String(ans.why);
            wsBox();
            say(`Workspace: ${tools.ws.why}.`);
            draw();
            return;
        }
        tools.ws.ans = ans;
        const text = wsText(ans);
        setText($('#trWsOut'), text);
        say(text);
        if (v3) { v3.setWorkspace(ans); }
        if (tools.marks.length && $('#trMarks')) { marksText(); }
        draw();
    }
    /** what it says (§3 "What it says"): every number the answer's, to the mm / degree */
    function wsText(ws) {
        const r = ws.reach, n = Math.round, tt = !!ws.sector;
        const mechs = wsHw().mechanisms || [], claw = mechs.some((m) => m.type === 'claw');
        const lo = AM.annulusText ? r.rFold : r.rMin;
        let inner;
        if (AM.causeFixed) { inner = `nearer than ${n(r.rMin)} mm a joint limit stops it`; }
        else if (r.inner.by === 'limit') {
            const k = ws.joints.findIndex((j) => j.index === r.inner.joint), name = k === 0 ? 'shoulder' : k === 1 ? 'elbow' : `mechanism ${r.inner.joint + 1}`;
            inner = `nearer than ${n(r.rMin)} mm the ${name}'s ${n(r.inner.deg)} degree limit stops it`;
        } else {
            inner = r.links.length === 1 ? `nearer than ${n(r.rMin)} mm the one link (${n(r.links[0])} mm long) cannot reach`
                : `nearer than ${n(r.rMin)} mm the links cannot fold closer (${r.links.map((l) => n(l)).join(' and ')} mm long)`;
        }
        const where = `${n(r.pivot[0])} mm ahead of ${tt ? 'the turntable\'s axis' : 'the axle\'s middle'}, ${n(r.pivot[1])} mm up`;
        const turn = tt ? `The turntable turns ${n(ws.sector.bearings[0])} to ${n(ws.sector.bearings[1])} degrees.` : 'The robot turns in place to aim.';
        return `Workspace on, with the joint limits: the hand reaches ${n(lo)} to ${n(r.rMax)} mm from the shoulder (${where}); ${inner}, and not every direction is reached at every distance. ${turn} `
            + `The ${claw ? 'claw' : 'arm\'s tip'} points within 10 degrees of straight down in the second colour. Top-down view: heights are not shown; each marker's line says the heights the hand reaches above it.`;
    }
    /** the plane's top-down reach over cells at or above the floor: [near, far] (|s| folded), and the signed [min, max] */
    function wsTop(rows) {
        let near = Infinity, far = -Infinity, lo = Infinity, hi = -Infinity;
        for (const row of rows || []) {
            if (row[0] < 0) { continue; }
            for (let p = 1; p < row.length; p += 2) {
                const a = row[p], b = row[p + 1];
                near = Math.min(near, a <= 0 && b >= 0 ? 0 : Math.min(Math.abs(a), Math.abs(b)));
                far = Math.max(far, Math.abs(a), Math.abs(b));
                lo = Math.min(lo, a); hi = Math.max(hi, b);
            }
        }
        return Number.isFinite(near) ? { near, far, lo, hi } : null;
    }
    /** the turntable's axis and its yaw now (deg) on the chassis, from the snapshot's turntable:plate box; [0, 0, 0] without */
    function wsAxis(s) {
        const m = s && s.mech, k = m && Array.isArray(m.kinds) ? m.kinds.indexOf('turntable:plate') : -1;
        return k >= 0 ? [m.boxes[k][0], m.boxes[k][1], m.boxes[k][3]] : [0, 0, 0];
    }
    /** a marker's column (§3; armWorkspace.ts workspaceColumn, the engine's rule, checked against it in V-1): the z-runs of
     *  plane cells at the marker's distance from the axis, at or above the floor, where its bearing is in the sector or
     *  its opposite (the folded side); both sides without a turntable */
    function wsColumn(ws, d, bearing) {
        const inArc = (b, lo, hi) => { const x = b - lo; const w = x - 360 * Math.floor(x / 360); return w <= hi - lo + 1e-9; };
        const sides = [];
        if (!ws.sector) { sides.push(d, -d); } else {
            const [lo, hi] = ws.sector.bearings;
            if (hi - lo >= 360 - 1e-9 || inArc(bearing, lo, hi)) { sides.push(d); }
            if (hi - lo >= 360 - 1e-9 || inArc(bearing + 180, lo, hi)) { sides.push(-d); }
        }
        const zs = new Set();
        for (const sd of sides) {
            const ps = ws.reach.pivot[0], sc = ps + Math.round((sd - ps) / ws.cell) * ws.cell;
            for (const row of ws.plane) {
                if (row[0] < 0) { continue; }
                for (let p = 1; p < row.length; p += 2) { if (row[p] <= sc + 1e-9 && sc <= row[p + 1] + 1e-9) { zs.add(row[0]); break; } }
            }
        }
        const out = [];
        for (const v of [...zs].sort((a, b) => a - b)) { const r = out[out.length - 1]; if (r && Math.abs(v - r[1] - ws.cell) < 1e-6) { r[1] = v; } else { out.push([v, v]); } }
        return out;
    }
    /** a marker's words: the heights the hand reaches above it ('' with no answer drawn) */
    function wsMarkText(x, y) {
        const ws = tools.ws.on && tools.ws.ans;
        if (!ws || !snap) { return ''; }
        const p = snap.pose, h = p.heading * Math.PI / 180, dx = x - p.x, dy = y - p.y, [ax, ay] = wsAxis(snap);
        const f = dx * Math.cos(h) + dy * Math.sin(h) - ax, l = -dx * Math.sin(h) + dy * Math.cos(h) - ay;
        const col = wsColumn(ws, Math.hypot(f, l), Math.atan2(l, f) * 180 / Math.PI);
        return col.length ? `the hand reaches above it from ${col.map(([a, b]) => `${Math.round(a)} to ${Math.round(b)}`).join(' and ')} mm up` : 'the hand cannot reach above it';
    }
    /** the overlay on the 2D view, in the robot's frame (robot()): the sector (or the ring, turning the robot) as a
     *  translucent band with its edges, the claw-down extent in the second colour, the arm's plane now as a line, the caption */
    function wsDraw2d(s) {
        const ws = tools.ws.on && tools.ws.ans;
        if (!ws || ws.why) { return; }
        const top = wsTop(ws.plane), dn = wsTop(ws.down);
        if (!top) { return; }
        const D = Math.PI / 180, [ax, ay, yaw] = wsAxis(s);
        const [lo, hi] = ws.sector ? ws.sector.bearings : [-180, 180];
        const [r0, r1] = ws.sector ? ws.sector.reach : [top.near, top.far];
        // the band from bearing lo to hi (a whole turn: its two ends meet behind), its outer edge out and its inner back
        const band = (a, b, fill, stroke) => {
            ctx.beginPath();
            ctx.arc(ax, ay, b, lo * D, hi * D, false); ctx.arc(ax, ay, a, hi * D, lo * D, true); ctx.closePath();
            ctx.fillStyle = fill; ctx.fill();
            ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, 1.5 / view.k / dpr); ctx.stroke();
        };
        band(r0, r1, 'rgba(123,63,160,0.12)', 'rgba(123,63,160,0.8)');
        if (dn) { band(dn.near, dn.far, 'rgba(0,137,123,0.22)', 'rgba(0,137,123,0.8)'); }
        // the arm's plane now: the turntable's yaw (none: straight ahead), from its nearest signed reach to its farthest
        const c = Math.cos(yaw * D), sn = Math.sin(yaw * D);
        ctx.strokeStyle = 'rgba(123,63,160,0.9)';
        ctx.beginPath(); ctx.moveTo(ax + top.lo * c, ay + top.lo * sn); ctx.lineTo(ax + top.hi * c, ay + top.hi * sn); ctx.stroke();
        ctx.fillStyle = '#6a2f8f';
        const mid = hi - lo >= 360 - 1e-9 ? 0 : (lo + hi) / 2 * D;
        worldText(ws.sector ? 'top-down: heights not shown' : 'top-down, by turning the robot: heights not shown', ax + r1 * Math.cos(mid), ay + r1 * Math.sin(mid));
    }
    /** a tool's typed points, or the reason they cannot be used */
    function toolPoints(name) {
        const t = TOOLS[name];
        const pts = t.points.map((_, i) => ['x', 'y'].map((c) => { const v = $(`#${t.id}${i}${c}`).value.trim(); return v === '' ? NaN : Number(v); }));
        return pts.every((p) => p.every((v) => Number.isFinite(v) && Math.abs(v) <= 1e6)) ? pts : undefined;
    }
    /** what the typed points measure: drawn, shown and said */
    function measure(name) {
        const t = TOOLS[name], pts = toolPoints(name);
        if (!pts) { say(`Type a number, at most a million mm, in every field of the ${name === 'prot' ? 'protractor' : 'ruler'}.`); return; }
        tools[name] = pts;
        const text = t.text(pts);
        setText($(`#${t.id}Out`), text);
        say(text);
        draw();
    }
    function clearTool(name) {
        const t = TOOLS[name];
        tools[name] = undefined;
        if (tools.pick && tools.pick.tool === name) { tools.pick = undefined; }
        t.points.forEach((_, i) => { $(`#${t.id}${i}x`).value = ''; $(`#${t.id}${i}y`).value = ''; });
        setText($(`#${t.id}Out`), '');
        say(`${name === 'prot' ? 'Protractor' : 'Ruler'} cleared.`);
        draw();
    }
    /** the first point of a tool at the robot (a protractor's first arm along its heading, 200 mm out) */
    function toolAtRobot(name) {
        if (!snap) { return; }
        const t = TOOLS[name], p = snap.pose, h = p.heading * Math.PI / 180, r1 = (v) => String(Math.round(v * 10) / 10);
        const set = (i, x, y) => { $(`#${t.id}${i}x`).value = r1(x); $(`#${t.id}${i}y`).value = r1(y); };
        set(0, p.x, p.y);
        if (name === 'prot') { set(1, p.x + 200 * Math.cos(h), p.y + 200 * Math.sin(h)); }
        say(`${t.points[0]} at the robot: x ${fmt(p.x, 0)} mm, y ${fmt(p.y, 0)} mm.`);
    }
    /** a marker as text: where it is, how far from the one before it, and from the robot */
    function markText(i) {
        const [x, y] = tools.marks[i], before = tools.marks[i - 1], p = snap && snap.pose;
        const col = wsMarkText(x, y);
        return `x ${fmt(x, 0)} mm, y ${fmt(y, 0)} mm` + (before ? `; ${fmt(Math.hypot(x - before[0], y - before[1]), 1)} mm from marker ${i}` : '') + (p ? `; ${fmt(Math.hypot(x - p.x, y - p.y), 1)} mm from the robot` : '') + (col ? `; ${col}` : '');
    }
    /** the list, built at a change; marksText keeps its words up as the robot moves, its buttons untouched: a snapshot
     *  must not take the focus off a Remove */
    function marksShow() {
        const list = $('#trMarks');
        if (!list) { return; }
        const gone = (i) => {
            tools.marks.splice(i, 1);
            marksShow();
            // the keyboard stays in the list: on the marker now at this number, or the last, or Drop at robot
            const left = list.querySelectorAll('button');
            (left[Math.min(i, left.length - 1)] || $('#trMRobot')).focus();
            say(`Marker ${i + 1} removed: ${tools.marks.length} left.`);
            draw();
        };
        list.textContent = '';
        tools.marks.forEach((_, i) => {
            list.append(el('li', {}, el('span', {}, markText(i)), ' ',
                el('button', { class: 'btn', type: 'button', 'aria-label': `Remove marker ${i + 1}`, title: `Remove marker ${i + 1}`, onclick: () => gone(i) }, '×')));
        });
    }
    function marksText() { [...$('#trMarks').querySelectorAll('li > span')].forEach((e, i) => setText(e, markText(i))); }
    /** a marker at (x, y): numbered, drawn and listed; nothing on the course senses it */
    function dropMark(x, y) {
        if (!Number.isFinite(x) || !Number.isFinite(y)) { say('Type a number in marker x and y.'); return; }
        if (tools.marks.length >= MAX_MARKS) { say(`There are ${MAX_MARKS} markers: remove one first.`); return; }
        tools.marks.push([x, y]);
        marksShow();
        say(`Marker ${tools.marks.length} at x ${fmt(x, 0)} mm, y ${fmt(y, 0)} mm.`);
        draw();
    }
    function dropTyped() {
        const v = ['trMx', 'trMy'].map((id) => { const t = $('#' + id).value.trim(); return t === '' ? NaN : Number(t); });
        dropMark(v[0], v[1]);
    }
    function dropAtRobot() { if (snap) { dropMark(snap.pose.x, snap.pose.y); } else { say('The simulator is still starting.'); } }
    function clearMarks() { tools.marks.length = 0; marksShow(); say('Markers cleared.'); draw(); }
    /** a new course: its markers go with the old one (a WRO field laid again keeps them: the same floor) */
    function toolsNewCourse(id) { if (id !== tools.course) { tools.course = id; if (tools.marks.length) { clearMarks(); } } }
    /** clicks on the floor fill a tool's points, in order, then it measures (the fields stay the route without a mouse) */
    function startPick(name) {
        tools.pick = { tool: name, i: 0 };
        say(name === 'marks' ? 'Click the floor for each marker. Escape stops.' : `Click the floor for ${TOOLS[name].points[0]}. Escape stops.`);
    }
    function pickPoint(x, y) {
        if (tools.pick.tool === 'marks') { dropMark(Math.round(x), Math.round(y)); return; }
        const k = tools.pick, t = TOOLS[k.tool], r1 = (v) => String(Math.round(v));
        $(`#${t.id}${k.i}x`).value = r1(x); $(`#${t.id}${k.i}y`).value = r1(y);
        k.i++;
        if (k.i < t.points.length) { say(`Click the floor for ${t.points[k.i]}.`); return; }
        tools.pick = undefined;
        measure(k.tool);
    }
    const worldText = (text, x, y) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, -1);
        ctx.font = `${12 / view.k}px sans-serif`;
        ctx.fillText(text, 0, 0);
        ctx.restore();
    };
    /** the grid overlay's offset on each axis (mm): 0, its lines through 0 (the Tools pane's *Grid every*), or, on the Junior
     *  page's grid (tools.gridSquares, juniorApi.grid(mm, true)), the course's start in the middle of a square, as the pages
     *  say ("square 0") and the floor's own squares lie: the empty floor's start (0, 0) gives 150 on a 300 mm grid, which
     *  the faint tile grid (Course.grid, offset 150) draws too; a level's start box centred on its 300 mm squares (G1.2's
     *  street at (150, 450), G2.2.3's room at (150, 150)) gives 0, the lines on its painted squares' edges (jr-ide5) */
    function gridOffset(g) {
        if (!tools.gridSquares || !geom || !geom.start) { return [0, 0]; }
        // jr-code6 (jr-ide5 r1 N2): a user's map (map:, reachable on a show: grid lesson through the teacher's *The
        // simulator's tools* course list) starts at a tile's side (e.g. (150, 60)), not mid-square: its squares are its
        // tiles, Course.grid's offset (0 on the 300 mm tiles), as the floor's faint grid draws them
        if (String(geom.id || '').startsWith('map:') && geom.grid && geom.grid.pitch === g) { const o = Number(geom.grid.offset) || 0; return [o, o]; }
        const m = (v) => ((v + g / 2) % g + g) % g;
        return [m(geom.start.x), m(geom.start.y)];
    }
    /** the grid overlay, under the trail: a line every tools.grid mm on the course's bounds (at gridOffset), labelled on
     *  the x and y axes */
    function gridDraw() {
        if (!tools.grid || !geom || !geom.bounds) { return; }
        const [x0, y0, x1, y1] = geom.bounds, g = tools.grid, [ox, oy] = gridOffset(g);
        ctx.strokeStyle = 'rgba(42,120,214,0.3)';
        ctx.lineWidth = 1 / view.k / dpr;
        ctx.beginPath();
        for (let x = Math.ceil((x0 - ox) / g) * g + ox; x <= x1; x += g) { ctx.moveTo(x, y0); ctx.lineTo(x, y1); }
        for (let y = Math.ceil((y0 - oy) / g) * g + oy; y <= y1; y += g) { ctx.moveTo(x0, y); ctx.lineTo(x1, y); }
        ctx.stroke();
        ctx.fillStyle = '#2a78d6';
        const label = Math.max(g, Math.ceil(60 / view.k / g) * g);    // never closer than 60 px
        for (let x = Math.ceil((x0 - ox) / label) * label + ox; x <= x1; x += label) { worldText(String(x), x, y0); }
        for (let y = Math.ceil((y0 - oy) / label) * label + oy; y <= y1; y += label) { worldText(String(y), x0, y); }
    }
    /** a tool's lines, over the course */
    function toolsDraw() {
        if (handP.on && handP.wsSeen !== (tools.ws.on && tools.ws.ans)) { handDrawSoon(); }   // TR-1s: the Workspace behind the hand path
        ctx.strokeStyle = ctx.fillStyle = '#c2410c';
        ctx.lineWidth = Math.max(1.5, 2 / view.k / dpr);
        const line = (a, b) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); };
        const r = tools.ruler, q = tools.prot, w = 10 / view.k / dpr;
        tools.marks.forEach(([x, y], i) => { line([x - w, y - w], [x + w, y + w]); line([x - w, y + w], [x + w, y - w]); worldText(String(i + 1), x + w, y + w); });
        if (r) {
            const len = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]);
            line(r[0], r[1]);
            // a tick every 100 mm, across the line (at most 200 of them)
            if (len > 0) {
                const ux = (r[1][0] - r[0][0]) / len, uy = (r[1][1] - r[0][1]) / len, step = Math.max(100, len / 200);
                for (let d = 0; d <= len; d += step) { const x = r[0][0] + ux * d, y = r[0][1] + uy * d; line([x - uy * w, y + ux * w], [x + uy * w, y - ux * w]); }
            }
            worldText(`${fmt(len, 1)} mm`, (r[0][0] + r[1][0]) / 2, (r[0][1] + r[1][1]) / 2);
        }
        if (q) {
            line(q[0], q[1]); line(q[0], q[2]);
            const a0 = Math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]), a1 = Math.atan2(q[2][1] - q[0][1], q[2][0] - q[0][0]);
            const d = wrap180((a1 - a0) * 180 / Math.PI), rr = 40 / view.k / dpr;
            ctx.beginPath(); ctx.arc(q[0][0], q[0][1], rr, a0, a0 + d * Math.PI / 180, d < 0); ctx.stroke();
            worldText(`${fmt(Math.abs(d), 1)}°`, q[0][0] + rr * 1.2 * Math.cos(a0 + d * Math.PI / 360), q[0][1] + rr * 1.2 * Math.sin(a0 + d * Math.PI / 360));
        }
    }
    /** the pane's text: the robot's pose, and the fields unless they are being typed in */
    function toolsShow() {
        if (!toolsOpen() || !snap) { return; }
        const p = snap.pose;
        setText($('#trPose'), poseText(p));
        if (tools.marks.length) { marksText(); }
        // typed values wait to be used, focus or not: Tab to Put robot here must not find them overwritten
        if (!tools.typed) {
            [p.x, p.y, wrap180(p.heading)].forEach((v, i) => { const f = $('#' + POSE_FIELDS[i]); const t = String(Math.round(v * 10) / 10); if (f.value !== t) { f.value = t; } });
        }
        timeText();   // #420: the box as the page stands (Junior's default) and the line
    }
    function toolsPaneDom() {
        const field = (id, label, unit) => [el('label', { for: id }, label), el('div', {}, el('input', { type: 'number', id, step: 'any', oninput: () => { tools.typed = true; }, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); placeTyped(); } } }), ` ${unit}`)];
        const nb = (id, text, label, ...d) => el('button', { class: 'btn', type: 'button', id, 'aria-label': label, title: label, onclick: () => nudge(...d) }, text);
        return el('div', { id: 'toolsPane', class: 'pane' },
            el('h2', {}, 'Robot'),
            el('p', { class: 'sub' }, 'Now: ', el('span', { id: 'trPose' }, '-')),
            el('div', { class: 'grid' }, ...field('trX', 'Start x', 'mm'), ...field('trY', 'Start y', 'mm'), ...field('trH', 'Start heading', '° (0 faces +x, + is to the left)')),
            el('div', { class: 'actions' },
                el('button', { class: 'btn primary', type: 'button', id: 'trPlace', title: 'Put the robot down at the typed pose (Enter in a field does the same)', onclick: placeTyped }, 'Put robot here'),
                el('button', { class: 'btn', type: 'button', id: 'trSel', 'aria-pressed': 'false', title: 'Select the robot: the arrow keys move it 10 mm, Shift with left or right turns it 5°, Escape or a click on the floor lets go. A click on the robot selects it too.', onclick: () => selectRobot(!tools.selected) }, 'Select robot')),
            el('div', { class: 'actions', role: 'group', 'aria-label': 'Nudge the robot' },
                nb('trXm', 'x −10', 'Move the robot 10 mm to the left (x minus 10)', -10, 0, 0), nb('trXp', 'x +10', 'Move the robot 10 mm to the right (x plus 10)', 10, 0, 0),
                nb('trYm', 'y −10', 'Move the robot 10 mm down the view (y minus 10)', 0, -10, 0), nb('trYp', 'y +10', 'Move the robot 10 mm up the view (y plus 10)', 0, 10, 0),
                nb('trHp', 'left 5°', 'Turn the robot 5° to the left (heading plus 5)', 0, 0, 5), nb('trHm', 'right 5°', 'Turn the robot 5° to the right (heading minus 5)', 0, 0, -5)),
            el('h2', {}, 'Pen and errors'),
            el('div', { class: 'actions' },
                el('button', { class: 'btn', type: 'button', id: 'trPen', 'aria-pressed': 'true', title: 'Put the pen at the middle of the axle up or down: a program can too (simtrail.pen_up(), simtrail.pen_down())', onclick: togglePen }, 'Pen is down'),
                el('button', { class: 'btn', type: 'button', id: 'trCsv', title: 'Copy the path drawn as x_mm,y_mm lines (with Wheels too on, each wheel\'s x and y after them), then t_s, the seconds from the Run\'s start, and run, which Run', onclick: () => { vscode.postMessage({ type: 'copy', text: trailCsv(), what: 'the path as CSV' }); say(`${trail.length} points copied.`); } }, 'Copy path as CSV')),
            el('div', { class: 'actions' }, el('button', { class: 'btn', type: 'button', id: 'trBelCsv', title: 'Copy the path the program believed (simtrail.believed) as CSV: believed and true x, y and heading, and where the truth came from', onclick: () => { vscode.postMessage({ type: 'copy', text: believedCsv(), what: 'the believed path as CSV' }); say(`${believed.length} believed points copied.`); } }, 'Copy believed path as CSV')),
            el('p', { class: 'sub', id: 'trBel' }, 'No believed path: a program draws one with simtrail.believed(x, y).'),
            el('label', { class: 'inline' }, el('input', { type: 'checkbox', id: 'trKeep', 'aria-describedby': 'trKeepOut', onchange: (e) => setKeep(e.target.checked) }), 'Keep earlier trails (faint, up to 10: each kept when the robot is put back) and each Run\'s hand path'),
            el('p', { class: 'sub', id: 'trKeepOut' }),
            // #422 item 6 (lane live422): one of the running program's numbers, changed as it runs
            el('h2', {}, 'Change a number while it runs'),
            el('p', { class: 'sub' }, 'For a number your program sets at its top, such as SPEED = 180, and reads again in its loop. The program has the new number the next time it reads it. Your file is not changed.'),
            el('div', { class: 'grid' },
                el('label', { for: 'nuName' }, 'Number to change'), el('select', { id: 'nuName', 'aria-describedby': 'nuOut', onchange: () => { LIVE.end = ''; numPick(); numSay(); } }),
                el('label', { for: 'nuSlide' }, 'Slider'), el('input', { type: 'range', id: 'nuSlide', 'aria-disabled': 'true', 'aria-describedby': 'nuOut', oninput: (e) => numSet(e.target.value) }),
                el('label', { for: 'nuVal' }, 'New value'), el('input', { type: 'number', id: 'nuVal', step: 'any', 'aria-disabled': 'true', 'aria-describedby': 'nuOut', autocomplete: 'off', onchange: (e) => numSet(e.target.value) })),
            el('p', { class: 'sub', id: 'nuOut', role: 'status' }, 'Press Run first: then the simulator knows which numbers your program sets at its top.'),
            // #436 rec 9 (maps16-1222q): the same program once for each value of one of its numbers
            el('h2', {}, 'Try several values'),
            el('p', { class: 'sub' }, 'Your program runs from the start once for each value of one number that it sets at its top, such as SPEED = 180. Your file is not changed.'),
            el('div', { class: 'grid' },
                el('label', { for: 'eaName' }, 'Number'), el('select', { id: 'eaName' }, el('option', { value: '' }, 'Press Run once first')),
                el('label', { for: 'eaVals' }, 'Values'), el('input', { type: 'text', id: 'eaVals', placeholder: '120, 180, 240', autocomplete: 'off' }),
                el('label', { for: 'eaLimit' }, 'Most seconds for each'), numIn(20, { id: 'eaLimit', min: 1, max: 600 })),
            el('div', { class: 'actions' }, el('button', { class: 'btn', type: 'button', id: 'eaBtn', title: 'Run the program in the editor once for each value, from the start each time. Each path stays on the floor, numbered', onclick: eachPress }, 'Run each value')),
            el('p', { class: 'sub', id: 'eaOut', role: 'status' }),
            el('div', { id: 'eaList', role: 'region', 'aria-label': 'Each value side by side', tabindex: '0', hidden: '' }),
            // TR-1s batch trails (BATCH_TRAILS D3): the Fans box, ticked by default
            el('label', { class: 'inline' }, el('input', { type: 'checkbox', id: 'trFans', checked: '', 'aria-describedby': 'trFansOut', onchange: (e) => setFans(e.target.checked) }), 'Fans (each run of your last two challenge batches: the newest full, the one before faint)'),
            el('p', { class: 'sub', id: 'trFansOut' }),
            el('label', { class: 'inline' }, el('input', { type: 'checkbox', id: 'trWheels', onchange: (e) => setWheels(e.target.checked) }), 'Wheels too (the left wheel dashed, the right dotted)'),
            // #420 (lane trail420-1218p): on by default here, off on the Junior page (timeOn)
            el('label', { class: 'inline' }, el('input', { type: 'checkbox', id: 'trTime', checked: '', 'aria-describedby': 'trTimeOut', onchange: (e) => setTime(e.target.checked) }), 'Time on the trail (a dot each half second, larger each second; a ring where the robot stood still)'),
            el('p', { class: 'sub', id: 'trTimeOut' }),
            el('div', { class: 'grid' }, ...['trTx:Target x:mm', 'trTy:Target y:mm', 'trTh:Target heading:°'].map((t) => t.split(':')).flatMap(([id, label, unit]) => [el('label', { for: id }, label), el('div', {}, el('input', { type: 'number', id, step: 'any', onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); setTarget(); } } }), ` ${unit}`)])),
            el('div', { class: 'actions' }, el('button', { class: 'btn', type: 'button', id: 'trTarget', title: 'The end-point and heading errors measure from this target: all empty, from the run\'s start', onclick: setTarget }, 'Set target')),
            el('p', { class: 'sub', id: 'trErr' }, 'Run a program: the errors show here.'),
            el('label', { class: 'inline' }, el('input', { type: 'checkbox', id: 'trPrint', ...(layout.endLine === false ? {} : { checked: '' }), onchange: (e) => { layout.endLine = e.target.checked; keepLayout({ endLine: layout.endLine }); } }), 'Print these to the output when a run ends'),
            el('h2', {}, 'Measure'),
            el('p', { class: 'sub' }, 'Drawn on the 2D view; the numbers here hold in 3D too.'),
            el('div', { class: 'actions' },
                el('label', { class: 'inline' }, el('input', { type: 'checkbox', id: 'trGrid', onchange: setGrid }), 'Grid every'),
                el('select', { id: 'trGridMm', 'aria-label': 'Grid spacing', onchange: setGrid }, ...[50, 100, 300, 500].map((v) => { const o = el('option', { value: String(v) }, `${v} mm`); if (v === 100) { o.selected = true; } return o; }))),
            el('div', { class: 'actions' },
                el('label', { class: 'inline', id: 'trWsLabel' }, el('input', { type: 'checkbox', id: 'trWs', 'aria-describedby': 'trWsOut', onchange: (e) => setWs(e.target.checked) }), 'Workspace')),
            el('p', { class: 'sub', id: 'trWsOut' }),
            ...handPathDom(),   // TR-1s hand path (ARM_HAND_PATH D5)
            ...['ruler', 'prot'].map((name) => {
                const t = TOOLS[name], word = name === 'prot' ? 'Protractor' : 'Ruler';
                const enter = (e) => { if (e.key === 'Enter') { e.preventDefault(); measure(name); } };
                return el('div', { role: 'group', 'aria-label': word, style: 'display:flex;flex-direction:column;gap:6px' },
                    el('b', {}, word),
                    el('div', { class: 'grid' }, ...t.points.flatMap((label, i) => [el('span', {}, label),
                        el('div', {}, ...['x', 'y'].flatMap((c) => [el('input', { type: 'number', id: `${t.id}${i}${c}`, step: 'any', style: 'width:5.5em', 'aria-label': `${word} ${label} ${c} in mm`, onkeydown: enter }), ' '])), ])),
                    el('div', { class: 'actions' },
                        el('button', { class: 'btn', type: 'button', id: `${t.id}Go`, title: 'Measure between the typed points (Enter in a field does the same)', onclick: () => measure(name) }, 'Measure'),
                        el('button', { class: 'btn', type: 'button', id: `${t.id}Robot`, title: name === 'prot' ? 'The vertex at the robot, arm 1 along its heading' : 'Point A at the robot', onclick: () => toolAtRobot(name) }, 'From robot'),
                        el('button', { class: 'btn', type: 'button', id: `${t.id}Pick`, title: `Click the floor for each point in turn (Escape stops)`, onclick: () => startPick(name) }, 'Pick on floor'),
                        el('button', { class: 'btn', type: 'button', id: `${t.id}Clear`, onclick: () => clearTool(name) }, 'Clear')),
                    el('p', { class: 'sub', id: `${t.id}Out` }));
            }),
            el('div', { role: 'group', 'aria-label': 'Markers', style: 'display:flex;flex-direction:column;gap:6px' },
                el('b', {}, 'Markers'),
                el('div', { class: 'grid' }, ...['x', 'y'].flatMap((c) => [el('label', { for: `trM${c}` }, `Marker ${c}`), el('div', {}, el('input', { type: 'number', id: `trM${c}`, step: 'any', onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); dropTyped(); } } }), ' mm')])),
                el('div', { class: 'actions' },
                    el('button', { class: 'btn', type: 'button', id: 'trMRobot', title: 'Drop a marker at the middle of the axle (M, while the robot is selected)', onclick: dropAtRobot }, 'Drop at robot'),
                    el('button', { class: 'btn', type: 'button', id: 'trMGo', title: 'Drop a marker at the typed x and y (Enter in a field does the same)', onclick: () => dropTyped() }, 'Drop here'),
                    el('button', { class: 'btn', type: 'button', id: 'trMPick', title: 'Each click on the floor drops a marker (Escape stops)', onclick: () => startPick('marks') }, 'Pick on floor'),
                    el('button', { class: 'btn', type: 'button', id: 'trMClear', onclick: clearMarks }, 'Clear')),
                el('label', { class: 'inline', title: 'Each Run drops a marker where the robot ended (up to 50 markers): run again to see how far the ends spread' },
                    el('input', { type: 'checkbox', id: 'trEndMark', onchange: (e) => setEndMarks(e.target.checked) }), "Mark each run's end"),
                el('ol', { id: 'trMarks', style: 'margin:0;padding-left:1.6em' })),
        );
    }

    /* ---- TR-1s hand path (ARM_HAND_PATH; docs/design/ARM_HAND_PATH.md D1-D7; docs/SIMULATOR.md "The tools pane") ----------
     * The hand's path in the arm's vertical plane, as the worker samples it (workerCore.ts: the Run's 10-tick grid, from the
     * Run's start to the program's end, while the pen is down; `handPath` batches before each snapshot): a side view (s
     * forward from the turntable's axis, z up from the floor), fitted to this Run's path at one scale for s and z (Fit all:
     * every path kept too), the floor line, the shoulder's pivot, each stroke solid with a ring at its start, a square at its
     * end, its chord dashed and the bow marked from its farthest point square to the chord; the paths kept under Keep earlier
     * trails faint and dash-dot; the Workspace's reached cells behind. The text is the worker's (handPath.ts handPathText),
     * said once at a stroke's or a Run's end. Off by default: the worker then has no sampler (D8). cfg.handMutant: test-only
     * switches, never in the product's cfg (scripts/test_simulator.js handPathPanel): noKept, fitReach, boxAlways, noRunId */
    const HM = cfg.handMutant || {};
    /** the box; the run shown (the worker's id) and its strokes ([t, s, z, d, turn, ...] each); the shoulder's (s, z); the
     *  paths kept (each its strokes) and the run last kept; Fit all; a draw asked; the Workspace answer last drawn */
    const handP = { on: false, run: 0, strokes: [], pivot: null, kept: [], keptRun: -1, fitAll: false, raf: false, wsSeen: null };
    const HP_N = 5;
    /** the hand's mechanism (armWorkspace.ts handOf, in the panel: the first claw riding on an actuated arm, else the last arm
     *  actuated or riding on one; -1 none) */
    function handOfCfg(c) {
        const act = (m) => m.type === 'arm' && ((m.servo !== null && m.servo !== undefined) || (m.motor !== null && m.motor !== undefined));
        const onAct = (i, self) => { for (let p = self ? i : c[i].on; p !== null && p !== undefined; p = c[p].on) { if (act(c[p])) { return true; } } return false; };
        const claw = c.findIndex((m, i) => m.type === 'claw' && onAct(i, false));
        if (claw >= 0) { return claw; }
        for (let i = c.length - 1; i >= 0; i--) { if (c[i].type === 'arm' && onAct(i, true)) { return i; } }
        return -1;
    }
    /** why the box is off ('' when the robot has a hand) */
    function handWhy() {
        if (HM.boxAlways) { return ''; }
        const m = wsHw().mechanisms || [];
        if (!m.some((x) => x.type === 'arm')) { return 'the robot has no arm'; }
        if (handOfCfg(m) < 0) { return 'none of its arms is on a servo or a motor'; }
        return '';
    }
    function handPathDom() {
        return [
            el('div', { class: 'actions' },
                el('label', { class: 'inline', id: 'hpLabel' }, el('input', { type: 'checkbox', id: 'hpBox', 'aria-describedby': 'hpOut', onchange: (e) => setHandPath(e.target.checked) }), 'Hand path'),
                el('label', { class: 'inline', title: 'Fit the side view to every path drawn (the kept ones too), not to this Run\'s alone' }, el('input', { type: 'checkbox', id: 'hpFitAll', onchange: (e) => { handP.fitAll = e.target.checked; handDrawSoon(); } }), 'Fit all'),
                el('button', { class: 'btn', type: 'button', id: 'hpCsv', title: 'Copy the hand\'s path as t_s,s_mm,z_mm,d_mm lines, a blank line between strokes', onclick: () => { vscode.postMessage({ type: 'copy', text: handCsv(), what: 'the hand path as CSV' }); say(`${handCount()} hand path points copied.`); } }, 'Copy hand path as CSV')),
            el('canvas', { id: 'hpCanvas', width: '320', height: '200', hidden: '', role: 'img', 'aria-label': 'Side view of the hand\'s path', style: 'border:1px solid var(--vscode-panel-border, #8884);max-width:100%' }),
            el('p', { class: 'sub', id: 'hpOut', role: 'status' }),
        ];
    }
    /** the box as handP stands: ticked, or off and disabled with its reason as its title and its text */
    function handBox() {
        const box = $('#hpBox'), lab = $('#hpLabel'), out = $('#hpOut'), cv = $('#hpCanvas');
        const why = handWhy();
        if (why && handP.on) { handP.on = false; handClear(); toWorker({ type: 'hand-path', on: false, run: handP.run }); }
        if (!box) { return; }
        box.disabled = !!why;
        box.checked = handP.on;
        const title = why ? `Hand path: ${why}` : 'The hand\'s path in the arm\'s plane, seen from the side: drawn while the pen is down, from each Run\'s start to its program\'s end (lift the pen while homing)';
        box.title = title;
        if (lab) { lab.title = title; }
        if (cv) { cv.hidden = !handP.on; }
        if (why) { setText(out, `Hand path: ${why}.`); } else if (!handP.on) { setText(out, ''); }
    }
    /** the box ticked (or not): the worker told (its sampler on or off), said */
    function setHandPath(on) {
        if (on && handWhy()) { handBox(); say(`Hand path: ${handWhy()}.`); return; }
        handP.on = !!on;
        if (!handP.on) { handClear(); }
        toWorker({ type: 'hand-path', on: handP.on, run: handP.run });
        handBox();
        setText($('#hpOut'), handP.on ? 'Hand path: on. Press Run: the hand\'s path is drawn while the pen is down (lift the pen while homing).' : '');
        say(handP.on ? 'Hand path on: each Run draws the hand\'s path, seen from the side.' : 'Hand path off.');
        handDrawSoon();
    }
    /** a restarted worker: the box as it was, its run ids counting on from the last one shown (in init, and again at ready) */
    function handInit() { return handP.on ? { handRun: handP.run } : {}; }
    function handResync() { if (handP.on) { toWorker({ type: 'hand-path', on: true, run: handP.run }); } }
    /** nothing drawn: this Run's path and the kept ones */
    function handClear() { handP.strokes = []; handP.kept.length = 0; handP.keptRun = -1; handP.pivot = null; handDrawSoon(); }
    function handKeptClear() { handP.kept.length = 0; handP.keptRun = -1; handDrawSoon(); }
    /** a new robot (hw) or course (geom): the kept paths cleared - the path shown too is never kept (it was another robot's
     *  or course's), as the trail is cleared - and the box as the robot now is */
    function handNewWorld() { handKeptClear(); handP.keptRun = handP.run; handBox(); }
    const handCount = () => handP.strokes.reduce((a, st) => a + (st ? st.length / HP_N : 0), 0);
    /** with Keep earlier trails on, the path shown goes to the kept ones: at a new Run's first batch, and at a put-down - once */
    function handKeep() {
        if (!tools.keep || HM.noKept || handP.keptRun === handP.run || handCount() < 2) { return; }
        handP.kept.push(handP.strokes.filter(Boolean).map((st) => st.slice()));
        if (handP.kept.length > MAX_KEPT) { handP.kept.shift(); }
        handP.keptRun = handP.run;
    }
    /** a batch: a later run's starts a new path (the last one kept); an earlier run's is dropped (a late batch); its points
     *  put at `from` in their stroke; the line, when it carries one, set and so said once */
    function onHandPath(m) {
        if (!handP.on || !m || typeof m.run !== 'number') { return; }
        if (m.run < handP.run && !HM.noRunId) { return; }
        if (m.run !== handP.run) { handKeep(); handP.run = m.run; handP.strokes = []; }
        if (Array.isArray(m.pivot) && m.pivot.length === 2) { handP.pivot = m.pivot; }
        if (Number.isInteger(m.stroke) && m.stroke >= 0 && Array.isArray(m.pts) && m.pts.length) {
            const st = handP.strokes[m.stroke] || (handP.strokes[m.stroke] = []);
            st.length = Math.min(st.length, Math.max(0, m.from) * HP_N);
            for (const v of m.pts) { st.push(v); }
        }
        if (typeof m.text === 'string') { const e = $('#hpOut'); if (e) { e.textContent = ''; e.textContent = m.text; } }
        handDrawSoon();
    }
    /** D7: t_s,s_mm,z_mm,d_mm, one line a point, a blank line between strokes (as handPath.ts csv()) */
    function handCsv() {
        const out = ['t_s,s_mm,z_mm,d_mm'];
        handP.strokes.filter(Boolean).forEach((st, k) => {
            if (k) { out.push(''); }
            for (let i = 0; i < st.length; i += HP_N) { out.push(`${st[i].toFixed(3)},${st[i + 1].toFixed(1)},${st[i + 2].toFixed(1)},${st[i + 3].toFixed(1)}`); }
        });
        return out.join('\n') + '\n';
    }
    function handDrawSoon() { if (!handP.raf) { handP.raf = true; requestAnimationFrame(handDraw); } }
    /** the side view: the scale fits this Run's path (Fit all: every path), with a margin, one scale for s and z */
    function handDraw() {
        handP.raf = false;
        const cv = $('#hpCanvas');
        if (!cv || !handP.on) { return; }
        const g = cv.getContext('2d'), W = cv.width, Hc = cv.height;
        const ws = tools.ws.on && tools.ws.ans && !tools.ws.ans.why ? tools.ws.ans : null;
        handP.wsSeen = tools.ws.on && tools.ws.ans;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, W, Hc);
        const cur = handP.strokes.filter((st) => st && st.length);
        let s0 = Infinity, s1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        const add = (s, z) => { s0 = Math.min(s0, s); s1 = Math.max(s1, s); z0 = Math.min(z0, z); z1 = Math.max(z1, z); };
        for (const p of handP.fitAll ? [cur, ...handP.kept] : [cur]) { for (const st of p) { for (let i = 0; i < st.length; i += HP_N) { add(st[i + 1], st[i + 2]); } } }
        const pv = handP.pivot;
        if (HM.fitReach && pv && Number.isFinite(s0)) {
            // (the mutant: fitted to the arm's reach about its pivot, which hides a small bow)
            let r = 0;
            for (const st of cur) { for (let i = 0; i < st.length; i += HP_N) { r = Math.max(r, Math.hypot(st[i + 1] - pv[0], st[i + 2] - pv[1])); } }
            add(pv[0] - r, pv[1] - r); add(pv[0] + r, pv[1] + r);
        }
        if (!Number.isFinite(s0)) { if (pv) { add(pv[0], pv[1]); } else { cv.setAttribute('aria-label', 'Side view of the hand\'s path: nothing drawn yet.'); return; } }
        const M = 0.1, ds = Math.max(s1 - s0, 10), dz = Math.max(z1 - z0, 10);
        const k = Math.min(W * (1 - 2 * M) / ds, Hc * (1 - 2 * M) / dz), sc = (s0 + s1) / 2, zc = (z0 + z1) / 2;
        const X = (s) => W / 2 + (s - sc) * k, Y = (z) => Hc / 2 - (z - zc) * k;
        handP.scale = k;
        g.save();
        g.beginPath(); g.rect(0, 0, W, Hc); g.clip();
        // the Workspace's reached cells (never below the floor), behind everything
        if (ws && Array.isArray(ws.plane)) {
            const c = ws.cell;
            g.fillStyle = 'rgba(123,63,160,0.12)';
            for (const row of ws.plane) {
                const z = row[0];
                if (z < 0) { continue; }
                for (let i = 1; i + 1 < row.length; i += 2) { g.fillRect(X(row[i] - c / 2), Y(z + c / 2), (row[i + 1] - row[i] + c) * k, c * k); }
            }
        }
        // the floor, when in view
        if (Y(0) >= 0 && Y(0) <= Hc) { g.strokeStyle = '#8a8a8a'; g.lineWidth = 1; g.setLineDash([]); g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(W, Y(0)); g.stroke(); g.fillStyle = '#8a8a8a'; g.fillText('floor', 4, Y(0) - 3); }
        // the shoulder's pivot: a filled dot with a cross
        if (pv) { g.fillStyle = g.strokeStyle = '#555'; g.beginPath(); g.arc(X(pv[0]), Y(pv[1]), 3, 0, 2 * Math.PI); g.fill(); g.beginPath(); g.moveTo(X(pv[0]) - 6, Y(pv[1])); g.lineTo(X(pv[0]) + 6, Y(pv[1])); g.moveTo(X(pv[0]), Y(pv[1]) - 6); g.lineTo(X(pv[0]), Y(pv[1]) + 6); g.stroke(); }
        const line = (st) => { g.beginPath(); for (let i = 0; i < st.length; i += HP_N) { if (i) { g.lineTo(X(st[i + 1]), Y(st[i + 2])); } else { g.moveTo(X(st[i + 1]), Y(st[i + 2])); } } g.stroke(); };
        // the kept paths: faint, dash-dot (A11Y_DESIGN W5: not by colour alone)
        g.globalAlpha = 0.45; g.strokeStyle = '#6b7280'; g.lineWidth = 1.5; g.setLineDash([6, 3, 2, 3]);
        for (const p of handP.kept) { for (const st of p) { line(st); } }
        g.globalAlpha = 1;
        // this Run's: each stroke solid, a ring at its start, a square at its end, its chord dashed, its bow marked
        for (const st of cur) {
            const n = st.length / HP_N, a = [st[1], st[2]], b = [st[(n - 1) * HP_N + 1], st[(n - 1) * HP_N + 2]];
            g.strokeStyle = '#c2410c'; g.lineWidth = 2; g.setLineDash([]);
            line(st);
            g.beginPath(); g.arc(X(a[0]), Y(a[1]), 4, 0, 2 * Math.PI); g.stroke();
            g.strokeRect(X(b[0]) - 4, Y(b[1]) - 4, 8, 8);
            const ls = b[0] - a[0], lz = b[1] - a[1], L = Math.hypot(ls, lz);
            if (n < 2 || L < 1e-9) { continue; }
            g.lineWidth = 1; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(X(a[0]), Y(a[1])); g.lineTo(X(b[0]), Y(b[1])); g.stroke(); g.setLineDash([]);
            let bow = 0, at = 0;
            for (let i = 0; i < st.length; i += HP_N) { const d = Math.abs(ls * (st[i + 2] - a[1]) - lz * (st[i + 1] - a[0])) / L; if (d > bow) { bow = d; at = i; } }
            if (bow > 0) {
                // the bow: from the farthest point, square to the chord, to its foot
                const u = ((st[at + 1] - a[0]) * ls + (st[at + 2] - a[1]) * lz) / (L * L), fs = a[0] + u * ls, fz = a[1] + u * lz;
                g.lineWidth = 2; g.beginPath(); g.moveTo(X(st[at + 1]), Y(st[at + 2])); g.lineTo(X(fs), Y(fz)); g.stroke();
            }
        }
        g.restore();
        const n = handCount(), kn = handP.kept.length;
        cv.setAttribute('aria-label', `Side view of the hand's path: ${n} point${n === 1 ? '' : 's'} in ${cur.length} stroke${cur.length === 1 ? '' : 's'}${kn ? `, ${kn} earlier path${kn === 1 ? '' : 's'} kept (faint, dash-dot)` : ''}; fitted to ${handP.fitAll ? 'every path' : 'this Run\'s path'}, 1 mm = ${k.toFixed(2)} px.`);
    }

    /* ---- the live plot (docs/curriculum/README.md §9 PLOT; docs/SIMULATOR.md "The plot") -------------------------------
     * Plots what a program could print, and nothing else: a channel is either a printed `name=value` or a getter of the
     * robot's own objects, named as Copy setup code names them, its value worked out as that getter's (the sign of a
     * mirrored motor, whole degrees). The snapshot's truth is never read here: not the pose, the course's progress, the
     * hazards, the referee, a motor's volts or a servo's shaft (Servo.angle() is the tracked position, not the shaft). So
     * no run needs a special case to keep the true state out (README §9 GT), and nothing goes to the worker. A scored
     * run (Run challenge) runs in workers of its own, which post nothing here: while one is on, the panel's own world is
     * not that run, so nothing is taken at all.
     * Cost: shut, one test of plot.on per snapshot and per output, no store, nothing kept (the worker is untouched, so a
     * tick pays nothing, open or shut). Open: every channel is a ring of PLOT_MAX samples, at most PLOT_PRINTED printed
     * names. A Run is not a tick: it takes each motor's angle and the IMU's heading as the program's zeros, and clears, shut
     * or open, so the pane never shows an older Run as current. */
    const PLOT_MAX = 6000;          // samples kept per channel: 200 s of snapshots at 30 a second
    const PLOT_PRINTED = 32;        // printed names kept
    const PLOT_TRACES = 6;          // traces at once: one line style and marker each, no two alike
    const PLOT_LINE = 512;          // the longest printed line read
    const PLOT_EVERY_MS = 100;      // the drawing's rate, whatever the snapshots' rate
    const PLOT_PAGE = 50;           // a table's rows at a time: a list a screen reader can walk
    const PLOT_TICKS = 12;          // the most ticks an axis rules: a count, so no pair of numbers can keep its loop going
    const PLOT_SAME = 1e-12;        // values closer than this share of their size are ruled as one value (a filter's 23 and 22.999999999999996)
    const PLOT_H = 250;             // px, the plot's height (sim.css #plCanvas); the strips may make it taller
    const PLOT_STRIP = 56;          // px, the least height of a strip on its own scale: up to 3 in PLOT_H, 4 to 6 grow the plot (owner, 2026-12-18: "56 px min, grow")
    const PLOT_GAP = 10;            // px between two strips: a strip's lowest number and the next one's highest never meet
    /** a trace's look: told apart by its line and its marker (and its direct label), the colour only as well (README §9 PLOT);
     *  every ink at least 3:1 on --surface in both themes (a row measures it) */
    const PLOT_STYLES = [
        { words: 'solid line, circles', dash: [], mark: 'circle', ink: '#0072b2' },
        { words: 'dashed line, squares', dash: [9, 4], mark: 'square', ink: '#d55e00' },
        { words: 'dotted line, triangles', dash: [2, 3], mark: 'triangle', ink: '#009e73' },
        { words: 'dash-dot line, crosses', dash: [10, 3, 2, 3], mark: 'cross', ink: '#c0689a' },
        { words: 'long-dashed line, diamonds', dash: [16, 5], mark: 'diamond', ink: '#a87f00' },
        { words: 'sparse-dotted line, plus signs', dash: [2, 8], mark: 'plus', ink: '#6c71c4' },
    ];
    /** a printed name and its value, anywhere in a line, Python's words for no number and for a bool included. A pair
     *  stands alone: `a=b`, `x==3` and `?id=7&y=2` are no pairs. */
    const PLOT_PAIR = /(?:^|[\s,;])([A-Za-z_][A-Za-z0-9_]{0,31})\s*=\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|None|nan|-?inf|True|False)(?=$|[\s,;])/g;
    const plot = {
        on: false,          // the pane is open: only then is anything taken
        paused: false,
        scored: false,      // what ran apart at the last look: false, 'challenge' (a Run challenge) or 'check'
        chans: new Map(),   // label -> channel, live first, then printed in the order they came
        key: '',            // the snapshot's shape the live channels were built from
        t0: undefined,      // the world's clock at the plot's zero
        wall0: undefined,   // the computer's clock (ms) at the first sample kept: Save CSV's `started` (#426 F4)
        tLast: undefined,   // the last frame taken: a `done` repeats a frame
        x: 0,               // seconds since t0 of the last frame
        a0: [],             // each motor's angle at the Run's start: Motor() reads 0 there, as reset_angle(0) (evn.py Motor.__init__)
        h0: 0,              // the IMU's heading at the Run's start: imu.heading() reads from where IMU() opened
        lines: 0,           // printed lines with a pair, since the last clear
        carry: '',          // the start of a printed line whose end has not come
        skip: false,        // the rest of a line past PLOT_LINE is being passed over
        axis: '@auto',      // what the x axis is: @auto, @time, @line, or a printed channel's label (no name holds an @)
        own: false,         // each trace in its own strip, on its own scale, one time axis under them all (#402 rec 7)
        dropped: 0,         // samples pushed out of a full ring
        refused: 0,         // printed values under names past PLOT_PRINTED
        drawn: 0,           // when it was last drawn
        cur: [undefined, undefined],    // cursors A and B: the { t, ln } of the row each is on
        view: undefined,    // what was last shown: the cursors' rows
        geo: undefined,     // where it was drawn: { L, pw, x0, x1 }
        table: false,       // the table is showing
        page: undefined,    // the table's first row; undefined: it follows the latest rows
        tab: undefined,     // what the table's page was built for: its rows stay while that holds
        missed: false,      // the last Run came with the pane shut: nothing before the pane opened is here
        held: [],           // the x of each Run that came while paused with samples here: those up to it are an earlier Run's
        late: false,        // the last Run came while paused: its start was not taken
        // sim15 (#436 finding 4, #426 finding 4, #420 finding 3): the run framed, the Runs before it, and where the robot was
        end: undefined,     // the program ended here (x, s), and nothing is taken after it until a Run, Clear or Resume
        cut: undefined,     // the last end, kept past a Resume: what an earlier Run's trace keeps
        run: 0,             // the number (RUNS) of the Run these samples are from its start; 0: none is
        past: [],           // the Runs before it, the oldest first, PLOT_PAST at most: { n, dur, chans: Map(label -> { x, y, ln, lo, hi }) }
        pastOn: true,       // they are drawn
        track: [],          // [x, the robot's x, y, heading, its last robot call's line (0-based) or undefined] a frame: for the
                            // ghosts on the floor only, never a channel (what a program could print is all the plot holds)
        lnNow: undefined,   // the running program's last robot call's line
        names: false,       // the program's own numbers are asked for at the next Run (#436 finding 3)
        nums: new Map(),    // their values now: 'variable total' -> 12
        from: undefined,    // the samples are a scored run's, opened from the results card: { run, title, hw } (#426 finding 4)
    };
    /** the Runs before the newest that stay on the plot: three with it */
    const PLOT_PAST = 2;
    const plotOpen = () => document.body.classList.contains('plot');
    /** a number as words read it: three decimals, under 1 three figures (0.00012 stays 0.00012), never "-0" */
    const plotNum = (v) => (Number.isFinite(v) ? String(Number(Math.abs(v) < 1 ? v.toPrecision(3) : v.toFixed(3)) + 0) : '');
    /** a number in the CSV: in full, what the program printed */
    const plotFull = (v) => (Number.isFinite(v) ? String(v + 0) : '');
    const plotTicked = () => [...plot.chans.values()].filter((c) => c.style !== undefined);
    /** normalized()'s four, in its order (docs/API_SENSORS.md: clear, red, green, blue) */
    const PLOT_COLOUR_WORDS = ['clear', 'red', 'green', 'blue'];
    /** a channel as the legend names it (#426 F5): its words first, then the code; a printed one is the learner's own name */
    const plotName = (c) => (c.words ? `${c.words}, ${c.label}` : c.label);
    /** a channel and its ring: x seconds since the plot's zero, ln its printed line (0: a frame's, -1: the line breaks here) */
    function plotChannel(label, unit, read, words) {
        return { label, unit, read, words, x: new Float64Array(PLOT_MAX), y: new Float64Array(PLOT_MAX), ln: new Int32Array(PLOT_MAX), head: 0, n: 0, cut: false, style: undefined };
    }
    function plotRing(c, x, y, ln) {
        let i;
        if (c.n < PLOT_MAX) { i = (c.head + c.n) % PLOT_MAX; c.n++; } else { i = c.head; c.head = (c.head + 1) % PLOT_MAX; plot.dropped++; }
        c.x[i] = x; c.y[i] = y; c.ln[i] = ln;
    }
    function plotPush(c, x, y, ln) {
        if (c.cut) { c.cut = false; plotRing(c, x, NaN, -1); }
        plotRing(c, x, y, ln);
    }
    /** what was not taken leaves a gap: nothing joins the samples on either side of it */
    function plotBreak() { for (const c of plot.chans.values()) { if (c.n) { c.cut = true; } } }
    /** the robot's getters, as the program of Copy setup code reads them (evn.py Motor.angle(), speed(); colorChip.ts
     *  normalized(), to within a count; DistanceSensor.distance(); IMU.heading(); battery.voltage()). Two keep a zero of
     *  the program's, which the world does not: the angle and the heading, from the Run. The rest are the frame's own.
     *  Each has its words too (#426 F5): the part and the quantity as a learner says them, shown before the code in the list
     *  and the key; normalized() is (clear, red, green, blue) (docs/API_SENSORS.md), so [0] is the clear channel, not red */
    function plotDefs(s) {
        const hw = (plot.from && plot.from.hw) || rhw(), db = hw.driveBase, defs = [];
        // #351: a part's own name from the robot file, else its type and port, as hardware.ts setupNames() gives them
        const mech = new Map((hw.mechanisms || []).filter((m) => m.motor).map((m) => [m.motor, m.name || `${m.type}${m.motor}`]));
        const named = (list, port, dflt) => { const p = (list || []).find((x) => x.port === port); return (p && p.name) || dflt; };
        s.motors.forEach((m, i) => {
            const left = m.port === db.leftPort, right = m.port === db.rightPort;
            const name = left ? 'left' : right ? 'right' : mech.get(m.port) || `motor${m.port}`;     // G7's motor4 = Motor(4)
            const sign = (left && db.leftMirrored) || (right && db.rightMirrored) ? -1 : 1;
            const part = left ? 'Left wheel' : right ? 'Right wheel' : `Motor ${m.port}`;
            defs.push([`${name}.angle()`, 'deg', (f) => Math.round((f.motors[i].angle - (plot.a0[i] || 0)) * sign), `${part} angle`], [`${name}.speed()`, 'deg/s', (f) => Math.round(f.motors[i].speed * sign), `${part} speed`]);
        });
        s.sensors.forEach((c, i) => { for (let k = 0; k < 4; k++) { defs.push([`${named(hw.colorSensors, c.port, `sensor${c.port}`)}.normalized()[${k}]`, '%', (f) => f.sensors[i].value[k], `Colour sensor ${c.port} ${PLOT_COLOUR_WORDS[k]}`]); } });
        s.distance.forEach((d, i) => { defs.push([`${named(hw.distanceSensors, d.port, `distance${d.port}`)}.distance()`, 'mm', (f) => { const r = f.distance[i].range; return r === null || r === undefined ? NaN : Math.trunc(r); }, `Distance sensor ${d.port}`]); });
        if (s.imu) { defs.push([`${(hw.imu && hw.imu.name) || 'imu'}.heading()`, 'deg', (f) => f.imu.heading - plot.h0, 'Heading']); }
        defs.push(['battery.voltage()', 'mV', (f) => f.packMv, 'Battery']);
        return defs;
    }
    /** the live channels for this robot: a new robot starts them empty, a tick staying on a name that stays */
    function plotBuild(s, key) {
        plot.key = key;
        const old = plot.chans;
        plot.chans = new Map();
        for (const [label, unit, read, words] of plotDefs(s)) {
            const c = plotChannel(label, unit, read, words);
            if (old.has(label)) { c.style = old.get(label).style; }
            plot.chans.set(label, c);
        }
        for (const [label, c] of old) { if (!c.read || c.own) { plot.chans.set(label, c); } }
        plotList();
    }
    const plotKey = (s) => [s.motors, s.sensors, s.distance].map((l) => l.map((d) => d.port).join()).join('/') + (s.imu ? '/imu' : '');
    /** whether anything is taken now: never in a Run challenge, whose robot is not the panel's */
    function plotTakes() {
        // what runs apart from the panel: a Run challenge's scored runs, or a check's parts (CHK5b's notes)
        const scored = chal.busy ? (chal.presenter && chal.presenter.prefix === 'check' ? 'check' : 'challenge') : false;
        if (scored !== plot.scored) { plot.scored = scored; plotBreak(); plotShow(); }
        return !scored && !plot.paused && plot.end === undefined;
    }
    function plotDue() {
        const now = performance.now();
        if (now - plot.drawn >= PLOT_EVERY_MS) { plot.drawn = now; plotShow(); }
    }
    function plotSnap(s) {
        if (!plotTakes()) { return; }
        const key = plotKey(s);
        if (key !== plot.key) { plotBuild(s, key); }
        if (s.t === plot.tLast) { return; }
        if (plot.t0 === undefined) { plot.t0 = s.t; }
        if (plot.wall0 === undefined) { plot.wall0 = Date.now(); }
        // the world's clock went back (a new board): the plot's runs on from where it was
        if (s.t < plot.tLast) { plot.t0 = s.t - plot.x; plotBreak(); }
        plot.tLast = s.t;
        plot.x = s.t - plot.t0;
        plotNums();
        for (const c of plot.chans.values()) { if (c.read) { plotPush(c, plot.x, c.read(s), 0); } }
        if (s.pose) { plot.track.push([plot.x, s.pose.x, s.pose.y, s.pose.heading, running === undefined && !TT.ending ? undefined : plot.lnNow]); if (plot.track.length > PLOT_MAX) { plot.track.shift(); } }
        plotDue();
    }
    /** one printed line: its `name=value` pairs are one sample each, stamped with the last frame's time (`print` has no
     *  clock of its own, so a line is placed to a frame, 33 ms of the wall), numbered with the line */
    function plotLine(line) {
        if (line.length > PLOT_LINE || line.indexOf('=') < 0) { return; }
        let ln = 0;
        for (const [, name, text] of line.matchAll(PLOT_PAIR)) {
            let c = plot.chans.get(name);
            if (!c) {
                if ([...plot.chans.values()].filter((k) => !k.read).length >= PLOT_PRINTED) { plot.refused++; continue; }
                c = plotChannel(name, '', undefined);
                plot.chans.set(name, c);
                // the quick look: what is printed is plotted, the time column excepted
                if (name !== 't') { plotTick(c, true, true); }
                plotList();
            }
            if (!ln) { ln = ++plot.lines; }
            plotPush(c, plot.x, text === 'True' ? 1 : text === 'False' ? 0 : Number(text), ln);
        }
    }
    /** #436 finding 3: the running program's own numbers, `list` of [name, value]: a channel each, "variable total", that every
     *  frame from now takes with the robot's; one that is gone (deleted, or no number now) leaves a gap */
    const numsOff = new Set();      // the ones the learner took off the plot: off again when the name comes back
    function plotNames(list) { plot.nums = new Map((Array.isArray(list) ? list : []).map(([n, v]) => [`variable ${n}`, v])); }
    function plotNums() {
        for (const label of plot.nums.keys()) {
            if (plot.chans.has(label)) { continue; }
            const c = plotChannel(label, '', () => (plot.nums.has(label) ? plot.nums.get(label) : NaN));
            c.own = true;
            plot.chans.set(label, c);
            if (!numsOff.has(label)) { plotTick(c, true, true); }
            plotList();
        }
    }
    function plotOut(text) {
        if (!plotTakes()) { return; }
        const s = plot.carry + text;
        let at = 0, nl;
        while ((nl = s.indexOf('\n', at)) >= 0) {
            if (plot.skip) { plot.skip = false; } else { plotLine(s.slice(at, nl)); }
            at = nl + 1;
        }
        plot.carry = s.slice(at);
        if (plot.carry.length > PLOT_LINE) { plot.carry = ''; plot.skip = true; }
        plotDue();
    }
    /** the program ended (a Stop and an error too): the plot stops with it, as the Hand path does, and marks the end. Paused,
     *  or before the pane opened: nothing to stop */
    function plotEnd() {
        plot.lnNow = undefined;
        plot.nums = new Map();
        plot.cut = plot.x;
        if (!plot.on || plot.paused) { return; }
        plot.end = plot.x;
        plotPauseUi();
        plotShow();
    }
    /** the newest Run's traces go to the earlier ones, faint, when the next Run starts: what was taken from its start to its
     *  end, whole or not at all (a Run that came while paused shares the plot with another, so it is not kept) */
    function plotKeep() {
        if (!plot.run || plot.held.length || plot.late) { return; }
        const to = plot.cut === undefined ? Infinity : plot.cut, chans = new Map();
        for (const [label, c] of plot.chans) {
            const x = [], y = [], ln = [];
            let lo = Infinity, hi = -Infinity;
            for (let k = 0; k < c.n; k++) {
                const i = (c.head + k) % PLOT_MAX;
                if (c.x[i] > to) { break; }
                x.push(c.x[i]); y.push(c.y[i]); ln.push(c.ln[i]);
                if (c.y[i] < lo) { lo = c.y[i]; }
                if (c.y[i] > hi) { hi = c.y[i]; }
            }
            if (Number.isFinite(lo)) { chans.set(label, { x: Float64Array.from(x), y: Float64Array.from(y), ln: Int32Array.from(ln), lo, hi }); }
        }
        if (!chans.size) { return; }
        plot.past.push({ n: plot.run, dur: Math.min(to, plot.x), chans });
        while (plot.past.length > PLOT_PAST) { plot.past.shift(); }
    }
    /** everything taken goes; the printed names with no tick go with it, so one run's names do not fill the list for the next.
     *  The Clear button takes the earlier Runs too (`all`) */
    function plotClear(all) {
        plotHush(false);
        if (all) { plot.past = []; }
        if (plot.from) { plot.from = undefined; plot.key = ''; }     // the panel's own robot names the channels again
        plot.end = undefined; plot.cut = undefined; plot.run = 0; plot.track = [];
        lineAt(undefined);
        for (const [label, c] of plot.chans) {
            // the program's own numbers go, ticked too: the next Run brings its own, and an old name would hold a trace
            if (c.own || (!c.read && c.style === undefined)) { plot.chans.delete(label); continue; }
            c.head = 0; c.n = 0; c.cut = false;
        }
        plot.t0 = undefined; plot.tLast = undefined; plot.x = 0; plot.wall0 = undefined;
        plot.lines = 0; plot.carry = ''; plot.skip = false; plot.dropped = 0; plot.refused = 0;
        plot.cur = [undefined, undefined]; plot.page = undefined;
        plot.missed = false; plot.held = []; plot.late = false;
        plot.nums = new Map();
        plotPauseUi();
        plotList();
        plotShow();
        draw();
    }
    /** the zeros of the program's getters, from frame s; no frame: none. They stand until the next Run: a restart carries
     *  the shafts over (workerCore.ts restore) and Apply leaves them (World.configure), so neither moves a motor's zero */
    function plotZero(s) {
        plot.a0 = s ? s.motors.map((m) => m.angle) : [];
        plot.h0 = s && s.imu ? s.imu.heading : 0;
    }
    /** a restart with no Run: the new board's IMU starts again at 0 (restore carries no heading), so the zero moves with it
     *  and imu.heading() carries on from the last frame, as the shafts do; s: the new board's first frame */
    function plotCarry(s) {
        if (snap && snap.imu && s.imu) { plot.h0 += s.imu.heading - snap.imu.heading; }
    }
    /** a Run: the plot starts from it, shut or open, unless paused (what is on screen is being read, and the pane says
     *  whose it is). Per Run, not per tick: shut, this still keeps nothing. */
    function plotRun(id) {
        plotZero(snap);
        runCount(pending.get(id));
        plot.lnNow = undefined;
        if (!plot.paused) { plotKeep(); plotClear(); plot.missed = !plot.on; plot.run = plot.on ? RUNS.n : 0; return; }
        plot.late = true;
        // the samples kept are an earlier program's, and the editor's line would be marked in this one's file (sim15_r1 5)
        for (const f of plot.track) { f[4] = undefined; }
        lineAt(undefined);
        if (!plot.held.includes(plot.x) && [...plot.chans.values()].some((c) => c.n > 0)) { plot.held.push(plot.x); }
        plotShow();
    }
    /** #426 finding 4 (lane simstate16): *Plot* beside a result on the card. That run (`i` of job `m`; `r`: its result) goes once
     *  more in a worker of its own, apart from the panel, as every scored run does, and hands over what the plot takes of a Run
     *  (challengeRun.ts RunPlot: what a program could print, and the prints); the pane then shows it whole. Nothing is sent to the
     *  host and nothing is scored. A run is the same each time it goes; one that is not (its result differs) is never shown as
     *  the scored one */
    async function plotScored(m, i, r) {
        const named = `run ${r.run}`, no = (words) => { showNote(words, true, true); say(words); };
        if (pending.size || chLock) { no(pending.size ? `A program is running: open ${named} in Plot when it ends.` : `Runs are going: open ${named} in Plot when they end.`); return; }
        let got;
        await runJobLoop(m, {
            prefix: 'plot', unit: 'run', busy: '', runs: 1, from: (Number.isInteger(m.from) ? m.from : 0) + i, hangs: false, plot: true,
            limit: () => { const lv = chCfg.levels.find((l) => l.id === m.job.level); return Number.isFinite(m.limit) ? m.limit : lv ? lv.limit : 90; },
            open: () => { chBusy(true); card.plotting(`opening ${named} in Plot…`); },
            progress: () => {},
            each: (d) => { got = d; },
            done: () => {
                card.plotting('done');
                if (pending.size) { no(`A program is running: open ${named} in Plot when it ends.`); return; }
                if (!got || !got.plot || JSON.stringify(got.result) !== JSON.stringify(r)) { no(`Plot could not open ${named}: it did not go the same way twice.`); return; }
                plotLoad(got.plot, { run: r.run, title: m.title || '', level: m.purpose === 'round' ? undefined : m.job.level });
            },
            failed: (id, msg) => { card.plotting('done'); no(`Plot could not open ${named}: ${msg.replace(/^run \d+'s /, 'its ').replace(/^run \d+ /, 'it ')}.`); },
        });
    }
    /** a scored run's frames and prints put in the plot, as a Run's come: from its start, to its end. The newest Run here goes to
     *  the earlier ones, so the two are seen together */
    function plotLoad(p, { run, title, level }) {
        const here = level !== undefined && courseId === `challenge:${level}`, other = JSON.stringify(p.hw) !== JSON.stringify(rhw());
        const zero = [plot.a0, plot.h0];
        plotKeep();
        plotClear(other);       // another robot's Runs have no place beside it
        // an earlier program's prints go: this run's own are ticked as they come (review simstate16_r2 S2)
        for (const [label, c] of plot.chans) { if (!c.read) { plot.chans.delete(label); } }
        plot.paused = false;
        plot.key = '';
        plot.from = { run, title, hw: p.hw, cut: p.cut === true };
        plotZero(p.frames[0]);
        if (!plotOpen()) { setPane('plot'); }
        let k = 0;
        const said = (n) => { for (; k < p.prints.length && p.prints[k][0] <= n; k++) { plotOut(p.prints[k][1]); } };
        p.frames.forEach((f, n) => { said(n); plotSnap(here ? f : { ...f, pose: undefined }); });
        said(Infinity);
        // no ticked trace has a sample: the two wheels' speeds, which every robot that drives has
        if (!plotTicked().some((c) => c.n > 0)) {
            for (const c of plot.chans.values()) { c.style = undefined; }
            for (const c of plot.chans.values()) { if (/^(left|right)\.speed\(\)$/.test(c.label)) { plotTick(c, true, true); } }
        }
        [plot.a0, plot.h0] = zero;
        plot.end = plot.x; plot.cut = plot.x;
        plotPauseUi(); plotList(); plotShow();
        say(`Run ${run} is in Plot: ${plotNum(plot.x)} ${plotNum(plot.x) === '1' ? 'second' : 'seconds'}.`);
    }
    /** the pane opened, or the robot changed with it open */
    function plotOpened() {
        if (snap && !plot.from) { const key = plotKey(snap); if (key !== plot.key) { plotBuild(snap, key); } }
        plotBreak();
        plotList();
        plotShow();
    }
    /** a new robot (Apply, the host's): its channels are built again, and no earlier Run was this robot's */
    function plotHw() { if (plot.from) { plotClear(true); } plot.key = ''; plot.past = []; plot.end = undefined; plot.cut = undefined; plot.run = 0; plot.track = []; plotPauseUi(); if (plot.on) { plotOpened(); } }
    /** a tick on or off: a free style on, at most PLOT_TRACES; false when refused */
    function plotTick(c, on, quiet) {
        if (!on) { c.style = undefined; return true; }
        const used = new Set(plotTicked().map((k) => k.style));
        const free = PLOT_STYLES.findIndex((_, i) => !used.has(i));
        if (free < 0) { if (!quiet) { say(`${PLOT_TRACES} traces at most: untick one first.`); } return false; }
        c.style = free;
        return true;
    }
    /** the channel lists, in two groups: built again only when a channel comes or goes */
    function plotList() {
        const box = $('#plChans');
        if (!box) { return; }
        // a Run and a new name build the list again: the keyboard stays on its box
        const had = [...plot.chans.values()].find((c) => c.box && c.box === document.activeElement);
        const row = (c) => {
            const b = el('input', { type: 'checkbox', onchange: (e) => {
                const on = e.target.checked, ok = plotTick(c, on);
                e.target.checked = on && ok;
                if (ok && c.own) { if (on) { numsOff.delete(c.label); } else { numsOff.add(c.label); } }
                if (ok) { say(on ? `${plotName(c)}: ${PLOT_STYLES[c.style].words}.` : `${plotName(c)} off the plot.`); }
                plotShow();
            } });
            b.checked = c.style !== undefined;
            c.box = b;
            // #426 F5: words first, the code after them (the limits paragraph and Copy setup code speak it)
            return c.words ? el('label', { class: 'inline' }, b, `${c.words}${c.unit ? ` (${c.unit})` : ''} `, el('code', {}, c.label))
                : el('label', { class: 'inline' }, b, c.label, c.unit ? ` (${c.unit})` : '');
        };
        const all = [...plot.chans.values()], live = all.filter((c) => c.read && !c.own), mine = all.filter((c) => c.own), said = all.filter((c) => !c.read);
        box.replaceChildren(
            el('fieldset', { class: 'plGroup' }, el('legend', {}, 'The robot, as the setup code reads it'), ...(live.length ? live.map(row) : ['No frame from the simulator yet.'])),
            ...(mine.length ? [el('fieldset', { class: 'plGroup' }, el('legend', {}, 'My program\'s numbers'), ...mine.map(row))] : []),
            el('fieldset', { class: 'plGroup' }, el('legend', {}, 'Printed name=value lines'), ...(said.length ? said.map(row) : ['None yet: print("error=%d" % e) makes a channel called error.'])));
        if (had) { had.box.focus(); }
        plotAxes();
    }
    /** the x axis's choices: a printed channel can be one (a log's t, or speed against distance) */
    function plotAxes() {
        const s = $('#plAxis');
        const names = [...plot.chans.values()].filter((c) => !c.read).map((c) => c.label);
        const want = [['@auto', 'Automatic'], ['@time', 'Time (s)'], ['@line', 'Printed line number'], ...names.map((n) => [n, `Printed ${n}`])];
        if (s.options.length !== want.length || want.some(([v], i) => s.options[i].value !== v)) {
            s.replaceChildren(...want.map(([v, t]) => el('option', { value: v }, t)));
        }
        if (!want.some(([v]) => v === plot.axis)) { plot.axis = '@auto'; }
        s.value = plot.axis;
    }
    /** the rows of `cols`, one for each frame and each printed line, oldest first: { t, ln, cut, v, x }; v[i] is undefined
     *  where col i has no sample here, NaN where its sample is no number (None); cut: nothing joins this row to the one before */
    function plotRows(cols) {
        const at = cols.map(() => 0), rows = [];
        let cut = false;
        for (;;) {
            let t = Infinity, ln = Infinity;
            cols.forEach((c, i) => {
                while (at[i] < c.n && c.ln[(c.head + at[i]) % PLOT_MAX] < 0) { at[i]++; cut = true; }
                if (at[i] >= c.n) { return; }
                const k = (c.head + at[i]) % PLOT_MAX;
                if (c.x[k] < t || (c.x[k] === t && c.ln[k] < ln)) { t = c.x[k]; ln = c.ln[k]; }
            });
            if (t === Infinity) { return rows; }
            const v = cols.map((c, i) => {
                if (at[i] >= c.n) { return undefined; }
                const k = (c.head + at[i]) % PLOT_MAX;
                if (c.x[k] !== t || c.ln[k] !== ln) { return undefined; }
                at[i]++;
                return c.y[k];
            });
            rows.push({ t, ln, cut, v, x: t });
            cut = false;
        }
    }
    /** what the plot shows now. Automatic is time, except for printed lines that came in one burst (a log printed after its
     *  run has no time of its own): those go against their `t` if they print one, else against their line number */
    function plotView() {
        const cols = plotTicked();
        const rows = plotRows(cols);
        // the Runs before, by what is ticked now: against time or the printed line (a printed value's axis has no place for them)
        const past = (by, list) => (!plot.pastOn ? [] : plot.past.map((r) => ({ n: r.n, dur: r.dur, by, cols: list.map((c) => r.chans.get(c.label)) })).filter((r) => r.cols.some(Boolean)));
        let axis = plot.axis;
        if (axis === '@auto') {
            const burst = rows.length > 1 && rows[rows.length - 1].t - rows[0].t < rows.length * 0.001;
            axis = cols.length && cols.every((c) => !c.read) && burst ? (plot.chans.has('t') ? 't' : '@line') : '@time';
        }
        if (axis === '@time') { return { name: 'Time (s)', at: (x) => `${plotNum(x)} s`, cols, rows, left: [], time: true, past: past('x', cols) }; }
        // against a printed value only a printed line has an x
        const drawn = cols.filter((c) => !c.read), left = cols.filter((c) => c.read);
        const by = axis === '@line' ? undefined : plot.chans.get(axis);
        const bi = by ? (drawn.includes(by) ? drawn.indexOf(by) : drawn.length) : -1;
        const kept = [];
        for (const r of plotRows(by && bi === drawn.length ? [...drawn, by] : drawn)) {
            const x = by ? r.v[bi] : r.ln;
            if (Number.isFinite(x)) { r.x = x; r.v = r.v.slice(0, drawn.length); kept.push(r); }
        }
        return { name: by ? `Printed ${axis}` : 'Printed line number', at: (x) => `${by ? axis : 'line'} ${plotNum(x)}`, cols: drawn, rows: kept, left, by, past: by ? [] : past('ln', drawn) };
    }
    /** the step a ruled axis takes: 1, 2 or 5 of a power of ten, about `n` steps across */
    function plotStep(span, n) {
        const raw = span / n, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p;
        return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
    }
    /** the room one value needs either side: 0 where a and b are two values on a ruled axis. Values closer than PLOT_SAME
     *  are one value here (the words and the CSV still give them), so a step is always many times a double's own step */
    function plotFlat(a, b) {
        const m = Math.max(Math.abs(a), Math.abs(b));
        return b - a > m * PLOT_SAME ? 0 : Math.max(1, m / 1000);
    }
    /** a tick's words: the step's own decimals, so 1000.0002 stays apart from 1000.0004; as a power from 1e7, and where
     *  the step is past the 100 decimals toFixed holds */
    function plotWord(v, step) {
        const places = Math.min(100, Math.max(0, -Math.floor(Math.log10(step))));
        return Math.abs(v) >= 1e7 || (v !== 0 && step < 1e-100) ? v.toExponential(Math.min(20, Math.ceil(Math.log10(Math.abs(v) / step)))).replace('+', '') : String(Number(v.toFixed(places)) + 0);
    }
    /** an axis's ticks from lo to hi: { ticks: [value, words][], base }: counted, never stepped by adding, and PLOT_TICKS at
     *  most whatever the numbers are; none where the span is past what a number holds (the words still state the values).
     *  Where any word is too wide (`fits`, measured), the first tick is the base, said once, and the ticks count from it */
    function plotTicks(lo, hi, fits) {
        const step = plotStep(hi - lo, 5), first = Math.ceil(lo / step), ticks = [];
        if (!(step > 0) || !Number.isFinite(step) || !Number.isFinite(first)) { return { ticks }; }
        for (let k = 0; k < PLOT_TICKS; k++) {
            const v = (first + k) * step;
            if (v > hi) { break; }
            ticks.push([v, plotWord(v, step)]);
        }
        if (ticks.every(([, w]) => fits(w))) { return { ticks }; }
        return { base: ticks[0][1], ticks: ticks.map(([v], k) => [v, plotWord(k * step, step)]) };
    }
    function plotMark(g, kind, x, y) {
        const r = 3.5;
        g.setLineDash([]);
        g.beginPath();
        if (kind === 'circle') { g.arc(x, y, r, 0, 2 * Math.PI); } else if (kind === 'square') { g.rect(x - r, y - r, 2 * r, 2 * r); } else if (kind === 'triangle') {
            g.moveTo(x, y - r - 1); g.lineTo(x + r + 1, y + r); g.lineTo(x - r - 1, y + r); g.closePath();
        } else if (kind === 'cross') { g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); } else if (kind === 'diamond') {
            g.moveTo(x, y - r - 1); g.lineTo(x + r + 1, y); g.lineTo(x, y + r + 1); g.lineTo(x - r - 1, y); g.closePath();
        } else { g.moveTo(x - r - 1, y); g.lineTo(x + r + 1, y); g.moveTo(x, y - r - 1); g.lineTo(x, y + r + 1); }
        g.stroke();
    }
    /** each trace's lowest and highest value, and the lot's */
    function plotRanges(view) {
        const each = view.cols.map(() => [Infinity, -Infinity]);
        for (const r of view.rows) { r.v.forEach((v, i) => { if (Number.isFinite(v)) { if (v < each[i][0]) { each[i][0] = v; } if (v > each[i][1]) { each[i][1] = v; } } }); }
        // `all`: with the earlier Runs' in, what the drawing's scale must hold; `each` stays the newest Run's, what the words say
        const all = each.map(([a, b], i) => view.past.reduce(([lo, hi], r) => (r.cols[i] ? [Math.min(lo, r.cols[i].lo), Math.max(hi, r.cols[i].hi)] : [lo, hi]), [a, b]));
        return { each, all, lo: Math.min(...all.map((e) => e[0])), hi: Math.max(...all.map((e) => e[1])) };
    }
    /** a value's words beside the y axis, in `fits`: as the list gives it, else as a power with fewer figures */
    function plotFit(v, fits) {
        const all = [plotNum(v), ...[2, 1, 0].map((d) => v.toExponential(d).replace('+', ''))];
        return all.find(fits) || all[all.length - 1];
    }
    /** a strip's two numbers, lowest and highest (r1 S1): to the span's own decimals and one more, as plotWord rules a tick,
     *  so two different values never read the same; where either is too wide for `fits`, the lowest as plotFit gives it and
     *  the highest as the span over it (`+0.0003`), so the two still differ; [lo words, hi words] */
    function plotPair(lo, hi, fits) {
        const step = 10 ** Math.floor(Math.log10(hi - lo)) / 10;
        // a span past what a number holds (1e308 to -1e308): each end as plotFit gives it
        if (!(step > 0) || !Number.isFinite(step)) { return [plotFit(lo, fits), plotFit(hi, fits)]; }
        // plotWord's power, its figures never fewer than none: an end may be smaller than the step (1e7 under a 1e9 step)
        const word = (v) => (Math.abs(v) >= 1e7 || (step < 1e-100 && v !== 0) ? v.toExponential(Math.max(0, Math.min(20, Math.ceil(Math.log10(Math.abs(v) / step))))).replace('+', '') : plotWord(v, step));
        const a = word(lo), b = word(hi);
        if (a !== b && fits(a) && fits(b)) { return [a, b]; }
        return [plotFit(lo, fits), `+${plotFit(Number(word(hi - lo)), fits)}`];
    }
    /** the height `n` strips need: at least PLOT_STRIP px each, PLOT_GAP apart, in a plot whose rim is T over and B under
     *  (the drawing's own px: the canvas's border, `edge`, is added, for its box holds the border); PLOT_H or taller */
    const plotStripsH = (n, T, B, edge) => Math.max(PLOT_H, T + B + n * PLOT_STRIP + (n - 1) * PLOT_GAP + edge);
    function plotDraw(view, rng) {
        const cv = $('#plCanvas');
        const L = 52, R = 10, T = 10, B = 34;
        // on their own scales, a strip each (#402 rec 7): the canvas grows past PLOT_H when they need it
        const n = view.cols.length, own = plot.own && n > 0 && view.rows.length > 0;
        const want = own ? plotStripsH(n, T, B, (cv.offsetHeight - cv.clientHeight) || 0) : PLOT_H, tall = `${want}px`;
        if (cv.style.height !== tall) { cv.style.height = tall; }
        const dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 430, H = cv.clientHeight || want;
        if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
        const g = cv.getContext('2d'), css = getComputedStyle(document.body);
        const ink = css.getPropertyValue('--text').trim() || '#808080', rule = css.getPropertyValue('--border-strong').trim() || '#808080';
        // the grid is lighter than the axes, so a thin trace is the strongest thing on the plot (#402 rec 7)
        const grid = css.getPropertyValue('--plot-grid').trim() || '#80808040';
        const words = css.getPropertyValue('--ink').trim() || ink;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, W, H);
        g.font = '11px sans-serif';
        g.lineWidth = 1;
        g.fillStyle = ink; g.strokeStyle = rule;
        // the strips laid out in the height the canvas has (its border off): each [top, height]
        const pw = W - L - R, ph = H - T - B, sh = own ? (ph - (n - 1) * PLOT_GAP) / n : ph;
        plot.geo = undefined;
        if (!view.rows.length) { g.textAlign = 'center'; g.fillText(!view.cols.length ? 'Tick a channel to plot it' : plot.missed ? 'The last Run went with this pane shut' : 'Waiting for samples', L + pw / 2, T + ph / 2); return; }
        let x0 = Infinity, x1 = -Infinity;
        for (const r of view.rows) { if (r.x < x0) { x0 = r.x; } if (r.x > x1) { x1 = r.x; } }
        for (const r of view.past) { for (const c of r.cols) { if (c && c.x.length) { const p = plotPast(c, r.by); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[p.length - 1]); } } }
        x1 += plotFlat(x0, x1);
        const pad = (a, b) => { const w = plotFlat(a, b); return w ? [a - w, b + w] : [a - (b - a) * 0.05, b + (b - a) * 0.05]; };
        const [y0, y1] = Number.isFinite(rng.lo) ? pad(rng.lo, rng.hi) : [0, 1];
        const px = (x) => L + (x - x0) / (x1 - x0) * pw;
        // where trace i is drawn: [top, height], its strip's on their own scales, else the whole plot's
        const band = (i) => (own ? [T + i * (sh + PLOT_GAP), sh] : [T, ph]);
        const yFor = (i) => {
            const [a, b] = own ? (Number.isFinite(rng.all[i][0]) ? pad(rng.all[i][0], rng.all[i][1]) : [0, 1]) : [y0, y1], [top, h] = band(i);
            return (y) => top + h - (y - a) / (b - a) * h;
        };
        // a grid line across the plot at y, lighter than the axes and under every trace
        const ruleAt = (Y) => { g.strokeStyle = grid; g.beginPath(); g.moveTo(L, Y); g.lineTo(L + pw, Y); g.stroke(); g.strokeStyle = rule; };
        // the axes: the time axis under the plot, and a y axis beside each strip (one strip on a shared scale); no frame
        // over or right of the plot, for it would only rule what the grid and the axes already rule
        g.setLineDash([]);
        g.beginPath();
        for (let i = 0; i < (own ? n : 1); i++) { const [top, h] = band(i); g.moveTo(L, top); g.lineTo(L, top + h); }
        g.moveTo(L, T + ph); g.lineTo(L + pw, T + ph);
        g.stroke();
        g.textAlign = 'center';
        // ticks are at least pw / 5 apart, and the y axis's end at L - 4: each word measured against its room
        const wide = (w) => g.measureText(w).width, fitsY = (w) => wide(w) <= L - 4;
        const xs = plotTicks(x0, x1, (w) => wide(w) <= pw / 5 - 4);
        for (const [x, tick] of xs.ticks) { g.fillText(tick, Math.min(px(x), W - wide(tick) / 2), T + ph + 13); g.beginPath(); g.moveTo(px(x), T + ph); g.lineTo(px(x), T + ph + 3); g.stroke(); }
        g.fillText(view.name, L + pw / 2, H - 6);
        g.textAlign = 'right';
        if (xs.base) { g.fillText(`x: ${xs.base} + tick`, L + pw, H - 6); }
        if (own) {
            // each strip states its own two numbers, its lowest and highest, at their heights, each on a grid line (one
            // number where the trace is one value); a strip with no number in it says so
            view.cols.forEach((c, i) => {
                const [lo, hi] = rng.all[i], yp = yFor(i), [top, h] = band(i);
                if (!Number.isFinite(lo)) { g.fillText('no reading', L + pw / 2 + wide('no reading') / 2, top + h / 2 + 4); return; }
                const said = plotFlat(lo, hi) ? [[lo, plotFit(lo, fitsY)]] : plotPair(lo, hi, fitsY).map((w, k) => [k ? hi : lo, w]);
                for (const [v, w] of said) { ruleAt(yp(v)); g.fillText(w, L - 4, yp(v) + 4); }
            });
        } else {
            const yp = yFor(0);
            const ys = plotTicks(y0, y1, fitsY);
            for (const [y, tick] of ys.ticks) { g.fillText(tick, L - 4, yp(y) + 4); ruleAt(yp(y)); }
            if (ys.base) { g.textAlign = 'left'; g.fillText(`y: ${ys.base} + tick`, L, T - 1); g.textAlign = 'right'; }
        }
        // the program's start and end, on the time axis (#436 finding 4): a thin line each, its word at the foot
        if (view.time && plot.run) {
            g.textAlign = 'left'; g.fillStyle = ink;
            for (const [x, w] of [[0, 'start'], ...(plot.end === undefined ? [] : [[plot.end, 'end']])]) {
                if (x < x0 || x > x1) { continue; }
                const X = px(x), room = X + wide(w) + 4 > L + pw;
                g.strokeStyle = ink; g.setLineDash([1, 3]);
                g.beginPath(); g.moveTo(X, T); g.lineTo(X, T + ph); g.stroke();
                g.setLineDash([]);
                g.textAlign = room ? 'right' : 'left';
                g.fillText(w, X + (room ? -3 : 3), T + ph - 3);
            }
        }
        // the Runs before, under the newest: each trace thin and faint in its own line, "run 2" where it ends (drawn below)
        const tails = [];
        for (const r of view.past) {
            r.cols.forEach((c, i) => {
                if (!c) { return; }
                const st = PLOT_STYLES[view.cols[i].style], yp = yFor(i), at = plotPast(c, r.by);
                g.setLineDash(st.dash); g.strokeStyle = `${st.ink}80`; g.lineWidth = 1;
                g.beginPath();
                let pen = false, lastX, tail;
                for (let k = 0; k < at.length; k++) {
                    if (c.ln[k] < 0 || !Number.isFinite(c.y[k])) { pen = false; continue; }
                    const X = px(at[k]), Y = yp(c.y[k]);
                    if (pen && Math.abs(X - lastX) < 0.5 && k < at.length - 1) { continue; }     // a sample a half pixel
                    if (pen) { g.lineTo(X, Y); } else { g.moveTo(X, Y); pen = true; }
                    lastX = X; tail = [X, Y];
                }
                g.stroke();
                if (tail) { tails.push({ words: `run ${r.n}`, x: tail[0], y: tail[1] }); }
            });
        }
        g.setLineDash([]);
        const ends = [];
        view.cols.forEach((c, i) => {
            const st = PLOT_STYLES[c.style], yp = yFor(i);
            g.strokeStyle = st.ink; g.fillStyle = st.ink; g.lineWidth = 1.5;
            g.setLineDash(st.dash);
            g.beginPath();
            // at most two points to a pixel column, its lowest and highest: a spike stays, however many samples there are
            let col, lo, hi, pen = false, end;
            const flush = () => {
                if (col === undefined) { return; }
                if (pen) { g.lineTo(col, lo); } else { g.moveTo(col, lo); pen = true; }
                if (hi !== lo) { g.lineTo(col, hi); }
                col = undefined;
            };
            for (const r of view.rows) {
                const v = r.v[i];
                if (r.cut) { flush(); pen = false; }
                if (v === undefined) { continue; }
                if (!Number.isFinite(v)) { flush(); pen = false; continue; }    // None: a gap in the line
                const X = Math.round(px(r.x)), Y = yp(v);
                if (X !== col) { flush(); col = X; lo = Y; hi = Y; } else { if (Y < lo) { lo = Y; } if (Y > hi) { hi = Y; } }
                end = [px(r.x), Y];
            }
            flush();
            g.stroke();
            // a marker every so often, from the trace's own samples, staggered so that two lying together both show
            let next = L + i * 9;
            for (const r of view.rows) {
                const v = r.v[i];
                if (!Number.isFinite(v)) { continue; }
                const X = px(r.x);
                if (X >= next) { plotMark(g, st.mark, X, yp(v)); next = X + 54; }
            }
            if (end) { plotMark(g, st.mark, end[0], end[1]); ends.push({ label: c.label, y: end[1], ink: st.ink, mark: st.mark, band: band(i) }); }
        });
        // the cursors: a line each, named, A solid and B dashed
        plot.geo = { L, pw, x0, x1 };
        g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 1; g.textAlign = 'center';
        plot.cur.forEach((c, i) => {
            if (!c) { return; }
            const X = px(view.rows[plotFind(view.rows, c)].x);
            g.setLineDash(i ? [5, 3] : []);
            g.beginPath(); g.moveTo(X, T); g.lineTo(X, T + ph); g.stroke();
            g.fillText('AB'[i], X, T + 9);
        });
        // the direct labels: at each trace's end, moved apart so that none lies on another, from the top and then from the
        // bottom, so that none runs past the plot
        g.textAlign = 'right';
        if (own) {
            // a label each strip, inside its own strip
            for (const e of ends) { const [top, h] = e.band; e.at = Math.max(top + 10, Math.min(e.y - 5, top + h - 2)); }
        } else {
            ends.sort((a, b) => a.y - b.y);
            let low = T + 10, high = T + ph - 2;
            for (const e of ends) { e.at = Math.max(low, Math.min(e.y - 5, high)); low = e.at + 12; }
            for (const e of ends.slice().reverse()) { e.at = Math.min(e.at, high); high = e.at - 12; }
        }
        // each beside its trace's marker, for the ink alone is under 4.5:1 (1.4.3): the words in --ink, on a halo of the
        // plot's own ground, so that a label stays readable where a trace runs under it
        const ground = css.getPropertyValue('--surface').trim() || '#ffffff';
        for (const e of ends) {
            g.lineWidth = 1.5; g.strokeStyle = e.ink;
            plotMark(g, e.mark, L + pw - 8, e.at - 4);
            g.lineWidth = 3; g.strokeStyle = ground;
            g.strokeText(e.label, L + pw - 16, e.at);
            g.fillStyle = words; g.fillText(e.label, L + pw - 16, e.at);
        }
        // the earlier Runs' numbers at their ends, each clear of the ones before it and of the direct labels
        const taken = ends.map((e) => ({ x0: L + pw - 20 - wide(e.label), x1: L + pw, y: e.at }));
        for (const q of tails) {
            const w = wide(q.words), X = Math.max(L + w + 2, Math.min(q.x, L + pw));
            let y = Math.max(T + 10, Math.min(q.y - 3, T + ph - 14));
            for (let k = 0; k < 12 && taken.some((r) => X > r.x0 && X - w < r.x1 && Math.abs(y - r.y) < 11); k++) { y = y - 11 < T + 10 ? y + 11 * (k + 1) : y - 11; }
            taken.push({ x0: X - w, x1: X, y });
            g.textAlign = 'right'; g.lineWidth = 3; g.strokeStyle = ground;
            g.strokeText(q.words, X, y);
            g.fillStyle = words; g.fillText(q.words, X, y);
        }
    }
    /** an earlier Run's channel on the axis: its seconds, or its printed lines */
    const plotPast = (c, by) => (by === 'ln' ? c.ln : c.x);
    /** the row at or after `at`, the last if there is none: rows run in order of { t, ln }, whatever the x axis */
    function plotFind(rows, at) {
        let lo = 0, hi = rows.length - 1;
        while (lo < hi) {
            const m = (lo + hi) >> 1, r = rows[m];
            if (r.t < at.t || (r.t === at.t && r.ln < at.ln)) { lo = m + 1; } else { hi = m; }
        }
        return lo;
    }
    /** a value of column i with its unit, as a cursor states it */
    function plotValue(c, v) {
        if (v === undefined) { return 'no sample here'; }
        return Number.isFinite(v) ? `${plotNum(v)}${c.unit ? ` ${c.unit}` : ''}` : 'no reading';
    }
    /** a cursor's words: where it is and every trace's value there */
    function plotAt(view, name, r) { return `${name} at ${view.at(r.x)}: ${view.cols.map((c, i) => `${c.label} ${plotValue(c, r.v[i])}`).join(', ')}.`; }
    /** the cursors' lines of text and their sliders, for what is shown */
    function plotCursors(view) {
        const rows = view.rows, on = plot.cur.map((c) => (c && rows.length ? rows[plotFind(rows, c)] : undefined));
        const lines = on.map((r, i) => (r ? plotAt(view, 'AB'[i], r) : '')).filter(Boolean);
        if (on[0] && on[1]) {
            const [a, b] = on;
            const dv = view.cols.map((c, i) => (Number.isFinite(a.v[i]) && Number.isFinite(b.v[i]) ? `${c.label} ${plotNum(b.v[i] - a.v[i])}${c.unit ? ` ${c.unit}` : ''}` : `${c.label} no difference`));
            lines.push(`B less A: ${view.at(b.x - a.x)}, ${dv.join(', ')}.`);
        }
        setText($('#plRead'), lines.join('\n'));
        setText($('#plFloor'), [0, 1].map((i) => (on[i] ? floorWords(i) : '')).filter(Boolean).join('\n'));
        ['#plA', '#plB'].forEach((id, i) => {
            const s = $(id);
            plotOff(s, !rows.length);
            s.max = String(Math.max(0, rows.length - 1));
            if (on[i]) { s.value = String(plotFind(rows, plot.cur[i])); s.setAttribute('aria-valuetext', plotAt(view, 'AB'[i], on[i])); } else { s.value = '0'; s.setAttribute('aria-valuetext', 'not placed'); }
        });
    }
    /** cursor i on row k of what is shown: drawn, stated and said */
    function plotPlace(i, k) {
        const view = plot.view, r = view && view.rows[k];
        if (!r) { say('There is nothing to read yet.'); return; }
        plot.cur[i] = { t: r.t, ln: r.ln };
        plotShow();
        draw();
        const f = i ? undefined : trackAt(r.t);
        if (!i) { lineAt(f && f[4]); }
        say(plotAt(view, 'AB'[i], r));
    }
    /* ---- the plot and the floor linked (#420 finding 3, #436 finding 4; lane sim15-1222p) ------------------------------------
     * A cursor draws where the robot was at its time as a dashed ghost on the floor (2D view), lettered A or B, with words under
     * the cursors, and cursor A marks the program's last robot call then in the editor (simPanel.ts `run-line-at`); a click on
     * the trail puts A at that time. The place is said of the floor and never plotted, tabled or copied as a channel. A pen that
     * was up draws no trail to click, and the ghost still stands where the robot was: it is the robot that is shown, not its pen. */
    /** no frame this near a time, s: the plot was not taking then, or the floor is another one since */
    const TRACK_NEAR_S = 0.5;
    /** the frame at or after plot time t (the last one past it): plot.track's entry, undefined with none within TRACK_NEAR_S */
    function trackAt(t) {
        const k = plot.track;
        if (!k.length) { return undefined; }
        let lo = 0, hi = k.length - 1;
        while (lo < hi) { const m = (lo + hi) >> 1; if (k[m][0] < t) { lo = m + 1; } else { hi = m; } }
        return Math.abs(k[lo][0] - t) <= TRACK_NEAR_S ? k[lo] : undefined;
    }
    /** the floor changed (another course laid): where the robot was on the last one is not drawn, said or marked on this one */
    let floorWas;
    function plotFloorGone() {
        if (!plot.track.length) { return; }
        plot.track = []; plot.cur = [undefined, undefined];
        lineAt(undefined);
        plotShow();
    }
    /** cursor i's place on the floor, in words; '' when it is off */
    function floorWords(i) {
        const c = plot.cur[i], f = c && trackAt(c.t);
        if (!f) { return ''; }
        return `On the floor, ${'AB'[i]}: ${EVNCard.poseText({ x: f[1], y: f[2], heading: f[3] })}${f[4] === undefined ? '' : `; the last robot call was line ${f[4] + 1}`}.`;
    }
    /** cursor A's line, marked in the editor by the extension; undefined: no mark. Posted on a change only */
    let lineShown;
    function lineAt(ln) { if (ln === lineShown) { return; } lineShown = ln; vscode.postMessage({ type: 'run-line-at', ...(ln === undefined ? {} : { ln }) }); }
    function ghostsDraw() {
        if (!plot.on || builder() || !geom) { return; }
        plot.cur.forEach((c, i) => {
            const f = c && trackAt(c.t);
            if (!f) { return; }
            const { front, rear, half } = robotShape(), px = (n) => n / view.k / dpr;
            ctx.save();
            ctx.translate(f[1], f[2]);
            ctx.rotate(f[3] * Math.PI / 180);
            ctx.strokeStyle = 'rgba(17,21,24,0.75)';
            ctx.lineWidth = Math.max(1.5, px(1.5));
            ctx.setLineDash(i ? [px(2), px(3)] : [px(7), px(4)]);
            ctx.beginPath();
            ctx.rect(rear, -half, front - rear, 2 * half);
            ctx.moveTo(0, 0); ctx.lineTo(front, 0);
            ctx.stroke();
            ctx.restore();
            worldText('AB'[i], f[1], f[2]);
        });
    }
    /** a click on the floor within `near` CSS px of this Run's trail: cursor A goes to the time the robot was there. The trail's
     *  samples and the plot run on one world clock */
    function trailClick(x, y, near) {
        if (plot.t0 === undefined || TT.t0 === undefined || !plot.view || !plot.view.rows.length) { return; }
        let best, gap = (near + 4) / view.k;
        for (const s of trail) { const d = Math.hypot(s[0] - x, s[1] - y); if (s[8] === TT.run && d <= gap) { gap = d; best = s; } }
        if (!best) { return; }
        // only where the plot was taking: a drive from the terminal after the program's end draws on in the same trail
        const t = best[7] + TT.t0 - plot.t0;
        if (!trackAt(t) || t > plot.track[plot.track.length - 1][0] + 0.05) { say('The plot has no samples from there.'); return; }
        plotPlace(0, plotFind(plot.view.rows, { t, ln: 0 }));
    }
    /** the row nearest x on the axis shown */
    function plotNear(x) {
        let best = -1, gap = Infinity;
        plot.view.rows.forEach((r, k) => { const d = Math.abs(r.x - x); if (d < gap) { gap = d; best = k; } });
        return best;
    }
    function plotGo(i) {
        const t = $(i ? '#plBt' : '#plAt').value.trim(), x = t === '' ? NaN : Number(t);
        if (!Number.isFinite(x)) { say('Type a number on the x axis.'); return; }
        plotPlace(i, plotNear(x));
    }
    /** a click on the plot puts A there, with Shift B */
    function plotClick(e) {
        const q = plot.geo;
        if (!q || !plot.view.rows.length) { return; }
        plotPlace(e.shiftKey ? 1 : 0, plotNear(q.x0 + (e.offsetX - q.L) / q.pw * (q.x1 - q.x0)));
    }
    function plotCursorsOff() { plot.cur = [undefined, undefined]; lineAt(undefined); plotShow(); draw(); say('Cursors off.'); }
    /** the table: what the plot shows, PLOT_PAGE rows at a time; a cell's '-' is no sample in that row, 'none' a reading of no number */
    function plotTable(view) {
        const n = view.rows.length, last = Math.max(0, Math.ceil(n / PLOT_PAGE) - 1) * PLOT_PAGE;
        const from = plot.page === undefined || plot.page >= last ? last : plot.page;
        const shown = view.rows.slice(from, from + PLOT_PAGE), body = $('#plTable').tBodies[0];
        // a page stands while it is the same page, a row that comes is added: a screen reader's place stays under a run's redraws
        const page = [view.name, ...view.cols.map((c) => c.label), from, shown.length ? `${shown[0].t},${shown[0].ln}` : ''].join('|');
        if (page !== plot.tab) {
            plot.tab = page;
            const head = el('tr', {}, el('th', { scope: 'col' }, view.name), ...view.cols.map((c) => el('th', { scope: 'col' }, c.unit ? `${c.label} (${c.unit})` : c.label)));
            $('#plTable').tHead.replaceChildren(head);
            body.replaceChildren();
        }
        for (const r of shown.slice(body.rows.length)) {
            body.append(el('tr', {}, el('th', { scope: 'row' }, plotNum(r.x)), ...r.v.map((v) => el('td', {}, v === undefined ? '-' : Number.isFinite(v) ? plotNum(v) : 'none'))));
        }
        setText($('#plPage'), n ? `Rows ${from + 1} to ${Math.min(n, from + PLOT_PAGE)} of ${n}.` : 'No rows yet.');
        plotOff($('#plPrev'), from === 0);
        plotOff($('#plNext'), from >= last);
        return from;
    }
    /** off, and still where the keyboard is: `disabled` under the focus would drop a keyboard's place in the pane */
    function plotOff(e, off) { e.setAttribute('aria-disabled', String(off)); }
    /** a page back or on; on past the last, the table follows the latest rows again */
    function plotTurn(by) {
        const view = plot.view, last = Math.max(0, Math.ceil(view.rows.length / PLOT_PAGE) - 1) * PLOT_PAGE;
        const from = (plot.page === undefined ? last : Math.min(plot.page, last)) + by * PLOT_PAGE;
        plot.page = from >= last ? undefined : Math.max(0, from);
        plotTable(view);
        say($('#plPage').textContent);
    }
    function plotTableToggle() {
        plot.table = !plot.table;
        const b = $('#plTableBtn');
        b.setAttribute('aria-expanded', String(plot.table));
        b.classList.toggle('on', plot.table);
        $('#plTableBox').hidden = !plot.table;
        plot.tab = undefined;
        if (plot.table) { plotShow(); } else { $('#plTable').tBodies[0].replaceChildren(); }
        say(plot.table ? $('#plPage').textContent : 'Table shut.');
    }
    /** the samples as CSV: the ticked channels, and what they are plotted against, whatever the page; time_s as the data
     *  logger's, the printed line when there is one, values in full, no sample or no number an empty cell; a printed
     *  `time_s`, `line` or `run` is headed as printed, so that no two columns share a name; samples that cross a Run (one came
     *  while paused) carry a `run` column, 1 the oldest, for each Run reads from its own zeros */
    function plotCsv() {
        const view = plotView(), cols = plotTicked();
        if (view.by && !cols.includes(view.by)) { cols.push(view.by); }
        const lines = cols.some((c) => !c.read);
        const runs = plot.held.length ? (r) => [String(1 + plot.held.filter((x) => r.t > x).length)] : () => [];
        const body = plotRows(cols).map((r) => [plotNum(r.t), ...runs(r), ...(lines ? [r.ln > 0 ? String(r.ln) : ''] : []), ...r.v.map((v) => (v === undefined ? '' : plotFull(v)))].join(','));
        const head = (c) => (c.unit ? `${c.label} (${c.unit})` : c.label === 'time_s' || c.label === 'line' || c.label === 'run' ? `printed ${c.label}` : c.label);
        return body.length ? [['time_s', ...(plot.held.length ? ['run'] : []), ...(lines ? ['line'] : []), ...cols.map(head)].join(','), ...body, ''].join('\n') : '';
    }
    /** #426 F4: what Save CSV's file says it was (the extension writes it as the data logger's `# key: value` lines and names
     *  the file by it, src/sim/plotFile.ts): when the first sample here was taken, the course as its list names it, the
     *  robot's name, the field's seed when it has one, and how many Runs the samples cross. Copy CSV stays the bare table:
     *  a paste into a spreadsheet's cells */
    function plotMeta() {
        const sel = $('#course'), o = sel && sel.selectedOptions && sel.selectedOptions[0], r = rhw() || {};
        if (plot.from) { return { ...(plot.wall0 !== undefined ? { started: plot.wall0 } : {}), course: plot.from.title, robot: (plot.from.hw && plot.from.hw.name) || '', scored: plot.from.run }; }
        // a studio's typed name can be a child's: no file says it (src/sim/engine/studio.ts STUDIO_NAME)
        const studio = (mapOf(courseId) || {}).studio;
        const seed = snap && snap.field && typeof snap.field.seed === 'number' ? snap.field.seed : undefined;
        return { ...(plot.wall0 !== undefined ? { started: plot.wall0 } : {}), course: o ? o.textContent : String(courseId || ''), ...(studio ? { course: STU.name } : {}), robot: typeof r.name === 'string' ? r.name : '', ...(seed !== undefined ? { seed } : {}), ...plotChanged(), runs: plot.held.length + 1 };
    }
    /** #422 item 6: the numbers changed while one of the Runs held here ran */
    function plotChanged() {
        const of = new Set();
        for (let n = plot.run || RUNS.n; n <= RUNS.n; n++) { for (const k of RUNS.changed.get(n) || []) { of.add(k); } }
        return of.size ? { changed: [...of].join(', ') } : {};
    }
    function plotExport(type, words) {
        const text = plotCsv();
        if (!text) { say('Nothing to export: tick a channel, and take some samples.'); return; }
        vscode.postMessage({ type, text, what: 'the plot as CSV', ...(type === 'plot-save' ? { meta: plotMeta() } : {}) });
        say(plot.held.length ? `${words} These samples cross a Run: the run column marks whose each row is, each Run from its own zeros.` : words);
    }
    /** the plot's drawing and its words: the words say all that the picture does */
    function plotShow() {
        if (!plot.on) { return; }
        const view = plotView(), rng = plotRanges(view);
        plot.view = view;
        plotDraw(view, rng);
        plotCursors(view);
        if (plot.table) { plotTable(view); }
        // its items stay, and only the words that changed are written: a screen reader's place stays under a run's redraws
        const key = $('#plKey');
        while (key.children.length > view.cols.length) { key.lastChild.remove(); }
        view.cols.forEach((c, i) => {
            const [lo, hi] = rng.each[i], u = c.unit ? ` ${c.unit}` : '';
            let now = '';
            for (let k = view.rows.length - 1; k >= 0 && !now; k--) { const v = view.rows[k].v[i]; if (Number.isFinite(v)) { now = plotNum(v); } }
            setText(key.children[i] || key.appendChild(el('li')), `${plotName(c)}: ${PLOT_STYLES[c.style].words}${Number.isFinite(lo) ? `, from ${plotNum(lo)} to ${plotNum(hi)}${u}, now ${now}${u}` : ', no samples'}`);
        });
        const chans = [...plot.chans.values()], samples = chans.reduce((a, c) => a + c.n, 0), bytes = chans.reduce((a, c) => a + c.x.byteLength + c.y.byteLength + c.ln.byteLength, 0);
        const parts = [plot.scored === 'check' ? 'A check is running: it runs apart from this panel, and nothing is taken until it ends.' : plot.scored ? 'A scored run is on: it runs apart from this panel, and nothing is taken until it ends.' : plot.paused ? 'Paused: nothing is taken, the run goes on.' : plot.from ? '' : plot.end !== undefined ? `The program ended at ${plotNum(plot.end)} s, and the plot stopped with it. Resume takes samples again.` : 'Taking samples.',
            ...(plot.missed ? [`The last Run went with this pane shut, and nothing is kept while it is shut: ${view.rows.length ? 'these samples start from when it opened' : 'press Run with it open'}.`] : []),
            ...(plot.held.length ? ['Some or all of these samples are from before the last Run, which came while paused.'] : []),
            ...(plot.late && !plot.paused ? ['The last Run\'s start is missing: it came while paused, and nothing was taken until the resume.'] : []),
            `${view.rows.length} ${view.rows.length === 1 ? 'row' : 'rows'} against ${view.name.toLowerCase()}.`,
            ...(view.left.length ? [`Not on this axis, having no printed line: ${view.left.map((c) => c.label).join(', ')}.`] : []),
            ...(plot.dropped ? [`Each channel keeps its last ${PLOT_MAX} samples: ${plot.dropped} older ones have gone.`] : []),
            ...(plot.refused ? [`${PLOT_PRINTED} printed names at most: ${plot.refused} values under other names were left out.`] : []),
            `Kept: ${samples} samples of ${chans.length} channels in ${Math.round(bytes / 1024)} kB.`];
        $('#plFrom').hidden = !plot.from;
        setText($('#plFrom'), plot.from ? `Run ${plot.from.run} of ${plot.from.title || 'the challenge'}, as it was scored.${plot.from.cut ? ' It printed too much to keep: the last lines are not here.' : ''} Press Run or Clear for the robot here.` : '');
        setText($('#plInfo'), parts.filter(Boolean).join(' '));
        // the earlier Runs in words: whose each is, how long it ran, and each trace's lowest and highest
        const old = view.past.map((r) => `${runName(r.n)}, ${plotNum(r.dur)} s: ${r.cols.map((c, i) => (c ? `${view.cols[i].label} ${c.lo === c.hi ? 'at' : `from ${plotNum(c.lo)} to`} ${plotNum(c.hi)}${view.cols[i].unit ? ` ${view.cols[i].unit}` : ''}` : '')).filter(Boolean).join(', ')}`);
        setText($('#plRuns'), old.length ? `Now: ${plot.from ? `scored run ${plot.from.run}` : plot.run ? runName(plot.run) : 'no Run'}. Before it, faint: ${old.join('; ')}.` : '');
        $('#plCanvas').setAttribute('aria-label', view.cols.length ? `Plot against ${view.name.toLowerCase()} of ${view.cols.map((c) => c.label).join(', ')}${plot.own ? ', each in its own strip on its own scale, one axis under them all' : ''}: the list below it gives each trace in words.` : 'Plot: no channel ticked.');
    }
    /** Pause, or Resume while nothing is taken: paused by the button, or stopped with the program (not pressed then) */
    function plotPauseUi() {
        const b = $('#plPause');
        if (!b) { return; }
        b.textContent = plot.paused || plot.end !== undefined ? 'Resume' : 'Pause';
        b.setAttribute('aria-pressed', String(plot.paused));
    }
    function plotPause() {
        if (plot.from) { plotClear(); say('Plot running: the scored run is gone from it.'); return; }
        if (plot.end !== undefined && !plot.paused) {
            plot.end = undefined;
            plotBreak(); plotPauseUi();
            say('Plot running on: the robot as it stands, after the program.');
            plotShow();
            return;
        }
        plot.paused = !plot.paused;
        plotPauseUi();
        if (!plot.paused) { plotBreak(); }
        say(plot.paused ? 'Plot paused: nothing is taken until you resume, and the run goes on.' : 'Plot running.');
        plotShow();
    }
    /* ---- Listen: a trace as a tone (PLOT sonification; needsaudit/PLATFORM_LEFT.md §6, G8.1.7's Deepen: "the outer wheel's
     * speed as a pitch that stops rising at the motor limit"; lane platleft-1211c; rewritten from this model at review r2, and
     * again after r3's cut, folding r3).
     * The first ticked trace (the channel list's order) plays as a sine, one note a sample: its lowest value 220 Hz and its
     * highest 880 Hz (two octaves, the pitch exponential in the value), a trace the axis rules as one value (plotFlat) 440 Hz,
     * no reading (None) silent. The schedule is a list of pieces, each a note (or silence) with a length on the trace's own
     * clock, which the speed-up divides, and a fixed length in real seconds, which it does not:
     *  - a time trace (a robot channel always, whatever the axis: the pane leaves it off a printed axis; a printed one when
     *    the pane draws against time): each sample lasts to the next sample's time; lines printed at one time share the time
     *    to the trace's next sample evenly (or 1/30 s, a frame, when a break or the end comes next); the sample before a break
     *    or the end is held 0.1 s (fixed);
     *  - against a printed line or value (a log printed at once): each sample a quarter second, in row order;
     *  - a break (ln -1: a pause, the pane shut, a Run challenge): a quarter second of silence (fixed), its own length cut out;
     *  - a run of None is one silence, on the trace's clock like a note, but at least 0.05 s (less only when there are so many
     *    that their minimums would take over half the trace's time), so a speed-up never makes it a click.
     * The trace's clock is sped up by the least that makes the whole fit 20 s, the silences' minimums counted; with so many
     * breaks that their fixed parts (the quarter seconds and the 0.1 s holds) pass 10 s, the trace still gets 10 s, and
     * the whole plays longer than 20 s. The words say the time, the speed and any silence's minimum. Each change of
     * loudness is a 3 ms ramp
     * (setTargetAtTime), never a step that clicks. Nothing goes to the worker: a program never hears it. Press again, Clear,
     * shutting the pane, or a Run that starts the plot again (plotClear) stops it. ---- */
    const PLOT_TONE_LO = 220;           // Hz: the lowest value's note (A3)
    const PLOT_TONE_SPAN = 4;           // the highest value's note is this many times the lowest: two octaves (A5, 880 Hz)
    const PLOT_TONE_MAX_S = 20;         // s: a trace longer than this is sped up to fit it (more with > 10 s of breaks and holds)
    const PLOT_TONE_GAIN = 0.2;         // the tone's loudness (0..1): a sine, quiet beside a screen reader
    const PLOT_TONE_STEP_S = 0.25;      // s a sample against a printed line or value (no time of its own)
    const PLOT_TONE_GAP_S = 0.25;       // s of silence for a break (fixed: not sped up)
    const PLOT_TONE_HOLD_S = 0.1;       // s the sample before a break or the end is held (fixed)
    const PLOT_TONE_MIN_SIL_S = 0.05;   // s: the shortest a run of None plays (less when the minimums would take over half the trace's time)
    const PLOT_TONE_FRAME_S = 1 / 30;   // s: a frame's interval, for lines printed at one time with a break or the end next
    const PLOT_TONE_RAMP_S = 0.003;     // s: the loudness's time constant at each change
    let plotSound;                      // while it plays: { ctx, osc }
    /** the notes of trace c, `timed` on its own clock: { notes: [[s from the start, Hz (0: silent)]], dur s, speed (1: its
     *  own), lo, hi, one, timed, sil (s: the silences' minimum where it lengthened one, else 0) }; undefined with no reading */
    function plotTones(c, timed) {
        const xs = [], ys = [], br = [];
        for (let k = 0; k < c.n; k++) { const i = (c.head + k) % PLOT_MAX; xs.push(c.x[i]); ys.push(c.y[i]); br.push(c.ln[i] === -1); }
        const fin = ys.filter(Number.isFinite);
        if (!fin.length) { return undefined; }
        const lo = Math.min(...fin), hi = Math.max(...fin), one = plotFlat(lo, hi) !== 0;
        const hz = (v) => (one ? PLOT_TONE_LO * Math.sqrt(PLOT_TONE_SPAN) : PLOT_TONE_LO * Math.pow(PLOT_TONE_SPAN, (v - lo) / (hi - lo)));
        // each sample's time on the trace's clock: its own x; lines printed at one time spread over the time to the trace's
        // next sample (a break's marker, at the next sample's x, is never in a group: r3 B2)
        const T = xs.slice();
        if (timed) {
            for (let k = 0; k < xs.length;) {
                let m = k + 1;
                while (m < xs.length && xs[m] === xs[k] && !br[m] && !br[k]) { m++; }
                const next = m < xs.length && !br[m] ? xs[m] : xs[k] + PLOT_TONE_FRAME_S;
                const at = (m - k) > 1 ? (next - xs[k]) / (m - k) : 0;
                for (let q = k; q < m; q++) { T[q] = xs[k] + (q - k) * at; }
                k = m;
            }
        }
        // the pieces: [Hz (0: silent), length on the trace's clock, fixed s]; a run of silences is one piece (r3 B1)
        const pieces = [];
        for (let k = 0; k < xs.length; k++) {
            let q;
            if (br[k]) { q = [0, 0, PLOT_TONE_GAP_S]; } else {
                const f = Number.isFinite(ys[k]) ? hz(ys[k]) : 0, last = k + 1 >= xs.length || br[k + 1];
                q = !timed ? [f, PLOT_TONE_STEP_S, 0] : last ? [f, 0, PLOT_TONE_HOLD_S] : [f, Math.max(0, T[k + 1] - T[k]), 0];
            }
            const p = pieces[pieces.length - 1];
            if (q[0] === 0 && p && p[0] === 0) { p[1] += q[1]; p[2] += q[2]; } else { pieces.push(q); }
        }
        // a silence with a length plays at least `sil` s; the whole fits `room` s: 20, or the fixed parts and 10 s if they
        // pass 10 s (many breaks, with their holds); `sil` shrinks so the silences' minimums alone take at most half the trace's 10 s or more
        const fixed = pieces.reduce((a, q) => a + q[2], 0), own = pieces.reduce((a, q) => a + q[1], 0);
        const room = Math.max(PLOT_TONE_MAX_S, fixed + PLOT_TONE_MAX_S / 2), gaps = pieces.filter((q) => q[0] === 0 && q[1] > 0).length;
        const sil = gaps ? Math.min(PLOT_TONE_MIN_SIL_S, (room - fixed) / (2 * gaps)) : 0;
        const play = (q, v) => (q[0] === 0 && q[1] > 0 ? Math.max(q[2] + q[1] / v, sil) : q[2] + q[1] / v);
        const total = (v) => pieces.reduce((a, q) => a + play(q, v), 0);
        // the speed: 1, or the least that fits the room (total falls as the speed rises; at 2 own / (room - fixed) it fits)
        let speed = 1;
        if (total(1) > room) {
            let a = 1, b = Math.max(1, 2 * own / (room - fixed));
            for (let i = 0; i < 200 && b - a > 1e-12 * b; i++) { const v = (a + b) / 2; if (total(v) > room) { a = v; } else { b = v; } }
            speed = b;
        }
        const notes = [];
        let t = 0, topped = false;
        for (const q of pieces) {
            notes.push([t, q[0]]);
            const d = play(q, speed);
            if (q[0] === 0 && q[1] > 0 && d > q[2] + q[1] / speed) { topped = true; }
            t += d;
        }
        return { notes, dur: t, speed, lo, hi, one, timed, sil: topped ? sil : 0 };
    }
    /** stop the tone, if one plays; `words`: what to say (none: nothing) */
    function plotHush(words) {
        const s = plotSound;
        if (!s) { return; }
        plotSound = undefined;
        try { s.osc.onended = null; s.osc.stop(); } catch (e) { /* already stopped */ }
        try { s.ctx.close(); } catch (e) { /* already closed */ }
        const b = $('#plListen');
        if (b) { b.textContent = 'Listen'; b.setAttribute('aria-pressed', 'false'); }
        if (words) { say(words); }
    }
    function plotListen() {
        if (plotSound) { plotHush('Sound stopped.'); return; }
        const c = plotTicked()[0];
        if (!c) { say('Tick a channel first: Listen plays the first ticked trace.'); return; }
        const t = plotTones(c, !!c.read || plotView().name === 'Time (s)');
        if (!t) { say(`Nothing to play: ${c.label} has no reading yet.`); return; }
        const AC = window.AudioContext || window.webkitAudioContext;
        let ctx;
        // a context refused (a limit, a policy) says so as no Web Audio does
        try { ctx = AC ? new AC() : undefined; } catch (e) { ctx = undefined; }
        if (!ctx) { say('This browser plays no sound here.'); return; }
        // a context made suspended is resumed (the click is the user's gesture)
        if (ctx.state === 'suspended' && ctx.resume) { ctx.resume().catch(() => { }); }
        const osc = ctx.createOscillator(), gain = ctx.createGain(), T0 = ctx.currentTime + 0.05;
        osc.type = 'sine';
        gain.gain.setValueAtTime(0, ctx.currentTime);
        // an event only where the loudness or the note changes; the loudness by a short ramp
        let g = 0, f0 = 0;
        for (const [at, f] of t.notes) {
            if (f > 0 && f !== f0) { osc.frequency.setValueAtTime(f, T0 + at); f0 = f; }
            const gv = f > 0 ? PLOT_TONE_GAIN : 0;
            if (gv !== g) { gain.gain.setTargetAtTime(gv, T0 + at, PLOT_TONE_RAMP_S); g = gv; }
        }
        const end = T0 + t.dur;
        gain.gain.setTargetAtTime(0, end, PLOT_TONE_RAMP_S);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.onended = () => { if (plotSound && plotSound.osc === osc) { plotHush('Sound ended.'); } };
        osc.start(T0); osc.stop(end + 0.05);
        plotSound = { ctx, osc };
        const b = $('#plListen');
        b.textContent = 'Stop sound'; b.setAttribute('aria-pressed', 'true');
        const u = c.unit ? ` ${c.unit}` : '';
        const pace = t.timed ? (t.speed > 1 ? `, ${plotNum(t.speed)} times its own speed` : '') : `, a line every ${plotNum(PLOT_TONE_STEP_S / t.speed)} s`;
        say(`Playing ${c.label} for ${plotNum(t.dur)} s${pace}: ${t.one ? `one value, ${plotNum(t.lo)}${u}, one note` : `the lowest note is ${plotNum(t.lo)}${u}, two octaves up is ${plotNum(t.hi)}${u}`}; silence where there is no reading${t.sil ? ` (at least ${plotNum(t.sil)} s)` : ''}.`);
    }
    function plotPaneDom() {
        return el('div', { id: 'plotPane', class: 'pane' },
            el('h2', {}, 'Plot'),
            el('p', { class: 'sub' }, 'What a program could print, against time. Open this before you press Run: nothing is kept while it is shut, and a Run starts it again, shut or open. The two Runs before the newest stay, faint and numbered: change one number, press Run from start, and compare. A cursor shows where the robot was then on the floor; a click on the trail puts cursor A there.'),
            el('p', { class: 'sub', id: 'plLimits' }, 'The robot\'s channels are the setup code\'s objects, unchanged, from the Run. After reset_angle(), a calibration, a Motor made later or a second one on its port, or another gear, unit or axis they differ: for an exact value, print it.'),
            el('p', { id: 'plFrom', hidden: '' }),
            el('canvas', { id: 'plCanvas', role: 'img', 'aria-label': 'Plot: no channel ticked.', onclick: plotClick }),
            el('ul', { id: 'plKey', class: 'plKey' }),
            ...['A', 'B'].map((n, i) => el('div', { class: 'plCursor' },
                el('label', { class: 'inline' }, `Cursor ${n} `, el('input', { type: 'range', id: `pl${n}`, min: '0', max: '0', step: '1', value: '0', 'aria-disabled': 'true', 'aria-valuetext': 'not placed', oninput: (e) => plotPlace(i, Number(e.target.value)),
                    // at 0 already, these move nothing and so send no input: an unplaced cursor goes on row 0 by them all the same
                    onkeydown: (e) => { if (!plot.cur[i] && ['Home', 'ArrowLeft', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); plotPlace(i, 0); } } })),
                el('label', { class: 'inline' }, 'at ', el('input', { type: 'number', step: 'any', id: `pl${n}t`, 'aria-label': `Cursor ${n} at this x`, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); plotGo(i); } } })),
                el('button', { class: 'btn', type: 'button', id: `pl${n}Go`, title: `Put cursor ${n} on the sample nearest this x (Enter in the field does the same)`, onclick: () => plotGo(i) }, 'Go'))),
            el('p', { class: 'sub', id: 'plRead' }),
            el('p', { class: 'sub', id: 'plFloor' }),
            el('div', { class: 'actions' },
                el('button', { class: 'btn', type: 'button', id: 'plRun', title: RUN_START_TITLE, onclick: runFromStart }, 'Run from start'),
                el('button', { class: 'btn', type: 'button', id: 'plPause', 'aria-pressed': 'false', title: 'Stop taking samples, to read what is there; the run goes on', onclick: plotPause }, 'Pause'),
                el('button', { class: 'btn', type: 'button', id: 'plClear', title: 'Throw away the samples taken so far, and the earlier Runs', onclick: () => { plotClear(true); say('Plot cleared.'); } }, 'Clear'),
                el('button', { class: 'btn', type: 'button', id: 'plCurOff', title: 'Take both cursors off the plot', onclick: plotCursorsOff }, 'Cursors off'),
                el('button', { class: 'btn', type: 'button', id: 'plListen', 'aria-pressed': 'false', title: 'Play the first ticked trace as a tone: the higher the value, the higher the note (two octaves from its lowest to its highest); silent where there is no reading', onclick: plotListen }, 'Listen')),
            el('label', { class: 'inline' }, 'Against ', el('select', { id: 'plAxis', onchange: (e) => { plot.axis = e.target.value; plotShow(); } })),
            el('label', { class: 'inline' }, el('input', { type: 'checkbox', id: 'plOwn', onchange: (e) => { plot.own = e.target.checked; plotShow(); } }), 'Each trace in its own strip, on its own scale'),
            el('label', { class: 'inline' }, el('input', { type: 'checkbox', id: 'plPast', checked: '', 'aria-describedby': 'plRuns', onchange: (e) => { plot.pastOn = e.target.checked; plotShow(); say(plot.pastOn ? 'The two Runs before are shown, faint.' : 'Only the newest Run is shown.'); } }), 'The two Runs before (faint, numbered at their ends)'),
            el('label', { class: 'inline' }, el('input', { type: 'checkbox', id: 'plNames', 'aria-describedby': 'plNamesOut', onchange: (e) => { plot.names = e.target.checked; say(plot.names ? 'The next Run draws your program\'s numbers.' : 'The next Run leaves your program\'s numbers out.'); } }), 'My program\'s numbers'),
            el('p', { class: 'sub', id: 'plNamesOut' }, 'From the next Run: up to six numbers that your program changes, such as count or total, with no print. A name inside a def is not one of them.'),
            el('p', { class: 'sub', id: 'plRuns' }),
            el('p', { class: 'sub', id: 'plInfo' }, '-'),
            el('div', { class: 'actions' },
                el('button', { class: 'btn', type: 'button', id: 'plTableBtn', 'aria-expanded': 'false', 'aria-controls': 'plTableBox', title: 'The samples as a table: what the plot shows, as text', onclick: plotTableToggle }, 'Table'),
                el('button', { class: 'btn', type: 'button', id: 'plCopy', title: 'Copy the ticked channels as CSV', onclick: () => plotExport('copy', 'The plot is on the clipboard as CSV.') }, 'Copy CSV'),
                el('button', { class: 'btn', type: 'button', id: 'plSave', title: 'Save the ticked channels to a CSV file', onclick: () => plotExport('plot-save', 'Save CSV: pick a file in the dialog.') }, 'Save CSV')),
            el('div', { id: 'plTableBox', hidden: '' },
                el('table', { id: 'plTable', class: 'plTable' }, el('caption', {}, 'The plot\'s samples, oldest first, to three decimals, or three figures under 1: the CSV has them in full. A dash: no sample in this row. None: no reading.'), el('thead'), el('tbody')),
                el('p', { class: 'sub', id: 'plPage' }, 'No rows yet.'),
                el('div', { class: 'actions' },
                    el('button', { class: 'btn', type: 'button', id: 'plPrev', onclick: () => plotTurn(-1) }, 'Earlier rows'),
                    el('button', { class: 'btn', type: 'button', id: 'plNext', onclick: () => plotTurn(1) }, 'Later rows'))),
            el('div', { id: 'plChans' }));
    }

    /* ---- the configurator ---------------------------------------------------------------------------------- */
    function numIn(value, attrs) { return el('input', { type: 'number', value: String(value), step: 'any', ...attrs }); }

    /* Read from my board (#423 rec 5, maps16-1222q; src/sim/boardRobot.ts): the board's values put into the form, each said,
     * and each one that stays with its reason. Nothing is applied: Apply is the learner's, as after typing them */
    let boardHw;            // the last answer: { from, kept } or { error }; asking: { ask: the form as it was sent }
    function boardRead() {
        if (!cfg.boardRobot) { return []; }
        const b = boardHw || {};
        return [
            el('div', { class: 'actions' }, el('button', { class: 'btn', type: 'button', id: 'cfgBoard', title: 'Fill in the ports and sizes that the connected board has stored. Your board is only read, and nothing changes until you press Apply', onclick: () => {
                if (boardHw && boardHw.ask) { return; }
                clearErr(); const form = formHw(); boardHw = { ask: JSON.stringify(form) }; vscode.postMessage({ type: 'board-hw', hw: form }); boardSaid();
            } }, 'Read from my board')),
            el('div', { id: 'cfgBoardSaid', class: 'sub', role: 'status' }, ...boardWords(b)),
        ];
    }
    const boardWords = (b) => (b.ask ? [el('p', {}, 'Reading the board…')] : b.error ? [el('p', { class: 'err' }, b.error)] : b.from ? [
        el('p', {}, b.from.length ? 'From your board, in the form now. Press Apply to use them.' : 'Your board holds nothing to fill in.'),
        ...(b.from.length ? [el('ul', {}, ...b.from.map((t) => el('li', {}, t)))] : []),
        ...(b.kept.length ? [el('p', {}, 'Not from the board:'), el('ul', {}, ...b.kept.map((t) => el('li', {}, t)))] : []),
    ] : []);
    /** the answer said in the region that is there already, so a screen reader hears it */
    function boardSaid() { const s = $('#cfgBoardSaid'); if (s) { s.textContent = ''; s.append(...boardWords(boardHw || {})); } }
    function onBoardHw(m) {
        // edited while the board was read: the edit is the learner's and stays
        const same = !!boardHw && boardHw.ask === JSON.stringify(formHw());
        if (!m.error && !same) { m = { error: 'The form changed while the board was read, and it stays as you left it. Press Read from my board again.' }; }
        boardHw = m.error ? { error: m.error } : { from: m.from, kept: m.kept };
        const keep = document.activeElement && document.activeElement.id === 'cfgBoard';
        if (!m.error) { const b = boardHw, used = hw; boardHw = undefined; casterWas = null; hw = m.hw; buildConfig(); hw = used; boardHw = b; }   // the form alone: Apply makes it the robot
        boardSaid();
        if (keep && $('#cfgBoard')) { $('#cfgBoard').focus(); }
    }

    function buildConfig() {
        const f = $('#cfgForm'), at = refocus(f);
        f.textContent = '';
        try { buildForm(f); } finally { at(); }
        formNote();
    }
    /* walk21's C11 (home458-1223p): nothing in the form counts until Apply, so a form that differs from the robot in use says so
     * beside Apply; it is only said, never asked. The form is compared with itself as it was built for that robot: a stored robot
     * and its form do not have to be the same text */
    let formWas;
    function formUsed() { formWas = JSON.stringify(formHw()); formNote(); inView('#cfgWarn'); }
    function formNote() {
        const s = $('#cfgWait');
        if (!s || formWas === undefined) { return; }
        const t = JSON.stringify(formHw()) === formWas ? '' : 'Not in use yet: press Apply.';
        if (s.textContent !== t) { s.textContent = t; }
        // the form is long: its last row stays in view until Apply takes the change (sim.css)
        s.parentElement.classList.toggle('wait', !!t);
    }
    /** a button of the form that builds the form anew (+ Add ..., Remove) keeps the focus: on the button with its words
     *  nearest its place; gone or off, on the control nearest it (walk20 C29: a keyboard learner was back at the page's top) */
    function refocus(f) {
        const was = document.activeElement, all = () => [...f.querySelectorAll('button, input, select, textarea')];
        const i = was && was.tagName === 'BUTTON' ? all().indexOf(was) : -1;
        if (i < 0) { return () => { /* the focus is elsewhere, or in a field that its own code keeps */ }; }
        const words = (b) => b.getAttribute('aria-label') || b.textContent, w = words(was);
        return () => {
            const now = all().map((b, k) => ({ b, d: Math.abs(k - i) })).filter((x) => !x.b.disabled).sort((x, y) => x.d - y.d);
            const to = now.find((x) => x.b.tagName === 'BUTTON' && words(x.b) === w) || now[0];
            if (to) { to.b.focus(); }
        };
    }
    function buildForm(f) {
        const db = hw.driveBase;
        const model = el('select', { id: 'fMotor' }, ...cfg.models.map((m) => { const o = el('option', { value: m }, m); if (m === db.motor) { o.selected = true; } return o; }));
        const port = (id, v) => el('select', { id }, ...[1, 2, 3, 4].map((p) => { const o = el('option', { value: String(p) }, `M${p}`); if (p === v) { o.selected = true; } return o; }));
        const check = (id, v) => { const c = el('input', { type: 'checkbox', id }); c.checked = !!v; return c; };
        // a choice that changes the form's own rows: read, built again, the focus kept
        const pick = (id, v, opts, by) => el('select', { id, ...(by ? { 'aria-describedby': by } : {}), onchange: () => { readForm(); buildConfig(); $(`#${id}`).focus(); } }, ...opts.map(([k, text]) => { const o = el('option', { value: k }, text); if (k === v) { o.selected = true; } return o; }));
        const tyre = db.grip === undefined ? '0.7' : db.grip === 1 && !ownGrip ? '1' : 'own';
        const from = db.four ? 'from the middle between the axles' : 'from the middle of the axle';
        f.append(
            el('h2', {}, 'Drive base'),
            el('p', { class: 'sub' }, 'Two motors of one model drive the wheels. A mirrored motor turns its wheel backwards for a positive (clockwise) turn: the program needs Direction.COUNTERCLOCKWISE on it.'),
            el('div', { class: 'grid' },
                el('label', { for: 'fMotor' }, 'Motor'), model,
                el('label', { for: 'fLeft' }, 'Left wheel'), el('div', {}, port('fLeft', db.leftPort), ' ', el('label', { class: 'inline' }, check('fLeftM', db.leftMirrored), 'mirrored')),
                el('label', { for: 'fRight' }, 'Right wheel'), el('div', {}, port('fRight', db.rightPort), ' ', el('label', { class: 'inline' }, check('fRightM', db.rightMirrored), 'mirrored')),
                el('label', { for: 'fWheel' }, 'Wheel diameter'), el('div', {}, numIn(db.wheelDiameter, { id: 'fWheel', min: 10, max: 300 }), ' mm'),
                el('label', { for: 'fTrack' }, 'Axle track'), el('div', {}, numIn(db.axleTrack, { id: 'fTrack', min: 30, max: 600 }), ' mm'),
                // #493 / #497: four driven wheels and the tyres' grip (docs/SIMULATOR_FOUR_WHEELS_DESIGN.md)
                el('label', { for: 'fFour' }, 'Driven wheels'), el('div', {}, pick('fFour', db.four ? '4' : '2', [['2', 'Two, and a caster'], ['4', 'Four, no caster']], db.four ? 'fourSay newDriveSay' : '')),
                ...(db.four ? [el('label', { for: 'fBase' }, 'Wheelbase'), el('div', {}, numIn(db.four.wheelbase, { id: 'fBase', min: 40, max: 400 }), ' mm, axle to axle')] : []),
                el('label', { for: 'fTyre' }, 'Tyres'), el('div', {}, pick('fTyre', tyre, [['0.7', 'Standard (grip 0.7)'], ['1', 'Soft (grip 1.0)'], ['own', 'My own number']], db.grip !== undefined ? 'gripSay newDriveSay' : '')),
                ...(tyre === 'own' ? [el('label', { for: 'fGrip' }, 'Grip'), el('div', {}, numIn(db.grip || '', { id: 'fGrip', min: 0.3, max: 1.5, step: 0.05 }), ' (0.3 to 1.5)')] : []),
            ),
            ...(db.four ? [el('p', { class: 'sub', id: 'fourSay' }, 'Four driven wheels: each side\'s motor turns its two wheels together. Every distance below is from the middle between the axles. In a turn the wheels slide sideways, so the robot turns less than its wheels say: give DriveBase a larger axle_track, one that you measure. A long wheelbase or low line sensors can catch on the top of a ramp.')] : []),
            ...(db.grip !== undefined ? [el('p', { class: 'sub', id: 'gripSay' }, 'Nobody has measured your tyres here: 1.0 for soft silicone is a guess, and dust lowers it. To measure yours, hold the wheels still and pull the robot with a scale. The grip is the pull divided by the weight on the driven wheels (four wheels: all of it, two: about 80 %).')] : []),
            ...(db.four || db.grip !== undefined ? [el('p', { class: 'sub', id: 'newDriveSay' }, 'For practice: no level is scored with four driven wheels or another grip yet.')] : []),
            ...boardRead(),
            // the drive base presets (src/sim/engine/drivePresets.ts applyDrivePreset: a test compares them): the drive
            // base, the chassis and the name written into the form, the rest kept; Apply checks and applies it
            el('div', { class: 'actions' }, ...(cfg.drivePresets || []).map((p) => el('button', {
                class: 'btn', type: 'button', 'data-preset': p.id,
                title: `${p.name}: ${p.driveBase.motor} on M${p.driveBase.leftPort} (left${p.driveBase.leftMirrored ? ', mirrored' : ''}) and M${p.driveBase.rightPort} (right${p.driveBase.rightMirrored ? ', mirrored' : ''}), ${p.driveBase.wheelDiameter} mm wheels ${p.driveBase.axleTrack} mm apart, and its chassis. Your sensors and other hardware stay; Apply to use it.`,
                onclick: () => { readForm(); hw.name = p.name; hw.driveBase = { ...p.driveBase }; hw.chassis = { ...p.chassis }; buildConfig(); },
            }, `Preset: ${p.name}`))),
        );
        // the body: what ramps, bumps and obstacles act on (empty: worked out from the drive base and the sensors)
        const ch = hw.chassis || {};
        const auto = (id, v, attrs) => numIn(v ?? '', { id, placeholder: 'auto', ...attrs });
        f.append(
            el('h2', {}, 'Chassis'),
            el('p', { class: 'sub' }, `What the robot weighs and how big it is, ${from}: what a ramp pulls on, what scrapes over a speed bump, what an obstacle stops. Empty: worked out from the wheels and the sensors.`),
            // ARM-1: a robot with a rig (an LB-3 bench, a fixed base) says it is bolted; the rig is kept through Apply (readForm)
            ...(hw.rig && !AM.noBoltLine ? [el('p', { class: 'sub', id: 'boltLine' }, 'Bolted down (the robot file\'s rig): the chassis stays put and its wheels turn in the air')] : []),
            el('div', { class: 'grid' },
                el('label', { for: 'fMass' }, 'Mass'), el('div', {}, numIn(ch.mass ?? 600, { id: 'fMass', min: 50, max: 10000 }), ' g'),
                el('label', { for: 'fFront' }, 'Front'), el('div', {}, auto('fFront', ch.front, { min: 0, max: 600 }), db.four ? ' mm ahead of the middle' : ' mm ahead of the axle'),
                el('label', { for: 'fRear' }, 'Rear'), el('div', {}, auto('fRear', ch.rear, { min: 0, max: 600 }), ' mm behind it'),
                el('label', { for: 'fWidth' }, 'Width'), el('div', {}, auto('fWidth', ch.width, { min: 20, max: 800 }), ' mm'),
                el('label', { for: 'fHeight' }, 'Height'), el('div', {}, numIn(ch.height ?? 100, { id: 'fHeight', min: 20, max: 600 }), ' mm (under a bridge: 250)'),
                el('label', { for: 'fClear' }, 'Clearance'), el('div', {}, numIn(ch.clearance ?? 10, { id: 'fClear', min: 1, max: 100 }), ' mm under the body'),
                ...(db.four ? [] : [el('label', { for: 'fCaster' }, 'Caster'), el('div', {}, auto('fCaster', ch.caster, { min: -600, max: 600 }), ' mm ahead (negative: behind)')]),
            ),
            el('h2', {}, `Colour sensors (up to ${cfg.maxSensors})`),
            el('p', { class: 'sub' }, `TCS34725 sensors looking down, placed ${from}: forward and to the left (negative: to the right). The height sets how big a patch of floor each one sees.`),
        );
        const list = el('div', { id: 'sensors', style: 'display:flex;flex-direction:column;gap:8px' });
        hw.colorSensors.forEach((s, i) => list.append(sensorCard(s, i)));
        f.append(list);
        const add = el('button', { class: 'btn', type: 'button', onclick: () => { readForm(); hw.colorSensors.push(nextSensor()); buildConfig(); } }, '+ Add a colour sensor');
        add.disabled = hw.colorSensors.length >= cfg.maxSensors;
        f.append(el('div', { class: 'actions' }, add));
        // distance sensors and the IMU
        f.append(
            el('h2', {}, `Distance sensors (up to ${cfg.maxDistance || 4})`),
            el('p', { class: 'sub' }, 'VL53L0X time-of-flight sensors: where each sits (forward, left, its height over the floor) and the way it looks (degrees from straight ahead, to the left). They see obstacles, pillars, the sides of ramps and raised tiles.'),
        );
        const dl = el('div', { id: 'dists', style: 'display:flex;flex-direction:column;gap:8px' });
        (hw.distanceSensors || []).forEach((s, i) => dl.append(distCard(s, i)));
        f.append(dl);
        const addD = el('button', { class: 'btn', type: 'button', onclick: () => { readForm(); hw.distanceSensors.push({ port: freePort(), forward: 60, left: 0, height: 40, angle: 0 }); buildConfig(); } }, '+ Add a distance sensor');
        addD.disabled = (hw.distanceSensors || []).length >= (cfg.maxDistance || 4);
        f.append(el('div', { class: 'actions' }, addD));
        camConfig(f);
        lidarConfig(f);
        linkConfig(f);
        const imuOn = el('input', { type: 'checkbox', id: 'fImu' });
        imuOn.checked = !!hw.imu;
        f.append(
            el('h2', {}, 'IMU'),
            el('p', { class: 'sub' }, 'An MPU-6500 lying flat on the robot: its heading, and its pitch and roll on a ramp or a seesaw.'),
            el('div', { class: 'grid' },
                el('label', { for: 'fImu' }, 'IMU'), el('label', { class: 'inline' }, imuOn, 'on I2C port ', numIn(hw.imu ? hw.imu.port : freePort(), { id: 'fImuPort', min: 1, max: 16, step: 1 })),
            ),
        );
        // SA-5: the compass (src/sim/engine/compass.ts); its port offered free of the IMU's box beside it
        const cmpOn = el('input', { type: 'checkbox', id: 'fCompass' });
        cmpOn.checked = !!hw.compass;
        f.append(
            el('h2', {}, 'Compass'),
            el('p', { class: 'sub' }, 'A QMC5883L lying flat on the robot: its heading, clockwise, 0° when the robot faces the top of the mat. The simulated field has no iron in it, so the motors do not bend it as they do on a real robot.'),
            el('div', { class: 'grid' },
                el('label', { for: 'fCompass' }, 'Compass'), el('label', { class: 'inline' }, cmpOn, 'on I2C port ', numIn(hw.compass ? hw.compass.port : freePort([hw.imu ? 0 : freePort()]), { id: 'fCompassPort', min: 1, max: 16, step: 1 })),
            ),
        );
        periphConfig(f);
        if (LT) { lightConfig(f); }
        mechConfig(f);
        showSetup();
    }

    /* servos, touch arrays and ADCs with their switches (src/sim/engine/peripherals.ts): a card per device, a row per
     * switch - where its feeler sits (forward, left, height), the way it points (angle) and its reach */
    const SERVO_TYPES = ['geekservo_270', 'geekservo_360', 'geekservo_cr', 'generic'];
    const SW_KEYS = ['forward', 'left', 'height', 'angle', 'reach'];
    // a new switch sits on the body's front, its lever 10 mm out of it (review r1 S1: one at forward 40 never reached
    // past the default robot's 70 mm front)
    const swDefault = () => ({ forward: Math.round(robotShape().front), left: 0, height: 30, angle: 0, reach: 10 });
    /** a feeler whose tip stays inside the body's outline never touches anything: the configurator says so */
    function swShort(c) {
        const sh = robotShape(), a = c.angle * Math.PI / 180;
        const x = c.forward + c.reach * Math.cos(a), y = c.left + c.reach * Math.sin(a);
        return !(x > sh.front || x < sh.rear || Math.abs(y) > sh.half);
    }
    /** the stall torque the servo card shows: blank (auto, the type's) when it is the type's own, so a new type brings
     *  its own (review r1 N6) */
    const SERVO_TORQUE = { geekservo_270: 0.196, geekservo_360: 0.196, geekservo_cr: 0.196, generic: 0.177 };
    function torqueShown(s) { return s.torque === undefined || s.torque === null || s.torque === SERVO_TORQUE[s.type] ? '' : s.torque; }
    function periphConfig(f) {
        hw.servos = hw.servos || []; hw.touchArrays = hw.touchArrays || []; hw.adcs = hw.adcs || [];
        const box = el('div', { style: 'display:flex;flex-direction:column;gap:8px' });
        hw.servos.forEach((s, i) => box.append(servoCard(s, i)));
        hw.touchArrays.forEach((t, i) => box.append(touchCard(t, i)));
        hw.adcs.forEach((a, i) => box.append(adcCard(a, i)));
        const add = (label, on, full) => { const b = el('button', { class: 'btn', type: 'button', onclick: () => { readForm(); on(); buildConfig(); } }, label); b.disabled = full; return b; };
        f.append(
            el('h2', {}, 'Servos, touch arrays and ADCs'),
            el('p', { class: 'sub' }, 'Servos on servo ports S1-S4 (Servo(n)); an MPR121 touch array (TouchArray(n)) or an ADS1115 ADC (ADC(n)) on an I2C port. A limit switch or bumper is a touch-array electrode or an ADC input: its feeler (where it sits, the way it points, its reach in mm) closes on a wall, a block or a ramp.'),
            box,
            el('div', { class: 'actions' },
                add('+ Add a servo', () => hw.servos.push({ port: freeServo(), type: 'geekservo_270' }), freeServo() > 4),
                add('+ Add a touch array', () => hw.touchArrays.push({ port: freePort(), electrodes: [{ channel: 0, contact: swDefault() }] }), hw.touchArrays.length >= 2),
                add('+ Add an ADC', () => hw.adcs.push({ port: freePort(), inputs: [{ input: 0, volts: 0, pressed: 3.3, contact: swDefault() }] }), hw.adcs.length >= 2)),
        );
    }
    /** the lowest servo port with no servo and no LED strip on it (5: all four are taken) */
    function freeServo() {
        const used = new Set([...(hw.servos || []), ...(hw.leds || []).filter((l) => l.kind === 'strip')].map((x) => x.port));
        let p = 1; while (used.has(p)) { p++; }
        return p;
    }
    /** the robot's lights (src/sim/engine/lights.ts validateLights; lane studio422): `hw.leds` only on a robot that has some */
    function lightConfig(f) {
        const all = hw.leds || [], count = (k) => all.filter((l) => l.kind === k).length, seen = { matrix: 0, strip: 0 };
        const add = (label, make, full) => {
            const b = el('button', { class: 'btn', type: 'button', onclick: () => { readForm(); hw.leds = [...(hw.leds || []), make()]; buildConfig(); } }, label);
            b.disabled = full;
            return b;
        };
        f.append(
            el('h2', { id: 'cfgLights' }, 'Lights'),
            el('p', { class: 'sub' }, 'An LED matrix on an I2C port (MatrixLED(n)) or a strip of RGB LEDs on a servo port (RGBLED(n)), at most two of each. They sit on the robot\'s top. They change nothing in how it drives, and no sensor sees them. A challenge with its own robot has no lights.'),
            el('div', { style: 'display:flex;flex-direction:column;gap:8px' }, ...all.map((l, i) => el('div', { class: 'sensor pdev', 'data-kind': l.kind, 'data-name': l.name },
                pdevHead(l.kind === 'matrix' ? `LED matrix ${++seen.matrix}` : `RGB LED strip ${++seen.strip}`, 'leds', i),
                el('label', {}, l.kind === 'matrix' ? 'I2C port' : 'servo port', numIn(l.port, { class: 'pPort', min: 1, max: l.kind === 'matrix' ? 16 : 4, step: 1 })),
                ...(l.kind === 'strip' ? [el('label', {}, 'number of LEDs', numIn(l.count ?? 8, { class: 'pCount', min: 1, max: 64, step: 1 }))] : [])))),
            el('div', { class: 'actions' },
                add('+ Add an LED matrix', () => ({ kind: 'matrix', port: freePort() }), count('matrix') >= 2),
                add('+ Add an RGB LED strip', () => ({ kind: 'strip', port: freeServo(), count: 8 }), count('strip') >= 2 || freeServo() > 4)),
        );
    }
    /* mechanisms (src/sim/engine/mechanisms.ts): a card each - its type, its servo or motor port, what it rides on, its
     * mount, its joint (joint = ratio x (shaft - zero), the limits), its sizes; a claw's gripper contacts and a
     * claw / scoop / bin's "ball held" switch wired to a touch-array electrode or an ADC input (I2C port / channel) */
    // the same as mechanisms.ts MECH_PRESETS (a test compares them); I2C port 0: the lowest free one
    const MECH_PRESETS = [{"name":"Arm + claw on servos 1 / 2","servos":[{"port":1,"type":"geekservo_270"},{"port":2,"type":"geekservo_270"}],"touchArrays":[{"port":0,"electrodes":[]}],"mechanisms":[{"type":"arm","servo":1,"forward":30,"up":70,"level":true},{"type":"claw","servo":2,"on":0,"contacts":{"port":0,"channel":0},"held":{"port":0,"channel":1}}]},{"name":"Scoop on motor 3 + door on servo 1","servos":[{"port":1,"type":"geekservo_270"}],"touchArrays":[{"port":0,"electrodes":[]}],"mechanisms":[{"type":"scoop","motor":3,"forward":45,"up":0,"held":{"port":0,"channel":0}},{"type":"door","servo":1,"on":0}]},{"name":"Turntable + two-link arm + claw","servos":[{"port":1,"type":"geekservo_360"},{"port":2,"type":"geekservo_270"}],"touchArrays":[{"port":0,"electrodes":[]}],"mechanisms":[{"type":"turntable","servo":1,"up":60},{"type":"arm","motor":3,"on":0,"forward":30,"up":0,"zero":0,"ratio":1,"min":-30,"max":120,"length":110,"mass":15,"level":false},{"type":"arm","motor":4,"on":1,"zero":0,"ratio":1,"min":-150,"max":150,"length":90,"mass":15,"level":false},{"type":"claw","servo":2,"on":2,"mass":20,"contacts":{"port":0,"channel":0},"held":{"port":0,"channel":1}}]},{"name":"Arm + claw + two-ball bin on servos 1 / 2 / 3","servos":[{"port":1,"type":"geekservo_270"},{"port":2,"type":"geekservo_270"},{"port":3,"type":"geekservo_270"}],"touchArrays":[{"port":0,"electrodes":[]}],"mechanisms":[{"type":"arm","servo":1,"forward":30,"left":40,"up":90,"zero":50,"ratio":0.75,"min":-36,"max":135,"length":130,"level":true},{"type":"claw","servo":2,"on":0,"left":-40,"contacts":{"port":0,"channel":0},"held":{"port":0,"channel":1}},{"type":"bin","forward":20,"up":132,"yaw":180,"zero":18,"min":-18,"max":-18,"length":110,"width":60,"mass":40,"held":{"port":0,"channel":2}},{"type":"door","servo":3,"on":2,"zero":135,"width":60,"height":50}]}];
    const MECH_KEYS = ['servo', 'motor', 'on', 'forward', 'left', 'up', 'yaw', 'zero', 'ratio', 'min', 'max', 'length', 'width', 'height', 'thick', 'mass'];
    function mechConfig(f) {
        hw.mechanisms = hw.mechanisms || [];
        const box = el('div', { style: 'display:flex;flex-direction:column;gap:8px' });
        hw.mechanisms.forEach((m, i) => box.append(mechCard(m, i)));
        // a touch array already fitted whose electrodes the preset's wires leave free is reused (a second click does
        // not add another: review r1)
        const reuseFor = (p) => {
            const chs = p.mechanisms.flatMap((m) => [m.contacts, m.held]).filter(Boolean).map((w) => w.channel);
            return hw.touchArrays.find((t) => !t.electrodes.some((e) => chs.includes(e.channel)));
        };
        // the configurator fits at most 2 touch arrays ("+ Add a touch array"): a preset that would add a third is off
        const presetFull = (p) => !reuseFor(p) && p.touchArrays.length > 0 && hw.touchArrays.length + p.touchArrays.length > 2;
        // LIDAR-4b (LIDAR_SCAN.md §10.6, OQ 7636: "Disable presets while a sensor rides"): a preset replaces the whole list, so
        // while any distance sensor rides a mechanism (`on`) every preset is off - none re-attaches a sensor to whatever lands
        // at its index (the engine's withPreset refuses the same, check/world.ts)
        const rideIx = (hw.distanceSensors || []).findIndex((d) => d.on !== undefined && d.on !== null);
        const rideBlock = rideIx >= 0 ? `distance sensor ${rideIx + 1} rides mechanism ${Number(hw.distanceSensors[rideIx].on) + 1}: set its "rides on" to chassis first` : '';
        const preset = (p) => () => {
            if (presetFull(p) || rideBlock) { return; }
            const reuse = reuseFor(p);
            const port = reuse ? reuse.port : freePort(), fill = (o) => JSON.parse(JSON.stringify(o).replace(/"port":0/g, `"port":${port}`));
            hw.servos = [...hw.servos.filter((s) => !p.servos.some((q) => q.port === s.port)), ...p.servos];
            // a strip on a servo port the preset needs goes, as a servo there does (check/world.ts withPreset)
            if (hw.leds) { hw.leds = hw.leds.filter((l) => l.kind !== 'strip' || !p.servos.some((q) => q.port === l.port)); if (!hw.leds.length) { delete hw.leds; } }
            if (!reuse) { hw.touchArrays = [...hw.touchArrays, ...fill(p.touchArrays)]; }
            hw.mechanisms = fill(p.mechanisms);
        };
        const go = (label, on, full = false, ride = '') => {
            const b = el('button', { class: 'btn', type: 'button', onclick: () => { readForm(); on(); buildConfig(); } }, label);
            if (full) { b.disabled = true; b.title = 'Two touch arrays are fitted and neither has these electrodes free: remove one first'; }
            if (ride) { b.disabled = true; b.title = ride; b.setAttribute('aria-describedby', 'mPresetWhy'); }
            return b;
        };
        f.append(el('h2', {}, 'Mechanisms'),
            el('p', { class: 'sub' }, 'A claw, a lift arm, a scoop, a storage bin, a release door or a turntable, on a servo port or a motor port the wheels do not use (a turntable: a positional servo, on the chassis, its zero and limits from that servo\'s travel). Its joint follows the shaft: joint = ratio x (shaft angle - zero), held at min / max (a claw\'s joint is its jaw gap in mm; an arm\'s its pitch, a scoop\'s or bin\'s its tilt, a door\'s its opening, in degrees; a turntable\'s its turn, + left). "on" puts it on an earlier arm / scoop / bin\'s tip or a turntable\'s top. A claw\'s contacts close on a conductive (live) victim; a ball-held switch closes while a ball is in it.'),
            box, el('div', { class: 'actions' }, go('+ Add a mechanism', () => hw.mechanisms.push({ type: 'claw' })), ...MECH_PRESETS.map((p) => go(p.name, preset(p), presetFull(p), rideBlock))),
            // LIDAR-4b (review r1 S2): why the presets are off, in words under them (the buttons described by it)
            ...(rideBlock ? [el('p', { class: 'sub', id: 'mPresetWhy' }, `The presets are off: ${rideBlock}.`)] : []));
    }
    /** the engine's MECH_TYPES (test_simulator.js mechPresetPanel P-2 reads this line) */
    const MECH_TYPE_LIST = ['arm', 'claw', 'scoop', 'bin', 'door', 'turntable'];
    /** ARM-1: a servo profile's travel (peripherals.ts SERVO_TYPES' range) and a turntable's zero / limits from it, as the
     *  engine's turntableTravel() - shown read-only on its card, never posted */
    const SERVO_RANGE = { geekservo_270: 270, geekservo_360: 360, geekservo_cr: 0, generic: 180 };
    const TT_SIX = ['length', 'thick', 'level', 'zero', 'min', 'max'];
    function turntableShown(m) {
        const sv = (hw.servos || []).find((x) => x.port === Number(m.servo)), range = SERVO_RANGE[(sv && sv.type) || 'geekservo_270'] || 0;
        const r = m.ratio === undefined || m.ratio === null || m.ratio === '' ? 1 : Number(m.ratio), zero = range / 2, a = r * (0 - zero), b = r * (range - zero);
        return { zero, min: Math.max(-180, Math.min(a, b)), max: Math.min(180, Math.max(a, b)) };
    }
    function mechCard(m, i) {
        const tt = m.type === 'turntable', par = m.on === undefined || m.on === null || m.on === '' ? null : hw.mechanisms[Number(m.on)];
        const onTT = !!par && par.type === 'turntable', der = tt ? turntableShown(m) : null;
        const type = el('select', { class: 'mType' }, ...MECH_TYPE_LIST.filter((t) => !(AM.noOption && t === 'turntable')).map((t) => { const o = el('option', { value: t }, t); if (t === m.type) { o.selected = true; } return o; }));
        const lvl = el('input', { type: 'checkbox', class: 'mLevel' }); lvl.checked = m.level !== false;
        const wire = (k) => el('label', {}, k + ' port / ch', numIn(m[k] ? m[k].port : '', { class: `m_${k}P` }), numIn(m[k] ? m[k].channel : '', { class: `m_${k}C` }));
        const head = pdevHead(`Mechanism ${i + 1}`, 'mechanisms', i, (gone) => {
            // what rode on it rides on what it rode on (or the chassis); later indices move down one (review r1)
            const was = gone.on ?? null;
            for (const q of hw.mechanisms) { if (q.on === undefined || q.on === null) { continue; } if (q.on === i) { q.on = was; } else if (q.on > i) { q.on--; } }
            // LIDAR-4b (§10.6): a distance sensor riding a later mechanism follows it down one (its carrier's own × is off)
            for (const d of hw.distanceSensors || []) { if (d.on !== undefined && d.on !== null && d.on > i) { d.on--; } }
        });
        // LIDAR-4b (LIDAR_SCAN.md §10.6, OQ 7634: "Refuse the delete, in words"): the × of a mechanism a distance sensor rides is
        // off, its title saying what to do - on the ×, where the learner clicked (B-S2)
        const carried = (hw.distanceSensors || []).findIndex((d) => d.on !== undefined && d.on !== null && Number(d.on) === i);
        const gone = head.querySelector('button.x');
        if (carried >= 0 && gone) { gone.disabled = true; gone.title = `mechanism ${i + 1} carries distance sensor ${carried + 1}: set its "rides on" to chassis, or remove it, first`; }
        // the reason in words on the card too, the x described by it (a disabled button's title reaches neither the keyboard
        // nor touch: review lidar4b r1 S2, A11Y_DESIGN.md's visible-reason rule)
        const carryWhy = carried >= 0 && gone ? el('p', { class: 'sub', id: `mCarry${i}`, style: 'grid-column:1/-1' }, `Carries distance sensor ${carried + 1}: set its "rides on" to chassis, or remove it, before removing this mechanism.`) : null;
        if (carryWhy) { gone.setAttribute('aria-describedby', carryWhy.id); }
        return el('div', { class: 'sensor pdev', 'data-kind': 'mech', 'data-name': m.name }, head, ...(carryWhy ? [carryWhy] : []),
            // a turntable's card hides what it ignores (length, thick, level) and shows its zero / min / max read-only (from its
            // servo's travel); a rider on a turntable mounts on its top (ARM-1, §4)
            el('label', {}, 'type', type), ...MECH_KEYS.filter((k) => !(tt && TT_SIX.includes(k) && !['zero', 'min', 'max'].includes(k))).map((k) => {
                if (tt && (k === 'zero' || k === 'min' || k === 'max')) {
                    const inp = numIn(der[k], { class: 'm_' + k }), why = `from servo ${m.servo ?? '?'}'s travel`;
                    inp.readOnly = true; inp.title = why;
                    return el('label', { title: why }, k, inp);
                }
                return el('label', {}, k === 'up' && onTT && !AM.plainUp ? 'up (from the turntable\'s top)' : k, numIn(m[k] ?? '', { class: 'm_' + k, placeholder: k === 'on' ? 'chassis' : 'auto' }));
            }),
            ...(tt ? [] : [el('label', {}, 'level (arm)', lvl)]), wire('contacts'), wire('held'));
    }
    function readMech() {
        return [...document.querySelectorAll('.sensor.pdev[data-kind="mech"]')].map((c) => {
            // a turntable posts none of TT_SIX: its zero / limits are its servo's (a stale one never survives a servo change)
            const type = $('.mType', c).value, tt = type === 'turntable', lv = $('.mLevel', c);
            const m = tt ? { type } : { type, level: lv ? lv.checked : true };
            for (const k of MECH_KEYS) {
                if (tt && TT_SIX.includes(k) && !(AM.staleZero && ['zero', 'min', 'max'].includes(k))) { continue; }
                const e = $('.m_' + k, c), v = e ? e.value.trim() : '';
                if (v !== '') { m[k] = Number(v); }
            }
            for (const k of ['contacts', 'held']) { const v = $(`.m_${k}P`, c).value.trim(); if (v !== '') { m[k] = { port: Number(v), channel: Number($(`.m_${k}C`, c).value || 0) }; } }
            // #351 (review smallfix r1 S1): only a mechanism on a motor has a variable, so its name goes when the motor does
            if (m.motor !== undefined) { Object.assign(m, nameOf(c)); }
            return m;
        });
    }
    /** #351: a part's own name (the robot file's, hardware.ts setupNames), kept on its card through every Apply */
    function nameOf(c) { return c.dataset.name ? { name: c.dataset.name } : {}; }
    /** a card's title and its remove button: `key` names the list in hw - readForm() makes a new hw, so the list is looked up
     *  after it (review r1: the list captured at build time was the old one); `after(removed)` fixes what pointed at it */
    function pdevHead(title, key, i, after) {
        return el('div', { class: 't' }, title, el('button', { class: 'x', type: 'button', title: 'Remove it', onclick: () => { readForm(); const [gone] = hw[key].splice(i, 1); if (after) { after(gone); } buildConfig(); } }, '×'));
    }
    function servoCard(s, i) {
        const type = el('select', { class: 'pType' }, ...SERVO_TYPES.map((t) => { const o = el('option', { value: t }, t); if (t === s.type) { o.selected = true; } return o; }));
        return el('div', { class: 'sensor pdev', 'data-kind': 'servo', 'data-name': s.name }, pdevHead(`Servo ${i + 1}`, 'servos', i),
            el('label', {}, 'servo port', numIn(s.port, { class: 'pPort', min: 1, max: 4, step: 1 })),
            el('label', {}, 'type', type),
            el('label', {}, 'stall torque (N m)', numIn(torqueShown(s), { class: 'pTorque', min: 0.01, max: 5, placeholder: 'auto' })));
    }
    /** a switch row: the channel / input, its feeler; on an ADC also its volts released / pressed (no feeler: a constant) */
    function swRow(chKey, max, e, adc) {
        const c = e.contact || swDefault();
        const on = el('input', { type: 'checkbox', class: 'wOn' }); on.checked = !adc || !!e.contact;
        return el('div', { class: 'sw', style: 'grid-column:1/-1;display:grid;grid-template-columns:repeat(' + (adc ? 9 : 6) + ',1fr);gap:4px' },
            el('label', {}, chKey, numIn(e[chKey], { class: 'wCh', min: 0, max, step: 1 })),
            ...(adc ? [el('label', {}, 'volts', numIn(e.volts, { class: 'wV', min: -0.3, max: 3.6 })), el('label', {}, 'pressed', numIn(e.pressed ?? 3.3, { class: 'wP', min: -0.3, max: 3.6 })), el('label', {}, 'switch', on)] : []),
            ...SW_KEYS.map((k) => el('label', {}, k, numIn(c[k], { class: 'w_' + k }))),
            ...((!adc || e.contact) && swShort(c) ? [el('p', { class: 'warn', style: 'grid-column:1/-1;margin:0' }, 'Its tip does not reach past the body: it never closes on a wall (move it out or lengthen its reach).')] : []));
    }
    /** #493 change 4: an ADC input that looks at the floor (docs/design/LINE_BAR.md section 4) */
    const EYE_KEYS = ['forward', 'left', 'height'];
    function eyeRow(e) {
        return el('div', { class: 'sw eye', style: 'grid-column:1/-1;display:grid;grid-template-columns:repeat(4,1fr);gap:4px' },
            el('label', {}, 'input', numIn(e.input, { class: 'wCh', min: 0, max: 3, step: 1 })),
            ...EYE_KEYS.map((k) => el('label', {}, k, numIn(e.floor[k], { class: 'w_' + k }))),
            el('p', { class: 'warn', style: 'grid-column:1/-1;margin:0' }, 'A floor eye reads about 0.5 V on white and 2.9 V on black: a guess, measure your own. No level is scored with one.'));
    }
    function readSw(row, chKey, adc) {
        const n = (sel) => Number($(sel, row).value);
        if (row.classList.contains('eye')) { return { input: n('.wCh'), volts: 0, pressed: 3.3, contact: null, floor: Object.fromEntries(EYE_KEYS.map((k) => [k, n('.w_' + k)])) }; }
        const contact = Object.fromEntries(SW_KEYS.map((k) => [k, n('.w_' + k)]));
        return adc ? { input: n('.wCh'), volts: n('.wV'), pressed: n('.wP'), contact: $('.wOn', row).checked ? contact : null } : { channel: n('.wCh'), contact };
    }
    function touchCard(t, i) {
        return el('div', { class: 'sensor pdev', 'data-kind': 'touch', 'data-name': t.name }, pdevHead(`Touch array ${i + 1}`, 'touchArrays', i),
            el('label', {}, 'I2C port', numIn(t.port, { class: 'pPort', min: 1, max: 16, step: 1 })),
            el('button', { class: 'btn', type: 'button', onclick: () => { readForm(); const e = hw.touchArrays[i].electrodes; e.push({ channel: Math.min(11, e.length), contact: swDefault() }); buildConfig(); } }, '+ switch'),
            ...t.electrodes.map((e) => swRow('channel', 11, e, false)));
    }
    function adcCard(a, i) {
        // a new input takes the lowest one that is free (four taken: none can be added)
        const more = (label, e) => {
            const b = el('button', { class: 'btn', type: 'button', onclick: () => { readForm(); const n = hw.adcs[i].inputs, input = [0, 1, 2, 3].find((k) => !n.some((o) => o.input === k)); if (input !== undefined) { n.push({ input, volts: 0, pressed: 3.3, contact: null, ...e }); n.sort((p, q) => p.input - q.input); } buildConfig(); } }, label);
            b.disabled = a.inputs.length >= 4;
            return b;
        };
        return el('div', { class: 'sensor pdev', 'data-kind': 'adc', 'data-name': a.name }, pdevHead(`ADC ${i + 1}`, 'adcs', i),
            el('label', {}, 'I2C port', numIn(a.port, { class: 'pPort', min: 1, max: 16, step: 1 })),
            more('+ input', { contact: swDefault() }), more('+ floor eye', { floor: { forward: 60, left: 0, height: 5 } }),
            ...a.inputs.map((e, k) => {
                const row = e.floor ? eyeRow(e) : swRow('input', 3, e, true);
                row.append(el('button', { class: 'btn inX', type: 'button', style: 'grid-column:1/-1;justify-self:start', onclick: () => { readForm(); hw.adcs[i].inputs.splice(k, 1); buildConfig(); } }, 'Remove this input'));
                return row;
            }));
    }
    function readPeriph() {
        const out = { servos: [], touchArrays: [], adcs: [] };
        for (const c of document.querySelectorAll('.sensor.pdev')) {
            if (c.dataset.kind === 'mech') { continue; }   // readMech's (no .pPort: it threw)
            const port = Number($('.pPort', c).value), rows = [...c.querySelectorAll('.sw')];
            if (c.dataset.kind === 'servo') {
                const tq = $('.pTorque', c).value.trim();
                out.servos.push({ port, type: $('.pType', c).value, ...(tq === '' ? {} : { torque: Number(tq) }), ...nameOf(c) });
            } else if (c.dataset.kind === 'touch') { out.touchArrays.push({ port, electrodes: rows.map((r) => readSw(r, 'channel', false)), ...nameOf(c) }); }
            else if (c.dataset.kind === 'matrix') { (out.leds = out.leds || []).push({ kind: 'matrix', port, ...nameOf(c) }); }
            else if (c.dataset.kind === 'strip') { (out.leds = out.leds || []).push({ kind: 'strip', port, count: Number($('.pCount', c).value), ...nameOf(c) }); }
            else if (c.dataset.kind === 'adc') { out.adcs.push({ port, inputs: rows.map((r) => readSw(r, 'input', true)), ...nameOf(c) }); }
        }
        return out;
    }

    /** the lowest I2C port no device of the robot has, nor one of `not` */
    function freePort(not = []) {
        const used = new Set([...not, ...hw.colorSensors.map((s) => s.port), ...(hw.distanceSensors || []).map((s) => s.port), ...(hw.imu ? [hw.imu.port] : []), ...(hw.compass ? [hw.compass.port] : []),
            ...(hw.touchArrays || []).map((s) => s.port), ...(hw.adcs || []).map((s) => s.port), ...(hw.leds || []).filter((l) => l.kind === 'matrix').map((l) => l.port)]);
        let p = 1; while (used.has(p)) { p++; }
        return p;
    }

    function nextSensor() {
        return { port: freePort(), forward: 24, left: 0, height: 8 };
    }

    function distCard(s, i) {
        // LIDAR-4b (LIDAR_SCAN.md §10.6): on a mechanism (`on`) the offsets are from its tip, in its frame, and the height
        // -100..100 (the chassis' 5..400 without it)
        const rides = s.on !== undefined && s.on !== null;
        return el('div', { class: 'sensor dist', 'data-i': String(i), 'data-name': s.name },
            el('div', { class: 't' }, `Distance sensor ${i + 1}`, el('button', { class: 'x', type: 'button', title: 'Remove this sensor', onclick: () => { readForm(); hw.distanceSensors.splice(i, 1); buildConfig(); } }, '×')),
            el('label', {}, 'I2C port', numIn(s.port, { class: 'dPort', min: 1, max: 16, step: 1 })),
            el('label', { title: 'On the chassis, or riding an arm\'s tip or a turntable\'s top: it moves with that mechanism' }, 'rides on', onSelect(s, i)),
            el('label', {}, rides ? 'forward from its tip (mm)' : 'forward', numIn(s.forward, { class: 'dFwd', min: -300, max: 300 })),
            el('label', {}, rides ? 'left from its tip (mm)' : 'left', numIn(s.left, { class: 'dLeft', min: -300, max: 300 })),
            el('label', {}, rides ? 'up from its tip (mm)' : 'height', numIn(s.height, { class: 'dH', min: rides ? -100 : 5, max: rides ? 100 : 400 })),
            el('label', {}, 'angle', numIn(s.angle, { class: 'dA', min: -180, max: 180 })),
            // TC-1 (SIMULATOR_LAB_DIST_DESIGN.md §6 "The distance sensor's cone"): the mount's tilt, and the beam
            // (M2P-90, review r3 NS-1: the three level rays do not tilt, so the field is off unless the beam is the cone)
            el('label', {}, 'tilt up', numIn(s.tilt ?? 0, { class: 'dTilt', min: -45, max: 45, ...((s.beam ?? 'rays') === 'cone' ? {} : { disabled: '' }) })),
            el('label', {}, 'beam', el('select', { class: 'dBeam', onchange: (e) => { const t = e.target.closest('.sensor').querySelector('.dTilt'); if (t) { t.disabled = e.target.value !== 'cone'; } } },
                ...[['rays', 'three rays'], ['cone', '25° cone']].map(([v, t]) => {
                const o = el('option', { value: v }, t); if ((s.beam ?? 'rays') === v) { o.selected = true; } return o; }))),
            // LIDAR-1 (docs/design/LIDAR_SCAN.md §2.3): on a servo's horn - forward / left / height are then the servo's axis
            el('label', { title: 'The sensor turns with this servo: forward / left / height are the servo axis, angle the look at its start' }, 'pan servo', panSelect(s)),
            el('label', { title: 'mm from the servo axis to the sensor, along its look' }, 'arm', numIn(s.pan?.arm ?? 0, { class: 'dPanArm', min: 0, max: 100 })),
            el('label', { title: 'The horn turns right (seen from above) as the servo angle grows' }, 'reverse', el('input', { type: 'checkbox', class: 'dPanRev', ...(s.pan?.reverse ? { checked: true } : {}) })),
        );
    }

    /** LIDAR-4b (LIDAR_SCAN.md §10.6): a mechanism as the rides-on select names it, 1-based - "mechanism 2 - arm on motor 3" */
    function mechName(m, j) {
        const has = (k) => m[k] !== undefined && m[k] !== null && m[k] !== '';
        return `mechanism ${j + 1} - ${m.type} on ${has('servo') ? `servo ${m.servo}` : has('motor') ? `motor ${m.motor}` : 'no port'}`;
    }
    /** LIDAR-4b (§10.6): a distance card's rides-on select - chassis (no key), each arm and turntable the robot has; a carrier
     *  that is no longer one (re-typed: "now a claw"; or gone: "not fitted") kept as a marked option, so readForm() keeps `on`
     *  and Apply's refusal names it, never a silent drop (LIDAR-1's stale-servo rule). Choosing one rebuilds the card (B-N3):
     *  its offsets' labels and the height's range follow */
    function onSelect(s, i) {
        const cur = s.on === undefined || s.on === null ? null : Number(s.on), ms = hw.mechanisms || [];
        const fit = ms.map((m, j) => j).filter((j) => ms[j].type === 'arm' || ms[j].type === 'turntable');
        const opts = [['', 'chassis'], ...fit.map((j) => [String(j), mechName(ms[j], j)])];
        if (cur !== null && !fit.includes(cur)) { opts.push([String(cur), ms[cur] ? `mechanism ${cur + 1} - now a ${ms[cur].type}` : `mechanism ${cur + 1} - not fitted`]); }
        // the rebuild clears the form: focus goes back to this card's new select, so a keyboard user stays where they were
        // (review lidar4b r1 S1, WCAG 2.4.3 / 2.1.1)
        const change = () => { readForm(); buildConfig(); const back = document.querySelector(`.sensor.dist[data-i="${i}"] .dOn`); if (back) { back.focus(); } };
        return el('select', { class: 'dOn', onchange: change }, ...opts.map(([v, t]) => { const o = el('option', { value: v }, t); if (String(cur ?? '') === v) { o.selected = true; } return o; }));
    }
    /** LIDAR-4b: a distance card's `on` - the select's mechanism index (chassis: no key) */
    function onOf(c) {
        const sel = c.querySelector('.dOn');
        return sel && sel.value !== '' ? { on: Number(sel.value) } : {};
    }

    /** LIDAR-1: a distance card's pan - the select's servo (none: no key), the arm (only off 0), reverse (only when on) */
    function panOf(c) {
        const sel = c.querySelector('.dPan');
        if (!sel || sel.value === '') { return {}; }
        const arm = Number($('.dPanArm', c).value);
        return { pan: { servo: Number(sel.value), ...(arm !== 0 ? { arm } : {}), ...(c.querySelector('.dPanRev')?.checked ? { reverse: true } : {}) } };
    }

    /** LIDAR-1: the pan servo select - none, each positional servo the robot has, and a pan servo it no longer has (or no
     *  longer positional: marked "continuous", build review r1 B-N5) kept as a marked option, so readForm() keeps it and
     *  Apply's refusal names it (round 2 N3) */
    function panSelect(s) {
        const cur = s.pan ? s.pan.servo : null;
        const fit = (hw.servos || []).filter((v) => v.type !== 'geekservo_cr').map((v) => v.port);
        const opts = [['', 'none'], ...fit.map((p) => [String(p), `servo ${p}`])];
        if (cur !== null && !fit.includes(cur)) { opts.push([String(cur), `servo ${cur} - ${(hw.servos || []).some((v) => v.port === cur) ? 'continuous' : 'not fitted'}`]); }
        return el('select', { class: 'dPan' }, ...opts.map(([v, t]) => { const o = el('option', { value: v }, t); if (String(cur ?? '') === v) { o.selected = true; } return o; }));
    }

    function sensorCard(s, i) {
        return el('div', { class: 'sensor', 'data-i': String(i), 'data-name': s.name },
            el('div', { class: 't' }, `Sensor ${i + 1}`, el('button', { class: 'x', type: 'button', title: 'Remove this sensor', onclick: () => { readForm(); hw.colorSensors.splice(i, 1); buildConfig(); } }, '×')),
            el('label', {}, 'I2C port', numIn(s.port, { class: 'sPort', min: 1, max: 16, step: 1 })),
            el('label', {}, 'forward', numIn(s.forward, { class: 'sFwd', min: -300, max: 300 })),
            el('label', {}, 'left', numIn(s.left, { class: 'sLeft', min: -300, max: 300 })),
            el('label', {}, 'height', numIn(s.height, { class: 'sH', min: 2, max: 80 })),
            // where it looks (SIMULATOR_WRO_DESIGN.md §4.3 8): the floor (today's), or ahead, calibrated at `cal` mm
            el('label', { title: 'down: the floor under it; forward: walls, obstacles and game objects within 30 mm ahead' }, 'facing',
                // a new facing clears cal (review W2c r2 N-2: forward's 8 mm must not stay on a sensor switched to down)
                el('select', { class: 'sFace', onchange: (ev) => { ev.target.closest('.sensor').querySelector('.sCal').value = ''; } }, ...['down', 'forward'].map((f) => { const o = el('option', { value: f }, f); if (f === (s.facing || 'down')) { o.selected = true; } return o; }))),
            // the calibration distance: white this far off reads white (forward: default 8; down: empty = the height)
            el('label', { title: 'the distance at which white reads white (mm): forward 2-25, default 8; down: empty for its height, or near an object\'s distance to read its top' }, 'cal',
                numIn(s.cal ?? '', { class: 'sCal', min: 2, max: 80, placeholder: 'auto' })),
        );
    }

    /** the configurator's cameras (camera.ts CameraConfig; design §2.1-§2.3): up to cfg.maxCameras */
    const CAM_RES = [[160, 120], [320, 240], [640, 480], [800, 600], [1280, 720]];
    function camConfig(f) {
        const max = cfg.maxCameras || 2;
        f.append(
            el('h2', {}, `Cameras (up to ${max})`),
            el('p', { class: 'sub' }, 'A camera on the robot whose picture your own program on this computer reads (OpenCV: cv2.VideoCapture). Where it sits (forward, left, height in mm from the middle of the axle, or of the four wheels), where it looks (yaw to the left, tilt down, roll, in degrees), its resolution, horizontal field of view and frame rate. Frames are timed by the simulation\'s clock, so they keep their numbers and times at every Speed.'),
        );
        const list = el('div', { style: 'display:flex;flex-direction:column;gap:8px' });
        (hw.cameras || []).forEach((c, i) => list.append(camCard(c, i)));
        f.append(list);
        const add = el('button', { class: 'btn', type: 'button', onclick: () => {
            readForm();
            const used = new Set((hw.cameras || []).map((c) => c.id));
            hw.cameras = [...(hw.cameras || []), { ...cfg.camDefault, id: used.has(1) ? 2 : 1 }];
            buildConfig();
        } }, '+ Add a camera');
        add.disabled = (hw.cameras || []).length >= max;
        const why = camRefusal({ cameras: [{}] });
        const copy = el('button', { class: 'btn', type: 'button', title: 'Copy Python lines that show the first camera\'s stream with OpenCV', onclick: () => vscode.postMessage({ type: 'copy', text: camCode(((hw.cameras || [])[0] || { id: 1 }).id), what: 'the OpenCV code for the camera stream' }) }, 'Copy OpenCV code');
        copy.disabled = !(hw.cameras || []).length;
        f.append(el('div', { class: 'actions' }, add, copy), el('p', { class: 'sub', id: 'camAddr' }, why || camAddrText()));
    }

    function camCard(c, i) {
        const P = cfg.camPresets || {};
        const sel = el('select', { class: 'cPreset' }, ...Object.entries(P).map(([id, p]) => el('option', { value: id }, p.label)), el('option', { value: 'custom' }, 'Custom'));
        sel.value = c.preset in P ? c.preset : 'custom';
        const res = el('select', { class: 'cRes' }, ...CAM_RES.map(([w, h]) => el('option', { value: `${w}x${h}` }, `${w} x ${h}`)));
        if (!CAM_RES.some(([w, h]) => w === c.width && h === c.height_px)) { res.append(el('option', { value: `${c.width}x${c.height_px}` }, `${c.width} x ${c.height_px}`)); }
        res.value = `${c.width}x${c.height_px}`;
        const fmt = el('select', { class: 'cFmt' }, el('option', { value: 'jpeg' }, 'JPEG'), el('option', { value: 'png' }, 'PNG'));
        fmt.value = c.format || 'jpeg';
        const card = el('div', { class: 'sensor cam', 'data-i': String(i), 'data-id': String(c.id), 'data-shutter': c.shutter || 'rolling' },
            el('div', { class: 't' }, `Camera ${c.id}`, el('button', { class: 'x', type: 'button', title: 'Remove this camera', onclick: () => { readForm(); hw.cameras.splice(i, 1); buildConfig(); } }, '×')),
            el('label', {}, 'model', sel),
            el('label', {}, 'forward', numIn(c.forward, { class: 'cFwd', min: -300, max: 300 })),
            el('label', {}, 'left', numIn(c.left, { class: 'cLeft', min: -300, max: 300 })),
            el('label', {}, 'height', numIn(c.height, { class: 'cH', min: 5, max: 400 })),
            el('label', {}, 'yaw', numIn(c.yaw, { class: 'cYaw', min: -180, max: 180 })),
            el('label', {}, 'tilt down', numIn(c.tilt, { class: 'cTilt', min: -90, max: 90 })),
            el('label', {}, 'roll', numIn(c.roll, { class: 'cRoll', min: -180, max: 180 })),
            el('label', {}, 'resolution', res),
            el('label', {}, 'field of view', numIn(c.hfov, { class: 'cFov', min: 10, max: 170 })),
            el('label', {}, 'fps', numIn(c.fps, { class: 'cFps', min: 1, max: 60 })),
            el('label', {}, 'latency ms', numIn(c.latencyMs, { class: 'cLat', min: 0, max: 1000 })),
            el('label', {}, 'format', fmt),
            el('label', {}, 'JPEG quality', numIn(c.quality, { class: 'cQ', min: 1, max: 100 })),
        );
        // a model fills its resolution, field of view, frame rate and shutter (editing one of them makes it Custom)
        sel.addEventListener('change', () => {
            const p = P[sel.value];
            if (!p) { return; }
            const v = `${p.width}x${p.height_px}`;
            if (![...res.options].some((o) => o.value === v)) { res.append(el('option', { value: v }, `${p.width} x ${p.height_px}`)); }
            res.value = v;
            $('.cFov', card).value = String(p.hfov); $('.cFps', card).value = String(p.fps); card.dataset.shutter = p.shutter;
        });
        return card;
    }

    /** LIDAR-3 (docs/design/LIDAR_SCAN.md §8.3, §8.5 item 4): the configurator's lidars (ld06Sim.ts LidarMount; the host
     *  validates them, validateLidars): up to cfg.maxLidars, each an id 1-4 the PC asks for, where it sits and where its
     *  0 mark looks, and how fast its head turns */
    function lidarConfig(f) {
        const max = cfg.maxLidars || 4;
        f.append(
            el('h2', {}, `Lidars (up to ${max})`),
            el('p', { class: 'sub' }, 'A 2D scanning lidar (LD06-class: 360 degrees, about 450 points a turn, 12 m) on the robot, read by your own program on this computer with evnsim.lidar(id) (the extension\'s evnsim.py). Where its centre sits (forward, left, height in mm from the middle of the axle, or of the four wheels), where its 0 mark looks (yaw, degrees to the left) and how many turns a second its head makes. Its turns are timed by the simulation\'s clock.'),
        );
        // the host cannot serve the scans (a browser page opens no port: cfg.lidarServed false) - said here, not only in
        // the log (review lidar3-1211c r3 note; mutant webNoteOff)
        if (cfg.lidarServed === false && !LM.webNoteOff) {
            f.append(el('p', { class: 'sub lidarWeb' }, 'In a browser page the scans are not served: a browser page cannot open a port. The lidar still turns here; to read it with evnsim.lidar(id), open the simulator in VS Code on the desktop.'));
        }
        const list = el('div', { style: 'display:flex;flex-direction:column;gap:8px' });
        (hw.lidars || []).forEach((l, i) => list.append(lidarCard(l, i)));
        f.append(list);
        const add = el('button', { class: 'btn', type: 'button', onclick: () => {
            readForm();
            const used = new Set((hw.lidars || []).map((l) => l.id));
            let id = 1;
            while (used.has(id)) { id++; }
            hw.lidars = [...(hw.lidars || []), { id, forward: 0, left: 0, height: 100, yaw: 0, hz: 10 }];
            buildConfig();
        } }, '+ Add a lidar');
        add.disabled = (hw.lidars || []).length >= max;
        f.append(el('div', { class: 'actions' }, add));
    }

    function lidarCard(l, i) {
        return el('div', { class: 'sensor lidar', 'data-i': String(i), 'data-id': String(l.id) },
            el('div', { class: 't' }, `Lidar ${l.id}`, el('button', { class: 'x', type: 'button', title: 'Remove this lidar', onclick: () => { readForm(); hw.lidars.splice(i, 1); buildConfig(); } }, '×')),
            el('label', {}, 'forward', numIn(l.forward, { class: 'lFwd', min: -300, max: 300 })),
            el('label', {}, 'left', numIn(l.left, { class: 'lLeft', min: -300, max: 300 })),
            el('label', {}, 'height', numIn(l.height, { class: 'lH', min: 0, max: 400 })),
            el('label', {}, 'yaw', numIn(l.yaw, { class: 'lYaw', min: -180, max: 180 })),
            el('label', {}, 'turns/s', numIn(l.hz, { class: 'lHz', min: 5, max: 13 })),
        );
    }

    /** the lidar cards, as the host's validateLidars takes them */
    function readLidars() {
        return [...document.querySelectorAll('.sensor.lidar')].map((c) => {
            const n = (s) => Number($(s, c).value);
            return { id: Number(c.dataset.id), forward: n('.lFwd'), left: n('.lLeft'), height: n('.lH'), yaw: n('.lYaw'), hz: n('.lHz') };
        });
    }

    function readCams() {
        return [...document.querySelectorAll('.sensor.cam')].map((c) => {
            const n = (s) => Number($(s, c).value);
            const [w, h] = $('.cRes', c).value.split('x').map(Number);
            return { id: Number(c.dataset.id), preset: $('.cPreset', c).value, forward: n('.cFwd'), left: n('.cLeft'), height: n('.cH'), yaw: n('.cYaw'), tilt: n('.cTilt'), roll: n('.cRoll'),
                width: w, height_px: h, hfov: n('.cFov'), fps: n('.cFps'), shutter: c.dataset.shutter, latencyMs: n('.cLat'), format: $('.cFmt', c).value, quality: n('.cQ') };
        });
    }

    /** the form's tyres: no key for the standard ones (a robot of before keeps its JSON). `ownGrip`: "My own number" is chosen,
     *  so a 1.0 typed there stays there */
    let ownGrip = false;
    /** the caster the form had before Four was chosen: back with Two */
    let casterWas = null;
    function gripOf() {
        const k = $('#fTyre').value, g = $('#fGrip');
        ownGrip = k === 'own';
        return k === '0.7' ? {} : { grip: k === '1' ? 1 : g ? Number(g.value) : hw.driveBase.grip ?? 0.7 };
    }

    /** the form made the robot in use, with a fresh Plot (another robot's Runs are not compared with its) */
    function readForm() { hw = formHw(); plotHw(); return hw; }
    /** the robot as the form has it; the robot in use and the Plot's Runs stay as they are (home458 r1 B1: a key press asks) */
    function formHw() {
        const n = (sel, root = document) => Number($(sel, root).value);
        const opt = (sel) => { const v = $(sel).value.trim(); return v === '' ? null : Number(v); };
        if ($('#fCaster')) { casterWas = opt('#fCaster'); }
        const next = {
            version: 1, name: hw.name,
            driveBase: {
                motor: $('#fMotor').value, leftPort: n('#fLeft'), rightPort: n('#fRight'),
                leftMirrored: $('#fLeftM').checked, rightMirrored: $('#fRightM').checked,
                wheelDiameter: n('#fWheel'), axleTrack: n('#fTrack'),
                ...gripOf(), ...($('#fFour').value === '4' ? { four: { wheelbase: $('#fBase') ? n('#fBase') : Math.max(100, Math.ceil(n('#fWheel')) + 10) } } : {}),
            },
            chassis: { mass: n('#fMass'), front: opt('#fFront'), rear: opt('#fRear'), width: opt('#fWidth'), height: n('#fHeight'), clearance: n('#fClear'), caster: $('#fFour').value === '4' ? null : casterWas },
            colorSensors: [...document.querySelectorAll('.sensor:not(.dist):not(.pdev):not(.cam):not(.lidar)')].map((c) => ({ port: n('.sPort', c), forward: n('.sFwd', c), left: n('.sLeft', c), height: n('.sH', c),
                // a downward sensor carries no facing / cal keys (today's robots stay as they were)
                ...(c.querySelector('.sFace')?.value === 'forward' ? { facing: 'forward' } : {}),
                ...($('.sCal', c).value.trim() !== '' ? { cal: n('.sCal', c) } : {}), ...nameOf(c) })),
            distanceSensors: [...document.querySelectorAll('.sensor.dist')].map((c) => ({ port: n('.dPort', c), forward: n('.dFwd', c), left: n('.dLeft', c), height: n('.dH', c), angle: n('.dA', c),
                // TC-1's keys only off their defaults (a stored or standard robot compares as it did)
                ...(c.querySelector('.dTilt') && c.querySelector('.dBeam')?.value === 'cone' && n('.dTilt', c) !== 0 ? { tilt: n('.dTilt', c) } : {}),
                ...(c.querySelector('.dBeam')?.value === 'cone' ? { beam: 'cone' } : {}),
                // LIDAR-4b (§10.6): the mechanism it rides (chassis: no key)
                ...onOf(c),
                // LIDAR-1 (docs/design/LIDAR_SCAN.md §2.3): the pan servo, its arm and reverse (none: no key)
                ...panOf(c), ...nameOf(c) })),
            imu: $('#fImu').checked ? { port: n('#fImuPort'), ...(hw.imu && hw.imu.name ? { name: hw.imu.name } : {}) } : null,
            ...($('#fCompass').checked ? { compass: { port: n('#fCompassPort'), ...(hw.compass && hw.compass.name ? { name: hw.compass.name } : {}) } } : {}),
            ...readPeriph(),
            mechanisms: readMech(),
            cameras: readCams(),
        };
        const sbc = readLink();
        if (sbc) { next.sbcLink = sbc; }
        // the robot file's rig (an LB-3 bench, a fixed base) kept through Apply (ARM-1; it was dropped)
        if (hw.rig && !AM.rigDrop) { next.rig = hw.rig; }
        // LIDAR-3 (LIDAR_SCAN.md §8.5 item 4): the lidar cards (a key only when there is one: a robot without keeps today's JSON)
        const lidars = readLidars();
        if (lidars.length && !LM.formDrop) { next.lidars = lidars; }
        return next;
    }

    function clearErr() { $('#cfgErr').textContent = ''; }
    /** why Apply did not take the form, brought into view: Apply is in reach from the form's top (formNote), its answers are at the end */
    function cfgNo(why) { $('#cfgErr').textContent = why; inView('#cfgErr'); }
    function inView(sel) { const e = $(sel); if (e && !e.hidden && e.scrollIntoView) { e.scrollIntoView({ block: 'nearest' }); } }
    /** the configurator's warnings on the robot applied (simPanel.ts: hardware.ts moduleOverlaps, OQ 494 - sensors closer than
     *  their 24 mm modules): a list under the form, never a refusal; none clears it */
    function cfgWarn(ws) {
        const box = $('#cfgWarn');
        if (!box) { return; }
        box.textContent = '';
        for (const w of Array.isArray(ws) ? ws : []) { box.append(el('li', {}, String(w))); }
        box.hidden = !box.childElementCount;
    }
    /** a downward colour sensor's cal over its height (hardware.ts refuses it too: review W2c r2 N-3) */
    function calRefusal(h) {
        const i = h.colorSensors.findIndex((s) => s.facing !== 'forward' && s.cal !== undefined && s.cal > s.height);
        return i < 0 ? '' : `Colour sensor ${i + 1}: its cal (${h.colorSensors[i].cal} mm) must be at most its height (${h.colorSensors[i].height} mm) when it looks down.`;
    }

    /** #351 (review smallfix r1 B1): one generator - the #setup box and Copy setup code take their text from the host's
     *  hardware.ts setupCode() (simPanel.ts 'setup-code' / 'copy-setup'), never from a copy of it here */
    function showSetup() { vscode.postMessage({ type: 'setup-code', seq: ++setupSeq, hw }); }

    /* ---- the map builder ------------------------------------------------------------------------------------ */
    // A map is tiles of the library on a 300 mm grid: { version: 1, name, tiles: [{ id, col, row, rot }], start }.
    // rot turns a tile by quarter turns counter-clockwise; a tile bigger than a cell (the long ramps) covers the cells
    // up and to the right of (col, row). The extension checks each edit (src/sim/engine/tiles.ts layoutMap) and says
    // where the line from the start goes.

    function builder() { return document.body.classList.contains('builder'); }

    /** cells a library tile covers, turned [cols, rows] */
    function cellsOf(def, rot) {
        const [pw, ph] = def.plan || def.size;
        const c = Math.round(pw / 300), r = Math.round(ph / 300);
        return rot % 2 ? [r, c] : [c, r];
    }

    function rectOf(t) { const [c, r] = cellsOf(defOf(t), t.rot); return [t.col, t.row, t.col + c, t.row + r]; }

    /* heights (tiles.ts: rampRise, rampDeg, seesawDeg, tileSpan; a bridge is a flat tile at least cfg.bridgeMin (225) mm
       clear under its cfg.slab mm slab over the top of the one under it - rules 3.2.3's 250 less 3.11.5's -10 %, 225 to
       250 warned; validateMap refuses less, so a tile put on a cell at any other height replaces what is there) */
    const S3 = cfg.seesaw || { deg: 15, t: 3 };
    const INC = cfg.incline || { ramp: 25, rampTol: 27.5, seesaw: 20, seesawTol: 22, maxDeg: 45 };
    /** a ramp's rise: its plan along the slope x tan(t.incline), else (no incline) its slope over its plan (tiles.ts rampRise) */
    function riseOf(def, t) {
        const k = (def.uphill || 0) % 2 ? 0 : 1;
        if (!isRamp(def)) { return 0; }
        if (t && t.incline !== undefined) { return def.plan[k] * Math.tan(t.incline * Math.PI / 180); }
        return Math.sqrt(Math.max(0, def.size[k] ** 2 - def.plan[k] ** 2));
    }
    /** a ramp's incline (degrees, tiles.ts rampDeg) */
    function degOf(def, t) { const k = (def.uphill || 0) % 2 ? 0 : 1; return t && t.incline !== undefined ? t.incline : Math.atan2(riseOf(def), def.plan[k]) * 180 / Math.PI; }
    function spanOf(t) {
        const def = defOf(t), z = t.z || 0;
        if (isRamp(def)) { return [z, z + riseOf(def, t)]; }
        if (t.seesaw) { return [z, z + S3.t + 300 * Math.tan((t.incline !== undefined ? t.incline : S3.deg) * Math.PI / 180)]; }
        return [z, z];
    }
    const flatOf = (t) => !isRamp(defOf(t)) && !t.seesaw;
    function stacked(a, b) {
        const sa = spanOf(a), sb = spanOf(b), slab = cfg.slab || 10, min = (cfg.bridgeMin || 225) - 1e-9;
        return (flatOf(a) && sa[0] - slab - sb[1] >= min) || (flatOf(b) && sb[0] - slab - sa[1] >= min);
    }

    function overlaps(a, b) {
        const p = rectOf(a), q = rectOf(b);
        return p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3] && !stacked(a, b);
    }

    /** the draft's tile on this cell (its index), or -1: the highest one there (`low`: the lowest, under a bridge) */
    function tileAt(col, row, low) {
        let best = -1;
        draft.tiles.forEach((t, i) => {
            const r = rectOf(t);
            if (!(col >= r[0] && col < r[2] && row >= r[1] && row < r[3])) { return; }
            if (best < 0 || (low ? spanOf(t)[1] < spanOf(draft.tiles[best])[1] : spanOf(t)[1] > spanOf(draft.tiles[best])[1])) { best = i; }
        });
        return best;
    }

    /** a tile's height along one side of its footprint (S, E, N, W): a ramp's at its low and high ends, undefined
     *  along its sides; a seesaw's at its base (where the robot crosses onto it and off it) */
    function edgeZ(t, side) {
        const def = defOf(t), z = t.z || 0;
        if (!isRamp(def)) { return z; }
        const a = ALONG[upOf(t)];
        const high = a[1] > 0 ? 'N' : a[1] < 0 ? 'S' : a[0] > 0 ? 'E' : 'W';
        const low = { N: 'S', S: 'N', E: 'W', W: 'E' }[high];
        return side === high ? z + riseOf(def, t) : side === low ? z : undefined;
    }

    /** the height a new tile takes where it is placed: the height of the tile next to it where they meet (the selected
     *  tile's first - the one just placed - then the lowest: a bridge over a neighbour does not lift it), so a raised
     *  course or a ramp carries on at its level */
    function autoZ(id, col, row, rot) {
        const t = { id, col, row, rot, z: 0 };
        const r = rectOf(t);
        const opp = { N: 'S', S: 'N', E: 'W', W: 'E' };
        const cands = [];
        const look = (c, w, side) => {
            draft.tiles.forEach((o, i) => {
                const q = rectOf(o);
                if (!(c >= q[0] && c < q[2] && w >= q[1] && w < q[3])) { return; }
                const h = edgeZ(o, opp[side]);
                if (h === undefined) { return; }
                // the new tile's own side there: a ramp's low end starts at h, its high end ends at it
                const mine = edgeZ(t, side);
                if (mine === undefined) { return; }
                cands.push({ i, z: h - mine });
            });
        };
        for (let c = r[0]; c < r[2]; c++) { look(c, r[3], 'N'); look(c, r[1] - 1, 'S'); }
        for (let w = r[1]; w < r[3]; w++) { look(r[2], w, 'E'); look(r[0] - 1, w, 'W'); }
        const pref = cands.find((c) => c.i === sel) || cands.sort((a, b) => a.z - b.z)[0];
        return pref ? Math.max(0, Math.round(pref.z * 100) / 100) : 0;
    }

    /** the top of the highest tile under a point (`low`: the lowest, under a bridge): what an object put there lies on */
    function supportZ(x, y, low) {
        let best = low ? Infinity : 0;
        for (const t of draft.tiles) {
            const r = rectOf(t);
            if (x < r[0] * 300 || x > r[2] * 300 || y < r[1] * 300 || y > r[3] * 300 || t.seesaw) { continue; }
            const def = defOf(t), z = t.z || 0;
            let h = z;
            if (isRamp(def)) {
                const a = ALONG[upOf(t)], len = a[0] ? (r[2] - r[0]) * 300 : (r[3] - r[1]) * 300;
                const from = a[0] > 0 ? x - r[0] * 300 : a[0] < 0 ? r[2] * 300 - x : a[1] > 0 ? y - r[1] * 300 : r[3] * 300 - y;
                h = z + riseOf(def, t) * from / len;
            }
            best = low ? Math.min(best, h) : Math.max(best, h);
        }
        const z = draft.zone;
        if (z && zoneHas(Math.floor(x / 300), Math.floor(y / 300))) { best = low ? Math.min(best, z.z || 0) : Math.max(best, z.z || 0); }
        return isFinite(best) ? Math.round(best * 10) / 10 : 0;
    }

    /** a tile's top at a point, the tile at another place (where it was before a drag) */
    function supportZAt(t, x, y, at) {
        const def = defOf(t), z = t.z || 0;
        if (!isRamp(def)) { return z; }
        const r = rectOf({ ...t, ...at });
        const a = ALONG[upOf(t)], len = a[0] ? (r[2] - r[0]) * 300 : (r[3] - r[1]) * 300;
        const from = a[0] > 0 ? x - r[0] * 300 : a[0] < 0 ? r[2] * 300 - x : a[1] > 0 ? y - r[1] * 300 : r[3] * 300 - y;
        return z + riseOf(def, t) * from / len;
    }

    /** lay a tile flat or as a ramp, or turn its slope (`change` edits t.ramp), its objects re-seated on its new top as
     *  placing them seats them (review rcjslope r1 S2: a bump placed before Ramp was ticked stayed at the flat height,
     *  buried in the slope): an object on it is one within its footprint lying on its old top (within 21 mm, as a drag) */
    function reslope(t, change) {
        const r = rectOf(t);
        const on = (draft.objects || []).filter((o) => o.x >= r[0] * 300 && o.x < r[2] * 300 && o.y >= r[1] * 300 && o.y < r[3] * 300 && Math.abs((o.z || 0) - supportZAt(t, o.x, o.y, {})) < 21);
        change();
        for (const o of on) { o.z = Math.round(supportZAt(t, o.x, o.y, {}) * 10) / 10; }
    }

    /* ---- the objects: obstacles, speed bumps, debris (tiles.ts MapObject) ---- */
    const snap5 = (v) => Math.round(v / 5) * 5;
    const OBJ_DEFAULTS = {
        obstacle: { shape: 'box', w: 100, d: 60, h: 150, mass: 2000, rot: 0 },
        bump: { length: 250, width: 30, height: 10, rot: 0 },
        debris: { length: 60, diameter: 3, rot: 30 },
        // victims (rules 3.10, victims.ts): the key is the button's, the type the map's
        live: { type: 'victim', kind: 'live', rot: 0 }, dead: { type: 'victim', kind: 'dead', rot: 0 },
        fake: { type: 'fakeVictim', form: 'ball', look: 'live', rot: 0 }, image: { type: 'fakeVictim', form: 'image', look: 'live', rot: 0 },
    };
    /** a victim's or a fake's radius (victims.ts victimRadius) and colour in the builder */
    const VIC = { r: (o) => o.radius || (o.type === 'victim' ? 22.5 : o.form === 'image' ? 22.5 : 15), css: (o) => (o.type === 'victim' ? (o.kind === 'live' ? '#c8ccd2' : '#141414') : o.form === 'image' ? (o.look === 'live' ? '#9a9fa5' : '#111') : (o.look === 'live' ? '#a3a7ab' : '#262626')) };
    const isVic = (o) => o.type === 'victim' || o.type === 'fakeVictim';

    /* ---- the Studio (src/sim/engine/studio.ts; lane studio422): a map of paper, pictures and things, no line ---------------- */
    const STU = cfg.studio || { looks: {}, floor: [0, 0, 0, 0] };
    const thingId = () => (pickObj && pickObj.startsWith('thing:') ? pickObj.slice(6) : undefined);
    const thingNew = (look, x, y) => { const k = STU.looks[look]; return { type: 'obstacle', x, y, rot: 0, shape: k.shape, w: k.w, d: k.d, h: k.h, mass: k.mass, look }; };
    const thingName = (o) => (STU.looks[o.look] || { name: 'Thing' }).name;
    /** where the next thing goes when its place is typed, not clicked */
    let thingAt = { x: 750, y: 750 };
    /** the paper and its edge */
    function studioPaper([x0, y0, x1, y1]) {
        ctx.fillStyle = '#ffffff'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.strokeStyle = 'rgba(90,79,64,0.7)'; ctx.lineWidth = 6; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    }
    const thingBox = (o) => {
        const pts = objOutline(o), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
        return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    };
    const inCell = (o, col, row) => { const b = thingBox(o); return b[0] < col * 300 + 299.9 && b[2] > col * 300 + 0.1 && b[1] < row * 300 + 299.9 && b[3] > row * 300 + 0.1; };
    /** why this thing does not go there ('' : it may), as tiles.ts checkStudio */
    function thingBlocked(o) {
        const b = thingBox(o), f = STU.floor, s = draft.start || { col: 0, row: 0 };
        if (![o.x, o.y].every(Number.isFinite) || b[0] < f[0] - 0.1 || b[1] < f[1] - 0.1 || b[2] > f[2] + 0.1 || b[3] > f[3] + 0.1) { return `That is off the paper: it is ${f[2]} x ${f[3]} mm.`; }
        if ((draft.objects || []).some((q) => q !== o && Math.abs(q.x - o.x) < 30 && Math.abs(q.y - o.y) < 30)) { return 'A thing is there already.'; }
        return inCell(o, s.col, s.row) ? 'The robot starts there: put the thing on another cell, or set the start on another cell.' : '';
    }
    function placeThing(look, x, y) {
        const o = thingNew(look, snap5(x), snap5(y)), why = thingBlocked(o);
        if (why) { mapPane(); $('#mapErr').textContent = why; return; }
        draft.objects = [...(draft.objects || []), o];
        edited();
        say(`${thingName(o)} placed at (${o.x}, ${o.y}).`);
    }
    function moveThing(o, x, y, from) {
        const at = from || { x: o.x, y: o.y };
        o.x = x; o.y = y;
        const why = thingBlocked(o);
        if (why) { o.x = at.x; o.y = at.y; mapPane(); $('#mapErr').textContent = why; draw(); return; }
        edited();
    }
    /** what a studio start may not be ('' : it may): a cell of the paper with no thing on it */
    const startBlocked = (col, row) => (![col, row].every(Number.isInteger) || col < 0 || row < 0 || col * 300 >= STU.floor[2] || row * 300 >= STU.floor[3] ? 'The start goes on the paper.'
        : (draft.objects || []).some((o) => inCell(o, col, row)) ? 'A thing is on that cell: the start goes on a cell with no thing.' : '');
    /** the builder's parts of a route map or of a studio: `data-for` on each says which it is for */
    function studioUi() {
        for (const e of document.querySelectorAll('#mapPane [data-for]')) { e.hidden = (e.dataset.for === 'studio') !== !!draft.studio; }
        if (draft.studio) {
            for (const b of document.querySelectorAll('#things button')) { toggled(b, b.dataset.look === thingId()); }
            const s = $('#mapThings'), have = draft.objects || [];
            s.textContent = '';
            s.append(el('option', { value: '' }, have.length ? `Choose one of ${have.length}` : 'None yet'), ...have.map((o, i) => el('option', { value: String(i) }, `${thingName(o)} (${o.x}, ${o.y})`)));
            s.value = selObj === undefined ? '' : String(selObj);
            s.disabled = !have.length;
        }
    }
    /** a studio's report: what is on it, in words; no line to measure and no contest's rule to quote */
    function studioReport(box) {
        const n = {};
        for (const o of draft.objects || []) { n[o.look] = (n[o.look] || 0) + 1; }
        const pics = (draft.pictures || []).length;
        const parts = [...Object.keys(STU.looks).filter((k) => n[k]).map((k) => `${n[k]} ${n[k] === 1 ? STU.looks[k].name.toLowerCase() : STU.looks[k].more}`), ...(pics ? [`${pics} picture${pics === 1 ? '' : 's'}`] : [])];
        if (mapInfo && !mapInfo.ok) { box.append(el('p', { class: 'err' }, mapInfo.error)); }
        box.append(el('p', {}, parts.length ? `On this floor: ${parts.join(', ')}.` : 'An empty floor: put a thing or a picture on it.'));
        if (parts.length) { box.append(el('p', { class: 'sub' }, 'The robot bumps into things, and its distance sensor sees them. It does not see the pictures.')); }
    }

    /* ---- floor pictures (#429 rec 8, maps16-1222q; tiles.ts MapPicture): one picture on one empty cell -------------- */
    const FP = self.evnFloorPictures;
    const picId = () => (pickObj && pickObj.startsWith('picture:') ? pickObj.slice(8) : undefined);
    const picWord = (id) => (FP ? FP.word(id) : id);
    const picAt = (col, row) => (draft.pictures || []).findIndex((q) => q.col === col && q.row === row);
    /** is a picture under these cells [col0, row0, col1, row1]? */
    const picsUnder = (r) => (draft.pictures || []).some((q) => q.col >= r[0] && q.col < r[2] && q.row >= r[1] && q.row < r[3]);
    const PIC_THERE = 'A picture is there: move or remove the picture first.';
    const noCell = (col, row) => (!Number.isInteger(col) || !Number.isInteger(row) || Math.abs(col) > 60 || Math.abs(row) > 60 ? 'A cell\'s column and row are whole numbers from -60 to 60.' : '');
    /** why no picture goes on this cell ('' : it may), `but` a picture's own index */
    function picBlocked(col, row, but = -1) {
        if (noCell(col, row)) { return noCell(col, row); }
        const k = picAt(col, row);
        if (draft.studio && (col < 0 || row < 0 || col * 300 >= STU.floor[2] || row * 300 >= STU.floor[3])) { return 'That cell is off the paper.'; }
        if (tileAt(col, row) >= 0 || zoneHas(col, row) || (k >= 0 && k !== but)) { return `Cell (${col}, ${row}) is not empty: a picture has a cell of its own.`; }
        return '';
    }
    function placePic(id, col, row) {
        const why = picBlocked(col, row);
        if (why) { $('#mapErr').textContent = why; mapPane(); return; }
        draft.pictures = [...(draft.pictures || []), { picture: id, col, row }];
        edited();
        say(`${picWord(id)} placed at (${col}, ${row}).`);
    }
    function movePic(i, col, row) {
        const why = picBlocked(col, row, i);
        if (why) { mapPane(); $('#mapErr').textContent = why; draw(); return; }
        draft.pictures[i].col = col; draft.pictures[i].row = row;
        edited();
    }
    function removePic(i) {
        draft.pictures.splice(i, 1);
        if (!draft.pictures.length) { delete draft.pictures; }
        selPic = undefined;
        edited();
    }

    function placeObject(type, x, y, low) {
        if (picId()) { placePic(picId(), Math.floor(x / 300), Math.floor(y / 300)); return; }
        if (thingId()) { placeThing(thingId(), x, y); return; }
        draft.objects = draft.objects || [];
        // seated where it is put (the snapped point: on a slope the click's own point is up to 1 mm off)
        const o = { type, x: snap5(x), y: snap5(y), ...OBJ_DEFAULTS[type] };
        o.z = supportZ(o.x, o.y, low);
        draft.objects.push(o);
        selObj = draft.objects.length - 1; sel = undefined; selZone = false;
        edited();
    }

    function rotateObject(i, d) {
        const o = draft.objects[i];
        o.rot = (((o.rot || 0) + 15 * d) % 360 + 360) % 360;
        if (o.rot > 180) { o.rot -= 360; }
        edited();
    }

    function removeObject(i) {
        draft.objects.splice(i, 1);
        if (!draft.objects.length) { delete draft.objects; }
        selObj = undefined;
        edited();
    }

    /** an object's outline seen from above (a cylinder: a 20-gon) */
    function objOutline(o) {
        const a = (o.rot || 0) * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
        let local;
        if ((o.type === 'obstacle' && o.shape === 'cylinder') || o.type === 'ball' || isVic(o)) { const r = o.type === 'ball' ? o.radius : isVic(o) ? VIC.r(o) : o.w / 2; local = Array.from({ length: 20 }, (_, k) => [r * Math.cos(k * Math.PI / 10), r * Math.sin(k * Math.PI / 10)]); }
        else {
            const hl = o.type === 'obstacle' ? o.w / 2 : o.length / 2;
            const hw = o.type === 'obstacle' ? o.d / 2 : (o.type === 'bump' ? o.width : o.diameter) / 2;
            local = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]];
        }
        return local.map(([u, v]) => [o.x + u * c - v * sn, o.y + u * sn + v * c]);
    }

    /** the object under a point (the last one drawn first; a thin one is grabbed within 8 mm) */
    function objectAt(x, y) {
        const list = draft.objects || [];
        for (let i = list.length - 1; i >= 0; i--) {
            const o = list[i];
            const a = -(o.rot || 0) * Math.PI / 180;
            const u = (x - o.x) * Math.cos(a) - (y - o.y) * Math.sin(a), v = (x - o.x) * Math.sin(a) + (y - o.y) * Math.cos(a);
            if (o.type === 'ball' || isVic(o)) {
                if (Math.hypot(u, v) <= (isVic(o) ? VIC.r(o) : o.radius)) { return i; }
            } else if (o.type === 'obstacle') {
                if (o.shape === 'cylinder' ? Math.hypot(u, v) <= o.w / 2 : Math.abs(u) <= o.w / 2 && Math.abs(v) <= o.d / 2) { return i; }
            } else {
                const hw = Math.max(8, (o.type === 'bump' ? o.width : o.diameter) / 2);
                if (Math.abs(u) <= o.length / 2 && Math.abs(v) <= hw) { return i; }
            }
        }
        return -1;
    }

    /* ---- the evacuation zone (tiles.ts EvacZone; zoneGeometry lays it out, drawn here the same way) ---- */
    // { col, row, cols, rows, z, entrance: { side, k }, exit: { side, k }, red, green, wallH, wall }: 4 x 3 cells (or
    // 3 x 4) of the grid, 1200 x 900 with its walls (inside them: nothing reaches the cells round it)
    const ZN = cfg.zone || { wallT: 20, wallH: 100, maxWallH: 300, point: 300, pointT: 10, stripL: 250, stripW: 25, colors: { white: '#f2f2ee' } };
    const SIDE_NAME = { S: 'bottom', E: 'right', N: 'top', W: 'left' };
    const CORNER_NAME = { SW: 'bottom left', SE: 'bottom right', NE: 'top right', NW: 'top left' };
    const ZONE_NEW = { cols: 4, rows: 3, entrance: { side: 'S', k: 1 }, exit: { side: 'N', k: 2 }, red: 'NW', green: 'SE' };

    function zoneRect(z) { return [z.col * 300, z.row * 300, (z.col + z.cols) * 300, (z.row + z.rows) * 300]; }
    function zoneHas(col, row) { const z = draft.zone; return !!z && col >= z.col && col < z.col + z.cols && row >= z.row && row < z.row + z.rows; }
    /** a tile on the zone's cells (nothing goes there) */
    function zoneOver(z, t) { const r = rectOf(t); return r[0] < z.col + z.cols && z.col < r[2] && r[1] < z.row + z.rows && z.row < r[3]; }
    function zoneBlocked(z) { return draft.tiles.some((t) => zoneOver(z, t)) || picsUnder([z.col, z.row, z.col + z.cols, z.row + z.rows]); }
    const ZONE_FULL = 'The evacuation zone goes on empty cells: move or remove the tiles and pictures there first.';

    /** put the zone down with its bottom-left cell here (the draft's moved, what lies in it with it) */
    function placeZone(col, row) {
        zoneMode = false;
        const z = draft.zone ? { ...draft.zone, col, row } : { col, row, ...JSON.parse(JSON.stringify(ZONE_NEW)) };
        if (zoneBlocked(z)) { $('#mapErr').textContent = ZONE_FULL; mapPane(); draw(); return; }
        if (draft.zone) {
            const r = zoneRect(draft.zone), dx = (col - draft.zone.col) * 300, dy = (row - draft.zone.row) * 300;
            for (const o of draft.objects || []) { if (o.x > r[0] && o.x < r[2] && o.y > r[1] && o.y < r[3]) { o.x += dx; o.y += dy; } }
        }
        draft.zone = z;
        selZone = true; sel = undefined; selObj = undefined;
        edited();
    }

    /** the zone turned a quarter turn counter-clockwise about its bottom-left cell: its doorways and evacuation points
     *  and what lies in it with it (a 4 x 3 zone becomes 3 x 4): a point (u, v) from its bottom-left corner goes to
     *  (300 rows - v, u) */
    function rotateZone() {
        const z = draft.zone, R = z.rows;
        const door = (d) => ({ S: { side: 'E', k: d.k }, E: { side: 'N', k: R - 1 - d.k }, N: { side: 'W', k: d.k }, W: { side: 'S', k: R - 1 - d.k } })[d.side];
        const corner = { SW: 'SE', SE: 'NE', NE: 'NW', NW: 'SW' };
        const t = { ...z, cols: z.rows, rows: z.cols, entrance: door(z.entrance), exit: door(z.exit), red: corner[z.red], green: corner[z.green] };
        if (zoneBlocked(t)) { $('#mapErr').textContent = ZONE_FULL; mapPane(); return; }
        const r = zoneRect(z);
        for (const o of draft.objects || []) {
            if (!(o.x > r[0] && o.x < r[2] && o.y > r[1] && o.y < r[3])) { continue; }
            const u = o.x - r[0], v = o.y - r[1];
            o.x = r[0] + R * 300 - v; o.y = r[1] + u;
            o.rot = ((((o.rot || 0) + 90) % 360) + 360) % 360;
            if (o.rot > 180) { o.rot -= 360; }
        }
        draft.zone = t;
        edited();
    }

    function removeZone() { delete draft.zone; selZone = false; edited(); }

    /** what the zone is made of seen from above (tiles.ts zoneGeometry): its walls inside its outline (polygons) and
     *  their colour, its strips, its evacuation points, its doorways */
    function zoneParts(z) {
        const [x0, y0, x1, y1] = zoneRect(z), T = ZN.wallT;
        const sides = {
            S: { from: [x0, y0], along: [1, 0], inward: [0, 1], n: z.cols }, N: { from: [x0, y1], along: [1, 0], inward: [0, -1], n: z.cols },
            W: { from: [x0, y0], along: [0, 1], inward: [1, 0], n: z.rows }, E: { from: [x1, y0], along: [0, 1], inward: [-1, 0], n: z.rows },
        };
        const at = (s, u, w) => [s.from[0] + s.along[0] * u + s.inward[0] * w, s.from[1] + s.along[1] * u + s.inward[1] * w];
        const walls = [];
        for (const side of ['S', 'E', 'N', 'W']) {
            const s = sides[side];
            const open = new Set([z.entrance, z.exit].filter((d) => d && d.side === side).map((d) => d.k));
            for (let k = 0; k < s.n; k++) {
                if (open.has(k)) { continue; }
                let e = k;
                while (e + 1 < s.n && !open.has(e + 1)) { e++; }
                const u0 = k * 300, u1 = (e + 1) * 300;
                walls.push([at(s, u0, 0), at(s, u1, 0), at(s, u1, T), at(s, u0, T)]);
                k = e;
            }
        }
        const door = (d, which) => { const s = sides[d.side], m = (d.k + 0.5) * 300, h = ZN.stripL / 2; return { which, mid: at(s, m, 0), inward: s.inward, strip: [at(s, m - h, 0), at(s, m + h, 0), at(s, m + h, ZN.stripW), at(s, m - h, ZN.stripW)] }; };
        const corner = { SW: [x0 + T, y0 + T], SE: [x1 - T, y0 + T], NE: [x1 - T, y1 - T], NW: [x0 + T, y1 - T] };
        const into = { SW: [[1, 0], [0, 1]], SE: [[-1, 0], [0, 1]], NE: [[-1, 0], [0, -1]], NW: [[1, 0], [0, -1]] };
        const points = [[z.red, '#e8231e'], [z.green, '#2e9e4a']].filter(([c]) => corner[c]).map(([c, css]) => {
            const p = corner[c], [u, v] = into[c];
            return { css, pts: [p, [p[0] + u[0] * ZN.point, p[1] + u[1] * ZN.point], [p[0] + v[0] * ZN.point, p[1] + v[1] * ZN.point]] };
        });
        return { rect: [x0, y0, x1, y1], walls, color: (ZN.colors || {})[z.wall || 'white'] || '#f2f2ee', doors: [door(z.entrance, 'entrance'), door(z.exit, 'exit')], points };
    }

    /** the zone as the builder shows it: its floor, its strips, its evacuation points, its walls, its doorways named */
    function drawZone(z, selected, ghost) {
        const q = zoneParts(z), [x0, y0, x1, y1] = q.rect, px = 1 / view.k / dpr;
        ctx.globalAlpha = ghost ? 0.55 : 1;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        for (const d of q.doors) { ctx.fillStyle = d.which === 'entrance' ? '#b9c0c8' : '#111'; poly(d.strip); ctx.fill(); }
        for (const p of q.points) {
            // its walls: a band inside its outline (each the evacuation point's colour, the floor inside them hollow)
            ctx.save(); poly(p.pts); ctx.clip();
            ctx.fillStyle = p.css; ctx.globalAlpha = (ghost ? 0.55 : 1) * 0.12; ctx.fill();
            ctx.globalAlpha = ghost ? 0.55 : 1; ctx.strokeStyle = p.css; ctx.lineWidth = 2 * ZN.pointT; poly(p.pts); ctx.stroke();
            ctx.restore();
        }
        ctx.fillStyle = q.color; ctx.strokeStyle = 'rgba(40,40,40,0.8)'; ctx.lineWidth = Math.max(1, 1.2 * px);
        for (const w of q.walls) { poly(w); ctx.fill(); ctx.stroke(); }
        for (const d of q.doors) { label(d.which, d.mid[0] + d.inward[0] * 60, d.mid[1] + d.inward[1] * 60, '#7f715c'); }
        label('Evacuation zone', (x0 + x1) / 2, (y0 + y1) / 2, '#7f715c', 13);
        if (z.z) { label(`${Math.round(z.z)} mm`, (x0 + x1) / 2, (y0 + y1) / 2 - 60, '#7f715c'); }
        if (selected) { ctx.strokeStyle = '#a8977b'; ctx.lineWidth = 6 * px; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0); }
        ctx.globalAlpha = 1;
    }

    function draftBounds() {
        if (draft.studio) { return [-150, -150, STU.floor[2] + 150, STU.floor[3] + 150]; }
        const rs = draft.tiles.map((t) => rectOf(t));
        if (draft.zone) { const z = draft.zone; rs.push([z.col, z.row, z.col + z.cols, z.row + z.rows]); }
        for (const q of draft.pictures || []) { rs.push([q.col, q.row, q.col + 1, q.row + 1]); }
        if (!rs.length) { return [-150, -150, 1650, 1650]; }
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const r of rs) { x0 = Math.min(x0, r[0]); y0 = Math.min(y0, r[1]); x1 = Math.max(x1, r[2]); y1 = Math.max(y1, r[3]); }
        return [x0 * 300 - 450, y0 * 300 - 450, x1 * 300 + 450, y1 * 300 + 450];
    }

    function placeTile(id, col, row, rot) {
        const t = { id, col, row, rot };
        if (draft.zone && zoneOver(draft.zone, t)) { $('#mapErr').textContent = 'The evacuation zone is there: a tile goes beside it (its doorways are where the line comes in and goes out).'; mapPane(); return; }
        if (picsUnder(rectOf(t))) { $('#mapErr').textContent = PIC_THERE; mapPane(); return; }
        const z = autoZ(id, col, row, rot);
        if (z > 0) { t.z = z; }
        // what was on those cells goes
        draft.tiles = draft.tiles.filter((o) => !overlaps(o, t));
        draft.tiles.push(t);
        sel = draft.tiles.length - 1; selZone = false;
        edited();
    }

    /** tile i was at `from` and is let go where it is now: dragged there, or its cell typed (mapProps). Back where it was, with
     *  the reason, where another tile, a picture or the evacuation zone is */
    function dropTile(i, from) {
        const t = draft.tiles[i], back = (why) => { t.col = from.col; t.row = from.row; $('#mapErr').textContent = why; mapPane(); draw(); };
        if (t.col === from.col && t.row === from.row) { return; }
        // review rcjnotes r1 N4: a tile dragged onto another is put back, never replacing it (no undo here)
        const hit = tileHit(i);
        if (hit) { back(`#${defOf(hit).id} is on that cell: a tile moved there does not replace it. ${REPLACE_HOW}`); return; }
        if (picsUnder(rectOf(t))) { back(PIC_THERE); return; }
        if (draft.zone && zoneOver(draft.zone, t)) { back('The evacuation zone is there: a tile goes beside it.'); return; }
        // what lies on it goes with it
        const r = rectOf({ ...t, col: from.col, row: from.row }), dx = (t.col - from.col) * 300, dy = (t.row - from.row) * 300;
        for (const o of draft.objects || []) {
            if (o.x >= r[0] * 300 && o.x < r[2] * 300 && o.y >= r[1] * 300 && o.y < r[3] * 300 && Math.abs((o.z || 0) - supportZAt(t, o.x, o.y, from)) < 21) { o.x += dx; o.y += dy; }
        }
        sel = i;
        edited();
    }

    function rotateTile(i, d) {
        const t = draft.tiles[i];
        t.rot = (t.rot + d) % 4;
        // not onto the evacuation zone (a long ramp turned beside it: review evaczone r1 S3)
        if (draft.zone && zoneOver(draft.zone, t)) { t.rot = (t.rot + 4 - d) % 4; $('#mapErr').textContent = 'The evacuation zone is there: turned, the tile would lie on it.'; mapPane(); return; }
        if (picsUnder(rectOf(t))) { t.rot = (t.rot + 4 - d) % 4; $('#mapErr').textContent = PIC_THERE; mapPane(); return; }
        // review rcjnotes r1 N4: a turn that would lie on another tile is refused, never replacing it (no undo here)
        const hit = tileHit(i);
        if (hit) { t.rot = (t.rot + 4 - d) % 4; $('#mapErr').textContent = `Turned, #${defOf(t).id} would lie on #${defOf(hit).id}: a turn does not replace a tile. ${REPLACE_HOW}`; mapPane(); draw(); return; }
        sel = i;
        edited();
    }

    /** review rcjnotes r1 N4 (the class of rcjangle r2 S1): a move, turn or Height edit never deletes a tile (the map
     *  builder has no undo); only placement replaces (r1 B1). The tile tile i would lie on, or undefined */
    function tileHit(i) { const t = draft.tiles[i]; return draft.tiles.find((o, j) => j !== i && overlaps(o, t)); }
    const REPLACE_HOW = 'To replace that tile, pick this one in the list and put it on the cell.';

    function removeTile(i) {
        draft.tiles.splice(i, 1);
        sel = undefined;
        edited();
    }

    /** the selected tile's height, or a seesaw or not */
    function setTileZ(i, z) {
        const t = draft.tiles[i];
        if (!(z >= 0)) { return; }
        const z0 = t.z;
        if (z > 0) { t.z = Math.round(z * 100) / 100; } else { delete t.z; }
        // review rcjangle r2 S1: a Height edit never deletes the tile it would leave less than a bridge's clearance from
        // (the map builder has no undo); refused, the tile kept at its old height, why said. Placement replaces (r1 B1)
        const hit = draft.tiles.find((o, j) => j !== i && overlaps(o, t));
        if (hit) {
            if (z0 === undefined) { delete t.z; } else { t.z = z0; }
            const slab = cfg.slab || 10, min = cfg.bridgeMin || 225, so = spanOf(hit), st = spanOf(t);
            const mm = (v) => `${Math.round(v * 100) / 100} mm`;
            // review rcjnotes r1 N3: every bound that can hold is named, the old side's first - under the other tile
            // (it flat, this tile's top at most its floor - slab - clearance, its own floor not below 0) and over it
            // (this tile flat, its floor at least the other's top + slab + clearance, within the field's 1000 mm)
            const under = flatOf(hit) && so[0] - slab - min >= st[1] - st[0] ? `this tile's top at most ${mm(so[0] - slab - min)} up` : '';
            const over = flatOf(t) && so[1] + slab + min <= 1000 ? `this tile at least ${mm(so[1] + slab + min)} up` : '';
            const need = (so[0] >= st[0] ? [under, over] : [over, under]).filter(Boolean).join(' or ') || 'it cannot lie under or over that tile';
            $('#mapErr').textContent = `#${defOf(hit).id} is on that cell at ${mm(so[0])}: ${min} mm clear under a ${slab} mm slab is the least for a bridge (${need}). To replace that tile, put this one on the cell.`;
            mapPane(); draw();
            return;
        }
        const keep = draft.tiles.filter((o, j) => j === i || !overlaps(o, t));
        sel = keep.indexOf(t);
        draft.tiles = keep;
        edited();
    }

    /** the start: the side of the cell nearest the click (or a start tile's own start, near its middle) */
    function setStart(x, y) {
        const col = Math.floor(x / 300), row = Math.floor(y / 300);
        const i = tileAt(col, row);
        startMode = false;
        // a map of pictures alone starts on a picture's cell (tiles.ts pictureStart); one with tiles on a tile
        const onPic = i < 0 && !draft.tiles.length && (draft.studio || picAt(col, row) >= 0);
        if (draft.studio) { const why = startBlocked(col, row); if (why) { mapPane(); $('#mapErr').textContent = why; draw(); return; } }
        if (i < 0 && !onPic) { $('#mapErr').textContent = draft.tiles.length || !draft.pictures ? 'The start goes on a tile.' : 'The start goes on a picture.'; mapPane(); return; }
        const u = x - col * 300, v = y - row * 300;
        const def = onPic ? {} : defOf(draft.tiles[i]);
        let side;
        if (def.role === 'start' && Math.abs(u - 150) < 90 && Math.abs(v - 150) < 90) { side = 'C'; }
        else { side = [['S', v], ['N', 300 - v], ['W', u], ['E', 300 - u]].sort((a, b) => a[1] - b[1])[0][0]; }
        draft.start = { col, row, side };
        edited();
    }

    /** the marker place nearest the click (within 20 mm) on the tile there: put a marker down, or take it up */
    function toggleMarker(x, y) {
        const i = tileAt(Math.floor(x / 300), Math.floor(y / 300));
        if (i < 0) { return; }
        const t = draft.tiles[i], def = defOf(t);
        if (def.custom) { $('#mapErr').textContent = `${def.id}'s markers are printed on it: select it and Edit tile.`; return; }
        // the click in the tile's frame: undo its placement (turn, then a ramp's scale)
        const [w, h] = def.size, [pw, ph] = def.plan || def.size;
        let u = x - t.col * 300, v = y - t.row * 300;
        [u, v] = t.rot === 1 ? [v, ph - u] : t.rot === 2 ? [pw - u, ph - v] : t.rot === 3 ? [pw - v, u] : [u, v];
        u *= w / pw; v *= h / ph;
        let best = -1, bd = 20;
        (def.markers || []).forEach((m, k) => { const d = Math.hypot(m.at[0] - u, m.at[1] - v); if (d < bd) { bd = d; best = k; } });
        if (best < 0) { $('#mapErr').textContent = def.markers ? 'Click one of the dashed squares: a green marker goes in the corner of a junction.' : `#${def.id} has no junction for a green marker.`; return; }
        const g = new Set(t.green || []);
        if (g.has(best)) { g.delete(best); } else { g.add(best); }
        t.green = [...g].sort((a, b) => a - b);
        if (!t.green.length) { delete t.green; }
        // one selection at a time (review evaczone r1 B1: a zone left selected took a Delete meant for this tile)
        sel = i; selObj = undefined; selZone = false;
        edited();
    }

    /** after every edit: ask the extension what the map makes, mark it unsaved, redraw */
    function edited() {
        dirty = true;
        $('#mapErr').textContent = '';
        checkSoon();
        palette();
        mapPane();
        draw();
    }

    function checkSoon() {
        clearTimeout(checkTimer);
        checkTimer = setTimeout(() => { mapSeq++; vscode.postMessage({ type: 'map-check', seq: mapSeq, map: draft }); }, 120);
    }

    function loadDraft(m, unsaved) {
        draft = JSON.parse(JSON.stringify(m));
        draft.version = 1;
        if (!Array.isArray(draft.tiles)) { draft.tiles = []; }
        dirty = !!unsaved;
        if (TE.on) { teClose(); }
        sel = undefined; pick = undefined; startMode = false; greenMode = false; mapInfo = undefined; pickObj = undefined; selObj = undefined; zoneMode = false; selZone = false; selPic = undefined;
        $('#mapName').value = draft.name || '';
        $('#mapErr').textContent = '';
        checkSoon();
        palette();
        mapPane();
        userView = false; fit(); draw();
    }

    function onMaps(m) {
        maps = m.maps || [];
        mapsUnread = m.mapsUnread || [];
        // the map being driven was deleted: back to the Rescue Line course
        if (courseId.startsWith('map:') && !mapOf(courseId)) { setCourse('rcj', true); } else { courseOptions(); }
        mapList();
        mapPane();
        if (m.saved) {
            dirty = false;
            mapPane();
            // the course being driven is this map: it is laid out again
            if (m.drive || (!m.race && courseId === 'map:' + m.saved)) { setCourse('map:' + m.saved, true); }
            if (m.drive) { setPane(''); }
            showNote(m.drive ? `Driving "${m.saved}": put a program on the robot and Run it.` : `Saved "${m.saved}".`);
        }
    }

    function saveDraft(drive, race) {
        const name = $('#mapName').value.trim();
        if (!name) { $('#mapErr').textContent = 'Give the map a name first.'; $('#mapName').focus(); return; }
        draft.name = name;
        $('#mapErr').textContent = '';
        vscode.postMessage(race ? { type: 'track-race', map: draft } : { type: 'map-save', map: draft, drive });
    }

    /** a green marker's corners in a tile's frame: a 25 mm square in the corner of its junction, sides along the arms */
    function markerCorners(m) {
        const l = Math.hypot(m.at[0] - m.j[0], m.at[1] - m.j[1]);
        const d = m.corner || [(m.at[0] - m.j[0]) / l, (m.at[1] - m.j[1]) / l];   // a custom tile's: its corner (customTiles.ts)
        const u = [(d[0] - d[1]) * Math.SQRT1_2, (d[1] + d[0]) * Math.SQRT1_2], v = [-u[1], u[0]];
        return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [m.at[0] + 12.5 * (a * u[0] + b * v[0]), m.at[1] + 12.5 * (a * u[1] + b * v[1])]);
    }

    /** a tile of the library drawn in its own frame, as printed (y up): its lines and arcs, clipped to it, the green
     *  markers it carries, and (`slots`) where the others could go */
    function tileInk(c, def, green, slots) {
        const [w, h] = def.size;
        c.save();
        c.beginPath(); c.rect(0, 0, w, h); c.clip();
        c.lineCap = 'butt'; c.lineJoin = 'miter';
        for (const e of def.elements) {
            c.strokeStyle = e.color === 'red' ? '#e8231e' : '#111';
            c.lineWidth = e.w;
            c.beginPath();
            if (e.type === 'arc') { const a0 = e.from * Math.PI / 180, a1 = e.to * Math.PI / 180; c.arc(e.c[0], e.c[1], e.r, a0, a1, a1 < a0); }
            else { e.pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); }
            c.stroke();
        }
        (def.markers || []).forEach((m, k) => {
            const on = def.custom || (green && green.includes(k));
            if (!on && !slots) { return; }
            c.beginPath();
            markerCorners(m).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
            c.closePath();
            if (on) { c.fillStyle = '#2e9e4a'; c.fill(); } else { c.setLineDash([5, 4]); c.strokeStyle = '#2e9e4a'; c.lineWidth = 2; c.stroke(); c.setLineDash([]); }
        });
        // a custom tile's markers in no junction's corner (customTiles.ts `prints`), axis-aligned as the layout paints them
        c.fillStyle = '#2e9e4a';
        for (const q of def.prints || []) { c.fillRect(q[0] - 12.5, q[1] - 12.5, 25, 25); }
        c.restore();
    }

    /** the transform from a placed tile's frame to the world (mm, y up): turned, a ramp's slope seen from above */
    function tileTransform(c, t) {
        const def = defOf(t);
        const [w, h] = def.size, [pw, ph] = def.plan || def.size;
        c.translate(t.col * 300, t.row * 300);
        if (t.rot === 1) { c.translate(ph, 0); } else if (t.rot === 2) { c.translate(pw, ph); } else if (t.rot === 3) { c.translate(0, pw); }
        c.rotate(t.rot * Math.PI / 2);
        c.scale(pw / w, ph / h);
    }

    function paintBuilder() {
        const W = canvas.width, H = canvas.height;
        ctx.setTransform(view.k * dpr, 0, 0, -view.k * dpr, W / 2 - view.cx * view.k * dpr, H / 2 + view.cy * view.k * dpr);
        const x0 = wx(0), x1 = wx(W / dpr), y0 = wy(H / dpr), y1 = wy(0);
        const px = 1 / view.k / dpr;
        if (draft.studio) { studioPaper(STU.floor); }
        // the grid
        ctx.strokeStyle = 'rgba(127,127,127,0.35)';
        ctx.lineWidth = px;
        ctx.beginPath();
        for (let x = Math.floor(x0 / 300) * 300; x < x1; x += 300) { ctx.moveTo(x, y0); ctx.lineTo(x, y1); }
        for (let y = Math.floor(y0 / 300) * 300; y < y1; y += 300) { ctx.moveTo(x0, y); ctx.lineTo(x1, y); }
        ctx.stroke();
        // the pictures, each on its cell of paper
        (draft.pictures || []).forEach((q, i) => { drawPicCell(q.picture, q.col, q.row, i === selPic ? '#a8977b' : 'rgba(0,0,0,0.25)', i === selPic ? 6 * px : px); });
        // the tiles, lowest first (a bridge over the tile under it, see-through)
        const order = draft.tiles.map((t, i) => i).sort((a, b) => spanOf(draft.tiles[a])[1] - spanOf(draft.tiles[b])[1]);
        for (const i of order) {
            const t = draft.tiles[i], def = defOf(t);
            const r = rectOf(t);
            const view3 = { rect: [r[0] * 300, r[1] * 300, r[2] * 300, r[3] * 300], span: spanOf(t), rot: t.rot, ...(def.uphill ? { up: upOf(t) } : {}), ramp: isRamp(def), seesaw: !!t.seesaw, checkpoint: !!t.checkpoint };
            const bridge = draft.tiles.some((o) => o !== t && stacked(o, t) && spanOf(o)[1] < spanOf(t)[0] && overlapsCells(o, t));
            ctx.globalAlpha = bridge ? 0.8 : 1;
            tileBase(view3, -1);
            ctx.save(); tileTransform(ctx, t); tileInk(ctx, def, t.green, greenMode); ctx.restore();
            tileMarks(view3, t.seesaw && t.incline !== undefined ? t.incline : S3.deg);
            ctx.globalAlpha = 1;
            ctx.strokeStyle = i === sel ? '#a8977b' : 'rgba(0,0,0,0.25)';
            ctx.lineWidth = i === sel ? 6 * px : px;
            if (bridge) { ctx.setLineDash([16 * px, 10 * px]); }
            ctx.strokeRect(r[0] * 300, r[1] * 300, (r[2] - r[0]) * 300, (r[3] - r[1]) * 300);
            ctx.setLineDash([]);
        }
        if (draft.zone) { drawZone(draft.zone, selZone, false); }
        // the objects on them
        (draft.objects || []).forEach((o, i) => drawObject(o, i === selObj, false));
        // the line the robot follows, and its start
        if (mapInfo && mapInfo.ok && mapInfo.line.length > 1) {
            ctx.strokeStyle = 'rgba(42,120,214,0.8)';
            ctx.lineWidth = Math.max(3, 3 * px);
            ctx.lineJoin = 'round';
            ctx.setLineDash([12, 10]);
            ctx.beginPath();
            mapInfo.line.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
            ctx.stroke();
            ctx.setLineDash([]);
            startArrow(mapInfo.start);
        } else if (mapInfo && mapInfo.ok && (draft.pictures || draft.studio) && !draft.tiles.length) { startArrow(mapInfo.start); }
        // the tile about to be placed, or the start about to be set
        if (hover && pick) {
            const t = { id: pick, col: hover.col, row: hover.row, rot: pickRot };
            const r = rectOf(t);
            ctx.globalAlpha = 0.55;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(r[0] * 300, r[1] * 300, (r[2] - r[0]) * 300, (r[3] - r[1]) * 300);
            ctx.save(); tileTransform(ctx, t); tileInk(ctx, tdef(pick)); ctx.restore();
            ctx.globalAlpha = 1;
            ctx.strokeStyle = '#5f9e88';
            ctx.lineWidth = 4 * px;
            ctx.strokeRect(r[0] * 300, r[1] * 300, (r[2] - r[0]) * 300, (r[3] - r[1]) * 300);
        } else if (hover && zoneMode) {
            drawZone({ ...(draft.zone || ZONE_NEW), col: hover.col, row: hover.row }, false, true);
        } else if (hover && startMode) {
            ctx.strokeStyle = '#5f9e88';
            ctx.lineWidth = 4 * px;
            ctx.strokeRect(hover.col * 300, hover.row * 300, 300, 300);
        } else if (hoverPt && picId()) {
            const col = Math.floor(hoverPt[0] / 300), row = Math.floor(hoverPt[1] / 300);
            ctx.globalAlpha = 0.55; drawPicCell(picId(), col, row, picBlocked(col, row) ? '#b5523b' : '#5f9e88', 4 * px); ctx.globalAlpha = 1;
        } else if (hoverPt && thingId()) {
            drawObject(thingNew(thingId(), snap5(hoverPt[0]), snap5(hoverPt[1])), false, true);
        } else if (hoverPt && pickObj) {
            drawObject({ type: pickObj, x: snap5(hoverPt[0]), y: snap5(hoverPt[1]), ...OBJ_DEFAULTS[pickObj] }, false, true);
        }
    }

    /** a floor picture's cell in the builder: paper, the picture as the floor and the print have it, its edge */
    function drawPicCell(id, col, row, css, w) {
        const x = col * 300, y = row * 300;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 300, 300);
        if (FP) { FP.paintAll(ctx, [{ picture: id, rect: [x, y, x + 300, y + 300] }]); }
        ctx.strokeStyle = css; ctx.lineWidth = w; ctx.strokeRect(x, y, 300, 300);
    }

    function overlapsCells(a, b) {
        const p = rectOf(a), q = rectOf(b);
        return p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];
    }

    /** an object of the map as the builder shows it: an obstacle with its height (fixed ones darker), a speed bump's
     *  band and crest, a piece of debris */
    function drawObject(o, selected, ghost) {
        const pts = objOutline(o);
        const px = 1 / view.k / dpr;
        ctx.globalAlpha = ghost ? 0.55 : 1;
        if (o.type === 'obstacle') {
            ctx.fillStyle = o.look ? (STU.looks[o.look] || {}).color || '#7d3b30' : o.mass > 0 ? '#b5523b' : '#7d3b30';
            ctx.strokeStyle = '#2b1b17';
        } else if (o.type === 'ball') {
            ctx.fillStyle = o.color || '#d8d8d8';
            ctx.strokeStyle = '#202020';
        } else if (isVic(o)) {
            // a fake one outlined orange (dashed: an image)
            ctx.fillStyle = VIC.css(o);
            ctx.strokeStyle = o.type === 'victim' ? '#202020' : '#d07a00';
            if (o.form === 'image') { ctx.setLineDash([6 * px, 4 * px]); }
        } else if (o.type === 'bump') {
            ctx.fillStyle = 'rgba(160,160,160,0.35)';
            ctx.strokeStyle = 'rgba(90,90,90,0.9)';
        } else {
            ctx.fillStyle = '#b8935a';
            ctx.strokeStyle = '#7a5a2e';
        }
        ctx.lineWidth = Math.max(1, 1.2 * px);
        poly(pts); ctx.fill(); ctx.stroke();
        ctx.setLineDash([]);
        if (o.look) { lookTop(o.look, o.x, o.y, o.rot || 0, objOutline({ ...o, x: 0, y: 0, rot: 0 })); }
        else if (o.type === 'obstacle') { label(`${Math.round(o.h)}${o.mass > 0 ? '' : ' fixed'}`, o.x, o.y, '#ffffff', 10); }
        if (selected) {
            ctx.strokeStyle = '#a8977b';
            ctx.lineWidth = 4 * px;
            const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), m = 8;
            ctx.strokeRect(Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) - Math.min(...xs) + 2 * m, Math.max(...ys) - Math.min(...ys) + 2 * m);
        }
        ctx.globalAlpha = 1;
    }

    function startArrow(s) {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.heading * Math.PI / 180);
        ctx.fillStyle = 'rgba(95,158,136,0.95)';
        ctx.beginPath(); ctx.moveTo(45, 0); ctx.lineTo(-25, 32); ctx.lineTo(-10, 0); ctx.lineTo(-25, -32); ctx.closePath(); ctx.fill();
        ctx.restore();
    }

    /** the library, as buttons with a picture of each tile; how many of each the draft uses against the set's count */
    function palette() {
        const box = $('#palette');
        if (!box) { return; }
        const used = new Map();
        for (const t of draft.tiles) { used.set(t.id, (used.get(t.id) || 0) + 1); }
        box.textContent = '';
        for (const c of draft.customTiles || []) { box.append(teTileBtn(custFlat(c.id), used.get(c.id) || 0)); }
        for (const def of LIB.values()) {
            const n = used.get(def.id) || 0;
            const d = window.devicePixelRatio || 1;
            const cv = el('canvas', { width: String(Math.round(64 * d)), height: String(Math.round(64 * d)), 'aria-hidden': 'true' });
            const c = cv.getContext('2d');
            const [pw, ph] = def.plan || def.size;
            const k = 60 / Math.max(pw, ph);
            c.setTransform(k * d, 0, 0, -k * d, (32 - pw * k / 2) * d, (32 + ph * k / 2) * d);
            c.fillStyle = '#ffffff'; c.fillRect(0, 0, pw, ph);
            c.strokeStyle = '#bbb'; c.lineWidth = 1 / k; c.strokeRect(0, 0, pw, ph);
            c.scale(pw / def.size[0], ph / def.size[1]);
            tileInk(c, def);
            const b = el('button', {
                type: 'button', class: 'tile' + (pick === def.id ? ' on' : ''), 'aria-pressed': String(pick === def.id),
                title: `#${def.id} ${def.name}${def.elevated ? ' (on a raised platform)' : ''}${isRamp(def) ? ` (a ramp: ${def.size[1]} mm of slope, ${def.plan[1]} mm seen from above)` : ''}: one competition set has ${def.count} (an example: a map may use any number, rules 3.1.4). Click, then click the grid to place it; R or a right click turns it.`,
                onclick: () => { pick = pick === def.id ? undefined : def.id; pickObj = undefined; startMode = false; greenMode = false; zoneMode = false; sel = undefined; selObj = undefined; selZone = false; palette(); mapPane(); draw(); },
            }, cv, el('span', { class: 'id' }, '#' + def.id), el('span', { class: 'nm' }, def.name), el('span', { class: 'ct' }, `${n} / ${def.count}`));
            box.append(b);
        }
    }

    /** the floor pictures as buttons, drawn once; which one is being placed is set at every change */
    function pictureList() {
        const box = $('#pictures');
        if (!box || !FP) { return; }
        if (!box.childElementCount) {
            for (const id of FP.IDS) {
                const d = window.devicePixelRatio || 1;
                const cv = el('canvas', { width: String(Math.round(64 * d)), height: String(Math.round(64 * d)), 'aria-hidden': 'true' }), c = cv.getContext('2d');
                c.setTransform(d, 0, 0, -d, 0, 64 * d);
                c.fillStyle = '#ffffff'; c.fillRect(0, 0, 64, 64);
                FP.paint(c, id, 32, 32, 58);
                box.append(el('button', { type: 'button', class: 'tile', 'data-picture': id, 'aria-pressed': 'false', title: `${picWord(id)}: a picture on a cell of its own`,
                    onclick: () => { pickObj = picId() === id ? undefined : `picture:${id}`; pick = undefined; startMode = false; greenMode = false; zoneMode = false; sel = undefined; selObj = undefined; selZone = false; selPic = undefined; palette(); mapPane(); draw(); } }, cv, el('span', { class: 'nm' }, picWord(id))));
            }
        }
        for (const b of box.children) { toggled(b, b.dataset.picture === picId()); }
        // the pictures on the map, by name: the way to one without a mouse
        const s = $('#mapPics'), have = draft.pictures || [];
        s.textContent = '';
        s.append(el('option', { value: '' }, have.length ? `Choose one of ${have.length}` : 'None yet'), ...have.map((q, i) => el('option', { value: String(i) }, `${picWord(q.picture)} (${q.col}, ${q.row})`)));
        s.value = selPic === undefined ? '' : String(selPic);
        s.disabled = !have.length;
    }

    function mapList() {
        const s = $('#mapLoad');
        if (!s) { return; }
        s.textContent = '';
        s.append(el('option', { value: '' }, 'Open…'), el('option', { value: '#sample' }, 'Tile set sample (a copy)'), el('option', { value: '#hazards' }, 'Hazards sample (a copy)'), el('option', { value: '#game' }, 'RCJ game sample (a copy)'));
        if (cfg.studio) { s.append(el('option', { value: '#studio' }, 'Studio floor (a copy)')); }
        for (const m of maps) { s.append(el('option', { value: 'map:' + m.name }, m.name)); }
        // the 2026 official fields (the RCJ Rescue Committee's), imported by the panel (rcjImport.ts)
        if ((cfg.rcjFields || []).length) {
            s.append(el('optgroup', { label: '2026 official fields' }, ...cfg.rcjFields.map((f) => el('option', { value: 'rcj:' + f.file, title: `The RCJ Rescue Line 2026 official field ${f.file} (a copy)` }, f.label))));
        }
        s.value = '';
    }

    /** is a map kept under this name? One that this version cannot read counts: Save refuses its name, so Delete must take it */
    function mapKept(name) { return maps.some((m) => m.name === name) || mapsUnread.includes(name); }

    /** the pane's state: the selected tile, the save button, the report of the line */
    function mapPane() {
        if (!$('#mapPane')) { return; }
        $('#mapSave').textContent = dirty ? 'Save *' : 'Save';
        $('#mapDelete').disabled = !mapKept($('#mapName').value.trim());
        toggled($('#mapStart'), startMode);
        toggled($('#mapGreen'), greenMode);
        for (const [id, type] of [['#mapObs', 'obstacle'], ['#mapBump', 'bump'], ['#mapDebris', 'debris'], ['#mapLive', 'live'], ['#mapDead', 'dead'], ['#mapFake', 'fake'], ['#mapImage', 'image']]) { toggled($(id), pickObj === type); }
        toggled($('#mapZone'), zoneMode);
        if (selZone && !draft.zone) { selZone = false; }
        if (pick || pickObj || startMode || greenMode || zoneMode || sel !== undefined || selObj !== undefined || selZone || !(draft.pictures || [])[selPic]) { selPic = undefined; }
        const pc = selPic !== undefined ? draft.pictures[selPic] : undefined;
        pictureList();
        studioUi();
        const t = sel !== undefined ? draft.tiles[sel] : undefined;
        const def = t && defOf(t);
        const ob = selObj !== undefined && draft.objects ? draft.objects[selObj] : undefined;
        const zn = selZone ? draft.zone : undefined;
        const OBJ_NAME = { obstacle: 'an obstacle', bump: 'a speed bump', debris: 'a piece of debris', live: 'a live victim', dead: 'a dead victim', fake: 'a fake victim', image: 'a fake victim\'s image', victim: 'a victim', fakeVictim: 'a fake victim' };
        $('#mapSel').textContent = pick ? `Placing #${pick} ${tdef(pick).name}, turned ${pickRot * 90}°: click the grid, or set its column and row below (R turns it, Esc stops). It takes the height of the tile it joins.`
            : picId() ? `Placing a picture, ${picWord(picId())}: click an empty cell, or set its column and row below (Esc stops).`
            : thingId() ? `Placing a thing, ${STU.looks[thingId()].name}: click where it goes, or type its place below (Esc stops).`
            : pickObj ? `Placing ${OBJ_NAME[pickObj]}: click where it goes (Shift+click: on the tile under a bridge; Esc stops). Select it to set its size; R turns it 15°.`
                : zoneMode ? `Click the cell for the evacuation zone's bottom-left corner (${draft.zone ? 'it moves there' : '4 x 3 cells, 120 x 90 cm with its walls'}; Esc stops). The line ends at its entrance and begins again at its exit: put a tile's line up to each doorway.`
                : zn ? `The evacuation zone at (${zn.col}, ${zn.row}), ${zn.cols} x ${zn.rows} cells: drag it to move it, R turns it, Delete removes it. Set its doorways and evacuation points below.`
                : startMode && draft.studio ? 'Click the cell the robot starts on, near the side its back is to; or type it below (Esc stops).'
                : startMode ? 'Click a tile near the side the robot comes in by (a Start tile: near its middle).'
                    : greenMode ? 'Click a dashed square to put a green marker down, a marker to take it up. Before a junction, a marker on the robot\'s left turns it left, on its right turns it right, one on each side turns it round; none sends it straight on.'
                        : ob && ob.look ? `${thingName(ob)} at (${ob.x}, ${ob.y}) mm, turned ${ob.rot || 0}°: drag it to move it, R turns it, Delete removes it.`
                        : ob ? `${OBJ_NAME[ob.type][0].toUpperCase()}${OBJ_NAME[ob.type].slice(1)} at (${ob.x}, ${ob.y}) mm, turned ${ob.rot || 0}°: drag it to move it, R turns it, Delete removes it.`
                            : pc ? `A picture, ${picWord(pc.picture)}, at (${pc.col}, ${pc.row}): drag it to move it, Delete removes it.`
                            : def ? `#${def.id} ${def.name} at (${t.col}, ${t.row}), turned ${t.rot * 90}°.` : draft.studio ? 'Pick a thing or a picture, then click the floor to place it.' : 'Pick a tile below, then click the grid to place it.';
        $('#mapRot').disabled = !t && !pick && !ob && !zn;
        $('#mapDel').disabled = !t && !ob && !zn && !pc;
        if (picId()) { $('#mapRot').disabled = true; }
        mapProps(t, def, ob, zn, pc);
        mapReport();
    }

    /** the selected tile's height and seesaw, or the selected object's sizes, or the evacuation zone's doorways,
     *  evacuation points, height and walls */
    function mapProps(t, def, ob, zn, pc) {
        const box = $('#mapProps');
        box.textContent = '';
        const field = (label, value, attrs, set, unit) => {
            const inp = numIn(value, { ...attrs });
            inp.addEventListener('change', () => { const v = Number(inp.value); if (Number.isFinite(v)) { set(v); } });
            return [el('label', {}, label), el('div', {}, inp, unit ? ` ${unit}` : '')];
        };
        const choice = (label, value, options, set, title) => {
            const s = el('select', { title: title || '' }, ...options.map(([v, text]) => { const o = el('option', { value: v }, text); if (v === value) { o.selected = true; } return o; }));
            s.addEventListener('change', () => set(s.value));
            return [el('label', {}, label), s];
        };
        if (draft.studio && startMode) {
            const s = draft.start || { col: 0, row: 0, side: 'S' };
            const c = numIn(s.col, { min: 0, max: STU.floor[2] / 300 - 1, step: 1, id: 'startCol' }), r = numIn(s.row, { min: 0, max: STU.floor[3] / 300 - 1, step: 1, id: 'startRow' });
            const way = el('select', { id: 'startWay' }, ...[['S', 'up'], ['W', 'right'], ['N', 'down'], ['E', 'left']].map(([v, text]) => el('option', { value: v }, text)));
            way.value = ['S', 'W', 'N', 'E'].includes(s.side) ? s.side : 'S';
            box.append(el('div', { class: 'grid' }, el('label', { for: 'startCol' }, 'Column'), c, el('label', { for: 'startRow' }, 'Row'), r, el('label', { for: 'startWay' }, 'It looks'), way),
                el('div', { class: 'actions' }, el('button', { class: 'btn', type: 'button', id: 'startGo', onclick: () => {
                    const col = Number(c.value), row = Number(r.value), why = startBlocked(col, row);
                    if (why) { $('#mapErr').textContent = why; return; }
                    draft.start = { col, row, side: way.value }; startMode = false; edited(); $('#mapStart').focus();
                    say(`The robot starts on cell (${col}, ${row}).`);
                } }, 'Start there')));
        } else if (thingId() || (ob && ob.look)) {
            // a thing's place in numbers: without a mouse it is placed and moved here
            const at = ob || thingAt, x = numIn(at.x, { min: 0, max: STU.floor[2], step: 5, id: 'thingX' }), y = numIn(at.y, { min: 0, max: STU.floor[3], step: 5, id: 'thingY' });
            const go = el('button', { class: 'btn', type: 'button', id: 'thingGo', onclick: () => {
                const q = { x: Number(x.value), y: Number(y.value) };
                if (ob) { moveThing(ob, q.x, q.y); } else { thingAt = q; placeThing(thingId(), q.x, q.y); }
                const again = $('#thingGo'); if (again) { again.focus(); }
            } }, ob ? 'Move it there' : 'Place it there');
            box.append(el('div', { class: 'grid' }, el('label', { for: 'thingX' }, 'Across'), el('div', {}, x, ' mm'), el('label', { for: 'thingY' }, 'Up'), el('div', {}, y, ' mm')), el('div', { class: 'actions' }, go));
            if (ob) {
                const set = (k) => (v) => { ob[k] = v; if (k === 'w' && ob.shape === 'cylinder') { ob.d = v; } edited(); };
                box.append(el('div', { class: 'grid' }, ...field('Turned', ob.rot || 0, { min: -360, max: 360, step: 15 }, set('rot'), '°'),
                    ...field('Width', ob.w, { min: 10, max: 600 }, set('w'), 'mm'), ...(ob.shape === 'cylinder' ? [] : field('Depth', ob.d, { min: 10, max: 600 }, set('d'), 'mm')),
                    ...field('Height', ob.h, { min: 10, max: 600 }, set('h'), 'mm'), ...field('Weight', ob.mass, { min: 0, max: 20000, step: 10 }, set('mass'), 'g (0: it stands still; else the robot can push it)')));
            }
        } else if (pc || picId() || pick || (t && !ob && !zn)) {
            // a picture's cell in numbers, and a tile's (walk20 C30): without a mouse it is placed and moved here
            const tile = !pc && !picId(), at = pc || (tile && !pick ? t : picCell), num = (id, v) => numIn(v, { min: -60, max: 60, step: 1, id });
            const c = num('picCol', at.col), r = num('picRow', at.row);
            const read = () => { picCell = { col: Number(c.value), row: Number(r.value) }; return picCell; };
            box.append(el('div', { class: 'grid' }, el('label', { for: 'picCol' }, 'Column'), c, el('label', { for: 'picRow' }, 'Row'), r),
                el('div', { class: 'actions' }, el('button', { class: 'btn', type: 'button', id: 'picGo', onclick: () => {
                    const q = read();
                    if (tile) {
                        const why = noCell(q.col, q.row), id = pick || defOf(t).id;
                        if (why) { $('#mapErr').textContent = why; return; }
                        if (pick) { placeTile(pick, q.col, q.row, pickRot); } else { const from = { col: t.col, row: t.row }; Object.assign(t, q); dropTile(sel, from); }
                        const now = draft.tiles[sel];
                        if (now && now.col === q.col && now.row === q.row && !$('#mapErr').textContent) { say(`#${id} ${pick ? 'placed at' : 'moved to'} (${q.col}, ${q.row}).`); }
                    } else if (pc) { movePic(selPic, q.col, q.row); } else { placePic(picId(), q.col, q.row); }
                    const again = $('#picGo'); if (again) { again.focus(); }
                } }, pc || (tile && !pick) ? 'Move it there' : 'Place it there')));
        } else if (zn) {
            const doors = [];
            for (const side of ['S', 'E', 'N', 'W']) {
                const n = side === 'S' || side === 'N' ? zn.cols : zn.rows;
                for (let k = 0; k < n; k++) { doors.push([`${side}${k}`, `${SIDE_NAME[side]} side, cell ${k + 1} of ${n} (from the ${side === 'S' || side === 'N' ? 'left' : 'bottom'})`]); }
            }
            const setDoor = (which) => (v) => { zn[which] = { side: v[0], k: Number(v.slice(1)) }; edited(); };
            const corners = Object.entries(CORNER_NAME).map(([c, name]) => [c, name]);
            const items = [
                ...choice('Entrance', `${zn.entrance.side}${zn.entrance.k}`, doors, setDoor('entrance'), 'Where the line ends: a silver strip inside it (rules 3.9.4)'),
                ...choice('Exit', `${zn.exit.side}${zn.exit.k}`, doors, setDoor('exit'), 'Where the line begins again: a black strip inside it (rules 3.9.5)'),
                ...choice('Red point', zn.red, corners, (v) => { zn.red = v; edited(); }, 'The dead victim\'s evacuation point: a corner no doorway touches (rules 3.9.9)'),
                ...choice('Green point', zn.green, corners, (v) => { zn.green = v; edited(); }, 'The live victims\' evacuation point: a corner no doorway touches (rules 3.9.9)'),
                ...field('Height', zn.z || 0, { min: 0, max: 1000, step: 0.5 }, (v) => { if (v > 0) { zn.z = v; } else { delete zn.z; } edited(); }, 'mm (its floor)'),
                ...field('Walls', zn.wallH || ZN.wallH, { min: ZN.wallMin || 90, max: ZN.maxWallH, step: 1 }, (v) => { if (!(v >= (ZN.wallMin || 90))) { mapPane(); return; } if (v !== ZN.wallH) { zn.wallH = v; } else { delete zn.wallH; } edited(); }, `mm high, ${ZN.wallT} mm thick (rules 3.9.3: 100 or more; down to ${ZN.wallMin || 90} warned, 3.11.5's -10 %)`),
                ...choice('Wall colour', zn.wall || 'white', Object.keys(ZN.colors || { white: '' }).map((c) => [c, c]), (v) => { if (v !== 'white') { zn.wall = v; } else { delete zn.wall; } edited(); }, 'Any colour but red, green and black (rules 3.9.3)'),
            ];
            box.append(el('div', { class: 'grid' }, ...items));
            // victims at random from a seed (rules 3.10.4: two live, one dead; victims.ts placeVictims())
            const seed = numIn(vicSeed, { min: 0, max: 999999, step: 1, id: 'mapSeed' }), fakes = numIn(vicFakes, { min: 0, max: 6, step: 1, id: 'mapFakes' });
            box.append(el('div', { class: 'actions' }, 'Seed ', seed, ' fakes ', fakes,
                el('button', { class: 'btn', type: 'button', id: 'mapRandom', title: 'Put 2 live and 1 dead victim (and the fakes) at random on the zone\'s floor, the same for the same seed (rules 3.10.4); the victims there go',
                    onclick: () => { vicSeed = Number(seed.value) || 0; vicFakes = Number(fakes.value) || 0; vscode.postMessage({ type: 'map-victims', map: draft, seed: vicSeed, fakes: vicFakes }); vicSeed++; } }, 'Randomise victims')));
        }
        if (t && !ob && !zn && !pc && !picId() && !thingId() && !(draft.studio && startMode)) {
            const items = [...field('Height', t.z || 0, { min: 0, max: 1000, step: 0.5 }, (v) => setTileZ(sel, v), isRamp(def) ? 'mm at its low end' : 'mm')];
            const SIDES = ['top', 'left', 'bottom', 'right'];
            if (isRamp(def)) { const k = (def.uphill || 0) % 2 ? 0 : 1; items.push(el('span', {}), el('span', { class: 'sub' }, `climbs ${riseOf(def, t).toFixed(1)} mm to its drawn ${SIDES[def.uphill || 0]} (${Math.hypot(riseOf(def, t), def.plan[k]).toFixed(1)} mm of slope)`)); }
            const ce = custEntry(t.id), s0 = custRaw(t.id) ? ce && ce.sloped && ce.sloped[0] : SLOPED.get(`${t.id}^0`);
            if (s0) {
                // any line tile may be laid as a ramp (rules 3.7.5), climbing from its height to the drawn side picked
                // (tiles.ts PlacedTile.ramp: true = its top, 1-3 = left, bottom, right), whatever way its line runs
                const c = el('input', { type: 'checkbox', id: 'mapRamp' });
                c.checked = turnOf(t) >= 0;
                c.addEventListener('change', () => { reslope(t, () => { if (c.checked) { t.ramp = true; delete t.seesaw; delete t.checkpoint; } else { delete t.ramp; } delete t.incline; }); edited(); });
                const way = el('select', { id: 'mapRampUp', title: 'The drawn side the ramp climbs to (its line may run along the slope or across it)' }, ...SIDES.map((n, k) => el('option', { value: String(k) }, `up to its ${n}`)));
                way.value = String(Math.max(0, turnOf(t)));
                way.disabled = !c.checked;
                way.addEventListener('change', () => { const k = Number(way.value); reslope(t, () => { t.ramp = k ? k : true; delete t.seesaw; delete t.checkpoint; }); edited(); });
                // its incline (tiles.ts PlacedTile.incline): any angle more than 0 up to cfg.incline.maxDeg; the set's
                // 24.6 when it is that (no incline written); past rules 3.7.2's 25 degrees the map warns
                const dflt = Math.round(degOf(s0) * 10) / 10;
                const ang = numIn(t.incline !== undefined ? t.incline : dflt, { id: 'mapRampDeg', min: 0.1, max: INC.maxDeg, step: 0.1, title: `The ramp's incline, degrees (rules 3.7.2: at most ${INC.ramp}; ${dflt} the set's ramps)` });
                ang.disabled = !c.checked;
                ang.addEventListener('change', () => {
                    const v = Number(ang.value);
                    if (!(v > 0 && v <= INC.maxDeg)) { ang.value = String(t.incline !== undefined ? t.incline : dflt); return; }
                    reslope(t, () => { if (v === dflt) { delete t.incline; } else { t.incline = v; } });
                    edited();
                });
                items.push(el('label', {}, 'Ramp'), el('label', { class: 'inline', title: '"The line along the ramps can contain gaps, speed bumps, intersections, obstacles, and debris." (rules 3.7.5)' }, c, ang, '° ', way));
            } else if (isRamp(def)) {
                // one of the set's ramps (#91-#94): its incline the same way (blank: its own, 330 mm over 300)
                const dflt = Math.round(degOf(def) * 10) / 10;
                const ang = numIn(t.incline !== undefined ? t.incline : dflt, { id: 'mapRampDeg', min: 0.1, max: INC.maxDeg, step: 0.1, title: `The ramp's incline, degrees (rules 3.7.2: at most ${INC.ramp})` });
                ang.addEventListener('change', () => {
                    const v = Number(ang.value);
                    if (!(v > 0 && v <= INC.maxDeg)) { ang.value = String(t.incline !== undefined ? t.incline : dflt); return; }
                    reslope(t, () => { if (v === dflt) { delete t.incline; } else { t.incline = v; } });
                    edited();
                });
                items.push(el('label', {}, 'Incline'), el('label', { class: 'inline' }, ang, '°'));
            }
            if ((def.id === '10' || def.id === '10E' || (custRaw(t.id) && (custEntry(t.id) || {}).seesaw)) && !t.ramp) {
                const c = el('input', { type: 'checkbox', id: 'mapSeesaw' });
                c.checked = !!t.seesaw;
                c.addEventListener('change', () => { if (c.checked) { t.seesaw = true; } else { delete t.seesaw; } delete t.incline; edited(); });
                // its tilt (tiles.ts PlacedTile.incline): 15 = SEESAW_DEG (no incline written); rules 3.8.2 "less than 20"
                const ang = numIn(t.incline !== undefined ? t.incline : S3.deg, { id: 'mapSeesawDeg', min: 0.1, max: INC.maxDeg, step: 0.5, title: `The seesaw's tilt either way, degrees (rules 3.8.2: less than ${INC.seesaw})` });
                ang.disabled = !c.checked;
                ang.addEventListener('change', () => {
                    const v = Number(ang.value);
                    if (!(v > 0 && v <= INC.maxDeg)) { ang.value = String(t.incline !== undefined ? t.incline : S3.deg); return; }
                    if (v === S3.deg) { delete t.incline; } else { t.incline = v; }
                    edited();
                });
                items.push(el('label', {}, 'Seesaw'), el('label', { class: 'inline' }, c, 'tilts ', ang, '° about its middle, its drawn bottom down'));
            }
            const cp = el('input', { type: 'checkbox' });
            cp.checked = !!t.checkpoint;
            cp.addEventListener('change', () => { if (cp.checked) { t.checkpoint = true; } else { delete t.checkpoint; } edited(); });
            items.push(el('label', {}, 'Checkpoint'), el('label', { class: 'inline', title: 'Never a tile with a gap, a junction, a ramp, a seesaw, a speed bump or an obstacle (rules 3.4.2)' }, cp, 'the robot is put back here after a lack of progress'));
            box.append(el('div', { class: 'grid' }, ...items));
            teButtons(box, t);
        } else if (ob) {
            const set = (k) => (v) => { ob[k] = v; edited(); };
            const items = [];
            if (ob.type === 'obstacle') {
                const shape = el('select', {}, ...['box', 'cylinder'].map((v) => { const o = el('option', { value: v }, v); if (v === ob.shape) { o.selected = true; } return o; }));
                shape.addEventListener('change', () => { ob.shape = shape.value; if (ob.shape === 'cylinder') { ob.d = ob.w; } edited(); });
                items.push(el('label', {}, 'Shape'), shape);
                items.push(...field(ob.shape === 'cylinder' ? 'Diameter' : 'Width', ob.w, { min: 10, max: 600 }, (v) => { ob.w = v; if (ob.shape === 'cylinder') { ob.d = v; } edited(); }, 'mm'));
                if (ob.shape !== 'cylinder') { items.push(...field('Depth', ob.d, { min: 10, max: 600 }, set('d'), 'mm')); }
                items.push(...field('Height', ob.h, { min: 10, max: 600 }, set('h'), 'mm (rules: 150 or more)'));
                items.push(...field('Mass', ob.mass, { min: 0, max: 20000, step: 10 }, set('mass'), 'g (0: fixed to the floor)'));
            } else if (isVic(ob)) {
                const opt = (k, def) => (v) => { if (v === def) { delete ob[k]; } else { ob[k] = v; } edited(); };
                if (ob.type === 'victim') {
                    items.push(...choice('Kind', ob.kind, [['live', 'live (silver, conductive)'], ['dead', 'dead (black)']], set('kind')));
                    items.push(...field('Radius', VIC.r(ob), { min: 18, max: 27.5, step: 0.5 }, opt('radius', 22.5), 'mm (rules: 40-50 mm across)'));
                    items.push(...field('Mass', ob.mass || 70, { min: 1, max: 88 }, opt('mass', 70), 'g (rules: at most 80)'));
                    items.push(...field('Off-centre', ob.com || 5, { min: 0.5, max: Math.floor(0.8 * VIC.r(ob) * 2) / 2, step: 0.5 }, opt('com', 5), 'mm (at most 0.8 x the radius), its centre of mass toward its turn'));
                } else {
                    items.push(...choice('Form', ob.form, [['ball', 'a ball'], ['image', 'a printed image']], (v) => { ob.form = v; delete ob.mass; edited(); }));
                    items.push(...choice('Looks', ob.look, [['live', 'live (grey)'], ['dead', 'dead (black)']], set('look')));
                    items.push(...field('Radius', VIC.r(ob), { min: 5, max: 60, step: 0.5 }, opt('radius', ob.form === 'image' ? 22.5 : 15), 'mm'));
                }
            } else if (ob.type === 'ball') {
                // a smaller ball keeps its centre of mass inside the 0.8 r the map allows (tiles.ts; review r1 N6)
                items.push(...field('Radius', ob.radius, { min: 5, max: 100 }, (v) => { ob.radius = v; if (ob.com !== undefined && ob.com > 0.8 * v) { ob.com = 0.8 * v; } edited(); }, 'mm'));
                items.push(...field('Mass', ob.mass, { min: 1, max: 2000 }, set('mass'), 'g'));
            } else if (ob.type === 'bump') {
                // tiles.ts RULE_SIZES: the rules' figure, accepted to its 3.11.5 +10 % with a warning (the length to 0.2.71's 900)
                items.push(...field('Length', ob.length, { min: 5, max: 900 }, set('length'), 'mm (at most 300)'));
                items.push(...field('Width', ob.width, { min: 5, max: 330 }, set('width'), 'mm (at most 300)'));
                items.push(...field('Height', ob.height, { min: 1, max: 11, step: 0.5 }, set('height'), 'mm (at most 10)'));
            } else {
                items.push(...field('Length', ob.length, { min: 5, max: 300 }, set('length'), 'mm'));
                items.push(...field('Diameter', ob.diameter, { min: 0.5, max: 3.3, step: 0.1 }, set('diameter'), 'mm (at most 3)'));
            }
            items.push(...field('Turned', ob.rot || 0, { min: -360, max: 360, step: 15 }, set('rot'), '°'));
            box.append(el('div', { class: 'grid' }, ...items));
        }
    }

    function mapReport() {
        const box = $('#mapReport');
        if (!box) { return; }
        box.textContent = '';
        printPane();
        if (draft.studio) { studioReport(box); return; }
        if (!draft.tiles.length && !draft.zone && !draft.pictures) { box.append(el('p', { class: 'sub' }, 'An empty map: place a Start tile (#1), the tiles of the course and a Goal (#99).')); return; }
        if (!mapInfo) { return; }
        if (!mapInfo.ok) { box.append(el('p', { class: 'err' }, mapInfo.error)); return; }
        const r = mapInfo.report, pics = (draft.pictures || []).length;
        if (pics) { box.append(el('p', {}, `${pics} picture${pics === 1 ? '' : 's'}: on the floor and on paper only. The simulated robot does not see them; a real robot's colour sensor sees the printed ones.`)); }
        if (!draft.tiles.length && !draft.zone) { return; }
        box.append(el('p', {}, `${r.tiles} tile${r.tiles === 1 ? '' : 's'}${r.markers ? `, ${r.markers} green marker${r.markers === 1 ? '' : 's'}` : ''}; the line from the start crosses ${r.onRoute}: ${(r.length / 1000).toFixed(2)} m${r.loop ? ', a loop' : r.endsAtGoal ? ', to the Goal' : ''}.`));
        const hz = r.hazards || {};
        const parts = [['zones', 'evacuation zone'], ['ramps', 'ramp tile'], ['raised', 'raised tile'], ['bridges', 'bridge'], ['seesaws', 'seesaw'], ['bumps', 'speed bump'], ['debris', 'piece of debris'], ['obstacles', 'obstacle']]
            .filter(([k]) => hz[k]).map(([k, n]) => `${hz[k]} ${hz[k] === 1 ? n : n === 'piece of debris' ? 'pieces of debris' : n + 's'}`);
        if (parts.length) { box.append(el('p', { class: 'sub' }, `3D: ${parts.join(', ')}.`)); }
        if (r.warnings.length) { box.append(el('ul', { class: 'warn' }, ...r.warnings.map((w) => el('li', {}, w)))); }
    }

    /** Print true to size: how many sheets the map takes on the paper chosen (the extension's count: mapPrint.ts), or why
     *  there is nothing to print */
    function printPane() {
        const p = $('#mapSheets'), n = mapInfo && mapInfo.ok && mapInfo.sheets, paper = $('#mapPaper').value;
        p.textContent = n && n.why ? n.why : n ? `${n[paper]} sheets of ${paper}, the first says how to put them together.` : draft.studio ? 'Place a thing or a picture to print the floor.' : 'Place a tile or a picture to print the map.';
        $('#mapPrint').disabled = !n || !!n.why;
    }

    /** a toggle's state, said and shown (A11Y_DESIGN.md §5 W5): `attr` aria-pressed (a switch) or aria-expanded (a pane's
     *  button) for a screen reader, and the `on` class, which sim.css draws with a bar under the words, not by colour alone */
    function toggled(b, on, attr = 'aria-pressed') { if (b) { b.classList.toggle('on', !!on); b.setAttribute(attr, String(!!on)); } }

    /* ---- the readouts' layout (M2P-98, owner 2026-11-12: the sensor readout and the referee panel covered too much of
     * the view) ----
     * Docked (the Dock readouts toggle, body.docked; sim.css): the HUD is a column of its own beside the field, the
     * course's canvas the rest of the stage, so nothing covers the robot or the field; the default where the window is
     * DOCK_MIN_PX wide or more, else over the field as before - but for a panel of DOCK_NARROW_PX or less (the browser IDE's
     * split editor on a tablet or a 1366 px screen), where the cards are as wide as the field and hid the whole WRO table: there
     * they are docked under it (sim.css @media 760 px; lane first17). Each card that grows - the sensors' bars, the referee's
     * settings and events (RCJ), the WRO referee's notes and switch - folds behind a disclosure button (aria-expanded,
     * aria-controls naming what it hides): the sensors open by default, the referees' parts open while docked and folded
     * over the field. The learner's choices are kept: the host remembers each
     * one (the 'layout' message, back in cfg.layout; src/sim/panelLayout.ts), as it does Speed. The webview's own state holds
     * those made on this page alone: they are newer than its cfg when it is loaded again, and go first.
     * The Junior page (body.junior) has the defaults and keeps nothing: its presses are a child's (layoutJr, for that lesson). */
    const DOCK_MIN_PX = 1000, DOCK_NARROW_PX = 480;
    const layoutOver = (a, b) => ({ ...a, ...b, fold: { ...a.fold, ...b.fold } });
    let layoutOwn = (() => {
        try { return layoutOver({}, vscode.getState().layout); } catch { return {}; }      // no state here
    })();
    const layout = layoutOver(layoutOver({}, cfg.layout || {}), layoutOwn);
    const isJunior = () => document.body.classList.contains('junior');
    let layoutJr = isJunior() ? {} : undefined;
    const layoutNow = () => layoutJr || layout;
    // the Junior layout opened or closed on this page, or went from one lesson to the next: media/junior/page.js then takes the
    // class off and puts it on in one step, which only the records' old values show
    new MutationObserver((records) => {
        const was = records.every((r) => /(^|\s)junior(\s|$)/.test(r.oldValue || ''));
        if (was && isJunior()) { return; }
        if (!layoutJr && !isJunior()) { return; }
        layoutJr = isJunior() ? {} : undefined;
        layoutUi();
    }).observe(document.body, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });
    /** what the learner just chose: this page's, and for the host to remember */
    function keepLayout(chosen) {
        if (layoutJr) { return; }
        layoutOwn = layoutOver(layoutOwn, chosen);
        try { vscode.setState({ ...(vscode.getState() || {}), layout: layoutOwn }); } catch { /* no state here */ }
        vscode.postMessage({ type: 'layout', layout: chosen });
    }
    const docked = () => (typeof layoutNow().dock === 'boolean' ? layoutNow().dock : window.innerWidth >= DOCK_MIN_PX || window.innerWidth <= DOCK_NARROW_PX);
    /** the folds: [button id, the id of what it hides, open by default] */
    const FOLDS = [['sensFold', 'bars', () => true], ['lightFold', 'lightPics', () => true], ['refFold', 'refMore', () => docked()], ['wroFold', 'wroMore', () => docked()], ['mazeFold', 'mazeMore', () => docked()]];
    const foldOpen = (id, dflt) => (layoutNow().fold && typeof layoutNow().fold[id] === 'boolean' ? layoutNow().fold[id] : dflt());
    function layoutUi() {
        document.body.classList.toggle('docked', docked());
        toggled($('#dockBtn'), docked());
        moreUi();
        for (const [id, part, dflt] of FOLDS) {
            const open = foldOpen(id, dflt), b = $('#' + id), x = $('#' + part);
            toggled(b, open, 'aria-expanded');
            if (x) { x.classList.toggle('folded', !open); }
        }
    }
    function setDock(on) { layoutNow().dock = !!on; keepLayout({ dock: !!on }); layoutUi(); }
    /* #431 (lane panel431): More, the header's disclosure of the tools a first run does not need - closed until the learner
     * opens it, then open until they close it or a pane needs its room (setPane; layout.more, kept as Dock readouts is). Its box follows the button in the
     * header, so Tab goes from More into its tools (a11y_simpanel.js panel431Rows) */
    const moreOpen = () => layoutNow().more === true;
    function moreUi() {
        const open = moreOpen(), box = $('#moreBox');
        toggled($('#moreBtn'), open, 'aria-expanded');
        if (box) { box.hidden = !open; }
    }
    /** `chosen` false: the panel itself made room, so nothing is kept */
    function setMore(on, chosen = true) { layoutNow().more = !!on; if (chosen) { keepLayout({ more: !!on }); } moreUi(); }
    /* #431: Run is the header's primary button, but a challenge's Run challenge (#chBox) is the course's own primary: one
     * obvious Run on every course. Disabled while a program runs (Stop is the press then), as Stop is disabled while none does */
    function runUi() {
        const b = $('#runBtn');
        if (!b) { return; }
        const box = $('#chBox');
        b.classList.toggle('primary', !(box && !box.hidden));
        b.setAttribute('aria-disabled', String(pending.size > 0));
        for (const id of ['#runStartBtn', '#plRun']) { const s = $(id); if (s) { s.setAttribute('aria-disabled', String(pending.size > 0)); } }
    }
    /* #436 finding 5 (lane sim15): Back to start, then Run, in one press. The extension picks the program as Run does and marks
     * its exec `fromStart`; the robot goes back when that exec comes (the 'exec' case), never on the press */
    const RUN_START_TITLE = 'Put the robot back at the start, then run the program in the editor: one press for a clean try';
    // Run and Run from start are off by aria-disabled, not `disabled`: the keyboard stays on the button for the next try
    // (sim15_r1 7), and a press while a program runs says why
    function runsNow() {
        if (pending.size) { say('A program is running. Stop it first.'); }
        return pending.size > 0;
    }
    function runFromStart() {
        if (runsNow()) { return; }
        vscode.postMessage({ type: 'run-program', fromStart: true });
    }
    /* the default follows the window until the learner chooses (simui-1204p): read once at load, a panel opened 1100 px
     * wide and narrowed to a split editor's 680 px kept the HUD docked under a field squeezed to a third of the panel */
    window.addEventListener('resize', () => {
        if (typeof layoutNow().dock !== 'boolean' && document.body.classList.contains('docked') !== docked()) { layoutUi(); }
    });
    function setFold(id) {
        const f = FOLDS.find((x) => x[0] === id);
        const fold = { [id]: !foldOpen(id, f[2]) };
        layoutNow().fold = { ...layoutNow().fold, ...fold };
        keepLayout({ fold }); layoutUi();
    }
    /** a fold's button: its words say what it opens; Enter and Space work as on any button */
    const foldBtn = (id, part, words, title) => el('button', { class: 'btn fold', id, type: 'button', 'aria-expanded': 'true', 'aria-controls': part, title, onclick: () => setFold(id) }, words);

    function setPane(name) {
        // a pane opens at its top, its heading in view (W5: the side bar kept the last pane's scroll)
        const side = document.querySelector('aside');
        if (side) { side.scrollTop = 0; }
        document.body.classList.toggle('config', name === 'config');
        document.body.classList.toggle('builder', name === 'builder');
        document.body.classList.toggle('tools', name === 'tools');
        document.body.classList.toggle('plot', name === 'plot');
        toggled($('#plotBtn'), name === 'plot', 'aria-expanded');
        if (name === 'plot' && !plot.on) { plot.on = true; plotOpened(); } else if (name !== 'plot' && plot.on) { plot.on = false; plotBreak(); plotHush(false); }
        toggled($('#toolsBtn'), name === 'tools', 'aria-expanded');
        if (name === 'tools') { toolsShow(); } else { tools.pick = undefined; }
        toggled($('#cfgBtn'), name === 'config', 'aria-expanded');
        toggled($('#mapBtn'), name === 'builder', 'aria-expanded');
        if (name === 'builder') {
            // the builder opens on the map being driven, or on what it held
            const m = mapOf(courseId);
            if (m && !dirty && draft.name !== m.name) { loadDraft(m, false); } else { checkSoon(); palette(); mapPane(); }
        } else {
            pick = undefined; pickObj = undefined; startMode = false; greenMode = false; zoneMode = false; hover = undefined;
        }
        // in the smallest panel More's tools alone fill the window: they fold as a pane opens, or the press shows nothing (lane rest20)
        const head = name && moreOpen() && document.querySelector(`#${{ config: 'cfg', builder: 'map' }[name] || name}Pane h2`);
        if (head && head.getBoundingClientRect().bottom > innerHeight) {
            const inside = $('#moreBox').contains(document.activeElement);   // the extension's configure can open a pane with the keyboard on a tool in the box
            setMore(false, false);
            if (inside) { document.getElementById('moreBtn').focus(); }
        }
        // in a small panel a tool's button goes behind More as its pane closes (sim.css): the keyboard stays, on More (lane first17)
        const at = document.activeElement;
        if (at && ['plotBtn', 'cfgBtn', 'mapBtn'].includes(at.id) && !at.getClientRects().length) { $('#moreBtn').focus(); }
        userView = false;
        if (name === 'builder' && mode3d) { canvas.hidden = false; canvas3d.hidden = true; } else if (mode3d) { canvas.hidden = true; canvas3d.hidden = false; }
        resize();
    }

    function mapPaneDom() {
        return el('div', { id: 'mapPane', class: 'pane' },
            el('h2', {}, 'Map builder'),
            el('p', { class: 'sub', 'data-for': 'studio', hidden: '' }, 'A studio floor: 2.4 x 1.8 m of paper for a story, a picture or a robot for someone. Put things and pictures on it, set where the robot starts, then Drive this map. It has no line and no score.'),
            el('p', { class: 'sub', 'data-for': 'route' }, 'Tiles of a RoboCup Junior Rescue Line set (300 mm). Place them on the grid, turn them (R, or a right click), drag them to move them, Delete to remove one; green markers tell the robot where to turn at a junction. Give a tile a height to raise it (250 mm clear under its 10 mm slab, 260 mm over the floor: a bridge, another tile may go under it; down to 225 mm clear warned, the -10 % of rules 3.11.5; Shift+click picks the lower one), make a straight a seesaw, lay a line tile as a ramp (select it, tick Ramp and pick the side it climbs to: a junction, a gap or a marker on a slope, rules 3.7.5), put obstacles, speed bumps and debris on the course, and an evacuation zone on it. The dashed line is the line the robot follows from the start, the arrow where it starts.'),
            el('div', { class: 'grid' },
                el('label', { for: 'mapName' }, 'Name'), el('input', { type: 'text', id: 'mapName', maxlength: '60', placeholder: 'My map', oninput: () => { dirty = true; mapPane(); } }),
            ),
            el('div', { class: 'actions' },
                el('button', { class: 'btn primary', type: 'button', title: 'Save the map and make it the course', onclick: () => saveDraft(true) }, 'Drive this map'),
                el('button', { class: 'btn', type: 'button', id: 'mapSave', title: 'Keep the map (it is listed under Course)', onclick: () => saveDraft(false) }, 'Save'),
                el('select', { id: 'mapLoad', title: 'Open a map you saved, or a copy of the sample', onchange: (e) => {
                    const v = e.target.value;
                    if (v === '#sample') { loadDraft({ ...cfg.sample, name: 'My map' }, true); }
                    else if (v === '#hazards') { loadDraft({ ...cfg.hazards, name: 'My hazards map' }, true); }
                    else if (v === '#game' && cfg.game) { loadDraft({ ...cfg.game, name: 'My RCJ game' }, true); }
                    else if (v === '#studio' && cfg.studio) { loadDraft({ ...cfg.studio.map, name: 'My studio' }, true); }
                    else if (v.startsWith('rcj:')) { vscode.postMessage({ type: 'map-rcj-official', file: v.slice(4) }); }
                    else if (mapOf(v)) { loadDraft(mapOf(v), false); }
                    e.target.value = '';
                } }),
                el('button', { class: 'btn', type: 'button', title: 'Start again with an empty map', onclick: () => loadDraft({ version: 1, name: '', tiles: [] }, false) }, 'New'),
            ),
            el('div', { class: 'actions' },
                el('button', { class: 'btn', type: 'button', id: 'mapDelete', title: 'Delete the saved map of this name', onclick: () => vscode.postMessage({ type: 'map-delete', name: $('#mapName').value.trim() }) }, 'Delete'),
                el('button', { class: 'btn', type: 'button', title: 'Write the map to a file (to share it)', onclick: () => { draft.name = $('#mapName').value.trim() || 'untitled'; vscode.postMessage({ type: 'map-export', map: draft }); } }, 'Export…'),
                el('button', { class: 'btn', type: 'button', title: 'Open a map from a file', onclick: () => vscode.postMessage({ type: 'map-import' }) }, 'Import…'),
                el('button', { class: 'btn', type: 'button', title: 'Open a field saved by the RCJ Map Editor (its JSON, as the rescue CMS saves it)', onclick: () => vscode.postMessage({ type: 'map-import-rcj' }) }, 'Import RCJ field…'),
            ),
            // #422.3 (docs/design/OWN_TRACKS.md): the map as a level of its own, and a classmate's
            el('div', { class: 'actions' },
                el('button', { class: 'btn', type: 'button', id: 'mapRace', 'data-for': 'route', title: 'Make the map a track: Run challenge scores it, and your own robot sets its par time', onclick: () => saveDraft(false, true) }, 'Race this map…'),
                el('button', { class: 'btn', type: 'button', id: 'trackOpen', title: 'Open a track file: a map with a par time to beat', onclick: () => vscode.postMessage({ type: 'track-open' }) }, 'Open a track…'),
            ),
            el('div', { class: 'err', id: 'mapErr', role: 'status' }),
            el('div', { class: 'card selbox' },
                el('div', { id: 'mapSel' }),
                el('div', { class: 'actions' },
                    el('button', { class: 'btn', type: 'button', id: 'mapRot', title: 'Turn it a quarter turn, an object 15° (R)', onclick: () => { if (pick) { pickRot = (pickRot + 1) % 4; mapPane(); draw(); } else if (selObj !== undefined) { rotateObject(selObj, 1); } else if (selZone) { rotateZone(); } else if (sel !== undefined) { rotateTile(sel, 1); } } }, 'Turn'),
                    el('button', { class: 'btn', type: 'button', id: 'mapDel', title: 'Remove it (Delete)', onclick: () => { if (selObj !== undefined) { removeObject(selObj); } else if (selZone) { removeZone(); } else if (sel !== undefined) { removeTile(sel); } else if (selPic !== undefined) { removePic(selPic); } } }, 'Remove'),
                    el('button', { class: 'btn', type: 'button', id: 'mapStart', 'aria-pressed': 'false', title: 'Set where the robot starts: click a tile near the side it comes in by', onclick: () => { startMode = !startMode; greenMode = false; zoneMode = false; pick = undefined; pickObj = undefined; palette(); mapPane(); draw(); } }, 'Set start'),
                    el('button', { class: 'btn', type: 'button', id: 'mapGreen', 'data-for': 'route', 'aria-pressed': 'false', title: 'Put green intersection markers down: click a dashed square at a junction (click again to take it up)', onclick: () => { greenMode = !greenMode; startMode = false; zoneMode = false; pick = undefined; pickObj = undefined; palette(); mapPane(); draw(); } }, 'Green markers'),
                ),
                el('div', { class: 'actions', id: 'things', 'data-for': 'studio', hidden: '' },
                    ...Object.entries(STU.looks).map(([look, k]) => el('button', { class: 'btn', type: 'button', 'data-look': look, 'aria-pressed': 'false', title: `${k.name}: ${k.mass ? 'the robot can push it' : 'it stands still'}`,
                        onclick: () => { pickObj = thingId() === look ? undefined : `thing:${look}`; pick = undefined; startMode = false; greenMode = false; zoneMode = false; sel = undefined; selObj = undefined; selZone = false; palette(); mapPane(); draw(); } }, k.name))),
                el('div', { class: 'grid', 'data-for': 'studio', hidden: '' }, el('label', { for: 'mapThings' }, 'On this floor'),
                    el('select', { id: 'mapThings', title: 'Select a thing of this floor, to move, change or remove it', onchange: (e) => { const v = e.target.value; pick = undefined; pickObj = undefined; startMode = false; greenMode = false; zoneMode = false; sel = undefined; selZone = false; selPic = undefined; selObj = v === '' ? undefined : Number(v); palette(); mapPane(); draw(); } })),
                el('div', { class: 'actions', 'data-for': 'route' },
                    ...[['mapObs', 'obstacle', 'Obstacle', 'A brick, a block or a weight on the course (rules 3.5: 150 mm or more high; heavy, fixed, or light enough to push)'],
                        ['mapBump', 'bump', 'Speed bump', 'A speed bump across the line (rules 3.5: at most 10 mm high, fixed to the floor)'],
                        ['mapDebris', 'debris', 'Debris', 'A toothpick or a dowel lying loose (rules 3.5: at most 3 mm thick)'],
                        ['mapLive', 'live', 'Live victim', 'A live victim in the evacuation zone (rules 3.10): a silver ball 45 mm across, 70 g, conductive'],
                        ['mapDead', 'dead', 'Dead victim', 'A dead victim in the evacuation zone (rules 3.10): a black ball 45 mm across, 70 g'],
                        ['mapFake', 'fake', 'Fake victim', 'A fake victim to ignore (rules 3.10.5): a grey or black ball, 30 mm across, not conductive'],
                        ['mapImage', 'image', 'Fake image', 'A fake victim to ignore (rules 3.10.5): a printed picture of one on the floor']].map(([id, type, text, title]) =>
                        el('button', { class: 'btn', type: 'button', id, 'aria-pressed': 'false', title, onclick: () => { pickObj = pickObj === type ? undefined : type; pick = undefined; startMode = false; greenMode = false; zoneMode = false; sel = undefined; selObj = undefined; selZone = false; palette(); mapPane(); draw(); } }, text)),
                    el('button', { class: 'btn', type: 'button', id: 'mapZone', 'aria-pressed': 'false', title: 'The evacuation zone (rules 3.9): 4 x 3 cells, 120 x 90 cm with its walls, a silver strip at its entrance and a black one at its exit, the red and green evacuation points in two corners. Click, then click the cell for its bottom-left corner',
                        onclick: () => { zoneMode = !zoneMode; pick = undefined; pickObj = undefined; startMode = false; greenMode = false; sel = undefined; selObj = undefined; palette(); mapPane(); draw(); } }, 'Evacuation zone'),
                ),
                el('div', { id: 'mapProps' }),
            ),
            el('div', { id: 'mapReport' }),
            el('h2', {}, 'Print the map'),
            el('p', { class: 'sub' }, 'A PDF of the floor, true to size: print it at 100 % (Actual size), measure the 100 mm lines on it, then glue the sheets together. The line on paper is as wide and as long as the simulated one.'),
            el('div', { class: 'grid' }, el('label', { for: 'mapPaper' }, 'Paper'),
                el('select', { id: 'mapPaper', 'aria-describedby': 'mapSheets', onchange: () => printPane() }, el('option', { value: 'A4' }, 'A4'), el('option', { value: 'A3' }, 'A3'))),
            el('p', { class: 'sub', id: 'mapSheets' }),
            el('div', { class: 'actions' }, el('button', { class: 'btn', type: 'button', id: 'mapPrint', 'aria-describedby': 'mapSheets', title: 'Save the map as a PDF to print', onclick: () => {
                $('#mapErr').textContent = '';
                vscode.postMessage({ type: 'map-print', paper: $('#mapPaper').value, map: { ...draft, name: $('#mapName').value.trim() || 'My map' } });
            } }, 'Save as PDF…')),
            el('h2', { 'data-for': 'route' }, 'Tiles'),
            el('p', { class: 'sub', 'data-for': 'route' }, 'Under each tile: how many this map uses, of how many one competition set has (the library is examples, rules 3.1.4: a map may use any number). A ramp climbs from the height it is given at its drawn bottom; a tile placed next to another takes its height there.'),
            el('div', { class: 'actions', 'data-for': 'route' }, el('button', { class: 'btn', type: 'button', id: 'tileNew', title: 'Draw a tile of your own: any design within the rules (3.1.4: the library is examples); a placed tile\'s Edit a copy starts from its print', onclick: () => teOpen({ name: '', elements: [] }) }, 'New tile…')),
            el('div', { id: 'tileEd', class: 'card', hidden: '' }),
            el('div', { id: 'palette', 'data-for': 'route' }),
            el('h2', {}, 'Pictures'),
            el('p', { class: 'sub' }, 'A picture lies on an empty cell: one cell, one picture. It is for the eye and for the printed map; it changes no rule and no score.'),
            el('div', { class: 'grid' }, el('label', { for: 'mapPics' }, 'On this map'),
                el('select', { id: 'mapPics', title: 'Select a picture of this map, to move or remove it', onchange: (e) => { const v = e.target.value; pick = undefined; pickObj = undefined; startMode = false; greenMode = false; zoneMode = false; sel = undefined; selObj = undefined; selZone = false; selPic = v === '' ? undefined : Number(v); palette(); mapPane(); draw(); } })),
            el('div', { id: 'pictures' }),
        );
    }

    /* ---- the tile editor (rcjtiles-1027): the map's own tiles (draft.customTiles, src/sim/engine/customTiles.ts; rules
     * 3.1.4: the library is examples). A 300 mm tile at 1 mm a pixel, y up. The grid: every point on 5 mm (a marker's
     * centre on 2.5 mm, so its side can touch a 10-20 mm line), an arc's radius in 5 mm and its ends in 15-degree steps.
     * Each change is checked by the extension with the map's own compileCustom ('tile-check' -> 'tile-info', the same
     * function validateMap runs); Save keeps it in the draft, and the palette places it like a library tile. ---- */
    const TE = { on: false, id: '', tile: undefined, undo: [], tool: 'line', w: 20, sel: -1, pts: [], hover: undefined, info: undefined, seq: 0, cv: undefined };
    const tSnap = (v, g, lo = 0, hi = 300) => Math.max(lo, Math.min(hi, Math.round(v / g) * g));
    /** the editor canvas shows TE_M mm round the tile (review r2 S4: an arc's centre may lie off the tile - a gentle
     *  curve - as the engine allows, B2; every other click, and all ink, stays on the tile) */
    const TE_M = 100, TE_S = 300 + 2 * TE_M;
    const r15 = (a) => Math.round(a / 15) * 15;
    function custRaw(id) { return (draft.customTiles || []).find((c) => c.id === id); }
    function custEntry(id) { return mapInfo && mapInfo.custom ? mapInfo.custom.find((c) => c.def.id === id) : undefined; }
    /** a custom tile's definition: the extension's compiled one (map-info `custom`), else drawn from the draft (its
     *  markers as plain squares until the check comes back) */
    function custFlat(id) {
        const c = custRaw(id), e = custEntry(id);
        if (!c) { return undefined; }
        return e ? e.def : { id, name: c.name, count: 0, size: [300, 300], custom: true, elements: c.elements, routes: [], prints: (c.markers || []).map((m) => m.at) };
    }
    /** a placed custom tile's definition (defOf): flat, or laid as a ramp the way it climbs */
    function custOf(t) {
        if (!custRaw(t.id)) { return undefined; }
        const e = custEntry(t.id);
        return (e && e.sloped && turnOf(t) >= 0 && e.sloped[turnOf(t)]) || custFlat(t.id);
    }
    function tdef(id) { return custFlat(id) || LIB.get(id); }
    function teNewId() { for (let n = 1; ; n++) { if (!custRaw('c' + n) && !LIB.has('c' + n)) { return 'c' + n; } } }

    function teOpen(src, id) {
        TE.on = true; TE.id = id || teNewId(); TE.undo = []; TE.pts = []; TE.info = undefined; TE.tool = 'line'; TE.hover = undefined; TE.sel = -1;
        TE.tile = { elements: JSON.parse(JSON.stringify(src.elements || [])), markers: JSON.parse(JSON.stringify(src.markers || [])) };
        const ink = TE.tile.elements.find((e) => e.color === 'black');
        if (ink) { TE.w = ink.w; }
        const box = $('#tileEd');
        box.textContent = ''; box.hidden = false;
        const d = window.devicePixelRatio || 1;
        TE.cv = el('canvas', { id: 'teCv', width: String(TE_S * d), height: String(TE_S * d), style: `width:${TE_S}px;height:${TE_S}px;touch-action:none;cursor:crosshair` });
        TE.cv.addEventListener('pointerdown', teClick);
        TE.cv.addEventListener('pointermove', (e) => { TE.hover = tePt(e); teDraw(); });
        TE.cv.addEventListener('contextmenu', (e) => { e.preventDefault(); TE.pts = []; teHint(); teDraw(); });
        const tool = (k, text, title) => el('button', { class: 'btn', type: 'button', id: 'te-' + k, title, onclick: () => { TE.tool = k; TE.pts = []; if (k !== 'pick') { TE.sel = -1; } teHint(); teDraw(); } }, text);
        const btn = (id, text, title, onclick) => el('button', { class: 'btn', type: 'button', id, title, onclick }, text);
        box.append(
            el('h2', {}, custRaw(TE.id) ? `Tile ${TE.id}` : 'New tile'),
            el('div', { class: 'grid' },
                el('label', { for: 'teName' }, 'Name'), el('input', { type: 'text', id: 'teName', maxlength: '60', value: src.name || '', placeholder: 'My tile', oninput: teCheck }),
                el('label', { for: 'teW' }, 'Line width'), el('div', {}, numIn(TE.w, { id: 'teW', min: 10, max: 20, step: 1, onchange: (e) => teWidth(Number(e.target.value)) }), ' mm (rules 3.3.1: 10-20): the selected piece and the next ones ',
                    btn('teWAll', 'All pieces', 'Set every black piece of the tile to this width', teWidthAll))),
            el('div', { class: 'actions' },
                tool('pick', 'Select', 'Click a piece: the line width then sets it (and the pieces drawn next)'), tool('line', 'Straight', 'Two clicks: its ends'), tool('arc', 'Arc', 'Three clicks: its centre, its start (the radius), its end (Shift: the long way round)'),
                tool('gap', 'Gap', 'Two clicks on a straight: the ink between them is cut (rules 3.3.2)'), tool('mark', 'Marker', 'A 25 mm green marker printed in a junction\'s corner (rules 3.6.6); click one to take it off'),
                btn('teRed', 'Red strip', 'The Goal\'s 25 x 300 mm red strip across the middle (rules 3.3.5), on or off', teRed), btn('teUndo', 'Undo', 'Take back the last change', teUndo)),
            TE.cv,
            el('p', { class: 'sub', id: 'teHint' }),
            el('div', { class: 'err', id: 'teErr' }),
            el('div', { id: 'teMsg' }),
            el('div', { class: 'actions' },
                btn('teSave', 'Save tile', 'Keep it in this map: it is in the palette, to place and turn like a library tile', teSave),
                btn('teCancel', 'Close', 'Close the editor, keeping nothing of this edit', teClose),
                custRaw(TE.id) ? btn('teDel', 'Delete tile', 'Take it out of the map, with every placement of it', teDelete) : null));
        teHint(); teCheck(); teDraw();
    }
    function teClose() { TE.on = false; TE.pts = []; TE.cv = undefined; const b = $('#tileEd'); if (b) { b.hidden = true; b.textContent = ''; } }
    function tePt(e) {
        const k = TE_S / (TE.cv.clientWidth || TE_S), g = TE.tool === 'mark' ? 2.5 : 5, off = TE.tool === 'arc' && !TE.pts.length ? TE_M : 0;
        return [tSnap(e.offsetX * k - TE_M, g, -off, 300 + off), tSnap(TE_S - TE_M - e.offsetY * k, g, -off, 300 + off)];
    }
    function teChange(f) { TE.undo.push(JSON.stringify(TE.tile)); f(); $('#teErr').textContent = ''; teCheck(); teDraw(); }
    function teUndo() { if (TE.undo.length) { TE.tile = JSON.parse(TE.undo.pop()); TE.pts = []; TE.sel = -1; teHint(); teCheck(); teDraw(); } }
    /** the line width (rules 3.3.1 bound each part of the line to 1-2 cm, not one width: review r1 B5): the selected
     *  piece's, and the pieces drawn next; "All pieces" (teWidthAll) every black piece */
    function teWidth(v) {
        if (!Number.isFinite(v)) { return; }
        TE.w = Math.max(10, Math.min(20, v));
        const e = TE.tile.elements[TE.sel];
        if (e && e.color === 'black') { teChange(() => { e.w = TE.w; }); }
    }
    function teWidthAll() { teChange(() => { for (const e of TE.tile.elements) { if (e.color === 'black') { e.w = TE.w; } } }); }
    /** the black piece under a point (within its half width and 3 mm), or -1 */
    function tePick(p) {
        let best = -1, bd = Infinity;
        TE.tile.elements.forEach((e, i) => {
            if (e.color !== 'black') { return; }
            let d = Infinity;
            if (e.type === 'arc') {
                const lo = Math.min(e.from, e.to), hi = Math.max(e.from, e.to);
                let a = Math.atan2(p[1] - e.c[1], p[0] - e.c[0]) * 180 / Math.PI;
                while (a < lo) { a += 360; }
                if (a <= hi) { d = Math.abs(Math.hypot(p[0] - e.c[0], p[1] - e.c[1]) - e.r); }
            } else {
                for (let j = 0; j + 1 < e.pts.length; j++) {
                    const A = e.pts[j], B = e.pts[j + 1], dx = B[0] - A[0], dy = B[1] - A[1], l2 = dx * dx + dy * dy;
                    const t = l2 ? Math.max(0, Math.min(1, ((p[0] - A[0]) * dx + (p[1] - A[1]) * dy) / l2)) : 0;
                    d = Math.min(d, Math.hypot(p[0] - A[0] - t * dx, p[1] - A[1] - t * dy));
                }
            }
            if (d <= e.w / 2 + 3 && d < bd) { bd = d; best = i; }
        });
        return best;
    }
    function teRed() {
        const T = TE.tile, had = T.elements.some((e) => e.color === 'red');
        // review r2 S4: the filter shifts the indices after the red strip: the selection is reset (as teCut does)
        TE.sel = -1;
        teChange(() => { T.elements = had ? T.elements.filter((e) => e.color !== 'red') : [...T.elements, { type: 'line', pts: [[0, 150], [300, 150]], w: 25, color: 'red' }]; });
    }
    function teHint() {
        const n = TE.pts.length;
        const say = { line: ['Click where the straight starts.', 'Click where it ends.'],
            arc: ['Click the arc\'s centre (it may lie off the tile, in the grey: a gentle curve).','Click where it starts (the radius, in 5 mm steps).', 'Click where it ends (the shorter way round; Shift+click: the longer).'],
            gap: ['Click on a straight where the gap starts.', 'Click where it ends (rules 3.3.2: at most 200 mm long, 50 mm of straight before it).'],
            pick: ['Click a piece to select it: the line width then sets that piece.'],
            mark: ['Click to print a 25 mm green marker in a junction\'s corner, just before it (rules 3.6.6); click a marker to take it off.'] }[TE.tool];
        $('#teHint').textContent = `${say[Math.min(n, say.length - 1)]} Grid: 5 mm (markers 2.5 mm), arcs in 15° steps. A right click starts the piece again.`;
    }
    function teClick(e) {
        if (e.button === 2) { return; }
        const p = tePt(e), T = TE.tile;
        if (TE.tool === 'pick') {
            TE.sel = tePick(p);
            if (TE.sel >= 0) { TE.w = T.elements[TE.sel].w; const w = $('#teW'); if (w) { w.value = String(TE.w); } }
            teDraw();
            return;
        }
        if (TE.tool === 'mark') {
            const k = T.markers.findIndex((m) => Math.abs(m.at[0] - p[0]) < 12.5 && Math.abs(m.at[1] - p[1]) < 12.5);
            teChange(() => { if (k >= 0) { T.markers.splice(k, 1); } else { T.markers.push({ at: p }); } });
            return;
        }
        TE.pts.push(p);
        const [a, b, c] = TE.pts;
        if (TE.tool === 'line' && b) {
            if (b[0] !== a[0] || b[1] !== a[1]) { teChange(() => T.elements.push({ type: 'line', pts: [a, b], w: TE.w, color: 'black' })); }
            TE.pts = [];
        } else if (TE.tool === 'arc' && c) {
            const r = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5) * 5, ang = (q) => r15(Math.atan2(q[1] - a[1], q[0] - a[0]) * 180 / Math.PI);
            const from = ang(b);
            let sw = -((((from - ang(c)) % 360) + 540) % 360 - 180);   // (-180, 180]: the shorter way, a half turn counter-clockwise
            if (e.shiftKey && sw) { sw -= 360 * Math.sign(sw); }
            if (r > TE.w / 2 && sw) { teChange(() => T.elements.push({ type: 'arc', c: a, r, from, to: from + sw, w: TE.w, color: 'black' })); }
            TE.pts = [];
        } else if (TE.tool === 'gap' && b) {
            teCut(a, b);
            TE.pts = [];
        }
        teHint(); teDraw();
    }
    /** a gap: the ink of one straight between the two points' feet on it cut out (the piece split in two) */
    function teCut(p, q) {
        const els = TE.tile.elements;
        for (let i = 0; i < els.length; i++) {
            const e = els[i];
            if (e.type !== 'line' || e.color !== 'black') { continue; }
            for (let j = 0; j + 1 < e.pts.length; j++) {
                const A = e.pts[j], B = e.pts[j + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
                if (!L) { continue; }
                const u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
                const s = (P) => (P[0] - A[0]) * u[0] + (P[1] - A[1]) * u[1], off = (P) => Math.abs((P[0] - A[0]) * u[1] - (P[1] - A[1]) * u[0]);
                if (off(p) > e.w / 2 || off(q) > e.w / 2) { continue; }
                const s0 = Math.max(0, Math.min(s(p), s(q))), s1 = Math.min(L, Math.max(s(p), s(q)));
                if (s1 - s0 < 1) { continue; }
                const at = (v) => [+(A[0] + u[0] * v).toFixed(3), +(A[1] + u[1] * v).toFixed(3)];
                const parts = [];
                if (j > 0 || s0 > 1e-3) { parts.push({ ...e, pts: [...e.pts.slice(0, j + 1), at(s0)] }); }
                if (j + 2 < e.pts.length || s1 < L - 1e-3) { parts.push({ ...e, pts: [at(s1), ...e.pts.slice(j + 1)] }); }
                TE.sel = -1;
                teChange(() => els.splice(i, 1, ...parts));
                return;
            }
        }
        $('#teErr').textContent = 'A gap is cut in a straight: click two points on one.';
    }
    function teTile() {
        const T = TE.tile, nm = $('#teName');
        return { id: TE.id, name: (nm && nm.value.trim()) || 'Untitled tile', elements: T.elements, ...(T.markers.length ? { markers: T.markers } : {}) };
    }
    function teCheck() {
        TE.seq++; TE.info = undefined;
        vscode.postMessage({ type: 'tile-check', seq: TE.seq, tile: teTile(), ids: (draft.customTiles || []).filter((c) => c.id !== TE.id).map((c) => c.id) });
        teMsg();
    }
    function teInfo(m) { if (TE.on && m.seq === TE.seq) { TE.info = m; teMsg(); teDraw(); } }
    /** what the check says: refused and why, or the routes it carries and each warning (customTiles.ts's own words) */
    function teMsg() {
        const box = $('#teMsg'), m = TE.info;
        if (!box) { return; }
        box.textContent = '';
        if (!m) { box.append(el('p', { class: 'sub' }, 'Checking…')); return; }
        if (!m.ok) { box.append(el('p', { class: 'err' }, `Refused: ${m.error}`)); return; }
        const d = m.def, pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
        box.append(el('p', {}, `${d.routes.length ? pl(d.routes.length, 'route') : 'No line'}${d.gaps ? `, ${pl(d.gaps.length, 'gap')}` : ''}${d.markers ? `, ${pl(d.markers.length, 'marker')} counted` : ''}${d.role === 'goal' ? ', a Goal' : ''}${m.warnings.length ? '' : ': within the rules'}.`));
        if (m.warnings.length) { box.append(el('ul', { class: 'warn' }, ...m.warnings.map((w) => el('li', {}, w)))); }
    }
    function teSave() {
        if (!$('#teName').value.trim()) { $('#teErr').textContent = 'Give the tile a name first.'; return; }
        if (!TE.info || !TE.info.ok) { $('#teErr').textContent = TE.info ? 'It is refused: change what the message names first.' : 'It is being checked: save again in a moment.'; return; }
        const t = teTile(), list = draft.customTiles || [], k = list.findIndex((c) => c.id === t.id);
        if (k >= 0) { list[k] = t; } else { list.push(t); }
        draft.customTiles = list;
        if (mapInfo) { mapInfo.custom = undefined; }
        teClose();
        pick = t.id; pickRot = 0; pickObj = undefined; startMode = false; greenMode = false; zoneMode = false; sel = undefined; selObj = undefined; selZone = false;
        edited();
    }
    function teDelete() {
        const id = TE.id;
        draft.customTiles = (draft.customTiles || []).filter((c) => c.id !== id);
        if (!draft.customTiles.length) { delete draft.customTiles; }
        draft.tiles = draft.tiles.filter((t) => t.id !== id);
        if (pick === id) { pick = undefined; }
        sel = undefined;
        teClose();
        edited();
    }
    /** "Edit a copy" (a new tile of the map from a placed one's print: a library tile's chosen markers printed on it),
     *  or "Edit tile" (a custom tile itself) */
    function teCopy(t, same) {
        const raw = custRaw(t.id);
        if (raw) { teOpen({ name: same ? raw.name : `${raw.name} (copy)`.slice(0, 60), elements: raw.elements, markers: raw.markers }, same ? raw.id : undefined); return; }
        const def = LIB.get(t.id);
        teOpen({ name: `#${def.id} ${def.name} (copy)`.slice(0, 60),
            elements: def.elements.map((e) => (e.type === 'arc' ? { type: 'arc', c: e.c, r: e.r, from: e.from, to: e.to, w: e.w, color: e.color } : { type: 'line', pts: e.pts, w: e.w, color: e.color })),
            markers: (t.green || []).map((k) => ({ at: def.markers[k].at })) });
    }
    function teButtons(box, t) {
        const lib = LIB.get(t.id);
        if (!custRaw(t.id) && !(lib && lib.size[0] === 300 && lib.size[1] === 300 && !lib.plan)) { return; }
        box.append(el('div', { class: 'actions' },
            custRaw(t.id) ? el('button', { class: 'btn', type: 'button', id: 'teEdit', title: 'Change this tile in the tile editor (every placement of it changes)', onclick: () => teCopy(t, true) }, 'Edit tile') : null,
            el('button', { class: 'btn', type: 'button', id: 'teCopy', title: 'Open a copy of this tile in the tile editor: a new tile of this map', onclick: () => teCopy(t, false) }, 'Edit a copy')));
    }
    /** a custom tile's palette button (as a library tile's: click, then click the grid; R turns it) */
    function teTileBtn(def, n) {
        const d = window.devicePixelRatio || 1;
        const cv = el('canvas', { width: String(Math.round(64 * d)), height: String(Math.round(64 * d)), 'aria-hidden': 'true' });
        const c = cv.getContext('2d'), k = 0.2;
        c.setTransform(k * d, 0, 0, -k * d, 2 * d, 62 * d);
        c.fillStyle = '#ffffff'; c.fillRect(0, 0, 300, 300);
        c.strokeStyle = '#bbb'; c.lineWidth = 1 / k; c.strokeRect(0, 0, 300, 300);
        tileInk(c, def);
        return el('button', {
            type: 'button', class: 'tile' + (pick === def.id ? ' on' : ''), 'aria-pressed': String(pick === def.id),
            title: `${def.name} (this map's own tile ${def.id}): click, then click the grid to place it; R or a right click turns it. Select a placed one to edit it.`,
            onclick: () => { pick = pick === def.id ? undefined : def.id; pickObj = undefined; startMode = false; greenMode = false; zoneMode = false; sel = undefined; selObj = undefined; selZone = false; palette(); mapPane(); draw(); },
        }, cv, el('span', { class: 'id' }, def.id), el('span', { class: 'nm' }, def.name), el('span', { class: 'ct' }, `${n} placed`));
    }
    function teDraw() {
        const cv = TE.cv;
        if (!cv) { return; }
        const c = cv.getContext('2d'), d = cv.width / TE_S, m = TE.info && TE.info.ok ? TE.info.def : undefined, h = TE.hover;
        c.setTransform(d, 0, 0, -d, TE_M * d, (300 + TE_M) * d);
        c.fillStyle = '#d8d8d8'; c.fillRect(-TE_M, -TE_M, TE_S, TE_S);
        c.fillStyle = '#ffffff'; c.fillRect(0, 0, 300, 300);
        for (const [step, css] of [[5, 'rgba(0,0,0,0.07)'], [50, 'rgba(0,0,0,0.22)']]) {
            c.strokeStyle = css; c.lineWidth = 0.5; c.beginPath();
            for (let v = step; v < 300; v += step) { c.moveTo(v, 0); c.lineTo(v, 300); c.moveTo(0, v); c.lineTo(300, v); }
            c.stroke();
        }
        tileInk(c, m || { size: [300, 300], custom: true, elements: TE.tile.elements, prints: TE.tile.markers.map((q) => q.at) });
        // the routes the check derived from the ink (dashed), the piece being drawn, the grid point under the mouse
        c.strokeStyle = 'rgba(42,120,214,0.9)'; c.lineWidth = 2; c.setLineDash([6, 5]);
        for (const r of m ? m.routes : []) {
            c.beginPath();
            r.forEach((it, i) => { if (!Array.isArray(it)) { const [x, y, rr, f, t] = it.arc; c.arc(x, y, rr, f * Math.PI / 180, t * Math.PI / 180, t < f); } else if (i) { c.lineTo(it[0], it[1]); } else { c.moveTo(it[0], it[1]); } });
            c.stroke();
        }
        c.setLineDash([]);
        // the selected piece: outlined
        const se = TE.tile.elements[TE.sel];
        if (se) {
            c.strokeStyle = 'rgba(230,140,20,0.9)'; c.lineWidth = 2; c.beginPath();
            if (se.type === 'arc') { c.arc(se.c[0], se.c[1], se.r, se.from * Math.PI / 180, se.to * Math.PI / 180, se.to < se.from); } else { se.pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); }
            c.stroke();
        }
        c.fillStyle = c.strokeStyle = '#5f9e88'; c.lineWidth = 1.5;
        for (const p of TE.pts) { c.beginPath(); c.arc(p[0], p[1], 3, 0, 2 * Math.PI); c.fill(); }
        if (h && TE.pts.length) { const q = TE.pts[TE.pts.length - 1]; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(h[0], h[1]); c.stroke(); }
        if (h) { c.strokeRect(h[0] - 2, h[1] - 2, 4, 4); }
    }

    /* ---- the page ------------------------------------------------------------------------------------------- */
    function build() {
        const courseSel = el('select', { id: 'course', title: 'The course on the floor', onchange: (e) => pickCourse(e.target.value) });
        const speedSel = el('select', { id: 'speed', title: 'How fast simulated time runs against the clock', onchange: (e) => { setSpeed(Number(e.target.value)); } },
            ...[0.25, 0.5, 1, 2, 4].map((v) => { const o = el('option', { value: String(v) }, `${v}×`); if (v === speed) { o.selected = true; } return o; }));
        const btimeBox = el('input', { type: 'checkbox', id: 'btime', onchange: (e) => { setBtime(e.target.checked); } });
        btimeBox.checked = btime;
        const app = $('#app');
        app.textContent = '';   // the page's first words, there before its scripts (simPanel.ts html)
        app.append(
            el('header', {},
                el('h1', {}, 'EVN simulator'),
                el('span', { id: 'status', class: 'chip', role: 'status' }, el('span', { class: 'dot' }), el('span', { id: 'statusText' }, 'starting')),
                el('span', { id: 'conn', class: 'chip', title: 'What the extension is doing with the simulated board' }),
                el('button', { id: 'licence', class: 'chip', type: 'button', onclick: () => vscode.postMessage({ type: 'licence' }) }),
                el('span', { class: 'spacer' }),
                el('label', { class: 'inline' }, 'Course', courseSel),
                el('span', { class: 'inline', id: 'chBox', role: 'group', 'aria-label': 'This level', hidden: '' },
                    el('label', { class: 'inline', title: 'How many times the challenge runs your program, each from a slightly different start (1 to 20): the runs are part of a submission' },
                        'Runs', el('input', { type: 'number', id: 'chRuns', min: String(chCfg.min), max: String(chCfg.max), value: String(chCfg.runs), style: 'width:3.5em', 'aria-describedby': 'chRunsWhy', onchange: chRunsChanged })),
                    // why a fixed level's box is greyed, for a screen reader (the input's title is out of reach: review chk57 r2 N3)
                    el('span', { class: 'sr', id: 'chRunsWhy' }),
                    el('button', { class: 'btn primary', id: 'chRun', title: 'Run the program in the editor on this challenge, every run from its own start, and score it', onclick: () => chStart() }, 'Run challenge'),
                    el('button', { class: 'btn', id: 'chTask', type: 'button', hidden: '', 'aria-expanded': 'false', 'aria-controls': 'chTaskText', title: 'What this level asks of your program', onclick: () => taskPress() }, 'The task'),
                    // #431 fix 5: the level's par and the learner's best score, beside Run challenge (card.js goal)
                    el('span', { class: 'v', id: 'chGoal', hidden: '' }),
                    // P0c-2r §5.12 (R14): one round of a rounds level, a rehearsal (never recorded or savable)
                    el('button', { class: 'btn', id: 'chTryRound', type: 'button', hidden: '', title: 'Try one round of this level: its value, its edit window and its runs, for practice (not recorded, not for sealing)', onclick: () => chTryRound() }, 'Try a round'),
                    // CFD §13.7 (lane eng-g41cal): a calibrate level's calibration run (never scored or sealed)
                    el('button', { class: 'btn', id: 'chCalibrate', type: 'button', hidden: '', title: 'Run the program in the editor once on a new robot for this level, to measure it: not scored, not for sealing. Your next Run challenge meets the same robot', onclick: () => chCalibrate() }, 'Calibrate'),
                    // CC-8: the last practice run's truth log (Run from the level's start), as a CSV
                    el('button', { class: 'btn', id: 'chTruth', type: 'button', hidden: '', title: 'Save what the robot truly did on your last practice run (from the level\'s start): its pose, speed and contacts every 10 ms, with the level\'s drawn values, as a CSV', onclick: () => { truthAsk = `truth-${++truthSeq}-${Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('')}`; toWorker({ type: 'truth', id: truthAsk, saved: new Date().toISOString() }); } }, 'Save truth…'),
                    // CC-9: a report level's frames for the team's PC program, and its report.json scored as practice
                    el('button', { class: 'btn', id: 'chFrames', type: 'button', hidden: '', title: 'Write each run\'s camera frame (frame-1.png ...) and job.json into a folder you pick (in the browser IDE: one zip to download), for your PC program; a new folder draws new fields', onclick: () => vscode.postMessage({ type: 'frame-folder', level: (chLevel() || {}).id || null }) }, 'Frame folder…'),
                    el('button', { class: 'btn', id: 'chReport', type: 'button', hidden: '', title: 'Score the report.json your PC program wrote into the frame folder (in the browser IDE: uploaded, for the zip you choose) against its fields: practice, not for sealing', onclick: () => vscode.postMessage({ type: 'report-score' }) }, 'Score report…'),
                    el('button', { class: 'btn', id: 'namesBtn', type: 'button', hidden: '', 'aria-pressed': 'false', title: 'Show the name of each named item on the course (the 2D and 3D views)', onclick: () => { showNames = !showNames; namesUi(); draw(); } }, 'Show names')),
                el('button', { class: 'btn', id: 'ckRun', type: 'button', title: 'Check the program in the editor against its lesson check (the line "# check: <name>" at its top names it): the field and the board are left alone', onclick: () => vscode.postMessage({ type: 'check-start' }) }, 'Check'),
                el('button', { class: 'btn', id: 'wroLoad', hidden: '', title: 'Load WRO\'s printing file of the RoboMission Junior 2026 mat (the PDF you downloaded from wro-association.org): the sensors then read its print. It stays on this computer, kept for the next time.', onclick: () => wroPick() }, 'Load WRO mat…'),
                el('span', { class: 'chip', id: 'wroChip', hidden: '' }),
                el('button', { class: 'btn', id: 'wroForget', hidden: '', title: 'Forget the WRO mat: its file is deleted and the schematic is on the floor again', onclick: () => wroForget() }, 'Forget'),
                el('button', { class: 'btn', id: 'wroRand', hidden: '', title: 'Draw the next seed: the artefacts\' colours and the dirt are laid from it at the next Back to start (never under a run)', onclick: () => wroRandomise() }, 'Randomise'),
                el('span', { class: 'chip', id: 'wroSeed', hidden: '', title: 'The seed the field was laid from (and the next one, after Randomise)' }),
                el('button', { class: 'btn', id: 'wroEnd', hidden: '', disabled: '', title: 'End the run (the team\'s STOP, General Rules 10.7.5): it is scored once the robot stands still', onclick: () => wroEndRun() }, 'End run'),
                el('label', { class: 'inline' }, 'Speed', speedSel),
                el('button', { class: 'btn', id: 'resetBtn', title: 'Put the robot back at the start (when no program runs)', onclick: () => { place(undefined); } }, 'Back to start'),
                el('button', { class: 'btn', id: 'newBtn', title: 'A first program for this robot, in your projects folder: a square on a floor with no line, a line follower on a line course; a blocks program when you work in blocks. Then press Run', onclick: () => vscode.postMessage({ type: 'new-program' }) }, 'New program'),
                // #431 (lane panel431): Run beside Stop - the Python program in the editor, run on this board (simPanel.ts runFromPanel; the
                // editor's own Run, evn.runFile). Primary unless a challenge's Run challenge is shown (runUi): one obvious Run
                el('button', { class: 'btn primary', id: 'runBtn', type: 'button', title: 'Run the program in the editor on the simulated robot, always. So does Ctrl+F5 (on a Mac Ctrl+Cmd+R) in this panel; in the editor it runs the program on the board in use', onclick: () => { if (!runsNow()) { vscode.postMessage({ type: 'run-program' }); } } }, 'Run'),
                el('button', { class: 'btn stop', id: 'stopBtn', title: 'Stop the program (Ctrl-C): every motor coasts', disabled: '', onclick: () => vscode.postMessage({ type: 'stop' }) }, 'Stop'),
                el('button', { class: 'btn', id: 'camBtn', hidden: '', 'aria-pressed': 'false', title: 'Show the first camera\'s picture (its newest frame at its release, as your program gets it)', onclick: () => camPreviewToggle() }, 'Camera'),
                // #431: Tools, Plot and Configure robot stay in view - the lessons name them (owner 2026-12-18 "Keep the three in view")
                // and Map builder (review r2 B3, answer (a), the owner's to take): 80 lines of the lessons give its click path
                el('button', { class: 'btn', id: 'toolsBtn', 'aria-expanded': 'false', 'aria-controls': 'toolsPane', title: 'Type the robot\'s start pose, nudge it, the pen and the errors, the grid, ruler, protractor and markers, by keyboard: the values as text', onclick: () => setPane(toolsOpen() ? '' : 'tools') }, 'Tools'),
                el('button', { class: 'btn', id: 'plotBtn', 'aria-expanded': 'false', 'aria-controls': 'plotPane', title: 'Plot any motor, sensor or printed name=value channel against time', onclick: () => setPane(plotOpen() ? '' : 'plot') }, 'Plot'),
                el('button', { class: 'btn', id: 'cfgBtn', 'aria-expanded': 'false', 'aria-controls': 'cfgPane', title: 'The simulated robot\'s hardware', onclick: () => setPane(document.body.classList.contains('config') ? '' : 'config') }, 'Configure robot'),
                el('button', { class: 'btn', id: 'mapBtn', 'aria-expanded': 'false', 'aria-controls': 'mapPane', title: 'Build a course of Rescue Line tiles', onclick: () => setPane(builder() ? '' : 'builder') }, 'Map builder'),
                // #431: the tools a first run does not need, behind one disclosure (open stays open, remembered: layout.more); Tab and a
                // screen reader reach each one in the box that follows the button. Board time is here (owner 2026-12-18 "Into More")
                el('button', { class: 'btn', id: 'moreBtn', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'moreBox', title: 'Show or hide the other tools: Run from start, Say position, Say events, Board time, Dock readouts, Follow, 3D, Button', onclick: () => setMore(!moreOpen()) }, 'More'),
                el('div', { id: 'moreBox', role: 'group', 'aria-label': 'More tools', hidden: '' },
                    // #436 finding 5, #440 finding 6 (lane sim15): here and not beside Run - the header keeps to 14 controls (#431)
                    el('button', { class: 'btn', id: 'runStartBtn', type: 'button', title: RUN_START_TITLE, onclick: runFromStart }, 'Run from start'),
                    el('button', { class: 'btn', id: 'sayBtn', type: 'button', title: 'Say where the robot is, as text a screen reader speaks: its place, how far it is off the line, and how much of the course is done', onclick: () => sayPose() }, 'Say position'),
                    el('button', { class: `btn${layout.events === true ? ' on' : ''}`, id: 'evBtn', type: 'button', 'aria-pressed': String(layout.events === true), title: 'Say when a program starts and how it ends, and when the robot passes a gate, leaves or rejoins the line, touches something or stops, and print it with its time in the terminal: at most one line a second', onclick: () => setEvents(layout.events !== true) }, 'Say events'),
                    el('label', { class: 'inline', title: BTIME_TITLE }, btimeBox, 'Board time'),
                    el('button', { class: 'btn', id: 'dockBtn', type: 'button', 'aria-pressed': 'false', title: 'Put the readouts (the time, the sensors, the referee) in a column beside the field, so they cover none of it; off: over the field', onclick: () => setDock(!docked()) }, 'Dock readouts'),
                    el('button', { class: 'btn', id: 'followBtn', title: 'Keep the robot in the view (in 3D: follow it from behind, close up, the robot low in the view)', 'aria-pressed': 'false', onclick: (e) => { follow = !follow; toggled(e.currentTarget, follow); if (v3) { v3.follow = follow; } if (!follow) { userView = false; fit(); draw(); } } }, 'Follow'),
                    el('button', { class: 'btn', id: 'view3dBtn', 'aria-pressed': 'false', title: 'See the course and the robot in 3D (drag to turn the view, Shift+drag to move it, scroll to zoom)', onclick: () => set3d(!mode3d) }, '3D'),
                    el('button', { class: 'btn on only3d-btn', id: 'modelsBtn', 'aria-pressed': 'true', title: 'Draw the EVN board and the sensors as their models (off: the plain boxes); looks only, the simulation is the same', onclick: (e) => { const on = !(v3 && v3.models); if (v3) { v3.models = on; } toggled(e.currentTarget, on); draw(); } }, 'Models'),
                    el('button', { class: 'btn', id: 'btnBtn', title: 'The board\'s user button (hold to press): evn.button.pressed()', onpointerdown: () => pressButton(true), onpointerup: () => pressButton(false), onpointerleave: () => pressButton(false), onkeydown: pressKey, onkeyup: pressKey, onblur: () => pressButton(false), onclick: pressClick }, 'Button'),
                ),
            ),
            el('div', { class: 'main' },
                el('div', { class: 'stage' },
                    canvas, canvas3d,
                    el('div', { class: 'hud', onclick: (e) => { const c = e.target.closest('.chal, .chk'); if (c && c.hidden) { e.currentTarget.scrollTop = 0; } } },
                        el('div', { class: 'card' }, el('div', { class: 'row' },
                            el('span', { title: 'The course\'s stopwatch: it starts when the robot first moves after it was put down and stops at the course\'s finish, not at your program\'s end' }, el('span', { class: 'k' }, 'time '), el('span', { class: 'v', id: 'hT' }, '-')),
                            el('span', { title: 'Your program\'s time: from its start to its end' }, el('span', { class: 'k' }, 'program '), el('span', { class: 'v', id: 'hP' }, '-')),
                            el('span', {}, el('span', { class: 'k' }, 'off the line '), el('span', { class: 'v', id: 'hLine' }, '-')),
                            el('span', {}, el('span', { class: 'k' }, 'course '), el('span', { class: 'v', id: 'hProg' }, '-')),
                            el('span', { id: 'hBestBox', hidden: '', title: 'The most of this course that one Run from its start has done since you opened the Simulator' }, el('span', { class: 'k' }, 'best '), el('span', { class: 'v', id: 'hBest' }, '-')),
                            el('span', {}, el('span', { class: 'k' }, 'battery '), el('span', { class: 'v', id: 'hBat' }, '-')),
                            el('span', { class: 'only3d', title: 'How high the robot\'s wheels stand (mm), and its pitch (nose up +) and roll (left side up +)' }, el('span', { class: 'k' }, 'height '), el('span', { class: 'v', id: 'hZ' }, '-')),
                            el('span', { class: 'finish', id: 'hFin' }),
                        )),
                        el('div', { class: 'card sens', id: 'sensCard' },
                            foldBtn('sensFold', 'bars', 'Sensors', 'Show or hide the sensors\' and motors\' readings'),
                            el('div', { class: 'bars', id: 'bars' })),
                        el('div', { class: 'card sens', id: 'lightBox', hidden: '' },
                            el('div', { class: 'row' },
                                foldBtn('lightFold', 'lightPics', 'Lights', 'Show or hide the picture of the robot\'s lights'),
                                el('button', { class: 'btn fold', id: 'lightHold', type: 'button', 'aria-pressed': 'false', title: 'Keep the lights as they show now, on the robot and here; the program goes on', onclick: () => { lit.hold(!lit.held); } }, 'Hold still'),
                                el('button', { class: 'btn fold', id: 'lightSay', type: 'button', title: 'Say what the lights show, as text a screen reader speaks', onclick: () => sayLights() }, 'Say the lights')),
                            el('div', { class: 'more', id: 'lightPics' }),
                            el('p', { class: 'sub', id: 'lightFast', hidden: '' }, 'The lights change faster than this page shows.'),
                            el('p', { class: 'sub', id: 'lightWords', hidden: '' })),
                        el('div', { class: 'card ref', id: 'refCard', hidden: '' },
                            el('div', { class: 'row' },
                                el('span', { title: 'The field score: (line tracing + exit bonus) x the evacuation zone multiplier (rules 5.6.12)' }, el('span', { class: 'k' }, 'score '), el('span', { class: 'v', id: 'rScore' }, '-')),
                                el('span', { title: 'What is left of the game\'s 8 minutes, calibration included (rules 5.3.1)' }, el('span', { class: 'k' }, 'left '), el('span', { class: 'v', id: 'rClock' }, '-')),
                                el('span', { title: 'Lacks of progress (rules 5.5)' }, el('span', { class: 'k' }, 'LoP '), el('span', { class: 'v', id: 'rLop' }, '-')),
                                el('span', { id: 'rVicRow', title: 'Victims rescued: entirely in their evacuation point, the robot not touching them, at rest 0.2 s (rules 5.6.6); the referee takes each one out' }, el('span', { class: 'k' }, 'rescued '), el('span', { class: 'v', id: 'rVic' }, '-')),
                                el('span', { class: 'v', id: 'rPrac', hidden: '', title: 'Not a rules run (rules 5.3.7, 4.1.1): the score is kept, marked practice' }),
                                foldBtn('refFold', 'refMore', 'Settings and events', 'Show or hide the referee\'s settings and its last events')),
                            el('div', { class: 'more', id: 'refMore' }, el('div', { class: 'row' },
                                el('label', { title: 'The referee judges the run (rules 5.3-5.7): off, nothing is scored and the robot is never put back' }, el('input', { type: 'checkbox', id: 'rOn', checked: '', onchange: refSettings }), ' referee'),
                                el('button', { class: 'btn', type: 'button', title: 'Call a lack of progress (rules 5.5.1a): the robot is put back on the last checkpoint', onclick: () => toWorker({ type: 'referee', op: 'lop' }) }, 'Lack of progress'),
                                el('button', { class: 'btn', type: 'button', title: 'End the game now (rules 5.7.1)', onclick: () => toWorker({ type: 'referee', op: 'end' }) }, 'End game'),
                                el('select', { id: 'rRamp', title: 'A ramp\'s 10 points: once each inclined tile (rules 3.7.4, the default) or once a ramp (the once-a-ramp sentence 2025\'s 5.6.1 kept, gone from the 2026 rules)', onchange: refSettings }, el('option', { value: 'tile' }, 'ramp: per tile'), el('option', { value: 'ramp' }, 'ramp: per ramp')),
                                el('select', { id: 'rSkip', title: 'After three failed attempts at a checkpoint (rules 5.5.5)', onchange: refSettings }, el('option', { value: 'skip' }, 'skip after 3'), el('option', { value: 'retry' }, 'retry after 3')),
                                el('label', { title: 'After a lack of progress the start button is pressed for the robot (rules 4.2.8)' }, el('input', { type: 'checkbox', id: 'rPress', checked: '', onchange: refSettings }), ' press'),
                                el('select', { id: 'rLopStart', title: 'At a lack of progress, the declared procedure (rules 4.2.8): the start button only (the program runs on), or the program restarted as at a power cycle (main.py from the start; press then holds the button as it starts)', onchange: refSettings }, el('option', { value: 'press' }, 'LoP: button'), el('option', { value: 'restart' }, 'LoP: restart')),
                                el('label', { title: 'Seconds of calibration counted before the run (rules 5.3.1)' }, 'calib ', el('input', { type: 'number', id: 'rCal', min: '0', max: '480', value: '0', style: 'width:4em', onchange: refSettings }), ' s'),
                                el('label', { title: 'The run\'s seed (a whole number, 0 to 4294967295): where victims carried out of the evacuation zone are put back at random at a lack of progress (rules 5.5.6) - the same seed, the same places' }, 'seed ', el('input', { type: 'number', id: 'rSeed', min: '0', max: '4294967295', step: '1', value: '1', style: 'width:7em', onchange: refSeedChange }))),
                            el('div', { class: 'log', id: 'rLog' }))),
                        mazeCard(),
                        roundCard(),
                        card.element(),
                        card.backElement(),
                        ckCard.element(),
                        el('div', { class: 'card ref wro', id: 'wroCard', hidden: '' },
                            el('div', { class: 'row' },
                                el('span', { title: 'The Junior 2026 score of the field (scoring sheet; max 230): live while the run is on, the result once it ended, kept until the next Run' }, el('span', { class: 'k' }, 'score '), el('span', { class: 'v', id: 'wScore' }, '-')),
                                el('span', { title: 'The run\'s 2 minutes from the program\'s Run (General Rules 10.1); a program that waits for its start button has that wait inside its time' }, el('span', { class: 'k' }, 'run '), el('span', { class: 'v', id: 'wClock' }, '-')),
                                foldBtn('wroFold', 'wroMore', 'Details', 'Show or hide the referee\'s notes on the run and its switch')),
                            el('div', { class: 'row' }, el('span', { class: 'v', id: 'wLines', title: 'Points by mission: 3.1 visitors, 3.2 towers, 3.3 artefacts, 3.4 dirt, 3.5 bonus' })),
                            el('div', { class: 'more', id: 'wroMore' }, el('div', { class: 'row' }, el('span', { class: 'v', id: 'wMarks' })),
                            el('div', { class: 'row' },
                                el('label', { title: 'The WRO referee scores the run (General Rules 10; Junior rules 3): turned on, the field is laid from the seed and the robot put at the start' }, el('input', { type: 'checkbox', id: 'wOn', checked: '', onchange: wroRefToggle }), ' referee'),
                                el('span', { class: 'log', title: 'The game objects are bodies of the physics engine (Jolt Physics; docs/SIMULATOR.md "WRO RoboMission"): they are pushed, gripped, stacked and tipped over, and the sensors read them where they lie; a real table may differ' }, 'physics engine')))),
                    ),
                    el('div', { class: 'hint run-only only2d' }, 'Drag the robot to move it, its handle to turn it (Shift: 15° steps), or use Tools by keyboard. Drag the floor to pan, scroll to zoom.'),
                    el('div', { class: 'hint run-only only3d-view' }, 'Drag to turn the view, Shift+drag (or a right drag) to move it, scroll to zoom. Follow follows the robot. The robot is moved in the 2D view.'),
                    el('div', { class: 'hint build-only' }, 'Click to place the picked tile, drag a tile to move it, R or a right click turns it, Delete removes it. Drag the floor to pan, scroll to zoom.'),
                    el('div', { class: 'rigline only3d-view', id: 'rigLine', hidden: '' }),
                    el('div', { class: 'note card', id: 'note', hidden: '' }),
                    el('div', { class: 'sr', id: 'noteSay', role: 'status' }),
                    el('div', { class: 'note card task', id: 'chTaskText', role: 'region', 'aria-label': 'What this level asks', tabindex: '0', hidden: '' }),
                    el('div', { class: 'cue card run-only', id: 'trCue', hidden: '' }, 'Robot selected: the arrow keys move it. Escape lets go', el('span', { class: 'only2d' }, ', or click the floor'), '.'),
                    card.region(),
                    el('div', { class: 'campv card', id: 'camPv', hidden: '' }, el('canvas', { id: 'camPvC', role: 'img', width: '320', height: '240', 'aria-label': 'The first camera\'s newest frame' }), el('div', { class: 'camx', id: 'camX', hidden: '', 'aria-hidden': 'true' }), el('div', { class: 'camhsv', id: 'camHsv' }), el('div', { class: 'hsvpad', id: 'camHsvPad', role: 'group', 'aria-label': 'Move the crosshair' }), el('div', { class: 'camst', id: 'camSt' })),
                    el('div', { class: 'loading', id: 'loading' }, el('p', { id: 'loadText' }, `${LOAD_WORDS.files}…`), el('progress', { id: 'loadBar', max: '100', value: '0', 'aria-labelledby': 'loadText' })),
                ),
                el('aside', {},
                    el('div', { id: 'cfgPane', class: 'pane' },
                        el('p', { id: 'cfgKit', class: 'sub', hidden: '' }),
                        el('div', { id: 'cfgForm', style: 'display:flex;flex-direction:column;gap:10px', oninput: () => formNote(), onchange: () => formNote() }),
                        el('div', { class: 'err', id: 'cfgErr' }),
                        el('ul', { class: 'warn', id: 'cfgWarn', role: 'status', hidden: '' }),
                        el('div', { class: 'actions' },
                            el('button', { class: 'btn primary', type: 'button', onclick: () => { clearErr(); const h = readForm(); const why = camRefusal(h) || calRefusal(h) || fourOut(h, courseId); if (why) { cfgNo(why); return; } vscode.postMessage({ type: 'apply-hw', hw: h }); } }, 'Apply'),
                            el('button', { class: 'btn', type: 'button', onclick: () => { clearErr(); vscode.postMessage({ type: 'default-hw' }); } }, 'Defaults'),
                            el('button', { class: 'btn', type: 'button', title: 'Copy the program lines this robot needs', onclick: () => vscode.postMessage({ type: 'copy-setup', hw: readForm() }) }, 'Copy setup code'),
                            el('p', { class: 'sub', id: 'cfgWait', role: 'status' }),
                        ),
                        el('h2', {}, 'This robot in a program'),
                        el('pre', { class: 'code', id: 'setup' }),
                        el('p', { class: 'sub' }, 'Applying a change restarts the simulated board: a running program stops and the robot goes back to where it is, with its motors coasting.'),
                    ),
                    mapPaneDom(),
                    toolsPaneDom(),
                    plotPaneDom(),
                ),
            ),
            el('div', { id: 'prints', class: 'prints', role: 'group', 'aria-label': 'What the program printed', hidden: '' },
                el('span', { class: 'k' }, 'printed '), el('span', { class: 'v', id: 'printText' }), el('span', { class: 'k', id: 'printNo' }),
                el('button', { class: 'btn', id: 'printAll', type: 'button', title: 'Open the terminal: all that the program printed, and the REPL', onclick: () => vscode.postMessage({ type: 'terminal' }) }, 'Show all'),
                el('span', { class: 'end', id: 'printEnd' }),
            ),
        );
        printTell();
        layoutUi();
        new ResizeObserver(hudSized).observe($('.hud'));
        courseOptions();
        wroHeader();
        challengeHeader();
        mapList();
        buildConfig();
        wsBox();
        handBox();   // TR-1s hand path: off by default, disabled with its reason when the robot has no hand
        cfgWarn(cfg.hwWarnings);
        formUsed();
        setLicence(cfg.licence);
        if (cfg.configure) { setPane('config'); }
    }

    build();
    resize();
    // P0c-2r §5 (r2 S7): once per load of this page (never a board worker's `ready`): the host ends a rounds level running
    vscode.postMessage({ type: 'page-load' });
    start(undefined);
    void starting;
})();
