/* The Junior page: the Simulator panel's Junior layout (docs/curriculum/JR_DESIGN.md JD-1, JD-3, JD-6, JD-6a, JD-13's
 * tap-to-place, JD-15, §5; increment JR2a; the lane's note: docs/session/2026-11-21_s1121d/jr2a/DESIGN_NOTE.md).
 *
 * A layout of the panel's own webview (`body.junior`): the child sees the program strip, the robot and two big buttons.
 * The extension's side is src/junior/juniorPage.ts; the panel's own functions come in through sim.js' `juniorApi`
 * (place, the start pose, the 3D view, the follow view, the grid, the pen, running). This file holds no rule of the
 * program's: the Python is the one generator's (src/junior/junior.js toStandard, then plainPython), the trace's table is
 * src/junior/trace.js' (challengeTable: only for that same text), the blocks are media/blocks/junior_blocks.js'.
 *
 * Loaded on every panel (it is small); Blockly and the page bundle (cfg.junior.scripts: Blockly, evn_blocks.js,
 * dist/sim/juniorpage.js = junior.js + strings.js + trace.js + manifest.js, junior_blocks.js) load only when the layout
 * opens (JR_DESIGN.md §8 R1), as script tags with the panel's own nonce.
 *
 * Slots for the lanes after JR2a (JR_DESIGN.md §4.2 "the layout's slots are JR2a's"): slot(name) gives the element.
 *   'timer', 'step' (JR2b: shown with `show: timer` / `step`), 'led' (JR2b: the LED indicator, always shown),
 *   'challenge', 'faces' (JR3), 'record' (JR7), 'caption', 'speaker' (JR5), 'nudge-pad' (shown with `show: nudge-pad`),
 *   'teacher-class-key' (JR3), 'teacher-read-aloud', 'teacher-sounds' (JR5), 'teacher-record' (JR7) inside the teacher pane;
 *   'measure' and 'teacher-checks' (jrjunior-1211c: TR-J and CHK-J, media/junior/measure.js).
 * Hooks: on(event, fn) for 'open', 'close', 'program' (a program loaded), 'change' (the program edited), 'run' ({ source,
 * jr }), 'done' ({ err }), 'pairs' (the class's pairs, changed behind the gear: jrjunior-1211c), 'teacher' (the teacher pane on / off: bk-junior-1212), 'message' (a junior-* message this file does not take: a later lane's, JR7's junior-record-*);
 * setCue(fn) (JR5: JD-9's cue(name, arg), nothing drawn or played until then); scanOrder() (JR-A: the switch scan's
 * order, never the teacher's gear). JR5's (media/junior/voice.js): 'inject' (Blockly's pieces, before the workspace is
 * made), 'tap' (a toolbox block tapped), 'scan-lit' (the switch scan's highlight on a toolbox block: TODO 2495), 'note' ({ key, text, el }), 'cards' (the step card drawn), 'settings'
 * (junior-settings: the device's read-aloud and sounds), 'robot' ({ wheels, led }: sim.js' robot(), each snapshot and
 * LED change while the layout is open); post(m) (a message to the host), text(key, values) (strings.js), note(icon,
 * key) (a refusal in place: an icon name of this file's or an <svg> of the caller's); cue(name, arg) for the lanes
 * that mark a moment (JR3's faces: 'happy', 'sad').
 *
 * Every word on the page is src/junior/strings.js' by key (JD-14): this file writes no user-facing literal.
 *
 * Node (scripts/test_junior_page.js): require('./page.js') gives the pure parts (plan, gridPlan, Gear, PinEntry, kindOf,
 * slotsOf, placeAt, docOf, runOf, bindOf, PAIR_PICTURES, pairPicture) and the page itself on a jsdom window (boot(window)).
 */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) { module.exports = api; } else { root.evnJuniorPage = api; api.boot(root); }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    /* ---- sizes (JD-2, JD-3) --------------------------------------------------------------------------------------- */
    /** the workspace's zoom on the Junior page: junior_blocks.js draws a picture at 36 (PICTURE_SIZE, the editor's), so a
     *  picture is 50 px here (JD-2: at least 48) and a picture block at least 64 px tall */
    const ZOOM = 1.4;
    const PICTURE_SIZE = 36;
    const PICTURE_MIN = 48;
    const BLOCK_MIN = 64;
    /** every block, toolbox item and button at least 44 x 44 px (WCAG 2.5.5) */
    const TARGET_MIN = 44;
    /** the flyout lays its blocks in at most this many columns (JD-3: never a scroll a child must find). JD-3 says up to
     *  three, from 64 px blocks; measured (scripts/test_junior_page.js, Chromium, zelos at this zoom) a picture block is
     *  about 85 px and a repeat about 164 px, so a 12-entry toolbox holding a repeat needs a fourth column in the 1366 x
     *  768 window's ~443 px box when the step cards show. Small windows (OQ 1343 round 2, the owner 2026-11-22: "Fit 125%
     *  small screens"): at 1280 x 720 and 125 % the box is ~300 px, three rows, and the same twelve need five columns.
     *  Six, so it never scrolls; the width the columns take is fit()'s (PROGRAM_MIN, the robot's drawer) */
    const MAX_COLS = 6;
    /** the gap between the flyout's blocks, in workspace units (11 px at the Junior zoom: blocks never touch) */
    const FLYOUT_GAP = 8;
    /** the program's own width beside the toolbox, CSS px (OQ 1343 round 2: the toolbox never covers the program): the
     *  start block (~135 px at the Junior zoom) and a chain under it, the undo / bin pair at its foot */
    const PROGRAM_MIN = 240;
    /** the robot's column at its narrowest, CSS px: below this the robot moves into a drawer the child opens (and Run
     *  opens), so the program keeps PROGRAM_MIN (fit()) */
    const ROBOT_MIN = 320;
    /** a category's flyout at its smallest in the four windows (jrflyout2, review jrg24tb r1 S4): a picture at least
     *  PICTURE_MIN (JD-2: 36 x 4/3 = 48 px), a word block's text at least 17 px */
    const FLYOUT_SCALE_MIN = PICTURE_MIN / PICTURE_SIZE;
    /** in a window narrower than the four (the 240 px no longer fits beside the flyout at FLYOUT_SCALE_MIN: about 975 CSS
     *  px down for J2's Move in a 408 px tall window; review jrg24tb r1 S5, jrflyout2 r1 / r2) a category's flyout may
     *  shrink to this to stay inside the window */
    const FLYOUT_SCALE_LEAST = ZOOM / 2;
    /** the steps catPlan() tries between the workspace's scale and those */
    const FLYOUT_SCALE_STEP = 0.01;
    /** the gear's press (JD-15: three seconds, then the PIN) */
    const GEAR_MS = 3000;
    const PIN_LENGTH = 4;
    /** the autosave's quiet time after an edit */
    const SAVE_MS = 400;
    /** a program card's tap holds the other cards this long at most (the host refused it: the next tap is free); Run and Run
     *  challenge stay held past it until the program lands (S.pickOwed, jr-starters r2 N5) */
    const PICK_MS = 3000;
    /** the tools a lesson may name (src/junior/manifest.js SHOW; a row holds the two equal) */
    const SHOW_TOOLS = ['timer', 'step', 'counter', 'wheels', 'grid', 'path', 'reading-colour', 'reading-brightness',
        'reading-distance', 'speed', 'nudge-pad', 'ruler', 'markers'];
    /** the pictures a pair is picked by (src/junior/juniorFiles.ts PAIR_PICTURES; a row holds the two equal). Each is a
     *  marked placeholder (OQ 685): a shape and a colour, no words */
    const PAIR_PICTURES = ['cat', 'dog', 'fish', 'bird', 'frog', 'owl', 'bee', 'snail', 'rabbit', 'bear', 'duck',
        'turtle', 'sun', 'moon', 'tree', 'flower', 'boat', 'car', 'kite', 'ball', 'apple', 'cup', 'hat', 'key'];
    const PAIR_COLOURS = ['#e4572e', '#29335c', '#f3a712', '#2e86ab', '#4caf50', '#8e44ad', '#f9c80e', '#6d4c41',
        '#ec407a', '#00897b', '#ff7043', '#3949ab'];
    /** the placeholder glyphs (24-unit paths), each pair's picture one of them on one of the colours */
    const GLYPHS = [
        'M12 5a7 7 0 1 0 0.01 0z', 'M6 6h12v12H6z', 'M12 4l8 15H4z', 'M12 3l8 9-8 9-8-9z', 'M5 10h14v4H5z M10 5h4v14h-4z',
        'M12 4a8 8 0 1 0 0.01 0zm0 4a4 4 0 1 1-0.01 0z', 'M8 12a3 3 0 1 0 0.01 0z M16 12a3 3 0 1 0 0.01 0z',
        'M4 15c3-6 5-6 8 0s5 6 8 0', 'M4 8l4 8 4-8 4 8 4-8', 'M12 4a8 8 0 1 0 6 13a6 6 0 1 1-6-13z',
        'M12 6l6 3.5v7L12 20l-6-3.5v-7z', 'M6 18V8h3v10z M11 18V5h3v13z M16 18v-7h3v7z',
    ];

    /* ---- the pure parts ------------------------------------------------------------------------------------------- */

    /** What the page shows for an opened lesson (JD-4's `show`, JD-6a's pane, OQ 1345's cards): the body classes and the
     *  switches. `open` is junior-open's message. */
    function plan(open) {
        const r = (open && open.resolved) || {};
        const m = (open && open.manifest) || {};
        const show = {};
        for (const t of SHOW_TOOLS) { show[t] = Array.isArray(r.show) && r.show.indexOf(t) >= 0; }
        const classes = SHOW_TOOLS.filter((t) => show[t]).map((t) => 'jr-show-' + t);
        if (show['reading-colour'] || show['reading-brightness'] || show['reading-distance']) { classes.push('jr-show-reading'); }
        const pane = m.python_pane === true;
        const cards = m.cards === true && Array.isArray(open && open.cards) && open.cards.length > 0;
        // the program cards (JD-4 `starters`; OQ 1531 (c), OQ 1560 (b)): the host's list (juniorPage.ts programCards), only
        // with two or more programs to switch between
        const programs = Array.isArray(open && open.programs) && open.programs.length >= 2
            ? open.programs.filter((p) => p && typeof p.name === 'string').map((p) => ({ name: p.name, own: p.own === true, carry: p.carry === true })) : [];
        if (pane) { classes.push('jr-pane'); }
        if (cards) { classes.push('jr-cards'); }
        if (programs.length >= 2) { classes.push('jr-programs'); }
        // jr-code7 (JR6's face, JD-4 `check`): *Check* shows on a Junior lesson that names a check (the host judges its own id);
        // lane jrlap-1211c: a word-blocks lesson's too (python_pane, G2.4: its program checked untraced, checkProgram)
        const check = typeof m.check === 'string' && m.check !== '';
        // lane jrleft2-1204p (review r4 G1.3-1): `follow: false` opens the view with the panel's Follow off, so a turn on the
        // spot shows (a following 3D camera swings behind the robot after each turn); absent or true, Follow on as before
        const follow = m.follow !== false;
        return { show, classes, pane, cards, programs: programs.length >= 2 ? programs : [], list: Array.isArray(r.toolbox) ? r.toolbox.slice() : null, grade: open && open.grade, check, follow };
    }

    /** jr-code7 (OQ 4883 (a)): the picture of each colour the *colour* block names (its default palette, the snapshot's
     *  `colour`), drawn as the brightness bar's colour beside the word */
    const READING_SWATCH = { RED: '#d7262b', YELLOW: '#f4c20d', GREEN: '#1f9a3c', BLUE: '#1f5fd1', WHITE: '#ffffff', NONE: '#2b2b2b' };
    /** jr-code7 (OQ 4883 (a)): a colour sensor's row on the Junior page's Sensors card (sim.js hud()) - the *colour* block's
     *  word and the *brightness* block's number, both from the snapshot entry `sn` (world.ts chipReading: color()'s name and
     *  hsv()); `text` the strings' text(). A name the page has no word for reads "no colour"; null with no hsv (the panel's
     *  row then) */
    function readingOf(sn, text) {
        if (!sn || !Array.isArray(sn.hsv) || !Number.isFinite(sn.hsv[2])) { return null; }
        const v = Math.max(0, Math.min(100, Math.round(sn.hsv[2])));
        const known = typeof sn.colour === 'string' && Object.prototype.hasOwnProperty.call(READING_SWATCH, sn.colour);
        const word = text(known ? 'word.COLOR.' + sn.colour : 'reading.colour.unknown');
        return { word, v, swatch: known ? READING_SWATCH[sn.colour] : null, text: text('reading.colour', { WORD: word, V: v }) };
    }

    /**
     * The flyout's grid (JD-3): `sizes` the blocks' [{w, h}] in workspace units, in the toolbox's order; `boxH` the height
     * the flyout has; each column filled top to bottom before the next starts, at most `maxCols` columns (the last takes
     * what is left: `fits` false then). Returns { cols, colW: [...], pos: [{x, y}], height, fits }.
     */
    function gridPlan(sizes, boxH, gap, maxCols) {
        const g = Number(gap) || 0, max = Math.max(1, maxCols || MAX_COLS);
        const pos = [], colW = [];
        let col = 0, y = 0, x = 0, height = 0, fits = true;
        for (let i = 0; i < sizes.length; i++) {
            const s = sizes[i];
            if (y > 0 && y + s.h > boxH && col < max - 1) { x += colW[col] + g; col++; y = 0; }
            if (y + s.h > boxH) { fits = false; }
            pos.push({ x, y });
            colW[col] = Math.max(colW[col] || 0, s.w);
            y += s.h + g;
            height = Math.max(height, y - g);
        }
        return { cols: sizes.length ? col + 1 : 0, colW, pos, height, fits };
    }

    /** A category's flyout (jrflyout2; review jrg24tb r1 S4 / S5): its scale and grid for its blocks' sizes (workspace
     *  units). `o.zoom` the workspace's scale, `o.boxPx` the flyout's height, `o.room` the CSS px from the categories'
     *  right edge to the window's, `o.width(g, s)` the flyout's CSS px width for a grid at a scale. The invariant: the
     *  flyout never scrolls (`fits`) and lies inside the window; in the four windows it leaves PROGRAM_MIN of the program
     *  beside the categories. So: the largest scale from the workspace's down to FLYOUT_SCALE_MIN whose grid (more rows as
     *  the scale falls) fits `o.room - PROGRAM_MIN`; if none does (a window narrower than the four, drawer or not),
     *  the largest from the workspace's down to FLYOUT_SCALE_LEAST that fits `o.room`; if none does, FLYOUT_SCALE_LEAST. `level` says which: 0 the
     *  program's room kept, 1 the window's, 2 neither. Each level tries the steps down from the workspace's scale and
     *  FLYOUT_SCALE_MIN itself where it lies between them (jrflyout2 r2 S1: level 1's 0.01 steps went 1.34, 1.33 and
     *  skipped 4/3, so a picture fell to 47.9 px where 4/3 keeps it 48) */
    function catPlan(sizes, o) {
        const grid = (s) => gridPlan(sizes, o.boxPx / s - 2 * o.margin, FLYOUT_GAP, MAX_COLS);
        const tries = [[FLYOUT_SCALE_MIN, o.room - PROGRAM_MIN], [FLYOUT_SCALE_LEAST, o.room]];
        for (let level = 0; level < tries.length; level++) {
            const [least, room] = tries[level];
            for (let k = 0; ; k++) {
                const step = o.zoom - k * FLYOUT_SCALE_STEP, prev = o.zoom - (k - 1) * FLYOUT_SCALE_STEP;
                const pin = k > 0 && FLYOUT_SCALE_MIN > least && FLYOUT_SCALE_MIN > step && FLYOUT_SCALE_MIN < prev;
                for (const s of pin ? [FLYOUT_SCALE_MIN, Math.max(least, step)] : [Math.max(least, step)]) {
                    const g = grid(s);
                    if (g.fits && o.width(g, s) <= room) { return { scale: s, grid: g, level }; }
                }
                if (step <= least) { break; }
            }
        }
        return { scale: FLYOUT_SCALE_LEAST, grid: grid(FLYOUT_SCALE_LEAST), level: 2 };
    }

    /** The gear's press (JD-15): press(t), then fire(t) at the timer is true only when the press has lasted GEAR_MS and
     *  was not let go; release() lets go. */
    function Gear(ms) { this.ms = ms || GEAR_MS; this.down = null; }
    Gear.prototype.press = function (t) { this.down = t; };
    Gear.prototype.release = function () { this.down = null; };
    Gear.prototype.fire = function (t) { const ok = this.down !== null && t - this.down >= this.ms; if (ok) { this.down = null; } return ok; };

    /** The PIN on the pad: `set` true when none is set on this device (typed twice). push(d) a digit, back() one less;
     *  a fourth digit gives { op: 'check', pin }, { op: 'set', pin }, { again: true } (type it again) or { mismatch: true }. */
    function PinEntry(set) { this.set = !!set; this.digits = ''; this.first = null; }
    PinEntry.prototype.push = function (d) {
        if (!/^\d$/.test(String(d)) || this.digits.length >= PIN_LENGTH) { return null; }
        this.digits += String(d);
        if (this.digits.length < PIN_LENGTH) { return null; }
        const pin = this.digits;
        this.digits = '';
        if (!this.set) { return { op: 'check', pin }; }
        if (this.first === null) { this.first = pin; return { again: true }; }
        const same = this.first === pin;
        this.first = null;
        return same ? { op: 'set', pin } : { mismatch: true };
    };
    PinEntry.prototype.back = function () { this.digits = this.digits.slice(0, -1); };
    PinEntry.prototype.stage = function () { return !this.set ? 'enter' : this.first === null ? 'set' : 'again'; };

    /** a block type's kind: 'statement' (it goes in a stack), 'value' (it goes in an input) or null */
    function kindOf(Blockly, type) {
        if (!Blockly || !Blockly.Blocks || !Blockly.Blocks[type]) { return null; }
        const w = new Blockly.Workspace();
        try {
            const b = w.newBlock(type);
            return b.outputConnection ? 'value' : b.previousConnection ? 'statement' : null;
        } catch (e) { return null; } finally { w.dispose(); }
    }

    /**
     * Every place a held block of `kind` can go in the program (JD-13, tap-to-place): for a statement block, after each
     * block of the start block's stack (its next connection) and in each statement input under it; for a value block,
     * each value input of those blocks. `start` the program's top block (jr_start, or a word-blocks file's
     * evn_program hat). [{ conn, block, input (name or null), where: 'next' | 'input' }], in the program's order.
     */
    function slotsOf(start, kind) {
        const out = [];
        const visit = (first) => {
            for (let b = first; b; b = b.getNextBlock()) {
                if (b.isShadow()) { continue; }
                for (const input of b.inputList) {
                    const c = input.connection;
                    if (!c) { continue; }
                    const t = c.targetBlock();
                    if (c.type === 3 /* NEXT_STATEMENT */) {
                        if (kind === 'statement') { out.push({ conn: c, block: b, input: input.name, where: 'input' }); }
                        if (t) { visit(t); }
                    } else if (c.type === 1 /* INPUT_VALUE */) {
                        if (kind === 'value' && (!t || t.isShadow())) { out.push({ conn: c, block: b, input: input.name, where: 'input' }); }
                        if (t && !t.isShadow()) { visit(t); }
                    }
                }
                if (kind === 'statement' && b.nextConnection) { out.push({ conn: b.nextConnection, block: b, input: null, where: 'next' }); }
            }
        };
        if (start) { visit(start); }
        return out;
    }

    /**
     * Put a held block at a slot (JD-13): `held` { type, item } (a toolbox block not made yet: `item` its toolbox JSON,
     * fields and shadows) or { block } (a loose block on the workspace). In one undo group: made (when held by type),
     * connected. Throws 'cannot' when the slot refuses it (the block made for it is taken out again).
     */
    function placeAt(Blockly, ws, held, slot) {
        const group = Blockly.Events.getGroup();
        Blockly.Events.setGroup(true);
        held.group = Blockly.Events.getGroup();
        let b = held.block || null, made = false;
        try {
            if (!b) {
                const item = held.item ? Object.assign({}, held.item) : { type: held.type };
                delete item.kind;
                b = Blockly.serialization.blocks.append(item, ws);
                made = true;
            }
            const mine = slot.conn.type === 1 ? b.outputConnection : b.previousConnection;
            const checker = slot.conn.getConnectionChecker ? slot.conn.getConnectionChecker() : null;
            if (!mine || (checker && !checker.canConnect(slot.conn, mine, false))) { throw new Error('cannot'); }
            slot.conn.connect(mine);
            if (!mine.isConnected()) { throw new Error('cannot'); }
            return b;
        } catch (e) {
            if (made && b) { b.dispose(false); }
            throw new Error('cannot');
        } finally {
            Blockly.Events.setGroup(group || false);
        }
    }

    /** The program's document: a Junior file (junior.js' shape, as the blocks editor's juniorDoc writes it, no speed in
     *  it) or, on a word-blocks file (G2.4), evn_blocks.js' documentOf. `last` the file's other members as loaded. */
    function docOf(B, ws, last, junior) {
        if (junior) {
            const J = B.junior;
            const doc = Object.assign({}, last || {}, { format: J.FILE_FORMAT, version: J.JUNIOR_VERSION, kind: J.KIND, workspace: B.Blockly.serialization.workspaces.save(ws) });
            delete doc.speed;
            return doc;
        }
        return B.evn.documentOf(ws, last || {}, 'evn-blocks', 3);
    }

    /**
     * A word-blocks file's text (G2.4's standard blocks): evn_blocks.js' workspaceToPython with the Junior generation's
     * FOREVER_YIELD_MS set (evn_blocks.js' one JUNIOR_FOREVER_YIELD_MS, as junior.js generate() sets it: jr-ide3, review
     * jr-ide2 r1 N3), so an empty *forever* waits 10 ms a pass as it does in a Junior document, never a bare `pass` that
     * spins until Stop (jr-ide2; junior-defects r1 S3). Put back after, so the standard editor's own generation (the main
     * editor, OQ 3620) is unchanged.
     */
    function standardPython(B, ws) {
        const g = B.generator, keep = g ? g.FOREVER_YIELD_MS : undefined;
        try {
            if (g) { g.FOREVER_YIELD_MS = B.evn.JUNIOR_FOREVER_YIELD_MS; }
            return B.evn.workspaceToPython(ws);
        } finally { if (g) { g.FOREVER_YIELD_MS = keep; } }
    }

    /**
     * The Run's text and table (JD-6): a Junior document through the one generator (toStandard with the resolved robot
     * and speed, then plainPython: the editor's Python pane's text), and trace.js' challengeTable on that same text (the
     * table only when the text is the document's own generation, J4c). A word-blocks file: evn_blocks.js'
     * workspaceToPython of `ws`, no table. Returns { source, jr, why } (why: no program, with the reason).
     */
    /** jr-code-fold (fold-b C; review jr8 r2 S-a, r3 S-r3b; JR8_STANDALONE.md §4.1): the blocks that hold Python the
     *  learner types (manifest.js TYPED_PYTHON, which a Junior toolbox never lists). The rule: no route runs learner-typed
     *  Python on the Junior page until the program's worker is on an origin of its own (on the standalone page it is the
     *  site's, with this browser's IndexedDB `evn-alpha-projects` and the `evn-profile` channel). So a program holding one
     *  (a word-blocks file, `python_pane`, or a file put in the projects folder by hand) is not run: Run says it cannot */
    const TYPED_PYTHON = ['evn_python', 'evn_python_value'];
    /** the first typed-Python block type a program holds (its workspace's blocks, and the document's), else null */
    function typedPython(doc, ws) {
        const inWs = ws && typeof ws.getAllBlocks === 'function' ? ws.getAllBlocks(false).find((b) => TYPED_PYTHON.indexOf(b.type) >= 0) : null;
        if (inWs) { return inWs.type; }
        const m = /"type"\s*:\s*"(evn_python(?:_value)?)"/.exec(doc ? JSON.stringify(doc) : '');
        return m ? m[1] : null;
    }

    function runOf(B, doc, ctx, ws) {
        const deps = { Blockly: B.Blockly, generator: B.generator, evn: B.evn };
        try {
            const typed = typedPython(doc, ws);
            if (typed) { return { source: null, jr: null, why: 'the program holds ' + typed + ', typed Python, which the Junior page never runs (JR8_STANDALONE.md §4.1)' }; }
            if (!ctx.junior) { return { source: standardPython(B, ws), jr: null, why: null }; }
            if (!ctx.robot) { return { source: null, jr: null, why: ctx.why || 'no robot' }; }
            const opts = { robot: ctx.robot, speed: ctx.speed || undefined };
            const source = B.junior.plainPython(deps, B.junior.toStandard(doc, opts));
            const t = B.trace ? B.trace.challengeTable(deps, doc, opts, source) : { table: null };
            return { source, jr: t.table || null, why: null };
        } catch (e) {
            return { source: null, jr: null, why: String((e && e.message) || e) };
        }
    }

    /**
     * OQ 2514 (1), CFD §12.9: a verification's binding check (the host's junior-bind {doc, speed, robot, source}): null when
     * `source` is byte for byte the document's plain generation for `robot` at `speed` (junior.js generationProblem, the
     * one generator runOf uses), else why not; undefined when this page cannot check it (no Blockly loaded here).
     */
    function bindOf(B, m) {
        if (!B || !B.junior || typeof B.junior.generationProblem !== 'function' || !m) { return undefined; }
        const deps = { Blockly: B.Blockly, generator: B.generator, evn: B.evn };
        try { return B.junior.generationProblem(deps, m.doc, { robot: m.robot, speed: m.speed || undefined }, m.source); } catch (e) { return 'the check did not run: ' + String((e && e.message) || e); }
    }

    /** a pair's picture as SVG markup (a marked placeholder: a shape on a colour, wordless) */
    function pairPicture(id) {
        const i = PAIR_PICTURES.indexOf(id);
        if (i < 0) { return ''; }
        // 24 different pictures: 12 colours, each with two glyphs (7 is prime to 12; the second dozen's glyph three on)
        const fill = PAIR_COLOURS[i % PAIR_COLOURS.length], d = GLYPHS[(i * 7 + Math.floor(i / PAIR_COLOURS.length) * 3) % GLYPHS.length];
        return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" data-placeholder="1" data-pair="' + id + '" aria-hidden="true">'
            + '<circle cx="12" cy="12" r="11.5" fill="' + fill + '"/><path d="' + d + '" fill="#ffffff" stroke="#111518" stroke-width="0.8" fill-rule="evenodd"/></svg>';
    }

    /** the page's pictures (wordless SVG, JD-2: colour never the only cue: Run a green triangle, Stop a red square) */
    const ICON = {
        run: '<path d="M7 4l13 8-13 8z" fill="#1e9e4a" stroke="#111518" stroke-width="1"/>',
        stop: '<rect x="5" y="5" width="14" height="14" rx="1.5" fill="#d7263d" stroke="#111518" stroke-width="1"/>',
        house: '<path d="M3 11.5L12 4l9 7.5V20h-6v-5.5H9V20H3z" fill="#f4f5f6" stroke="#111518" stroke-width="1.4" stroke-linejoin="round"/>',
        turn: '<rect x="9" y="8" width="6" height="8" rx="1" fill="#f4f5f6" stroke="#111518"/><path d="M12 3.5a8.5 8.5 0 1 1-8.2 6.3" fill="none" stroke="#111518" stroke-width="1.8"/><path d="M1.6 8.2l2.4 3.2 3-2.6" fill="none" stroke="#111518" stroke-width="1.8" stroke-linejoin="round"/>',
        undo: '<path d="M9 7H15a5 5 0 0 1 0 10H8" fill="none" stroke="#111518" stroke-width="2"/><path d="M10 3L5.5 7 10 11" fill="none" stroke="#111518" stroke-width="2" stroke-linejoin="round"/>',
        // TODO 2395 (JD-15 "tidy"): the program framed: a block between the view's four corners
        tidy: '<rect x="8" y="9.5" width="8" height="5" rx="1.2" fill="#3fa34d" stroke="#111518" stroke-width="1.2"/><path d="M3.5 8V3.5H8M16 3.5h4.5V8M20.5 16v4.5H16M8 20.5H3.5V16" fill="none" stroke="#111518" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
        bin: '<path d="M5 7h14l-1.3 13H6.3z" fill="#f4f5f6" stroke="#111518" stroke-width="1.4"/><path d="M3.5 7h17M9 7V4h6v3M10 10v7M14 10v7" fill="none" stroke="#111518" stroke-width="1.4"/>',
        gear: '<path d="M12 2.5l1.6 2.6 3-.7.6 3 2.7 1.4-1.3 2.8 1.3 2.8-2.7 1.4-.6 3-3-.7L12 21.5l-1.6-2.6-3 .7-.6-3-2.7-1.4L5.4 12 4.1 9.2l2.7-1.4.6-3 3 .7z" fill="#c9ccd1" stroke="#111518" stroke-width="1"/><circle cx="12" cy="12" r="3.2" fill="#f4f5f6" stroke="#111518"/>',
        python: '<rect x="4" y="3" width="16" height="18" rx="1.5" fill="#f4f5f6" stroke="#111518" stroke-width="1.3"/><path d="M7.5 9l3 2.5-3 2.5M12 15h4.5" fill="none" stroke="#111518" stroke-width="1.6"/>',
        // a program card (OQ 1531 (c)): a sheet of blocks; the pair's own empty program, a sheet with a plus
        sheet: '<path d="M5 3h10l4 4v14H5z" fill="#f4f5f6" stroke="#111518" stroke-width="1.3" stroke-linejoin="round"/><path d="M15 3v4h4" fill="none" stroke="#111518" stroke-width="1.1"/>',
        // OQ 4881 (a): the pair's program from last time (`carry`), a sheet with an arrow bringing it in
        carry: '<path d="M5 3h10l4 4v14H5z" fill="#e3f1ff" stroke="#111518" stroke-width="1.3" stroke-linejoin="round"/><path d="M15 3v4h4" fill="none" stroke="#111518" stroke-width="1.1"/><path d="M7.5 14h7M11.5 10.5l3.5 3.5-3.5 3.5" fill="none" stroke="#111518" stroke-width="2" stroke-linejoin="round"/>',
        own: '<path d="M5 3h10l4 4v14H5z" fill="#fff7d6" stroke="#111518" stroke-width="1.3" stroke-linejoin="round"/><path d="M15 3v4h4" fill="none" stroke="#111518" stroke-width="1.1"/><path d="M12 9.5v8M8 13.5h8" stroke="#111518" stroke-width="2.2"/>',
        bulb: '<path d="M12 3a6 6 0 0 0-3.6 10.8V17h7.2v-3.2A6 6 0 0 0 12 3z" fill="#f4f5f6" stroke="#111518" stroke-width="1.3"/><path d="M9.5 19.5h5M10.5 21.5h3" stroke="#111518" stroke-width="1.3"/>',
        prev: '<path d="M15 4l-8 8 8 8" fill="none" stroke="#111518" stroke-width="2.4" stroke-linejoin="round"/>',
        next: '<path d="M9 4l8 8-8 8" fill="none" stroke="#111518" stroke-width="2.4" stroke-linejoin="round"/>',
        plus: '<circle cx="12" cy="12" r="10" fill="#fff7d6" stroke="#111518" stroke-width="1.4"/><path d="M12 6.5v11M6.5 12h11" stroke="#111518" stroke-width="2.4"/>',
        no: '<circle cx="12" cy="12" r="9.5" fill="#fde2e2" stroke="#111518" stroke-width="1.3"/><path d="M8 8l8 8M16 8l-8 8" stroke="#d7263d" stroke-width="2.4"/>',
        tick: '<path d="M4.5 12.5l5 5 10-11" fill="none" stroke="#1e9e4a" stroke-width="2.8" stroke-linejoin="round"/>',
        close: '<path d="M6 6l12 12M18 6L6 18" stroke="#111518" stroke-width="2.4"/>',
        robot: '<rect x="4" y="6" width="16" height="11" rx="2" fill="#f4f5f6" stroke="#111518" stroke-width="1.3"/><circle cx="9" cy="11.5" r="1.6" fill="#111518"/><circle cx="15" cy="11.5" r="1.6" fill="#111518"/><path d="M12 6V3.5" stroke="#111518" stroke-width="1.3"/><circle cx="12" cy="3" r="1.1" fill="#111518"/><circle cx="7.5" cy="19" r="2" fill="#c9ccd1" stroke="#111518"/><circle cx="16.5" cy="19" r="2" fill="#c9ccd1" stroke="#111518"/>',
        del: '<path d="M8 6h12v12H8l-5-6z" fill="#f4f5f6" stroke="#111518" stroke-width="1.3"/><path d="M11 9.5l5 5M16 9.5l-5 5" stroke="#111518" stroke-width="1.6"/>',
        // JR3: Run challenge (a flag over five dots: five runs), the count's minus, Try (a replay arrow), Save (a tray), practice
        look: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" fill="#fff" stroke="#111518" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.2" fill="#1f6fd1" stroke="#111518" stroke-width="1.2"/>',
        flag: '<path d="M6 3v13" stroke="#111518" stroke-width="1.8"/><path d="M6.5 3.5h11l-2.5 3.5 2.5 3.5h-11z" fill="#1e9e4a" stroke="#111518" stroke-width="1.2" stroke-linejoin="round"/><circle cx="4" cy="20" r="1.5" fill="#111518"/><circle cx="8" cy="20" r="1.5" fill="#111518"/><circle cx="12" cy="20" r="1.5" fill="#111518"/><circle cx="16" cy="20" r="1.5" fill="#111518"/><circle cx="20" cy="20" r="1.5" fill="#111518"/>',
        minus: '<circle cx="12" cy="12" r="10" fill="#f4f5f6" stroke="#111518" stroke-width="1.4"/><path d="M6.5 12h11" stroke="#111518" stroke-width="2.4"/>',
        try: '<path d="M18.5 12a6.5 6.5 0 1 1-2.2-4.9" fill="none" stroke="#111518" stroke-width="2"/><path d="M17.5 3.5v4.2h-4.2" fill="none" stroke="#111518" stroke-width="2" stroke-linejoin="round"/><path d="M10.5 9.5l4 2.5-4 2.5z" fill="#1e9e4a" stroke="#111518" stroke-width="0.8"/>',
        tray: '<path d="M3 13h5l1.5 3h5l1.5-3h5v7H3z" fill="#f4f5f6" stroke="#111518" stroke-width="1.3" stroke-linejoin="round"/><path d="M12 3v9M8.5 8.5L12 12l3.5-3.5" fill="none" stroke="#1f6fd1" stroke-width="2" stroke-linejoin="round"/>',
        // practice: a target with a dashed ring (no letter: JD-15, review jr3_r1 nit)
        practice: '<circle cx="12" cy="12" r="9.5" fill="#fff7d6" stroke="#111518" stroke-width="1.3" stroke-dasharray="2.6 2"/><circle cx="12" cy="12" r="5" fill="none" stroke="#111518" stroke-width="1.5"/><circle cx="12" cy="12" r="1.6" fill="#111518"/>',
        // a face's own picture beside its caption (a sad run is not an error: review jr3_r1 nit)
        happy: '<circle cx="12" cy="12" r="10.5" fill="#ffd23f" stroke="#111518" stroke-width="1.3"/><circle cx="8.7" cy="10.5" r="1.3" fill="#111518"/><circle cx="15.3" cy="10.5" r="1.3" fill="#111518"/><path d="M7 14.5q5 5 10 0" fill="none" stroke="#111518" stroke-width="1.8" stroke-linecap="round"/>',
        sad: '<circle cx="12" cy="12" r="10.5" fill="#9db4c9" stroke="#111518" stroke-width="1.3"/><path d="M6.5 8.2l3.2 1.2M17.5 8.2l-3.2 1.2" stroke="#111518" stroke-width="1.4" stroke-linecap="round"/><circle cx="8.7" cy="10.5" r="1.3" fill="#111518"/><circle cx="15.3" cy="10.5" r="1.3" fill="#111518"/><path d="M7.5 17.5q4.5-4.5 9 0" fill="none" stroke="#111518" stroke-width="1.8" stroke-linecap="round"/>',
    };
    // jr-code7: the nudge pad's four (`show: nudge-pad`: a little forward / back, a little left / right) and the round's clock
    Object.assign(ICON, {
        nudgeF: '<path d="M12 3.5l6 7h-4v9h-4v-9H6z" fill="#f4f5f6" stroke="#111518" stroke-width="1.4" stroke-linejoin="round"/>',
        nudgeB: '<path d="M12 20.5l6-7h-4v-9h-4v9H6z" fill="#f4f5f6" stroke="#111518" stroke-width="1.4" stroke-linejoin="round"/>',
        nudgeL: '<path d="M18.5 19V12a5 5 0 0 0-5-5H8" fill="none" stroke="#111518" stroke-width="2.2"/><path d="M10 3L5 7l5 4" fill="none" stroke="#111518" stroke-width="2.2" stroke-linejoin="round"/>',
        nudgeR: '<path d="M5.5 19V12a5 5 0 0 1 5-5H16" fill="none" stroke="#d7263d" stroke-width="2.2"/><path d="M14 3l5 4-5 4" fill="none" stroke="#d7263d" stroke-width="2.2" stroke-linejoin="round"/>',
        check: '<circle cx="10" cy="10" r="6.5" fill="#fff" stroke="#111518" stroke-width="1.8"/><path d="M14.8 14.8l5.4 5.4" stroke="#111518" stroke-width="2.6" stroke-linecap="round"/><path d="M7 10.2l2.2 2.2 4-4.4" fill="none" stroke="#1e9e4a" stroke-width="1.8" stroke-linejoin="round"/>',
        clock: '<circle cx="12" cy="12" r="9.5" fill="#f4f5f6" stroke="#111518" stroke-width="1.4"/><path d="M12 6.5V12l3.8 2.4" fill="none" stroke="#111518" stroke-width="2" stroke-linecap="round"/>',
    });
    const svg = (name) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICON[name] + '</svg>';

    /* ---- the page ------------------------------------------------------------------------------------------------- */

    const S = {
        win: null, doc: null, cfg: null, nonce: null, api: null,
        open: null, plan: null, mounted: false, loading: null, ws: null, B: null,
        program: null, last: null, junior: true, pendingProgram: null,
        running: false, robotOpen: false, turned: false, held: null, markers: [], saveTimer: null, saveSeq: 0, lastSource: null,
        gear: new Gear(GEAR_MS), gearTimer: null, pin: null, teacher: false, tools: false, cardIx: 0,
        loaded: new Set(), hooks: {}, cue: null, keep: null, freshAsk: null, teacherError: '', lastWhy: '',
        /** jr-rounds: the round sim.js' round loop shows (round(view)), null with none; the teacher's End asked */
        round: null, roundsEndAsk: false,
        /** jr-code7 (JR6's face): a Check sent and not yet answered; the face shown (check.js face()), null with none */
        checking: false, checkFace: null,
        /** review r1 B1: each press's id (sent as `ask`, echoed with its answer; only grows) and what it sent: an answer draws a
         *  face only for the last press, on the program shown then, which still makes the very code and trace judged */
        checkAsk: 0, checkSent: null,
        /** jr-ide3 (review jr-ide2 r2 Nit A): each card's pick's id (sent as `ask`, echoed by the host's refusal of it) and
         *  the id of the pick owed; ids only grow, so a refusal of an older pick never ends a later one of the same card */
        pickAsk: 0, pickOwedAsk: 0,
    };

    function T(key, values) {
        const st = S.win && S.win.evnJuniorStrings;
        return st ? st.text(key, values) : key;
    }
    function el(tag, attrs, ...kids) {
        const e = S.doc.createElement(tag);
        for (const [k, v] of Object.entries(attrs || {})) {
            if (v === undefined || v === null || v === false) { continue; }
            if (k.startsWith('on') && typeof v === 'function') { e.addEventListener(k.slice(2), v); } else if (k === 'html') { e.innerHTML = v; } else { e.setAttribute(k, v === true ? '' : String(v)); }
        }
        for (const k of kids) { if (k !== null && k !== undefined) { e.append(k); } }
        return e;
    }
    const $ = (sel) => S.doc.querySelector(sel);
    /** a button with a picture and a spoken name (JD-15: nothing to read to act) */
    function picBtn(id, icon, key, onclick, extra) {
        return el('button', Object.assign({ type: 'button', id, class: 'jr-btn', 'aria-label': T(key), title: T(key), html: svg(icon), onclick }, extra || {}));
    }
    function emit(name, arg) { for (const f of S.hooks[name] || []) { try { f(arg); } catch (e) { /* a hook's fault is its own */ } } }
    function cue(name, arg) { if (S.cue) { try { S.cue(name, arg); } catch (e) { /* JR5's */ } } }

    /** load the page's scripts once (cfg.junior.scripts), in order, with the panel's nonce */
    function loadScripts() {
        if (S.loading) { return S.loading; }
        const list = (S.cfg && S.cfg.junior && S.cfg.junior.scripts) || [];
        S.loading = list.reduce((p, src) => p.then(() => (S.loaded.has(src) ? undefined : new Promise((res, rej) => {
            const s = S.doc.createElement('script');
            if (S.nonce) { s.nonce = S.nonce; s.setAttribute('nonce', S.nonce); }
            s.src = src;
            s.onload = () => { S.loaded.add(src); res(); };
            s.onerror = () => { s.remove(); rej(new Error(src)); };
            S.doc.body.append(s);
        }))), Promise.resolve());
        return S.loading;
    }

    /** the panel's message for the layout (sim.js hands every junior-* but junior-sides here) */
    function message(m, api) {
        S.api = api;
        switch (m.type) {
            case 'junior-open': void openLayout(m); return;
            case 'junior-program': if (!S.mounted) { S.pendingProgram = m; } else { loadProgram(m); } return;
            case 'junior-close': closeLayout(); return;
            case 'junior-done': runEnded(m); return;
            case 'junior-teacher': teacherAnswer(m); return;
            case 'junior-pairs': if (S.open) { S.open.pairs = m.pairs || []; drawPairs(); drawTeacherPairs(); emit('pairs', S.open.pairs); } return;
            case 'junior-fresh-done': freshDone(m); return;
            case 'junior-saved': return;
            case 'junior-settings': emit('settings', m); return;
            // jr-code7 (JR6's face): the lesson check's answer
            case 'junior-check-verdict': case 'junior-check-cannot': checkAnswer(m); return;
            // OQ 2514 (1): a verification's binding check, answered from this page's Blockly (checked false: none here)
            case 'junior-bind': { const why = bindOf(S.B, m); api.post({ type: 'junior-bound', id: m.id, checked: why !== undefined, why: why === undefined ? null : why }); return; }
            // JR3: the challenge host's notes, start, progress, faces, hand-in and class key; the level chooser's answer
            default: if (typeof m.type === 'string' && (m.type.startsWith('junior-ch-') || m.type === 'junior-level-set')) { chMessage(m); } else { emit('message', m); } return;
        }
    }

    async function openLayout(m) {
        if (S.mounted) { closeLayout(true); }
        S.open = m;
        S.plan = plan(m);
        S.junior = !S.plan.pane;
        S.checking = false; S.checkFace = null; S.checkFor = null; S.checkSent = null;
        S.running = false; S.turned = false; S.held = null; S.teacher = false; S.tools = false; S.cardIx = 0; S.lastSource = null; S.picking = null; S.pickOwed = null;
        S.doc.body.classList.add('junior', 'jr-loading');
        S.loadError = null;
        // a failed load is not kept: the next open tries again (review jr2a_r1 S8)
        try { await loadScripts(); } catch (e) { S.loadError = String(e && e.message || e); S.loading = null; }
        if (S.open !== m) { return; }
        S.doc.body.classList.remove('jr-loading');
        mount();
        emit('open', m);
        const p = S.pendingProgram;
        S.pendingProgram = null;
        if (p) { loadProgram(p); } else if (m.pairs && m.pairs.length) { showPairs(true); }
    }

    /** the layout's DOM (§5), the panel's stage moved in, `show`'s classes, the panel's view as the lesson wants it */
    function mount() {
        const P = S.plan, api = S.api;
        const body = S.doc.body;
        S.B = blocks();
        for (const c of P.classes) { body.classList.add(c); }
        const stage = $('#app .stage') || $('.stage');
        S.keep = {
            stage, stageParent: stage && stage.parentNode, stageNext: stage && stage.nextSibling,
            speed: $('#speed'), speedParent: $('#speed') && $('#speed').parentNode, speedNext: $('#speed') && $('#speed').nextSibling,
            in3d: api && api.in3d ? api.in3d() : false, follow: api && api.following ? api.following() : false,
            grid: api && api.gridMm ? api.gridMm() : 0, pen: api && api.penDown ? api.penDown() : true,
        };
        const top = el('div', { class: 'jr-top', role: 'toolbar', 'aria-label': T('page.bar') },
            el('button', { type: 'button', id: 'jrGear', class: 'jr-btn jr-gear', 'aria-label': T('control.gear'), title: T('control.gear'), html: svg('gear'), 'data-noscan': '1',
                onpointerdown: gearDown, onpointerup: gearUp, onpointerleave: gearUp, onpointercancel: gearUp, oncontextmenu: (e) => e.preventDefault() }),
            el('div', { class: 'jr-slot jr-only-timer', id: 'jrTimer', 'data-slot': 'timer' }),
            el('div', { class: 'jr-slot jr-led', id: 'jrLed', 'data-slot': 'led', role: 'img', 'aria-label': T('page.led.off'), html: svg('bulb') }),
            el('div', { class: 'jr-slot jr-only-speed', id: 'jrSpeed', 'data-slot': 'speed' }),
            P.programs.length ? el('div', { class: 'jr-programs', id: 'jrPrograms', role: 'group', 'aria-label': T('page.programs') }) : null,
            el('span', { class: 'jr-spacer' }),
            el('div', { class: 'jr-slot jr-only-step', id: 'jrStep', 'data-slot': 'step' }),
            P.check ? picBtn('jrCheck', 'check', 'control.check', checkRun) : null,
            P.check ? el('span', { class: 'jr-check-face', id: 'jrCheckFace', role: 'img', 'aria-label': T('check.face.none') }) : null,
            picBtn('jrRobotBtn', 'robot', 'control.robot', () => setRobot(!S.robotOpen), { class: 'jr-btn jr-robot-btn', 'aria-expanded': 'false', 'aria-controls': 'jrRobot' }),
            P.pane ? picBtn('jrPyBtn', 'python', 'control.show-python', togglePane, { 'aria-pressed': 'false', 'aria-controls': 'jrPy' }) : null,
            picBtn('jrRun', 'run', 'control.run', run, { class: 'jr-btn jr-big jr-run' }),
            picBtn('jrStop', 'stop', 'control.stop', stop, { class: 'jr-btn jr-big jr-stop', disabled: true }));
        const work = el('div', { class: 'jr-work' },
            el('div', { id: 'jrBlockly', class: 'jr-blockly', role: 'region', 'aria-label': T('page.program') }),
            el('div', { id: 'jrSlots', class: 'jr-slots' }),
            el('div', { class: 'jr-work-tools' }, picBtn('jrTidy', 'tidy', 'control.tidy', tidy), picBtn('jrUndo', 'undo', 'control.undo', undo), picBtn('jrBin', 'bin', 'control.bin', bin)));
        const robot = el('div', { class: 'jr-robot', id: 'jrRobot' },
            el('div', { class: 'jr-stage', id: 'jrStage' }),
            el('div', { class: 'jr-robot-tools' },
                picBtn('jrHome', 'house', 'control.back-to-start', backToStart),
                picBtn('jrTurn', 'turn', 'control.turn-round', turnRound),
                el('div', { class: 'jr-slot jr-only-nudge-pad', id: 'jrNudge', 'data-slot': 'nudge-pad', role: 'group', 'aria-label': T('page.nudge-pad') },
                    picBtn('jrNudgeF', 'nudgeF', 'control.nudge-forward', () => nudgeRobot(NUDGE_MM, 0)),
                    picBtn('jrNudgeB', 'nudgeB', 'control.nudge-back', () => nudgeRobot(-NUDGE_MM, 0)),
                    picBtn('jrNudgeL', 'nudgeL', 'control.nudge-left', () => nudgeRobot(0, NUDGE_DEG)),
                    picBtn('jrNudgeR', 'nudgeR', 'control.nudge-right', () => nudgeRobot(0, -NUDGE_DEG))),
                // jrjunior-1211c (TR-J, CHK-J; media/junior/measure.js): the ruler, the markers, the token, the flags, the facing
                // guess and the written reading, with their face
                el('div', { class: 'jr-slot jr-measure-slot', id: 'jrMeasure', 'data-slot': 'measure' }),
                el('div', { class: 'jr-slot', id: 'jrRecord', 'data-slot': 'record' })),
            el('div', { class: 'jr-slot', id: 'jrChallenge', 'data-slot': 'challenge' }),
            el('div', { class: 'jr-slot', id: 'jrFaces', 'data-slot': 'faces' }),
            P.pane ? el('pre', { id: 'jrPy', class: 'jr-py', role: 'region', 'aria-label': T('control.show-python'), tabindex: '0', hidden: true }) : null);
        const bottom = el('div', { class: 'jr-bottom' },
            el('div', { class: 'jr-slot', id: 'jrSpeaker', 'data-slot': 'speaker' }),
            el('div', { class: 'jr-cards', id: 'jrCards', role: 'region', 'aria-label': T('page.cards') }),
            el('div', { class: 'jr-slot', id: 'jrCaption', 'data-slot': 'caption' }));
        // jr-ide3 (review jr-ide2 r1 N2, review jr-ide3 r2 S1): the note's words are said through #jrNoteLive, a live region
        // of its own, visually hidden and never hidden from the accessibility tree (a region inside the note's box was
        // hidden between notes, so a first note's change could go unread); the box (#jrNote: picture, caption, voice.js'
        // speaker) is not live, so the speaker's label is never read as part of the note. A note that holds the focus (the
        // speaker reached by Tab or the switch scan) stays up until the focus leaves
        const noteBox = el('div', { id: 'jrNote', class: 'jr-note', hidden: true, onfocusout: (e) => { if (!noteBox.contains(e.relatedTarget)) { noteLater(); } } });
        const noteLive = el('div', { id: 'jrNoteLive', class: 'jr-sr', role: 'status', 'aria-live': 'polite' });
        const root = el('div', { id: 'jr', class: 'jr' }, top, el('div', { class: 'jr-mid' }, work, robot), bottom, noteBox, noteLive,
            el('div', { id: 'jrPairs', class: 'jr-over', hidden: true, role: 'dialog', 'aria-modal': 'true', 'aria-label': T('page.pick-pair') }),
            el('div', { id: 'jrPin', class: 'jr-over', hidden: true, role: 'dialog', 'aria-modal': 'true', 'aria-label': T('teacher.pin.enter') }),
            teacherPane());
        body.append(root);
        S.mounted = true;
        // jr-ide4 (review jr-ide3 r3 S2): the live region is in the tree from here; it takes words LIVE_SETTLE_MS later
        clearTimeout(S.liveTimer);
        S.livePending = null;
        S.liveTimer = setTimeout(() => { S.liveTimer = null; const t = S.livePending; S.livePending = null; if (t) { liveSay(t); } }, LIVE_SETTLE_MS);
        if (stage) { $('#jrStage').append(stage); }
        if (P.show.speed && S.keep.speed) { $('#jrSpeed').append(S.keep.speed); }
        drawCards();
        drawPrograms();
        if (api) {
            if (api.set3d) { api.set3d(!!P.show.wheels); }
            if (api.follow) { api.follow(P.follow !== false); }
            // jr-ide5: `true`, the lines on the floor's squares (the start in the middle of one: sim.js gridOffset)
            if (api.grid) { api.grid(P.show.grid ? (S.B && S.B.junior ? S.B.junior.SQUARE_MM : 300) : 0, true); }
            if (api.pen) { api.pen(!!P.show.path); }
        }
        S.doc.addEventListener('keydown', onKey, true);
        // TODO 2397 (jr2a): the panel closed from its tab (the webview's document goes: pagehide) or hidden (another tab in
        // front: visibilitychange) - the edits of the last SAVE_MS go to the file now, never lost with the timer
        if (S.win) { S.win.addEventListener('pagehide', saveNow); }
        S.doc.addEventListener('visibilitychange', saveNow);
        inject();
        if (S.open.why) { S.teacherError = S.open.why; }
        // the blocks did not load: the child is told, the teacher sees why (S8)
        if (!S.B && S.loadError) { S.teacherError = S.loadError; note('no', 'page.note.not-loaded'); }
        updateButtons();
    }

    function closeLayout(quiet) {
        if (!S.mounted) { S.open = null; S.doc && S.doc.body.classList.remove('junior', 'jr-loading'); return; }
        const k = S.keep || {}, api = S.api;
        if (S.saveTimer) { clearTimeout(S.saveTimer); S.saveTimer = null; flushSave(); }
        letGo();
        if (S.ws) { try { S.ws.dispose(); } catch (e) { /* gone */ } S.ws = null; }
        if (k.stage && k.stageParent) { k.stageParent.insertBefore(k.stage, k.stageNext && k.stageNext.parentNode === k.stageParent ? k.stageNext : null); }
        if (k.speed && k.speedParent) { k.speedParent.insertBefore(k.speed, k.speedNext && k.speedNext.parentNode === k.speedParent ? k.speedNext : null); }
        const root = $('#jr');
        if (root) { root.remove(); }
        // jr-ide4: words held for a removed region are not carried to the next layout's
        clearTimeout(S.liveTimer); S.liveTimer = null; S.livePending = null;
        const body = S.doc.body;
        for (const c of Array.from(body.classList)) { if (c === 'junior' || c.startsWith('jr-')) { body.classList.remove(c); } }
        S.doc.removeEventListener('keydown', onKey, true);
        if (S.win) { S.win.removeEventListener('pagehide', saveNow); }
        S.doc.removeEventListener('visibilitychange', saveNow);
        if (api) {
            if (api.set3d) { api.set3d(!!k.in3d); }
            if (api.follow) { api.follow(!!k.follow); }
            if (api.grid) { api.grid(k.grid || 0); }
            if (api.pen) { api.pen(k.pen !== false); }
        }
        S.mounted = false;
        const was = S.open;
        S.open = null; S.program = null; S.keep = null;
        if (!quiet) { emit('close', was); }
    }

    /* ---- the workspace ---- */

    /** Blockly's own pieces, when loaded */
    function blocks() {
        const w = S.win;
        if (!w.Blockly || !w.evnBlocks || !w.evnJunior || !w.evnJuniorBlocks || !w.python) { return null; }
        return { Blockly: w.Blockly, generator: w.python.pythonGenerator, evn: w.evnBlocks, junior: w.evnJunior, jrb: w.evnJuniorBlocks, trace: w.evnJuniorTrace || null, check: w.evnJuniorCheck || null };
    }

    let flyoutRegistered = false;
    /** JD-3's flyout: a VerticalFlyout whose blocks lie in up to three columns, as many as the flyout's height needs */
    function registerFlyout(Blockly) {
        if (flyoutRegistered) { return; }
        flyoutRegistered = true;
        class JuniorGridFlyout extends Blockly.VerticalFlyout {
            /** A flat toolbox's flyout (G1's) is drawn at the workspace's scale; a category's at catPlan()'s, so it fits the
             *  room right of the categories (jrflyout2) */
            layout_(contents) {
                this.workspace_.scale = this.targetWorkspace.scale;
                const items = contents.filter((c) => c.getType() !== 'sep');
                const zoom = this.workspace_.scale || 1;
                const svgEl = this.targetWorkspace.getParentSvg && this.targetWorkspace.getParentSvg();
                const boxPx = (svgEl && svgEl.getBoundingClientRect ? svgEl.getBoundingClientRect().height : 0) || 600;
                const sizes = items.map((c) => { const r = c.getElement().getBoundingRectangle(); return { w: r.getWidth(), h: r.getHeight() }; });
                const tb = this.targetWorkspace.getToolbox && this.targetWorkspace.getToolbox();
                let g, scale = zoom;
                if (tb) {
                    const p = catPlan(sizes, { zoom, boxPx, room: S.win.innerWidth - this.jrLeft() - tb.getWidth(), margin: this.MARGIN, width: (gr, s) => this.jrWidth(gr, s) });
                    g = p.grid; scale = p.scale; this.jrLevel = p.level;
                } else {
                    g = gridPlan(sizes, boxPx / scale - 2 * this.MARGIN, FLYOUT_GAP, MAX_COLS);
                }
                this.workspace_.scale = scale;
                this.jrScale = scale;
                const x0 = this.RTL ? this.MARGIN : this.MARGIN + this.tabWidth_;
                items.forEach((c, i) => { c.getElement().moveBy(x0 + g.pos[i].x, this.MARGIN + g.pos[i].y); });
                this.jrGrid = g;
                this.jrBoxPx = boxPx;
                this.jrWinW = S.win.innerWidth;
            }
            /** the scale layout_ chose (Blockly's reflow and zoom read the flyout's scale here) */
            getFlyoutScale() { return this.jrScale || this.targetWorkspace.scale; }
            /** the flyout's CSS px width for a grid at a scale (reflowInternal_'s, so catPlan's room test is the width drawn) */
            jrWidth(g, s) {
                const units = g.colW.reduce((a, b) => a + b, 0) + FLYOUT_GAP * Math.max(0, g.cols - 1) + this.MARGIN * 1.5 + this.tabWidth_;
                return units * s + Blockly.Scrollbar.scrollbarThickness;
            }
            /** the injection box's left edge in the window, CSS px */
            jrLeft() {
                const inj = this.targetWorkspace.getInjectionDiv && this.targetWorkspace.getInjectionDiv();
                return inj ? inj.getBoundingClientRect().left : 0;
            }
            /** A category's flyout opens on the robot's side, its right edge at the window's, never over the program
             *  (jrg24tb, JD-3; the owner 2026-11-22: "Narrower word toolbox"): G2.4's word blocks are 917-1527 px in one
             *  flat flyout, so one category at a time lies over the robot's column (page.css lets it out of the work
             *  column), the program keeping the width between the categories and it. Never left of the categories; its
             *  scale (catPlan) keeps it inside the window and, in the four windows, PROGRAM_MIN right of them */
            getX() {
                const tb = this.targetWorkspace && this.targetWorkspace.getToolbox && this.targetWorkspace.getToolbox();
                if (!tb || !this.isVisible()) { return super.getX(); }
                return Math.max(tb.getWidth(), S.win.innerWidth - this.jrLeft() - this.getWidth());
            }
            reflowInternal_() {
                this.workspace_.scale = this.getFlyoutScale();
                const g = this.jrGrid;
                if (!g) { super.reflowInternal_(); return; }
                const w = this.jrWidth(g, this.workspace_.scale);
                if (this.getWidth() !== w) {
                    if (!this.targetWorkspace.scrollbar && !this.autoClose && this.targetWorkspace.getFlyout() === this && this.toolboxPosition_ === Blockly.utils.toolbox.Position.LEFT) {
                        this.targetWorkspace.translate(this.targetWorkspace.scrollX + w, this.targetWorkspace.scrollY);
                    }
                    this.width_ = w;
                    this.position();
                    this.targetWorkspace.resizeContents();
                    this.targetWorkspace.recordDragTargets();
                }
                fit();
            }
        }
        Blockly.registry.register(Blockly.registry.Type.FLYOUTS_VERTICAL_TOOLBOX, 'jrGridFlyout', JuniorGridFlyout, true);
    }

    function toolbox() {
        const B = S.B, P = S.plan;
        // a word-blocks file (G2.4) takes the editor's own categories (jrg24tb, the owner 2026-11-22: "Narrower word toolbox")
        return B.jrb.toolboxFor({ grade: P.grade || B.junior.gradeOf(S.open.lesson), list: P.list, junior: S.junior, editor: S.junior ? undefined : B.evn.TOOLBOX });
    }

    function inject() {
        const B = S.B;
        if (!B) { return; }
        const { Blockly } = B;
        B.jrb.register();
        registerFlyout(Blockly);
        emit('inject', B);
        const theme = Blockly.Theme.defineTheme('evn_junior_page', {
            name: 'evn_junior_page', base: Blockly.Themes.Classic, blockStyles: B.evn.BLOCK_STYLES, categoryStyles: B.evn.CATEGORY_STYLES,
            fontStyle: { family: "'Jost', 'Segoe UI', system-ui, sans-serif", weight: '500', size: 13 }, startHats: false,
        });
        S.ws = Blockly.inject($('#jrBlockly'), {
            toolbox: toolbox(), media: (S.cfg && S.cfg.junior && S.cfg.junior.media) || undefined, renderer: 'zelos', theme,
            zoom: { controls: false, wheel: false, pinch: false, startScale: ZOOM, minScale: ZOOM, maxScale: ZOOM },
            move: { scrollbars: true, drag: true, wheel: false }, trashcan: false, sounds: false,
            plugins: { connectionChecker: B.evn.CONNECTION_CHECKER, flyoutsVerticalToolbox: 'jrGridFlyout' },
            maxInstances: { [B.jrb.JR_START]: 1, [B.evn.SETUP_HAT]: 1, [B.evn.PROGRAM_HAT]: 1 },
            oneBasedIndex: B.evn.ZERO_BASED.oneBasedIndex,
        });
        const ws = S.ws;
        // a category toolbox: its flyout opens over the robot's side, above the drawer (page.css body.jr-cats)
        S.doc.body.classList.toggle('jr-cats', !!ws.getToolbox());
        // no context menu on the Junior page (review jr2a_r1 S3, JD-15): its items are words, Add Comment needs typing,
        // and Disable / Collapse change the program. This page holds the one workspace, so the registry is emptied
        if (Blockly.ContextMenuRegistry && Blockly.ContextMenuRegistry.registry) { Blockly.ContextMenuRegistry.registry.reset(); }
        ws.configureContextMenu = (opts) => { opts.length = 0; };
        $('#jrBlockly').addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); }, true);
        ws.addChangeListener((e) => {
            if (S.loadingProgram) { return; }
            // JR5 (review jr5page_r1 S1): a block dropped into the program by a drag, or dragged out of it, is cued as
            // tap-to-place and the bin cue theirs (JD-9); the bin's own deletes are its group's
            if (S.ws === ws && e.type === Blockly.Events.BLOCK_MOVE && e.newParentId && Array.isArray(e.reason) && e.reason.indexOf('drag') >= 0 && e.reason.indexOf('connect') >= 0) { cue('block-placed', ws.getBlockById(e.blockId)); }
            if (S.ws === ws && e.type === Blockly.Events.BLOCK_DELETE && !(e.group && (e.group === S.binGroup || e.group === S.refusedGroup))) { cue('block-removed'); }
            // a tap on the workspace lets a held block go (JD-13)
            if (e.type === Blockly.Events.CLICK && e.targetType === 'workspace' && S.held) { letGo(); return; }
            if (e.type === Blockly.Events.BLOCK_CREATE && !S.placing && !ws.isDragging()) {
                // a toolbox click in category mode makes a loose block (Blockly's own autoClose flyout): it is held
                const b = ws.getBlockById(e.blockId);
                if (b && !b.getParent() && b.type !== B.jrb.JR_START && b.type !== B.evn.PROGRAM_HAT && b.type !== B.evn.SETUP_HAT) { intoView(b); hold({ block: b }); emit('tap', b); }
            }
            // jr-followups r1 S1 (JD-8): a tap on a marked *end* (the block, or its warning icon) puts where it can go up as
            // a note, its picture and caption, said as the page's notes are (voice.js); the warning bubble alone was neither
            if (S.ws === ws && S.junior && endWarned(e)) { note('no', 'warn.end-place'); }
            if (e.isUiEvent) { if (S.held) { layMarkers(); } return; }
            if (!ws.isDragging()) {
                const group = Blockly.Events.getGroup();
                Blockly.Events.setGroup(e.group);
                try { (S.junior ? B.jrb.applySections : B.evn.applySections)(ws); } finally { Blockly.Events.setGroup(group); }
            }
            if (e.type === Blockly.Events.FINISHED_LOADING) { return; }
            changed();
        });
        const fl = ws.getFlyout && ws.getFlyout();
        if (fl) { watchFlyout(fl); }
        ws.addChangeListener((e) => { if (e.type === Blockly.Events.TOOLBOX_ITEM_SELECT) { const f = ws.getToolbox() && ws.getToolbox().getFlyout(); if (f) { watchFlyout(f); } } });
        // a new height lays the flyout's grid again (its rows are the height's); a new width only places it (fit())
        const ro = S.win.ResizeObserver ? new S.win.ResizeObserver(() => {
            Blockly.svgResize(ws);
            const f = ws.getFlyout && ws.getFlyout(), h = $('#jrBlockly').getBoundingClientRect().height;
            if (f && f.jrBoxPx && Math.abs(f.jrBoxPx - h) > 0.5 && !ws.getToolbox()) { ws.updateToolbox(toolbox()); }
            // an open category's flyout is planned for its window (catPlan): a new width or height plans it again (jrflyout2)
            if (f && ws.getToolbox() && f.isVisible() && (f.jrWinW !== S.win.innerWidth || Math.abs(f.jrBoxPx - h) > 0.5)) { replan(ws, f); }
            fit();
            if (S.held) { layMarkers(); }
        }) : null;
        if (ro) { ro.observe($('#jrBlockly')); }
        fit();
    }

    /** An open category's flyout planned again for a new window (refreshSelection rebuilds its blocks). A keyboard focus on
     *  one of its blocks stays on that block's place in the new flyout (fold-b C, jrflyout2 r1 note: it fell to the
     *  flyout's workspace, so the child's next arrow key started from nothing) */
    function replan(ws, f) {
        const FM = S.B.Blockly.getFocusManager && S.B.Blockly.getFocusManager();
        const had = FM && FM.getFocusedNode && FM.getFocusedNode();
        const was = had ? f.getWorkspace().getTopBlocks(false).indexOf(had) : -1;
        const type = was >= 0 ? had.type : null;
        ws.getToolbox().refreshSelection();
        if (was < 0) { return; }
        const nf = ws.getFlyout && ws.getFlyout();
        const now = nf && nf.isVisible() ? nf.getWorkspace().getTopBlocks(false)[was] : null;
        if (now && now.type === type) { FM.focusNode(now); }
    }

    /** a block a category's flyout made where it lay (over the robot's side, outside the program's view) moves into the
     *  program's view, at its foot by the categories (the program grows from the top), so the child sees what they hold */
    function intoView(b) {
        const ws = S.ws, v = ws.getMetricsManager().getViewMetrics(true), xy = b.getRelativeToSurfaceXY(), hw = b.getHeightWidth();
        const pad = 16 / ws.scale;
        if (xy.x >= v.left && xy.x + hw.width <= v.left + v.width && xy.y >= v.top && xy.y + hw.height <= v.top + v.height) { return; }
        b.moveTo(new S.B.Blockly.utils.Coordinate(v.left + pad, Math.max(v.top + pad, v.top + v.height - hw.height - pad)));
    }

    const watched = new WeakSet();
    function watchFlyout(fl) {
        const fws = fl.getWorkspace();
        if (watched.has(fws)) { return; }
        watched.add(fws);
        fws.addChangeListener((e) => {
            // a tap on a toolbox block (no drag): it is held, nothing is made yet (JD-13)
            if (e.type === S.B.Blockly.Events.CLICK && e.targetType === 'block' && e.blockId) {
                const b = fws.getBlockById(e.blockId);
                const top = b && b.getRootBlock();
                if (top) { holdType(top.type); emit('tap', top); }
            }
        });
    }

    function loadProgram(m) {
        // the last edits of the program shown go to its own file before another takes its place (review jr2a_r1 S5)
        if (S.saveTimer) { clearTimeout(S.saveTimer); S.saveTimer = null; flushSave(); }
        S.program = m;
        S.picking = null;
        // jr-code7: a face (or a Check in flight) was another program's
        checkDraw(null);
        clearTimeout(S.pickTimer);
        // N5: the pick is answered by its own program (or the pair picker); another program landing leaves Run held
        if (m.pick || m.name === S.pickOwed) { S.pickOwed = null; }
        // OQ 4881 (a): the host's cards again for this pair (a lesson with `carry`: its card only with a program to carry)
        if (Array.isArray(m.programs) && S.plan && $('#jrPrograms')) {
            S.plan.programs = m.programs.filter((p) => p && typeof p.name === 'string').map((p) => ({ name: p.name, own: p.own === true, carry: p.carry === true }));
        }
        drawPrograms();
        showPairs(false);
        // review b1_r2 S2: the picker up (pairs set, or the pair shown removed) is heard (record.js: no pair shown, its add
        // stops); not 'program', whose listeners keep a pair's own state when the same pair is picked again
        if (m.pick) { showPairs(true); emit('pick', m); return; }
        const B = S.B, ws = S.ws;
        S.last = null;
        if (m.text === null || m.text === undefined) { note('no', 'page.note.no-program'); return; }
        let doc;
        try { doc = JSON.parse(m.text); } catch (e) { S.teacherError = String(e.message || e); note('no', 'page.note.no-program'); return; }
        S.last = Object.assign({}, doc);
        delete S.last.workspace; delete S.last.speed;
        if (B && ws) {
            // review b1_r1 N4: a held block (a toolbox block, or one picked from the program, TODO 2496) is let go before the
            // program goes: its markers and the bin never act on a block cleared away
            if (S.held) { letGo(); }
            S.loadingProgram = true;
            try {
                B.Blockly.Events.disable();
                ws.clear();
                if (S.junior) {
                    B.Blockly.serialization.workspaces.load(B.jrb.workspaceState(doc), ws);
                    B.jrb.applySections(ws);
                } else {
                    B.evn.loadWorkspace(doc.workspace, ws, doc.version, doc.standardRobot);
                    B.evn.applySections(ws);
                }
            } catch (e) {
                S.teacherError = String(e.message || e);
                note('no', 'page.note.no-program');
            } finally {
                B.Blockly.Events.enable();
                S.loadingProgram = false;
            }
            ws.clearUndo();
            if (S.junior) { ws.scrollCenter(); keepStartInView(); } else { scrollToStart(); }
        }
        refreshPane();
        emit('program', m);
    }

    /** A word-blocks program (G2.4) opens with its program block's top-left corner at the view's, beside the categories:
     *  the set-up block above it is wider than the view, so centring the whole would start it under the toolbox and put
     *  the program the child builds below the view in a small window (jrg24tb) */
    function scrollToStart() {
        const ws = S.ws, start = startBlock();
        if (!start) { ws.scrollCenter(); return; }
        const xy = start.getRelativeToSurfaceXY(), pad = 16;
        ws.scroll(pad - xy.x * ws.scale, pad - xy.y * ws.scale);
    }

    /** a Junior program opens centred, but a program taller than a short window (1280 x 720 at 125 %, the top bar's
     *  program cards above it) would put the start block above the view, and with it the first slot's marker (the
     *  int11 gate's jrflyout2 r1 S3, s1123q): the view moves down just enough to show the start block's top. And a
     *  program wider than the view (J2's G2.2.7-bug-wait-until, G2.2.8-floor at 1280 x 720) would start under the
     *  categories (jrflyout2's Left; jr-code-fold): the view moves right just enough that the program (the start
     *  block's stack) starts at least `pad` right of them, its start block clear of a category's flyout (catPlan keeps PROGRAM_MIN);
     *  a start block that scrollCenter left past the view's right edge (a loose stack far left) comes back to that margin */
    function keepStartInView() {
        try { // the view only: never stops a program's load (its refreshPane / emit after it)
            const B = S.B, ws = S.ws, start = startBlock();
            if (!start || !ws.getInjectionDiv) { return; }
            const xy = start.getRelativeToSurfaceXY(), pad = 16;
            const at = B.Blockly.utils.svgMath.wsToScreenCoordinates(ws, new B.Blockly.utils.Coordinate(xy.x, xy.y));
            const box = ws.getInjectionDiv().getBoundingClientRect();
            const top = box.top + pad;
            const tb = ws.getToolbox && ws.getToolbox();
            const left = box.left + (tb ? tb.getWidth() : 0) + pad;
            // the start block's own stack (review jr-code-fold r1 N2: a loose stack far left never moves the view)
            const bb = start.getBoundingRectangle();
            const from = B.Blockly.utils.svgMath.wsToScreenCoordinates(ws, new B.Blockly.utils.Coordinate(bb.left, bb.top));
            // ... and a start block past the view's right edge (scrollCenter centres every stack, so a loose stack far left
            // pushes the program out on the right: review jr-code-fold r2 N3's row) comes back to that same left margin
            const pastRight = at.x + (start.width || 0) * ws.scale > box.right - pad;
            const dx = tb && (from.x < left || pastRight) ? left - from.x : 0;
            const dy = at.y < top ? top - at.y : 0;
            if (dx || dy) { ws.scroll(ws.scrollX + dx, ws.scrollY + dy); }
        } catch (e) { S.keepStartErr = String(e && e.message || e); }
    }

    /** a tap (Blockly's click on the block, or its warning bubble opened) on an *end* junior_blocks.js markEnds marked */
    function endWarned(e) {
        const Bl = S.B && S.B.Blockly;
        if (!Bl || !S.ws) { return false; }
        const id = (e.type === Bl.Events.CLICK && e.targetType === 'block') || (e.type === Bl.Events.BUBBLE_OPEN && e.isOpen && e.bubbleType === 'warning') ? e.blockId : null;
        const b = id ? S.ws.getBlockById(id) : null;
        if (!b || b.type !== 'jr_end' || !b.getIcon || !Bl.icons) { return false; }
        const ic = b.getIcon(Bl.icons.IconType.WARNING);
        return !!(ic && ic.getText && ic.getText());
    }

    /** the program's top block: the start block, or a word-blocks file's program hat */
    function startBlock() {
        const B = S.B, ws = S.ws;
        if (!B || !ws) { return null; }
        const t = S.junior ? B.jrb.JR_START : B.evn.PROGRAM_HAT;
        return ws.getBlocksByType(t, false)[0] || null;
    }

    function currentDoc() { return S.B && S.ws ? docOf(S.B, S.ws, S.last, S.junior) : null; }

    /** the page's Run text and table; `given` the document to generate from (Run challenge's, which it also sends) */
    function currentRun(given) {
        const doc = given || currentDoc();
        if (!doc) { return { source: null, jr: null, why: S.loadError || 'no workspace' }; }
        const o = S.open;
        return runOf(S.B, doc, { junior: S.junior, robot: o.robot, speed: o.resolved && o.resolved.speed, why: o.why }, S.ws);
    }

    function changed() {
        // jr-code7: a face judged another program (the program changed since its Check)
        if (S.checkFace) { checkDraw(null); }
        clearTimeout(S.saveTimer);
        S.saveTimer = setTimeout(() => { S.saveTimer = null; flushSave(); }, SAVE_MS);
        refreshPane();
        emit('change');
    }

    /** a save the timer still holds, sent now (pagehide, visibilitychange: TODO 2397) */
    function saveNow() {
        if (S.saveTimer) { clearTimeout(S.saveTimer); S.saveTimer = null; flushSave(); }
    }
    /** the program to the extension (autosave, JD-15): the file the page was given */
    function flushSave() {
        if (!S.program || S.program.text === null || !S.api || !S.ws) { return; }
        const doc = currentDoc();
        if (!doc) { return; }
        S.api.post({ type: 'junior-save', lesson: S.open && S.open.lesson, text: JSON.stringify(doc, null, 2) + '\n', pair: S.program.pair, name: S.program.name, seq: ++S.saveSeq });
    }

    /* ---- tap-to-place (JD-13) ---- */

    function holdType(type) {
        if (S.held && S.held.type === type) { letGo(); return; }
        const B = S.B;
        const tb = B.jrb.toolboxFor({ list: [type], junior: S.junior });
        const item = (tb.contents || []).map((c) => (c.kind === 'category' ? c.contents[0] : c)).find((c) => c && c.type === type) || { type };
        hold({ type, item });
    }
    function hold(h) {
        letGo();
        const kind = h.block ? (h.block.outputConnection ? 'value' : h.block.previousConnection ? 'statement' : null) : kindOf(S.B.Blockly, h.type);
        if (!kind) { return; }
        S.held = Object.assign({ kind }, h);
        // a toolbox tap shuts a drawer that holds only the robot; one showing the Python pane stays open (jrfit r2: a G2.4
        // child reads the pane while building, and would reopen it after each block)
        const pre = $('#jrPy');
        if (!(pre && !pre.hidden)) { setRobot(false); }
        S.doc.body.classList.add('jr-holding');
        if (h.block && h.block.addSelect) { h.block.addSelect(); }
        layMarkers();
    }
    function letGo() {
        if (S.held && S.held.block && S.held.block.removeSelect) { try { S.held.block.removeSelect(); } catch (e) { /* gone */ } }
        S.held = null;
        if (S.doc) { S.doc.body.classList.remove('jr-holding'); }
        const layer = S.doc && $('#jrSlots');
        if (layer) { layer.replaceChildren(); }
        S.markers = [];
    }
    /** one marker at each slot the held block can go (slotsOf), over the workspace */
    function layMarkers() {
        const layer = $('#jrSlots');
        if (!layer || !S.held || !S.ws) { return; }
        const B = S.B, ws = S.ws;
        const box = layer.getBoundingClientRect();
        // review b1_r1 B1 (TODO 2496): a block picked from the program is still in it, its stack below it - no slot on the held
        // block or any block it carries (its descendants: its inputs and the blocks under it), else placeAt connects it
        // under its own tail (a parent cycle: blocks lost, the page frozen); a loose block is its own root, as before
        const carried = S.held.block ? new Set(S.held.block.getDescendants(false)) : null;
        const slots = slotsOf(startBlock(), S.held.kind).filter((s) => !(carried && (carried.has(s.block) || s.block.getRootBlock() === S.held.block)));
        layer.replaceChildren();
        S.markers = slots.map((s, i) => {
            const at = B.Blockly.utils.svgMath.wsToScreenCoordinates(ws, new B.Blockly.utils.Coordinate(s.conn.x, s.conn.y));
            const b = el('button', { type: 'button', class: 'jr-btn jr-marker', 'data-slot-ix': String(i), 'aria-label': T('control.put-here'), title: T('control.put-here'), html: svg('plus'),
                style: 'left:' + Math.round(at.x - box.left) + 'px;top:' + Math.round(at.y - box.top) + 'px', onclick: () => putAt(s) });
            layer.append(b);
            return { slot: s, el: b };
        });
    }
    function putAt(slot) {
        const h = S.held;
        if (!h) { return; }
        S.placing = true;
        try { const b = placeAt(S.B.Blockly, S.ws, h, slot); cue('block-placed', b); letGo(); } catch (e) { S.refusedGroup = h.group; refuse(slot.block); } finally { S.placing = false; }
    }
    /** a block that cannot go there shakes and stays, and the page says so (JD-15: no dialog) */
    function refuse(block) {
        const root = block && block.getSvgRoot && block.getSvgRoot();
        if (root) { root.classList.add('jr-shake'); setTimeout(() => root.classList.remove('jr-shake'), 500); }
        note('no', 'page.note.cannot-place');
    }

    function undo() { if (S.ws) { letGo(); S.ws.undo(false); } }
    /** TODO 2395 (JD-15: "the workspace cannot be scrolled to where the program is not ('tidy' puts the strip back)"):
     *  Blockly keeps some of the program in view, but a drag of the workspace can leave it at an edge; *Find my program*
     *  puts the view back where the program opened (the open path's own placing). A block held stays held: the view's
     *  change re-lays its markers (the workspace listener's UI branch) */
    function tidy() {
        const ws = S.ws;
        if (!ws) { return; }
        if (S.junior) { ws.scrollCenter(); keepStartInView(); } else { scrollToStart(); }
    }
    function bin() {
        const B = S.B;
        if (!B || !S.ws) { return; }
        const b = (S.held && S.held.block) || B.Blockly.getSelected && B.Blockly.getSelected();
        if (!b || !b.dispose || b.type === B.jrb.JR_START || b.type === B.evn.PROGRAM_HAT || b.type === B.evn.SETUP_HAT || (b.isDeletable && !b.isDeletable())) { note('no', 'page.note.bin-nothing'); return; }
        letGo();
        B.Blockly.Events.setGroup(true);
        S.binGroup = B.Blockly.Events.getGroup();
        try { b.dispose(true, true); } finally { B.Blockly.Events.setGroup(false); }
        cue('block-removed');
    }

    /* ---- Run, Stop, Back to start, Turn round (JD-6) ---- */

    // JR2b: Run in a step's hold plays on (media/junior/step.js 'run-again'); a Step's run is runWith({ film }) (JD-7).
    // JR3: no Run (nor a Step's) while a Run challenge runs: its runs are the panel's challenge worker's (JD-10)
    // jr-rounds: a round's window (before its Ready) is the child's to try the program on the round's board (chHolds)
    function run() { if (chHolds()) { return; } if (S.running) { emit('run-again'); return; } runWith({}); }
    function runWith(extra) {
        // a program card's pick in flight: its program replaces this one in a moment (review jr-starters r1 S6); a Run
        // challenge holds it unless a Junior round waits for its go (jr-rounds chHolds)
        if (S.running || chHolds() || S.picking || pickerUp()) { return false; }
        // jr-starters r2 N5: past PICK_MS (a slow projects folder) the pick still owes its program: Run waits, with a note
        if (S.pickOwed && !S.picking) { note('no', 'page.note.opening'); return false; }
        const r = currentRun();
        if (!r.source) { S.teacherError = r.why || ''; note('no', 'page.note.cannot-run'); return false; }
        r.film = !!(extra && extra.film && r.jr);
        S.lastSource = r.source;
        S.running = true;
        S.stopped = false;
        updateButtons();
        setRobot(true);
        S.api.post({ type: 'junior-run', source: r.source, ...(r.jr ? { jr: r.jr } : {}), ...(r.film ? { film: true } : {}) });
        cue('run');
        emit('run', r);
        return true;
    }
    function stop() { if (S.running && S.api) { S.stopped = true; S.api.post({ type: 'stop' }); cue('stop'); } }
    function runEnded(m) {
        // TODO 2398 (review jr2a_r1): a done with no Run of this page's in flight (the last lesson's run, ended by this
        // open's robot change) is not this lesson's: no error note, no cue. Its listeners still hear it (int6junior-1214:
        // measure.js and step.js keep their own run state; measure.js judges only a run it saw start)
        const mine = S.running;
        S.running = false;
        updateButtons();
        if (!mine) { emit('done', m); return; }
        // JR2b: a Stop's own KeyboardInterrupt is no error the child is told of
        if (m.err && !(S.stopped && /KeyboardInterrupt/.test(String(m.err)))) { S.teacherError = String(m.err); note('no', 'page.note.run-error'); }
        cue('ended');
        emit('done', m);
    }
    /** a Run challenge holds the robot (JR3: its runs are the panel's challenge worker's), except in a rounds level's window:
     *  a round shown, before its Ready (jr-rounds: the child tries the program on the round's board; Ready stops that run) */
    function chHolds() { return !!(S.ch && S.ch.busy) && !(S.round && !S.round.going && !S.round.ran); }
    /** TODO 2398 (review jr2a_r2 N5): the pair picker up - no pair picked yet, so Run and Check wait (the workspace under
     *  it is no pair's) */
    function pickerUp() { const o = $('#jrPairs'); return !!o && !o.hidden; }
    function updateButtons() {
        const r = $('#jrRun'), s = $('#jrStop'), c = $('#jrCheck');
        // JR3: Run waits while a Run challenge runs (its runs are the panel's challenge worker's, not this robot's)
        if (r) { r.disabled = S.running || chHolds() || pickerUp(); }
        if (s) { s.disabled = !S.running; }
        // jr-code7: Check waits for a Run, a Run challenge and its own answer
        if (c) { c.disabled = S.running || chHolds() || S.checking || pickerUp(); }
    }

    /* ---- jr-code7 (JR6's face; JR_DESIGN.md JD-4 `check`, JD-16 "checks in Junior"): *Check* judges the program on the page
     * against the lesson's check, with no typing (no `# check:` line, no box): the page makes the check's program and its
     * trace (src/junior/check.js program(), the Run's generation), the host adds the lesson's own check id and judges it
     * (checkHost.ts checkJunior), and the answer is a face (check.js face(): happy, sad, or none when it could not run, never
     * a happy one) with its caption said; the check's own lines are the teacher's (behind the toggle, S.teacherError) ---- */
    function checkRun() {
        if (S.checking || !S.plan || !S.plan.check || pickerUp()) { return; }
        if (S.running || chHolds() || (S.api.running && S.api.running())) { note('no', 'page.note.running'); return; }
        const C = S.B && S.B.check, doc = currentDoc(), o = S.open;
        if (!C || !doc || !o) { S.teacherError = S.loadError || 'the check module is not loaded'; note('no', 'page.note.cannot-run'); return; }
        const r = checkProgram(doc);
        if (r.error) { S.teacherError = r.error; note('no', 'page.note.cannot-run'); return; }
        S.checking = true;
        S.checkFor = S.program;
        S.checkSent = { ask: ++S.checkAsk, code: r.code, jr: JSON.stringify(r.jr) };
        checkDraw(null);
        updateButtons();
        S.api.post({ type: 'junior-check', code: r.code, jr: r.jr, ask: S.checkSent.ask });
    }
    /** the check's program of `doc` as check.js program() makes it, for the lesson's robot and speed; a word-blocks file (G2.4's,
     *  lane jrlap-1211c) as the page runs it (runOf: its text, typed Python refused), untraced: jr null, so a check's blocks
     *  and ran clauses fail it, closed */
    function checkProgram(doc) {
        const C = S.B && S.B.check, o = S.open;
        if (!C || !doc || !o) { return { error: 'no program' }; }
        if (!S.junior) { const r = currentRun(doc); return r.source ? { code: r.source, jr: null } : { error: r.why || 'no program' }; }
        return C.program({ Blockly: S.B.Blockly, generator: S.B.generator, evn: S.B.evn }, doc, { robot: o.robot, speed: (o.resolved && o.resolved.speed) || undefined });
    }
    function checkAnswer(m) {
        if (!S.mounted) { return; }
        const C = S.B && S.B.check;
        // review r1 B1: an answer to another press (an earlier lesson's, a refused one's) is not this page's: ignored
        if (!S.checkSent || m.ask !== S.checkSent.ask) { return; }
        const sent = S.checkSent;
        S.checking = false;
        S.checkSent = null;
        // another program shown (a pair's, a card's) since this Check was sent: its answer is not this program's
        if (S.checkFor !== S.program) { updateButtons(); return; }
        // review r1 B1 / r2 S2: the program on the page still makes the very code and trace judged (an edit since the press: a
        // block moved in or out, a number or a block's kind changed). One guard, made again from the page as it is now, so no
        // edit event is needed (review r2: the edit generation it replaces had no row that could reach it)
        const now = m.type === 'junior-check-verdict' ? checkProgram(currentDoc()) : null;
        if (now && (now.error || now.code !== sent.code || JSON.stringify(now.jr) !== sent.jr)) { updateButtons(); return; }
        const f = C ? C.face(m.type === 'junior-check-verdict' ? { ok: m.ok === true } : null) : { face: 'none', caption: 'check.none', label: 'check.face.none' };
        S.teacherError = m.type === 'junior-check-verdict' ? [m.overall].concat(Array.isArray(m.lines) ? m.lines : []).join('\n') : String(m.why || '');
        checkDraw(f.face === 'none' ? null : f);
        updateButtons();
        if (f.face === 'none') { note('no', typeof m.key === 'string' && m.key ? m.key : f.caption); } else { note(f.face === 'happy' ? 'happy' : 'sad', f.caption); }
    }
    /** the face beside Check: the last answer's, for the program it judged; none once the program changes */
    function checkDraw(f) {
        S.checkFace = f || null;
        const box = $('#jrCheckFace');
        if (!box) { return; }
        box.innerHTML = f ? svg(f.face === 'happy' ? 'happy' : 'sad') : '';
        box.setAttribute('aria-label', T(f ? f.label : 'check.face.none'));
        box.setAttribute('data-face', f ? f.face : 'none');
    }

    /* ---- small windows (OQ 1343 round 2, the owner 2026-11-22: "Fit 125% small screens") ---- */

    /** The layout for the window: `--jr-work-min` the toolbox's width plus PROGRAM_MIN (the work column's least, page.css),
     *  and `jr-drawer` when the robot's column would be under ROBOT_MIN beside them: the robot then lies in a drawer over
     *  the program, opened by its button, by Run or by *Show Python* (G2.4's pane lies in it), shut by its button, Escape
     *  or a tap on a toolbox block. The toolbox's rows are the height's (the flyout's grid), so the decision is the
     *  width's alone and never feeds back. The invariant (jrfit review r1 B1 / S1): what the child asked to see in the
     *  robot's column (a run, the Python pane) is seen; entering the drawer keeps it open for them. The program's own
     *  width holds for a flat toolbox (G1's) and for a category toolbox (G2.4's word blocks, jrg24tb), whose flyout opens over the
     *  robot's side (JuniorGridFlyout.getX). */
    function fit() {
        if (!S.mounted || !S.ws) { return; }
        const tb = S.ws.getToolbox && S.ws.getToolbox(), fl = S.ws.getFlyout && S.ws.getFlyout();
        const fly = Math.ceil((tb && tb.getWidth ? tb.getWidth() : 0) + (fl && fl.isVisible && fl.isVisible() && !fl.autoClose ? fl.getWidth() : 0));
        const root = $('#jr');
        if (root) { root.style.setProperty('--jr-work-min', (fly + PROGRAM_MIN) + 'px'); }
        const drawer = S.win.innerWidth - fly - PROGRAM_MIN < ROBOT_MIN;
        const was = S.doc.body.classList.contains('jr-drawer');
        S.doc.body.classList.toggle('jr-drawer', drawer);
        const py = $('#jrPy');
        if (!drawer) { setRobot(false); } else if (!was && (S.running || (py && !py.hidden))) { setRobot(true); }
    }
    /** the robot's drawer open or shut (only in jr-drawer; the button says which). Shutting it in the drawer hides the
     *  Python pane with it, so the pane's button never says "shown" over a pane the child cannot see */
    function setRobot(open) {
        const drawer = S.doc.body.classList.contains('jr-drawer');
        S.robotOpen = !!open && drawer;
        S.doc.body.classList.toggle('jr-robot-open', S.robotOpen);
        const b = $('#jrRobotBtn');
        if (b) { b.setAttribute('aria-expanded', String(S.robotOpen)); }
        const pre = $('#jrPy');
        if (drawer && !S.robotOpen && pre && !pre.hidden) { pre.hidden = true; const pb = $('#jrPyBtn'); if (pb) { pb.setAttribute('aria-pressed', 'false'); } }
    }
    function backToStart() {
        if (S.running || (S.api.running && S.api.running())) { note('no', 'page.note.running'); return; }
        S.turned = false;
        S.api.place(undefined);
    }
    /** jr-code7 (`show: nudge-pad`, OQ 6481): the robot moved `mm` along its own heading or turned `deg` (+ left), from where it
     *  is, by the panel's own put-down (sim.js juniorApi.nudge: TRAIL's nudges, its refusals); never while a program runs */
    const NUDGE_MM = 10, NUDGE_DEG = 5;
    function nudgeRobot(mm, deg) {
        if (S.running || (S.api.running && S.api.running())) { note('no', 'page.note.running'); return; }
        // review r1 N3: a put-down the panel refused (the course's edge) is said on the page
        if (S.api.nudge && S.api.nudge(mm, deg) === false) { note('no', 'page.note.cannot-move'); }
    }
    function turnRound() {
        if (S.running || (S.api.running && S.api.running())) { note('no', 'page.note.running'); return; }
        const st = S.api.start && S.api.start();
        if (!st) { return; }
        S.turned = !S.turned;
        S.api.place({ x: st.x, y: st.y, heading: (st.heading + (S.turned ? 180 : 0)) % 360 });
    }

    /* ---- the Python pane (JD-6a) ---- */
    function togglePane() {
        const pre = $('#jrPy'), b = $('#jrPyBtn');
        if (!pre) { return; }
        pre.hidden = !pre.hidden;
        if (!pre.hidden) { setRobot(true); }
        if (b) { b.setAttribute('aria-pressed', String(!pre.hidden)); }
        refreshPane();
    }
    function refreshPane() {
        const pre = $('#jrPy');
        if (!pre || pre.hidden) { return; }
        const r = currentRun();
        // TODO 8254 (jr-l13-prod review r1 N8): a program the page cannot run says so in the pane, as Python comments - the
        // child's words (Run's own note), then the reason for the teacher - never a blank pane
        pre.textContent = r.source || ['# ' + T('page.note.cannot-run')].concat(r.why ? String(r.why).split('\n').map((l) => '# ' + l) : []).join('\n') + '\n';
    }

    /* ---- the step cards (OQ 1345 (a): only with `cards: true`) ---- */
    /** `moved`: a card button moved to another card (JR5 reads it, with read aloud on) */
    function drawCards(moved) {
        const box = $('#jrCards');
        if (!box) { return; }
        box.replaceChildren();
        const cards = S.plan.cards ? S.open.cards : null;
        if (!cards) { return; }
        const c = cards[Math.max(0, Math.min(S.cardIx, cards.length - 1))];
        box.append(
            picBtn('jrCardPrev', 'prev', 'page.card-back', () => { if (S.cardIx > 0) { S.cardIx--; drawCards(true); } }, { disabled: S.cardIx <= 0 }),
            el('div', { class: 'jr-card', 'data-n': String(c.n) },
                el('span', { class: 'jr-card-n', 'aria-hidden': 'true' }, String(c.n)),
                el('span', { class: 'jr-card-text' }, (c.actions || []).map((a) => a.text).join(' ') || c.title)),
            picBtn('jrCardNext', 'next', 'page.card-next', () => { if (S.cardIx < cards.length - 1) { S.cardIx++; drawCards(true); } }, { disabled: S.cardIx >= cards.length - 1 }));
        if (moved) { emit('cards', c); }
    }

    /* ---- the program cards (JD-4 `starters`, one tap each; OQ 1531 (c), OQ 1560 (b): with `open: empty` the pair's own
     *      empty program first, the starters and floor files after it, none opening itself) ---- */
    /** the program shown, by name: the one loaded, else the one the lesson opened on */
    const programShown = () => (S.program && typeof S.program.name === 'string' ? S.program.name : S.open && S.open.name);
    function drawPrograms() {
        const box = $('#jrPrograms');
        if (!box || !S.plan) { return; }
        const shown = programShown();
        let n = 0;
        box.hidden = !S.plan.programs.length;
        box.replaceChildren(...S.plan.programs.map((p) => {
            const label = p.own ? T('page.program-own') : p.carry ? T('page.program-carry') : T('page.program-n', { N: ++n });
            const b = el('button', { type: 'button', class: 'jr-btn jr-program' + (p.own ? ' jr-program-own' : p.carry ? ' jr-program-carry' : ''), 'data-program': p.name,
                'aria-label': label, title: label, 'aria-pressed': p.name === shown ? 'true' : 'false', html: svg(p.own ? 'own' : p.carry ? 'carry' : 'sheet'),
                onclick: () => pickProgram(p.name) });
            if (!p.own && !p.carry) { b.append(el('span', { class: 'jr-program-n', 'aria-hidden': 'true' }, String(n))); }
            return b;
        }));
    }
    /** a card's tap: that program opened (the host writes it from its starter the first time); refused while the robot
     *  runs or a Run challenge runs, as the program on screen is the one running */
    function pickProgram(name) {
        // N5: past PICK_MS with no answer any card may be tapped, the one shown too (the host answers a name that is not
        // its own), so a host that never answers (a write that failed) leaves the child a way back
        const late = !!S.pickOwed && !S.picking && !!S.api;
        if (!late || name !== programShown()) {
            if (!S.api || name === programShown() || S.picking) { return; }
        }
        // the pair picker up: the next pair's program is the lesson's first, not this tap's (review jr-starters r1 S1)
        const pairs = $('#jrPairs');
        if (pairs && !pairs.hidden) { return; }
        if (S.running || (S.ch && S.ch.busy)) { note('no', 'page.note.running'); return; }
        // one pick at a time, and no Run until it lands (review r1 B1, S6): loadProgram ends it, or PICK_MS if the host
        // refused it (a Run challenge it knew of, a pair removed); Run and Run challenge wait past PICK_MS (S.pickOwed) until
        // its program lands, the host's refusal note comes, or another card's pick is answered (jr-starters r2 N5)
        S.picking = name;
        S.pickOwed = name;
        S.pickOwedAsk = ++S.pickAsk;
        clearTimeout(S.pickTimer);
        S.pickTimer = setTimeout(() => { S.picking = null; }, PICK_MS);
        S.api.post({ type: 'junior-program-pick', name, ask: S.pickOwedAsk });
    }

    /* ---- the note: a refusal in place, a picture and a caption (JD-15) ---- */
    /** how long a note shows (ms), unless it holds the focus (jr-ide3) */
    const NOTE_MS = 4000;
    function note(icon, key, values) {
        const n = $('#jrNote');
        if (!n) { return; }
        S.lastWhy = key;
        // review jr-ide3 r1 N1: a speaker that held the focus gives it to the new note's speaker (voice.js adds it on emit)
        const hadFocus = n.contains(S.doc.activeElement);
        n.replaceChildren(el('span', { class: 'jr-note-pic', html: String(icon).startsWith('<svg') ? icon : svg(icon) }), el('span', { class: 'jr-note-text' }, T(key, values)));
        n.hidden = false;
        // the note's words to the page's one live region (review jr-ide3 r2 S1: always rendered, so the change is read);
        // jr-ide4 (review jr-ide3 r3 S2): a region mount made less than LIVE_SETTLE_MS ago gets them when it has settled
        liveSay(T(key, values));
        emit('note', { key, text: T(key, values), el: n });
        // review jr-ide3 r2 N1: the focus moved as voice.js moves its caption's (V.refocus), so a keyboard focus is not taken
        // for a request to speak the note
        if (hadFocus) {
            const sp = n.querySelector('#jrNoteSpeak'), V = S.win && S.win.__evnJuniorVoice;
            if (sp && typeof sp.focus === 'function') { if (V) { V.refocus = true; } try { sp.focus({ preventScroll: true }); } finally { if (V) { V.refocus = false; } } }
        }
        noteLater();
    }
    /** the note hides NOTE_MS from now; at that time a note holding the focus stays (its focusout starts this again) */
    function noteLater() {
        clearTimeout(S.noteTimer);
        S.noteTimer = setTimeout(() => {
            const n = $('#jrNote');
            // (review jr-ide3 r1 N2: only while the page itself has the focus: a webview left keeps no note up for good)
            // jr-ide4 (review jr-ide3 r3 S1): the region empties with the box, so no words are left to read with nothing on
            // screen, and the next note's words are a change even when they are the same words (removals are not read)
            if (n && !(n.contains(S.doc.activeElement) && S.doc.hasFocus())) { n.hidden = true; liveSay(''); }
        }, NOTE_MS);
    }
    /** how long a live region mount made waits before it takes words (ms): a region that enters the accessibility tree
     *  already holding its words, or is written in the task that made it, is often not announced (NVDA, JAWS, VoiceOver;
     *  review jr-ide3 r3 S2), so the notes mount raises ("not loaded", "no program") wait until it is in the tree */
    const LIVE_SETTLE_MS = 100;
    /** the note's words to #jrNoteLive: now, or, while the region is new, when it has settled (the last words win) */
    function liveSay(text) {
        if (S.liveTimer) { S.livePending = text; return; }
        const live = $('#jrNoteLive');
        if (live) { live.textContent = text; }
    }

    /* ---- the pair picker (JD-10, JD-15) ---- */
    function showPairs(on) {
        const o = $('#jrPairs');
        if (!o) { return; }
        o.hidden = !on;
        if (on) { drawPairs(); }
        updateButtons();
    }
    function drawPairs() {
        const o = $('#jrPairs');
        if (!o || !S.open) { return; }
        o.replaceChildren(el('div', { class: 'jr-pairs' }, ...(S.open.pairs || []).map((p) => el('button', {
            type: 'button', class: 'jr-btn jr-pair', 'data-pair': p.id, 'aria-label': T('page.pair', { NAMES: p.names }), title: p.names,
            html: pairPicture(p.picture), onclick: () => { S.api.post({ type: 'junior-pair', pair: p.id }); },
        }))));
    }

    /* ---- the teacher's gear (JD-15): a 3 s press, then the PIN ---- */
    function gearDown(e) {
        if (e && e.preventDefault) { e.preventDefault(); }
        S.gear.press(Date.now());
        clearTimeout(S.gearTimer);
        S.gearTimer = setTimeout(() => { if (S.gear.fire(Date.now())) { openPin(); } }, GEAR_MS);
    }
    function gearUp() { S.gear.release(); clearTimeout(S.gearTimer); }
    function openPin() {
        S.pin = new PinEntry(!S.open.pinSet);
        drawPin(S.pin.stage() === 'enter' ? 'teacher.pin.enter' : 'teacher.pin.set');
    }
    function drawPin(key) {
        const o = $('#jrPin');
        if (!o) { return; }
        const dots = el('div', { class: 'jr-pin-dots', 'aria-hidden': 'true' }, ...Array.from({ length: PIN_LENGTH }, (_, i) => el('span', { class: 'jr-dot' + (i < S.pin.digits.length ? ' on' : '') })));
        const pad = el('div', { class: 'jr-pin-pad' },
            ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => el('button', { type: 'button', class: 'jr-btn jr-key', 'data-digit': String(d), onclick: () => pinDigit(d) }, String(d))),
            picBtn('jrPinCancel', 'close', 'teacher.cancel', closePin, { class: 'jr-btn jr-key' }),
            el('button', { type: 'button', class: 'jr-btn jr-key', 'data-digit': '0', onclick: () => pinDigit(0) }, '0'),
            picBtn('jrPinDel', 'del', 'pad.delete', () => { S.pin.back(); drawPin(key); }, { class: 'jr-btn jr-key' }));
        o.replaceChildren(el('div', { class: 'jr-pin' }, el('div', { class: 'jr-pin-title', id: 'jrPinTitle' }, T(key)), dots, pad));
        o.setAttribute('aria-labelledby', 'jrPinTitle');
        o.hidden = false;
    }
    function pinDigit(d) {
        const r = S.pin.push(d);
        if (!r) { drawPin(S.pin.stage() === 'again' ? 'teacher.pin.again' : S.pin.stage() === 'set' ? 'teacher.pin.set' : 'teacher.pin.enter'); return; }
        if (r.again) { drawPin('teacher.pin.again'); return; }
        if (r.mismatch) { drawPin('teacher.pin.mismatch'); return; }
        S.api.post({ type: 'junior-pin', op: r.op, pin: r.pin });
    }
    function closePin() { const o = $('#jrPin'); if (o) { o.hidden = true; o.replaceChildren(); } S.pin = null; }
    function teacherAnswer(m) {
        if (S.open) { S.open.pinSet = !!m.pinSet; }
        if (!m.ok) {
            if (!S.pin) { return; }
            S.pin = new PinEntry(!(S.open && S.open.pinSet));
            drawPin(m.why === 'locked' ? 'teacher.pin.locked' : m.why === 'set' ? 'teacher.pin.set' : 'teacher.pin.wrong');
            return;
        }
        closePin();
        setTeacher(true);
        // TODO 2398: a Start fresh kept from an earlier open of this lesson (the host's lastFresh) is offered again
        const u = $('#jrFreshUndo');
        if (u && m.undo !== undefined) { u.hidden = !m.undo; }
    }
    function setTeacher(on) {
        S.teacher = !!on;
        const p = $('#jrTeacher');
        if (p) { p.hidden = !on; }
        S.doc.body.classList.toggle('jr-teacher', !!on);
        emit('teacher', !!on);     // TODO 2629: record.js drops an open Delete ask when the pane shuts
        if (!on) { setTools(false); if (S.api) { S.api.post({ type: 'junior-teacher-off' }); } return; }
        drawTeacherPairs();
        const why = $('#jrTeacherWhy');
        if (why) { why.textContent = [S.open && S.open.resolved && S.open.resolved.note, S.teacherError].filter(Boolean).join(' ') || ''; }
    }
    /** the panel's own screen for the teacher (course, robot, Speed, map builder): the stage back in the panel while on */
    function setTools(on) {
        if (!!on === S.tools || !S.keep) { return; }
        S.tools = !!on;
        const k = S.keep;
        S.doc.body.classList.toggle('jr-tools', S.tools);
        if (S.tools) {
            if (k.stage && k.stageParent) { k.stageParent.insertBefore(k.stage, k.stageNext && k.stageNext.parentNode === k.stageParent ? k.stageNext : null); }
            if (k.speed && k.speedParent) { k.speedParent.insertBefore(k.speed, k.speedNext && k.speedNext.parentNode === k.speedParent ? k.speedNext : null); }
            // pub-g2: the pane is now the 120 px bar; its tools' row (the last) scrolled into it, to press again
            const tb = $('#jrTools');
            if (tb && tb.scrollIntoView) { tb.scrollIntoView({ block: 'nearest' }); }
        } else {
            if (k.stage) { $('#jrStage').append(k.stage); }
            if (k.speed && S.plan.show.speed) { $('#jrSpeed').append(k.speed); }
        }
    }

    function teacherPane() {
        const tb = (id, key, onclick, extra) => el('button', Object.assign({ type: 'button', id, class: 'jr-tbtn', onclick }, extra || {}), T(key));
        const pane = el('div', { id: 'jrTeacher', class: 'jr-teacher', hidden: true, role: 'dialog', 'aria-label': T('teacher.title') },
            el('div', { class: 'jr-teacher-head' }, el('h2', {}, T('teacher.title')), tb('jrTeacherDone', 'teacher.done', () => setTeacher(false))),
            el('p', { id: 'jrTeacherWhy', class: 'jr-teacher-why' }),
            el('section', { class: 'jr-teacher-sec' }, el('h3', {}, T('teacher.pairs')),
                el('div', { id: 'jrTeacherPairs', class: 'jr-teacher-pairs' }),
                el('div', { class: 'jr-teacher-add' },
                    el('div', { id: 'jrPickPicture', class: 'jr-pictures', role: 'radiogroup', 'aria-label': T('teacher.pair.picture') }),
                    el('label', {}, T('teacher.pair.names'), ' ', el('input', { type: 'text', id: 'jrPairNames', maxlength: '60', autocomplete: 'off' })),
                    tb('jrPairAdd', 'teacher.pair.add', addPair))),
            el('section', { class: 'jr-teacher-sec' }, el('h3', {}, T('teacher.fresh')),
                el('div', { class: 'jr-row' }, tb('jrFreshProgram', 'teacher.fresh.program', () => askFresh('program')), tb('jrFreshPair', 'teacher.fresh.pair', () => askFresh('pair')), tb('jrFreshAll', 'teacher.fresh.all', () => askFresh('all'))),
                el('div', { id: 'jrFreshAsk', class: 'jr-row', hidden: true }),
                el('p', { id: 'jrFreshNote', class: 'jr-teacher-why' }),
                tb('jrFreshUndo', 'teacher.fresh.undo', () => { S.api.post({ type: 'junior-fresh-undo' }); }, { hidden: true })),
            el('section', { class: 'jr-teacher-sec' },
                el('div', { class: 'jr-slot', id: 'jrClassKey', 'data-slot': 'teacher-class-key' }),
                el('div', { class: 'jr-slot', id: 'jrReadAloud', 'data-slot': 'teacher-read-aloud' }),
                el('div', { class: 'jr-slot', id: 'jrSounds', 'data-slot': 'teacher-sounds' }),
                el('div', { class: 'jr-slot', id: 'jrTeacherRecord', 'data-slot': 'teacher-record' }),
                // jrjunior-1211c (CHK-J; the owner 2026-12-11: a tally behind the gear): each pair's judged tries
                el('div', { class: 'jr-slot', id: 'jrTeacherChecks', 'data-slot': 'teacher-checks' })),
            el('section', { class: 'jr-teacher-sec jr-row' },
                tb('jrTools', 'teacher.tools', () => setTools(!S.tools), { 'aria-pressed': 'false' }),
                tb('jrFull', 'teacher.fullscreen', () => S.api.post({ type: 'junior-fullscreen' })),
                tb('jrLeave', 'teacher.leave', () => S.api.post({ type: 'junior-leave' }))));
        return pane;
    }
    let pickedPicture = null;
    function drawTeacherPairs() {
        const list = $('#jrTeacherPairs'), pics = $('#jrPickPicture');
        if (!list || !S.open) { return; }
        const pairs = S.open.pairs || [];
        list.replaceChildren(...pairs.map((p) => el('div', { class: 'jr-teacher-pair', 'data-pair': p.id },
            el('span', { class: 'jr-pair-pic', html: pairPicture(p.picture) }), el('span', {}, p.names),
            el('button', { type: 'button', class: 'jr-tbtn', 'data-remove': p.id, onclick: () => { S.api.post({ type: 'junior-pairs-set', pairs: pairs.filter((x) => x.id !== p.id) }); } }, T('teacher.pair.remove')))));
        const used = new Set(pairs.map((p) => p.picture));
        pics.replaceChildren(...PAIR_PICTURES.filter((id) => !used.has(id)).map((id) => el('button', {
            type: 'button', role: 'radio', class: 'jr-btn jr-pick' + (pickedPicture === id ? ' on' : ''), 'data-picture': id, 'aria-checked': String(pickedPicture === id), 'aria-label': T('pair.picture.' + id),
            html: pairPicture(id), onclick: () => { pickedPicture = id; drawTeacherPairs(); },
        })));
    }
    function addPair() {
        const names = ($('#jrPairNames').value || '').replace(/\s+/g, ' ').trim();
        const pairs = (S.open.pairs || []).slice();
        if (!names || !pickedPicture || pairs.length >= PAIR_PICTURES.length) { return; }
        let n = 1;
        while (pairs.some((p) => p.id === 'p' + n)) { n++; }
        pairs.push({ id: 'p' + n, picture: pickedPicture, names });
        pickedPicture = null;
        $('#jrPairNames').value = '';
        S.api.post({ type: 'junior-pairs-set', pairs });
    }
    /** *Start fresh* asks first, on the page (JD-15: Clear / Keep), naming what it clears */
    function askFresh(scope) {
        const a = $('#jrFreshAsk');
        S.freshAsk = scope;
        a.replaceChildren(el('span', {}, T('teacher.fresh.ask.' + scope)),
            el('button', { type: 'button', class: 'jr-tbtn jr-danger', id: 'jrFreshClear', onclick: () => { a.hidden = true; S.api.post({ type: 'junior-fresh', scope }); S.freshAsk = null; } }, T('teacher.fresh.clear')),
            el('button', { type: 'button', class: 'jr-tbtn', id: 'jrFreshKeep', onclick: () => { a.hidden = true; S.freshAsk = null; } }, T('teacher.fresh.keep')));
        a.hidden = false;
    }
    /** the teacher pane's line after a Start fresh or its Undo (jr-ide4, review jr-ide3 r3 B1 / N2): the words follow the
     *  kind of answer, never `undo` (whether an Undo is offered): a Start fresh's answer carries `folder` (the folder its
     *  files went to, or null when it moved nothing, so no folder that was never made is named), an Undo's has none */
    function freshDone(m) {
        const n = $('#jrFreshNote'), u = $('#jrFreshUndo');
        // jr-ide5 (review jr-ide4 r1 N1): an empty Start fresh that keeps an earlier set says which set Undo puts back (`before`)
        const kept = m.folder === null && m.undo && m.before ? T('teacher.fresh.nothing.undo', { N: m.before.n, FOLDER: m.before.folder }) : null;
        if (n) { n.textContent = m.folder === undefined ? T('teacher.fresh.undone', { N: m.n }) : m.folder === null ? kept || T('teacher.fresh.nothing') : T('teacher.fresh.done', { N: m.n, FOLDER: m.folder }); }
        if (u) { u.hidden = !m.undo; }
    }

    /* ---- Run challenge, the faces and the hand-in (JR3; JR_DESIGN.md JD-10) ------------------------------------------
     * slot 'challenge': the level chooser (two or more `levels`), the run count (OQ 684 (a): the lesson's `runs`, else the
     * level's N; the child may change it, a count that is not N is practice), *Run challenge* (the page's program, the same
     * text Run sends), its progress; slot 'faces': a face per run (OQ 687: happy when that run meets the level's rule on its
     * own; the shape the cue, the colour second), each with *Try* (the robot at that run's start, then one Run), the score as
     * the pair's own with the pass mark as a line (OD-22: no other pair's), *Save submission* (only for the pair picked's
     * scored run); slot 'teacher-class-key': the class key. The host's notes (challengeHost.ts junior-ch-note) are a picture
     * and a caption, the teacher's words behind the toggle. Every word is strings.js'. */

    /** the challenge area's plan for junior-open's `challenge` (juniorPage.ts challengeOf) and the count asked: the level
     *  shown, its N, whether the count is practice, whether the chooser shows */
    function challengePlan(ch, runs) {
        if (!ch || !Array.isArray(ch.levels)) { return null; }
        const lv = ch.levels.find((l) => l.n === ch.level);
        if (!lv) { return null; }
        // jr-rounds (OQ 1712 (b)): a rounds level's Run challenge is its rounds, n of k runs (challengeHost.ts runRounds), scored
        const rounds = lv.rounds && Number.isInteger(lv.rounds.n) && Number.isInteger(lv.rounds.k) ? lv.rounds : null;
        if (rounds) { return { level: lv, n: rounds.n * rounds.k, N: lv.N, practice: false, chooser: ch.levels.length >= 2, mark: lv.mark, rounds }; }
        const n = Math.min(20, Math.max(1, Number.isInteger(runs) ? runs : ch.runs));
        // the host's rule (juniorChallenge.ts juniorRuns): a level that fixes N is scored on exactly N, any other on N or more
        return { level: lv, n, N: lv.N, practice: lv.fixed === false ? n < lv.N : n !== lv.N, chooser: ch.levels.length >= 2, mark: lv.mark, rounds: null };
    }

    /** a face's picture (wordless SVG): a smile with raised cheeks, or a frown with a dropped brow (the shape tells them apart
     *  without the colour, JD-10) */
    function faceSvg(happy) {
        const fill = happy ? '#ffd23f' : '#9db4c9';
        const mouth = happy ? 'M7 14.5q5 5 10 0' : 'M7.5 17.5q4.5-4.5 9 0';
        const brow = happy ? '' : '<path d="M6.5 8.2l3.2 1.2M17.5 8.2l-3.2 1.2" stroke="#111518" stroke-width="1.4" stroke-linecap="round"/>';
        return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false" data-face="' + (happy ? 'happy' : 'sad') + '">'
            + '<circle cx="12" cy="12" r="10.5" fill="' + fill + '" stroke="#111518" stroke-width="1.3"/>' + brow
            + '<circle cx="8.7" cy="10.5" r="1.3" fill="#111518"/><circle cx="15.3" cy="10.5" r="1.3" fill="#111518"/>'
            + '<path d="' + mouth + '" fill="none" stroke="#111518" stroke-width="1.8" stroke-linecap="round"/></svg>';
    }

    function chReset() { S.ch = { info: null, runs: null, faces: null, busy: false, started: false, picked: -1, key: null, saving: false }; }
    /** the pair the page shows (null with no pairs) */
    const pairShown = () => (S.program && S.program.pair !== undefined ? S.program.pair : null);
    chReset();

    function chOpen(m) {
        chReset();
        S.ch.info = (m && m.challenge) || null;
        S.ch.runs = S.ch.info ? S.ch.info.runs : null;
        chDraw();
        chKeyDraw();
    }

    /** the host's junior-ch-* and junior-level-set */
    function chMessage(m) {
        if (!S.mounted) { return; }
        switch (m.type) {
            case 'junior-ch-start': S.ch.busy = true; S.ch.started = true; S.ch.faces = null; S.ch.progress = { done: 0, of: m.runs }; updateButtons(); chDraw(); return;
            case 'junior-ch-progress': S.ch.progress = { done: Number(m.done) || 0, of: Number(m.of) || 0 }; chDraw(); return;
            case 'junior-ch-faces': {
                S.ch.busy = false; S.ch.started = false; S.ch.progress = null; S.ch.picked = -1;
                // review jr3_r1 B2 (OD-22): the runs of a pair that is not the one shown (it changed while they ran) are never
                // shown to the next pair: the wait ends, nothing is drawn
                // ... nor the runs of another level than the one shown (review jr3_r3 nit: a level changed while they ran)
                const shownLevel = challengePlan(S.ch.info, S.ch.runs);
                const mine = (m.pair === undefined ? null : m.pair) === pairShown() && (!m.level || !shownLevel || m.level === shownLevel.level.id);
                S.ch.faces = mine ? m : null;
                S.ch.facesOf = programShown();
                updateButtons(); chDraw();
                if (mine) {
                    // the cue follows what the child sees: the level passed (or, practice, every face happy) or not (S5)
                    const good = m.passed === true || (m.passed === null && Array.isArray(m.faces) && m.faces.length > 0 && m.faces.every((f) => f.happy));
                    cue(good ? 'happy' : 'sad');
                }
                return;
            }
            case 'junior-ch-saved': S.ch.saving = false; if (S.ch.faces) { S.ch.faces.saved = m.file; } chDraw(); return;
            case 'junior-ch-key': S.ch.key = m; chKeyDraw(); return;
            case 'junior-level-set': S.ch.info = m.challenge || null; S.ch.runs = S.ch.info ? S.ch.info.runs : null; S.ch.faces = null; chDraw(); return;
            case 'junior-ch-note': {
                // jr-starters r2 N5: the host refused a card's pick (a Run it knew of, or the projects folder failed: jr-ide r1
                // S1): the program shown stays, Run is free. jr-ide r1 N2: the refusal names its pick (juniorPage.ts), and it
                // ends that pick only, never a later one still owed. jr-ide3 (review jr-ide2 r2 Nit A): matched by the pick's id
                // (`ask`, juniorPage.ts note()), so a refusal crossing a re-tap of the same card leaves the re-tap owed
                if (S.pickOwed && typeof m.ask === 'number' && m.ask === S.pickOwedAsk) { S.pickOwed = null; S.picking = null; clearTimeout(S.pickTimer); }
                // class-link review r1 N2: a class-link note is about the teacher pane alone and ends no wait
                if (m.key === 'challenge.note.class-link' || m.key === 'challenge.note.no-class-link' || m.key === 'challenge.note.class-link-not-copied') {
                    if (m.words) { S.teacherError = String(m.words); }
                    note(m.icon === 'tick' ? 'tick' : 'no', m.key, m.values);
                    return;
                }
                // a refusal before the job started (or the job's failure) ends the wait; a later note (a record) does not
                // jr-rounds: a rounds level's end (the teacher's End, a pair or lesson change) ends it too
                if (S.ch.busy && (!S.ch.started || m.key === 'challenge.note.did-not-run' || m.key === 'challenge.note.rounds-ended')) { S.ch.busy = false; S.ch.started = false; S.ch.progress = null; updateButtons(); chDraw(); }
                // a refused or failed hand-in gives Save back (a saved one turns to the tick: junior-ch-saved)
                if (S.ch.saving && m.key !== 'challenge.note.saved' && m.key !== 'challenge.note.saving') { S.ch.saving = false; chDraw(); }
                if (m.words) { S.teacherError = String(m.words); }
                note(m.icon === 'tick' ? 'tick' : m.icon === 'gear' ? 'gear' : 'no', m.key, m.values);
                return;
            }
        }
    }

    function chDraw() {
        const box = slot('challenge'), fbox = slot('faces');
        if (!box || !fbox) { return; }
        // the focus stays on the control it was on across a redraw (review jr3_r1 nit: a keyboard user lost it)
        const had = S.doc.activeElement && (box.contains(S.doc.activeElement) || fbox.contains(S.doc.activeElement)) ? S.doc.activeElement.id || null : null;
        chDrawIn(box, fbox);
        if (had) { const e = S.doc.getElementById(had); if (e && !e.disabled) { e.focus(); } }
    }
    function chDrawIn(box, fbox) {
        const P = challengePlan(S.ch.info, S.ch.runs);
        box.replaceChildren();
        fbox.replaceChildren();
        if (!P) { return; }
        const busy = S.ch.busy || S.running;
        if (P.chooser) {
            box.append(el('div', { class: 'jr-ch-levels', role: 'radiogroup', 'aria-label': T('challenge.level', { N: P.level.n }) }, ...S.ch.info.levels.map((l) => el('button', {
                type: 'button', role: 'radio', class: 'jr-btn jr-ch-level' + (l.n === P.level.n ? ' on' : ''), 'data-level': String(l.n), 'aria-checked': String(l.n === P.level.n),
                'aria-label': T('challenge.level', { N: l.n }), title: T('challenge.level', { N: l.n }), disabled: busy || undefined,
                onclick: () => { if (l.n !== P.level.n) { S.api.post({ type: 'junior-level', level: l.n }); } } }, String(l.n)))));
        }
        // jr-rounds: the round shown (its banner, the 2-minute disc, Ready / Next round) first, while a rounds level runs
        if (S.round) { box.append(roundBanner(S.round)); }
        if (P.rounds) {
            // a rounds level: its rounds, n of k runs, no count to set (the level fixes them)
            box.append(el('div', { class: 'jr-ch-runs', id: 'jrChRounds', role: 'img', 'aria-label': T('challenge.rounds', { N: P.rounds.n, K: P.rounds.k }), title: T('challenge.rounds', { N: P.rounds.n, K: P.rounds.k }) },
                el('span', { class: 'jr-ch-n', 'aria-hidden': 'true' }, String(P.rounds.n)), el('span', { class: 'jr-ch-x', 'aria-hidden': 'true', html: svg('close') }),
                el('span', { class: 'jr-ch-n', 'aria-hidden': 'true' }, String(P.rounds.k))));
        } else box.append(el('div', { class: 'jr-ch-runs' + (P.practice ? ' practice' : ''), id: 'jrChRuns', role: 'group', 'aria-label': T('challenge.runs', { N: P.n }) },
            picBtn('jrChFewer', 'minus', 'challenge.runs.fewer', () => chRuns(P.n - 1), { disabled: busy || P.n <= 1 || undefined }),
            el('span', { class: 'jr-ch-n', id: 'jrChN', 'aria-live': 'polite', 'aria-label': T('challenge.runs', { N: P.n }) }, String(P.n)),
            picBtn('jrChMore', 'plus', 'challenge.runs.more', () => chRuns(P.n + 1), { disabled: busy || P.n >= 20 || undefined }),
            P.practice ? el('span', { class: 'jr-ch-practice', title: T('challenge.runs.practice', { N: P.N }), 'aria-label': T('challenge.runs.practice', { N: P.N }), html: svg('practice') }) : null),
            );
        if (!S.round) { box.append(picBtn('jrChRun', 'flag', 'control.run-challenge', chRun, { class: 'jr-btn jr-ch-run', disabled: busy || undefined })); }
        // review jr-rounds_r1 B1: no run count in a round's window (no run of it is going), only while its runs run
        if (S.ch.progress && (!S.round || (S.round.going && !S.round.ran))) {
            const p = S.ch.progress;
            // review jr-rounds_r2 N5: in a round, never past its last run (the round's ran comes a frame after its last progress)
            const cap = S.round ? Math.min(p.of, S.round.r * S.round.k) : p.of;
            box.append(el('div', { class: 'jr-ch-prog', id: 'jrChProg', role: 'status' }, p.done > 0 || p.of > 0 ? T('challenge.progress', { DONE: Math.min(p.done + 1, cap), OF: p.of }) : T('challenge.starting')));
        }
        const F = S.ch.faces;
        if (!F || !Array.isArray(F.faces)) { return; }
        const faces = el('div', { class: 'jr-faces', role: 'list', 'aria-label': T('challenge.faces') }, ...F.faces.map((f, i) => el('div', { class: 'jr-face-cell', role: 'listitem' },
            el('button', { type: 'button', id: 'jrFace' + f.run, class: 'jr-btn jr-face' + (f.happy ? ' happy' : ' sad') + (S.ch.picked === i ? ' on' : ''), 'data-run': String(f.run), 'data-happy': String(!!f.happy),
                'aria-label': T(f.happy ? 'challenge.face.happy' : 'challenge.face.sad', { RUN: f.run, POINTS: f.points }), html: faceSvg(!!f.happy),
                onclick: () => { S.ch.picked = i; chDraw(); note(f.happy ? 'happy' : 'sad', f.happy ? 'challenge.face.happy' : 'challenge.face.sad', { RUN: f.run, POINTS: f.points }); } }),
            F.rounds ? null : picBtn('jrTry' + f.run, 'try', 'control.try', () => tryRun(f), { class: 'jr-btn jr-try', 'data-run': String(f.run), disabled: busy || undefined }))));
        fbox.append(faces);
        // the score in whole points (review jr3_r1 nit: no decimal for a six-year-old); the bar from the runner's own score
        const exact = Number(F.score) || 0, score = Math.round(exact), mark = typeof F.mark === 'number' ? F.mark : null;
        const label = mark === null ? T('challenge.score', { SCORE: score }) : T('challenge.score.mark', { SCORE: score, MARK: mark });
        fbox.append(el('div', { class: 'jr-score', id: 'jrScore', role: 'img', 'aria-label': label },
            el('span', { class: 'jr-score-n', 'aria-hidden': 'true' }, String(score)),
            el('span', { class: 'jr-score-bar', 'aria-hidden': 'true' },
                el('span', { class: 'jr-score-fill', style: 'width:' + Math.max(0, Math.min(100, exact)) + '%' }),
                mark !== null ? el('span', { class: 'jr-score-mark', 'data-mark': String(mark), style: 'left:' + Math.max(0, Math.min(100, mark)) + '%' }) : null)));
        fbox.append(el('div', { class: 'jr-ch-verdict', id: 'jrChVerdict' }, F.practice ? T('challenge.practice') : F.passed === true ? T('challenge.passed') : F.passed === false ? T('challenge.not-yet') : ''));
        // JD-10 "When Save shows": the last run the shown pair's (the host refuses any other, again). With no pairs on this
        // computer (pair null) Save shows too, and the host answers "Ask your teacher" with the gear: a hand-in is a named
        // pair's, so the teacher sets up one pair behind the gear (OQ 1711 (a), owner 2026-11-22)
        const mine = F.savable === true && !F.practice && S.program && (S.program.pair === undefined ? null : S.program.pair) === (F.pair === undefined ? null : F.pair);
        if (mine && !F.saved) { fbox.append(picBtn('jrChSave', 'tray', 'control.save-submission', chSave, { class: 'jr-btn jr-ch-save', disabled: busy || S.ch.saving || undefined })); }
        if (mine && F.saved) { fbox.append(el('span', { class: 'jr-ch-saved', id: 'jrChSaved', role: 'img', 'aria-label': T('challenge.note.saved'), html: svg('tick') })); }
    }

    function chRuns(n) { S.ch.runs = Math.min(20, Math.max(1, n)); chDraw(); }
    function chRun() {
        if (S.ch.busy || S.running || S.picking) { note('no', 'challenge.note.running'); return; }
        // jr-starters r2 N5: the new card's program has not landed, so this Run challenge would send the old program's source
        if (S.pickOwed && !S.picking) { note('no', 'page.note.opening'); return; }
        const P = challengePlan(S.ch.info, S.ch.runs);
        if (!P) { return; }
        // OQ 2514 (1), CFD §12.9: a Junior document's Run challenge sends that document and the speed its text was generated
        // at (the lesson manifest's; null: the grade's), so a level that counts blocks counts this program's
        const doc = S.junior ? currentDoc() : null;
        const r = currentRun(doc);
        if (!r.source) { S.teacherError = r.why || ''; note('no', 'page.note.cannot-run'); return; }
        S.ch.busy = true; S.ch.started = false; S.ch.faces = null; S.ch.progress = { done: 0, of: 0 };
        updateButtons();
        chDraw();
        // as Run does (jrfit): in a small window the robot's drawer opens, so the challenge's runs are seen
        setRobot(true);
        S.api.post({ type: 'junior-challenge', source: r.source, runs: P.n, ...(doc ? { junior: { doc, speed: (S.open && S.open.resolved && S.open.resolved.speed) || null } } : {}) });
        cue('run');
    }
    /** one hand-in at a time: Save is off from the tap to the host's answer (review jr3_r1 S3) */
    function chSave() { if (!S.ch.busy && !S.ch.saving) { S.ch.saving = true; chDraw(); S.api.post({ type: 'junior-submit' }); } }
    /** *Try* on a face: the robot at that run's start, then one Run of the page's program from there (JD-10: the panel's Try) */
    function tryRun(f) {
        if (S.running || S.ch.busy || (S.api.running && S.api.running())) { note('no', 'page.note.running'); return; }
        if (!f || !f.start) { return; }
        S.turned = false;
        S.api.place({ x: f.start.x, y: f.start.y, heading: f.start.heading });
        run();
    }

    /** the class key in the teacher pane: what is kept, a field to paste the code in, Keep */
    function chKeyDraw() {
        const box = slot('teacher-class-key');
        if (!box) { return; }
        const k = S.ch.key;
        const state = !k ? '' : k.set ? T('teacher.class-key.is', { NAME: k.name || '', ID: k.id || '' }) : k.why ? T('teacher.class-key.bad', { WHY: k.why }) : T('teacher.class-key.none');
        box.replaceChildren(el('h3', {}, T('teacher.class-key')), el('p', { class: 'jr-teacher-why', id: 'jrClassKeyState' }, state),
            el('label', {}, T('teacher.class-key.code'), ' ', el('input', { type: 'text', id: 'jrClassKeyCode', autocomplete: 'off', spellcheck: 'false' })),
            el('button', { type: 'button', id: 'jrClassKeyKeep', class: 'jr-tbtn', onclick: () => {
                const i = $('#jrClassKeyCode'), v = i ? String(i.value || '').trim() : '';
                if (!v) { return; }
                if (i) { i.value = ''; }
                S.api.post({ type: 'junior-class-key', code: v });
            } }, T('teacher.class-key.keep')),
            // LMS_DESIGN §6.6: the class link of the key kept here, copied by the host (the code never passes through the page)
            ...(k && k.set ? [el('button', { type: 'button', id: 'jrClassLinkPage', class: 'jr-tbtn', onclick: () => S.api.post({ type: 'junior-class-link', to: 'page' }) }, T('teacher.class-key.copy-page')),
                el('button', { type: 'button', id: 'jrClassLinkVscode', class: 'jr-tbtn', onclick: () => S.api.post({ type: 'junior-class-link', to: 'vscode' }) }, T('teacher.class-key.copy-vscode'))] : []),
            el('div', { id: 'jrRoundsEndBox' }));
        roundsEndDraw();
    }

    /* ---- jr-rounds (OQ 1712 (b)): a rounds level on the Junior page ------------------------------------------------------
     * The round loop is the panel's (media/sim/sim.js: the round's values on the board, its clock from the deadline, the go
     * at Ready or at 0, Next round) and the host's (challengeHost.ts runRounds: each round's k runs, the faces after round n).
     * sim.js hands each change and each tick here (round(view)); this file draws the banner - Round r of n, the round's number
     * (a number round) or *look at the board* (a field round), the disc draining with the time left, Ready, then Next round -
     * and gives each go the page's own program (roundSource()). The teacher's *End the rounds* is behind the gear. */

    /** the banner for `R` (sim.js juniorRound's view) */
    function roundBanner(R) {
        const vals = R.values ? Object.values(R.values) : [];
        const value = vals.length === 1 ? el('span', { class: 'jr-round-value', id: 'jrRoundValue', role: 'img', 'aria-label': T('challenge.round.value', { VALUE: vals[0] }), title: T('challenge.round.value', { VALUE: vals[0] }) }, String(vals[0]))
            : el('span', { class: 'jr-round-look', id: 'jrRoundLook', role: 'img', 'aria-label': T('challenge.round.field'), title: T('challenge.round.field'), html: svg('look') });
        const kids = [el('span', { class: 'jr-round-title', id: 'jrRoundTitle' }, T('challenge.round', { R: R.r, N: R.n })), value];
        if (!R.going && !R.ran) {
            kids.push(el('span', { class: 'jr-round-clock', id: 'jrRoundClock', role: 'img' }));
            kids.push(picBtn('jrRoundReady', 'tick', 'challenge.round.ready', roundReady, { class: 'jr-btn jr-round-ready' }));
        } else if (!R.ran) {
            kids.push(el('span', { class: 'jr-round-state', id: 'jrRoundState', role: 'status' }, T('challenge.round.running', { R: R.r })));
        } else if (R.r < R.n && !R.next) {
            kids.push(el('span', { class: 'jr-round-state', id: 'jrRoundState', role: 'status' }, T('challenge.round.done', { R: R.r })));
            kids.push(picBtn('jrRoundNext', 'next', 'challenge.round.next', roundNext, { class: 'jr-btn jr-round-next' }));
        }
        const b = el('div', { class: 'jr-round', id: 'jrRound', role: 'region', 'aria-label': T('challenge.round', { R: R.r, N: R.n }), 'data-r': String(R.r) }, ...kids);
        roundClockSet(b.querySelector('#jrRoundClock'), R);
        return b;
    }
    /** the disc: a conic gradient of the time left over the window (from sim.js' deadline, never counted here) */
    function roundClockSet(d, R) {
        if (!d || !R) { return; }
        const f = Math.max(0, Math.min(1, R.editS > 0 ? R.left / R.editS : 0));
        d.style.setProperty('--left', (f * 360).toFixed(1) + 'deg');
        d.setAttribute('data-left', String(R.left));
        const label = R.left > 0 ? T('challenge.round.left', { S: R.left }) : T('challenge.round.up');
        d.setAttribute('aria-label', label);
        d.setAttribute('title', label);
    }
    /** what of a round's view changes the banner (the clock's tick alone redraws the disc only) */
    const roundKey = (R) => (R ? [R.level, R.r, R.n, R.going, R.ran, R.next, JSON.stringify(R.values)].join('|') : '');
    /** jr-code7 (jr-rounds' Left, review jr-rounds_r1 N3): the round's window says its time at 60, 30 and 10 s left, as the
     *  standard card's `card.say` does, as a page note (its caption and voice.js' reading): once a mark, when the clock
     *  crosses it from above in the same round's window (never a mark the window starts under, nor after Ready) */
    const ROUND_MARKS = [60, 30, 10];
    function roundWarn(was, now) {
        if (!was || !now || was.r !== now.r || was.level !== now.level || now.going || now.ran) { return; }
        if (!(Number(was.left) > Number(now.left))) { return; }
        const crossed = ROUND_MARKS.filter((m) => was.left > m && now.left <= m && now.left > 0);
        if (crossed.length) { note('clock', 'challenge.round.left', { S: Math.min.apply(null, crossed) }); }
    }
    /** sim.js' round loop: the round shown now (null: none) */
    function round(view) {
        if (!S.mounted) { S.round = null; return; }
        const was = S.round;
        S.round = view && typeof view === 'object' ? view : null;
        roundWarn(was, S.round);
        if (roundKey(was) === roundKey(S.round)) { roundClockSet($('#jrRoundClock'), S.round); return; }
        // a new round: the robot's drawer opens (its values are on the board) and its banner is said
        if (S.round && (!was || was.r !== S.round.r)) { setRobot(true); note('flag', 'challenge.round', { R: S.round.r, N: S.round.n }); }
        updateButtons();
        chDraw();
        roundsEndDraw();
    }
    /** Ready: the page's program now is this round's (sim.js posts the go with roundSource()'s text) */
    function roundReady() {
        if (!S.round || S.round.going || S.round.ran || !S.api || !S.api.roundGo) { return; }
        S.api.roundGo();
        cue('run');
    }
    function roundNext() { if (S.round && S.round.ran && S.api && S.api.roundNext) { S.api.roundNext(); } }
    /** the program a round's go runs: the page's own, as Run sends it; null when it makes none - the host then refuses the go,
     *  and its note (the child's caption, its words the teacher's) is the one shown (review jr-rounds_r1 N4, r2 N7) */
    function roundSource() {
        if (!S.mounted) { return null; }
        const r = currentRun();
        if (!r.source) { S.teacherError = r.why || ''; return null; }
        return r.source;
    }
    /** the teacher's *End the rounds* (behind the gear), asked first: nothing is recorded or handed in */
    function roundsEndDraw() {
        const box = $('#jrRoundsEndBox');
        if (!box) { return; }
        box.replaceChildren();
        if (!S.round) { S.roundsEndAsk = false; return; }
        box.append(el('p', { class: 'jr-teacher-why' }, T('teacher.rounds.end.note')));
        if (!S.roundsEndAsk) {
            box.append(el('button', { type: 'button', id: 'jrRoundsEnd', class: 'jr-tbtn', onclick: () => { S.roundsEndAsk = true; roundsEndDraw(); } }, T('teacher.rounds.end')));
            return;
        }
        box.append(el('button', { type: 'button', id: 'jrRoundsEndYes', class: 'jr-tbtn', onclick: () => { S.roundsEndAsk = false; S.api.post({ type: 'junior-rounds-end' }); roundsEndDraw(); } }, T('teacher.rounds.end.yes')),
            el('button', { type: 'button', id: 'jrRoundsEndNo', class: 'jr-tbtn', onclick: () => { S.roundsEndAsk = false; roundsEndDraw(); } }, T('teacher.rounds.end.no')));
    }

    on('open', chOpen);
    on('close', () => { chReset(); S.round = null; S.roundsEndAsk = false; });
    // a pair change (or Start fresh's reload for another pair) takes the faces away: they were another pair's (JD-10)
    // ... and so does a program card's switch (OQ 1531 (c)): the faces were the other program's (the host clears its run)
    on('program', (m) => { if (S.ch.faces && ((m && m.pair !== undefined ? m.pair : null) !== (S.ch.faces.pair === undefined ? null : S.ch.faces.pair) || (m && m.name) !== S.ch.facesOf)) { S.ch.faces = null; S.ch.picked = -1; } chDraw(); });
    on('done', () => { chDraw(); });
    on('run', () => { chDraw(); });

    function onKey(e) {
        // jrjunior-1211c (review r2 S3): a group that marks itself data-jr-escape (measure.js' place mode or reading box)
        // takes its own Escape: the drawer stays open
        if (e.key === 'Escape' && e.target && e.target.closest && e.target.closest('[data-jr-escape="1"]')) { return; }
        if (e.key === 'Escape' && S.held) { letGo(); e.preventDefault(); } else if (e.key === 'Escape' && S.robotOpen && !blocklyKey(e)) { setRobot(false); e.preventDefault(); }
    }
    /** Blockly uses this key itself (jrfit r2 S7): a field's editor or a drop-down open, a category's flyout open (its
     *  Escape shuts the flyout; jrg24tb r1 S2), a keyboard move going on, or a text box the key is typed into. onKey
     *  listens in the capture phase, before Blockly, so its Escape there shuts nothing of the page's */
    function blocklyKey(e) {
        const Bl = S.B && S.B.Blockly;
        const fl = S.ws && S.ws.getToolbox && S.ws.getToolbox() && S.ws.getFlyout && S.ws.getFlyout();
        if (fl && fl.autoClose && fl.isVisible()) { return true; }
        if (Bl && Bl.WidgetDiv && Bl.WidgetDiv.isVisible()) { return true; }
        if (Bl && Bl.DropDownDiv && Bl.DropDownDiv.isVisible()) { return true; }
        const mover = Bl && Bl.KeyboardMover && Bl.KeyboardMover.mover;
        if (mover && mover.isMoving && mover.isMoving()) { return true; }
        const t = e && e.target;
        return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable === true);
    }

    /** JR-A's input (media/junior/access.js): the switch scan's order (JD-13): each toolbox block (a category toolbox's
     *  rows first), the slots (the held block's markers), Run, Stop, then the child's other buttons; never the teacher's
     *  gear. With the pair picker up, its pictures only; with the PIN pad or the teacher pane open, nothing (the
     *  teacher's, by pointer). Only what can be pressed now: no disabled, hidden or undisplayed control */
    function scanOrder() {
        // the overlays as the page shows them (S.pin outlives a layout closed with the pad up: review jr-a_r1 B2)
        const up = (id) => { const o = $('#' + id); return !!o && !o.hidden; };
        if (!S.mounted || up('jrPin') || up('jrTeacher')) { return []; }
        const shown = (x) => { for (let e = x; e && e.nodeType === 1; e = e.parentElement) { const cs = S.win.getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') { return false; } } return true; };
        const usable = (x) => !!x && x.isConnected && !x.disabled && !x.closest('[hidden]') && shown(x);
        const pairs = $('#jrPairs');
        if (pairs && !pairs.hidden) { return Array.from(pairs.querySelectorAll('.jr-pair')).filter(usable); }
        const raw = [];
        const tb = S.ws && S.ws.getToolbox ? S.ws.getToolbox() : null;
        if (tb && tb.getToolboxItems) {
            for (const it of tb.getToolboxItems()) { const d = it.isSelectable && it.isSelectable() && it.getDiv ? it.getDiv() : null; if (d) { d.setAttribute('data-jr-cat', it.getId()); raw.push(d); } }
        }
        const fl = tb && tb.getFlyout ? tb.getFlyout() : S.ws && S.ws.getFlyout ? S.ws.getFlyout() : null;
        if (fl && fl.isVisible && fl.isVisible()) {
            for (const b of fl.getWorkspace().getTopBlocks(false)) { const r = b.getSvgRoot && b.getSvgRoot(); if (r) { r.setAttribute('data-jr-type', b.type); raw.push(r); } }
        }
        S.markers.forEach((m) => raw.push(m.el));
        // TODO 2496 (jr-a): a placed block held (picked from the program, below) has the bin right after its markers: the
        // switch child's two ways on with it are a marker (move it) and the bin (remove it)
        const pickedPlaced = !!(S.held && S.held.picked);
        if (pickedPlaced) { const x = $('#jrBin'); if (x) { raw.push(x); } }
        // review b1_r1 S1: and the picked block itself after the bin - selected again, it is let go where it was (scanPick)
        if (pickedPlaced && S.held.block && S.held.block.getSvgRoot) { const r = S.held.block.getSvgRoot(); r.setAttribute('data-jr-placed', S.held.block.id); raw.push(r); }
        for (const id of ['jrRun', 'jrStop', 'jrRobotBtn', 'jrHome', 'jrTurn', 'jrTidy', 'jrUndo', 'jrBin', 'jrPyBtn', 'jrCardPrev', 'jrCardNext', 'jrCardSpeak', 'jrCaptionSpeak', 'jrNoteSpeak']) { const x = $('#' + id); if (x && !(pickedPlaced && id === 'jrBin')) { raw.push(x); } }
        // TODO 2496 (jr-a): with nothing held, the program's own blocks, in its order (each stack top to bottom), so a switch
        // child can pick a placed block - never the start block or a hat, which stay - and move it or bin it
        if (!S.held) { placedBlocks().forEach((b) => { const r = b.getSvgRoot(); r.setAttribute('data-jr-placed', b.id); raw.push(r); }); }
        // TODO 2512 (JR7 r1 N3): the recorded answer's controls (media/junior/record.js: Record or Stop, Hear it, or the
        // teacher's route), so a switch child records and hears as a pointer child does
        S.doc.querySelectorAll('#jrRecord button').forEach((x) => raw.push(x));
        // the program cards (OQ 1531 (c)), in their order
        S.doc.querySelectorAll('#jrPrograms button').forEach((x) => raw.push(x));
        // jrjunior-1211c (media/junior/measure.js): the measure and check controls, in their order
        S.doc.querySelectorAll('#jrMeasure button').forEach((x) => raw.push(x));
        // JR3: the challenge area's controls (the levels, the count, Run challenge, the faces, Try, Save), in the page's order
        S.doc.querySelectorAll('#jrChallenge button, #jrFaces button').forEach((x) => raw.push(x));
        const out = raw.filter(usable);
        return out.filter((x) => !x.hasAttribute('data-noscan'));
    }
    /** the program's blocks a child may pick up (TODO 2496): every block on the workspace in stack order, but the start
     *  block, the hats, shadows and a block the lesson locks (not deletable or not movable) */
    function placedBlocks() {
        const B = S.B, ws = S.ws;
        if (!B || !ws || !ws.getTopBlocks) { return []; }
        const fixed = [B.jrb.JR_START, B.evn.PROGRAM_HAT, B.evn.SETUP_HAT];
        const out = [];
        for (const top of ws.getTopBlocks(true)) {
            for (const b of top.getDescendants(true)) {
                if (fixed.indexOf(b.type) >= 0 || b.isShadow() || (b.isDeletable && !b.isDeletable()) || (b.isMovable && !b.isMovable()) || !b.getSvgRoot || !b.getSvgRoot()) { continue; }
                out.push(b);
            }
        }
        return out;
    }
    /** the toolbox (flyout) block whose SVG root is `x` (scanOrder()'s `data-jr-type` element), or null */
    function flyoutBlockOf(x) {
        const fl = S.ws && S.ws.getFlyout && S.ws.getFlyout();
        return fl ? fl.getWorkspace().getTopBlocks(false).find((b) => b.getSvgRoot && b.getSvgRoot() === x) || null : null;
    }
    /** JR-A's highlight landing on an element of scanOrder() (TODO 2495): a lit toolbox block takes no focus (access.js
     *  light()), so it is heard as a tap's is ('scan-lit': voice.js says its name and shows it in the caption, a live
     *  region a screen reader reads), so a switch child hears the block before choosing it; a lit block of the program
     *  (TODO 2496) too. Nothing for anything else */
    function scanLit(x) {
        if (!S.mounted || !x || !x.getAttribute) { return false; }
        const placed = x.getAttribute('data-jr-placed');
        if (x.getAttribute('data-jr-type') === null && placed === null) { return false; }
        const blk = placed !== null ? (S.ws && S.ws.getBlockById(placed)) : flyoutBlockOf(x);
        // review b1_r1 S4: a program block lit is scrolled into the program's view (a tall program's lower blocks), so the
        // child sees the highlight it hears
        if (blk && placed !== null && S.ws.scrollBoundsIntoView && blk.getBoundingRectangle) { try { S.ws.scrollBoundsIntoView(blk.getBoundingRectangle()); } catch (e) { /* not drawn */ } }
        if (blk) { emit('scan-lit', blk); }
        return !!blk;
    }
    /** JR-A's select (a switch's long press) on an element of scanOrder(): a toolbox block is held (tap-to-place's first
     *  tap), a category row opens its flyout (an open one stays open: Blockly's setSelectedItem would close it, review
     *  jr-a_r1 B1), a button is pressed. False when there is nothing to do */
    function scanPick(x) {
        if (!S.mounted || !x || !x.getAttribute) { return false; }
        const type = x.getAttribute('data-jr-type');
        if (type) {
            // TODO 998 (jr5pagefix r1 S3): the scan's select is a tap on the toolbox block - held, and heard as a tap is
            // ('tap': voice.js says the block's name with read aloud on), so a switch child hears it before placing it
            const blk = flyoutBlockOf(x);
            holdType(type);
            if (blk) { emit('tap', blk); }
            return true;
        }
        const placed = x.getAttribute('data-jr-placed');
        if (placed !== null) {
            // TODO 2496 (jr-a): a block of the program picked: held as a category's loose block is (its markers move it,
            // the bin removes it: bin() takes the held block), and heard as a tap. Picked again, it is let go
            const b = S.ws && S.ws.getBlockById(placed);
            if (!b || placedBlocks().indexOf(b) < 0) { return false; }
            if (S.held && S.held.block === b) { letGo(); return true; }
            hold({ block: b, picked: true });
            emit('tap', b);
            return !!S.held;
        }
        const cat = x.getAttribute('data-jr-cat');
        if (cat) { const tb = S.ws && S.ws.getToolbox(); const it = tb && tb.getToolboxItemById(cat); if (it && tb.getSelectedItem() !== it) { tb.setSelectedItem(it); } return !!it; }
        if (typeof x.click === 'function' && !x.disabled) { x.click(); return true; }
        return false;
    }
    /** a message to the extension (JR-A's switch-scan setting, JR5's teacher switches), through the panel's api */
    function post(m) { if (S.api) { S.api.post(m); } }

    function boot(win) {
        S.win = win;
        S.doc = win.document;
        const cur = S.doc.currentScript;
        S.nonce = cur ? (cur.nonce || cur.getAttribute('nonce')) : null;
        try { S.cfg = JSON.parse((S.doc.getElementById('cfg') || {}).textContent || '{}'); } catch (e) { S.cfg = {}; }
    }

    function slot(name) { return S.mounted ? S.doc.querySelector('#jr [data-slot="' + name + '"]') : null; }
    function on(name, f) { (S.hooks[name] = S.hooks[name] || []).push(f); }
    function setCue(f) { S.cue = typeof f === 'function' ? f : null; }
    /** the robot now, from sim.js (JR5's motor hum and flashes): handed on only while the layout is open */
    function robot(st) { if (S.mounted) { emit('robot', st); } }
    /** TODO 2510: the robot on screen began (true) or ceased (false) to stand still in a run, from step.js: a Step's hold,
     *  a film's cursor waiting (not hold(h), the held block's) */
    function stepStill(on) { if (S.mounted) { emit('step-still', !!on); } }

    return {
        ZOOM, PICTURE_SIZE, PICTURE_MIN, BLOCK_MIN, TARGET_MIN, MAX_COLS, FLYOUT_GAP, PROGRAM_MIN, ROBOT_MIN, FLYOUT_SCALE_MIN, FLYOUT_SCALE_LEAST, TYPED_PYTHON, GEAR_MS, PIN_LENGTH, SAVE_MS, SHOW_TOOLS, PAIR_PICTURES,
        plan, gridPlan, catPlan, typedPython, Gear, PinEntry, kindOf, slotsOf, placeAt, docOf, runOf, bindOf, pairPicture, challengePlan, faceSvg,
        boot, message, slot, on, setCue, scanOrder, robot, stepStill, cue,
        /** JR2b (media/junior/step.js): a Run with a Step's marks, the workspace, the panel's api, a note */
        runWith, workspace: () => S.ws, api: () => S.api, note, quietEnd: () => { S.stopped = true; },
        /** JR-A (media/junior/access.js): the switch scan's select and highlight, the extension's post */
        scanPick, scanLit, post,
        /** review b1_r2 S1: a block is held (access.js: a picked block selected again is let go, so its scan stays put) */
        holding: () => !!S.held,
        /** jr-rounds (media/sim/sim.js): the round shown (round(view)), the page's program for a round's go */
        round, roundSource,
        /** JR7 (media/junior/record.js): the page's strings */
        text: T,
        /** jr-code7 (OQ 4883 (a); media/sim/sim.js hud()): a colour sensor's Junior reading (readingOf), the swatches */
        reading: (sn) => readingOf(sn, T), readingOf, READING_SWATCH,
        /** tests only: the page's state */
        _state: S,
    };
}));
