/* The play floor on the Junior page (lane jrplay-1218p, session s1218p; #399 rec 5: "A play floor in Junior mode: an empty
 * floor, the blocks learned so far, a few things the child can place by drag, no check, no faces and no score, open when
 * the lesson's work is done. Let the child place their own animal in G1.3.10"; docs/curriculum/JR_DESIGN.md JD-17).
 *
 * The extension's side is src/junior/juniorPage.ts (`junior-play {on}`): it opens the page again on the lesson's play
 * floor (playEntry: the empty floor, the blocks the grade's lessons have taught up to this one, the lesson's robot, the
 * floor's squares; no check, judge, Run challenge, faces, score, record or step cards) for the pair shown, and back on the
 * lesson as it was. `junior-open` says which: `playFloor` (this is the play floor), `playable` (the lesson has blocks to
 * play with), `play` (the device's switch, the teacher's, on unless turned off), `keepPair` (the pair stays: no picker).
 *
 * This file draws, through media/junior/page.js' slots and hooks:
 *   - slot('play'), in the top bar: *Play* (a ball) on a lesson **once the lesson's work is done** for the pair shown
 *     (#399 rec 5; review jrplay_r1 B1: workOf - its Check passed, or its Run challenge's level passed, or with neither a
 *     Run that ended well; page.js' 'check-face', 'ch-faces' and 'done' hooks; kept per lesson and pair while Junior mode
 *     stays open, so Back from the floor keeps it), *Back to the lesson* (the lesson's page) on the play floor; neither
 *     while a Run runs (the host refuses one too); on the lessons site (`junior-open`'s `lessonPage`) *Back to the lesson page*
 *     on a lesson, at any time but a Run's: the page the child came from (walk20 C11; lane record421-1223p);
 *   - slot('play-tray'), beside the robot's tools, on the play floor only: THINGS, the floor pictures a child puts on a
 *     floor square (media/junior/floor_pictures.js, the zoo's and the street's: a look only, never an obstacle or a
 *     sensor's paint, as on the zoo's floor). A thing is put by a drag from the tray onto the floor (sim.js
 *     juniorApi.toWorld), or by a tap on it and then a tap on a square, or - the keyboard's and the switch scan's way -
 *     a tap on it and then *Put it in front of the robot*. On the floor a thing is dragged to another square, and a tap
 *     on it takes it away; *Take everything away* clears the floor. One thing a square (a new one takes the square's
 *     place), at most MAX_THINGS, within REACH squares of the start;
 *   - slot('teacher-play'), behind the gear: the device's Play switch (`junior-setting {name: 'play'}`).
 * The things are kept per lesson and pair while Junior mode stays open (to the lesson and back they stay; the layout's
 * close clears them): JD-17, the owner's Q3 (asked; built on (a) until the owner answers).
 * The floor: sim.js' juniorApi.overlay(draw) and juniorApi.floor({down, move, up}), as measure.js (TR-J) uses them; the
 * play floor's manifest leaves measure.js' ruler and markers off (juniorPage.ts PLAY_HIDE), so this file holds them.
 * Lane floor17-1222q: `emptyFloor` (with `playFloor`) is the floor with no lesson, open at any time (juniorPage.ts
 * openFloor); its Back goes to the list of lessons.
 * Every word is src/junior/strings.js' by key (page.text); every control a picture with a spoken name, at least 44 px.
 *
 * Node (scripts/test_junior_page.js `--only jrplay`): require('./play.js') gives the pure parts (THINGS, MAX_THINGS, REACH,
 * SQUARE_MM, squareOf, centreOf, inReach, putThing, takeThing, thingAt, ahead, rects, workOf) and attach(win, page).
 */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) { module.exports = api; } else {
        root.evnJuniorPlay = api;
        if (root.evnJuniorPage) { api.attach(root, root.evnJuniorPage); }
    }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    /** a Junior floor square (src/junior/junior.js SQUARE_MM; measure.js SQUARE_MM; sim.js gridOffset puts the start in
     *  the middle of one) */
    const SQUARE_MM = 300;
    /** the things a child may put on the play floor: floor pictures (media/junior/floor_pictures.js PICTURES), the zoo's
     *  four animals among them (#399: "let the child place their own animal in G1.3.10") */
    const THINGS = ['tree', 'flowers', 'pond', 'hut', 'lion', 'giraffe', 'elephant', 'penguin'];
    /** the most things on the floor at once */
    const MAX_THINGS = 24;
    /** a thing goes on a square at most this many squares from the start's (each way) */
    const REACH = 10;
    /** a press on a tray thing that moves this far (CSS px) is a drag, not a tap */
    const DRAG_PX = 8;
    /** a thing's picture fills this share of its square (floor_pictures.js FILL) */
    const FILL = 0.8;

    const num = (v) => typeof v === 'number' && Number.isFinite(v);
    const isPose = (p) => !!p && num(p.x) && num(p.y);
    /** the square a point is in, counted in squares from the start's (the start in the middle of square [0, 0]) */
    function squareOf(p, start) { return [Math.round((p.x - start.x) / SQUARE_MM), Math.round((p.y - start.y) / SQUARE_MM)]; }
    /** a square's middle in the world (mm) */
    function centreOf(sq, start) { return { x: start.x + sq[0] * SQUARE_MM, y: start.y + sq[1] * SQUARE_MM }; }
    function inReach(sq) { return Array.isArray(sq) && sq.length === 2 && sq.every((v) => Number.isInteger(v) && Math.abs(v) <= REACH); }
    const same = (a, b) => a[0] === b[0] && a[1] === b[1];
    /** the thing on square `sq` of `list`, or null */
    function thingAt(list, sq) { return list.find((t) => same(t.sq, sq)) || null; }
    /** `list` with `id` put on `sq` (what was on that square goes): { list, why } - why null when put, else 'thing' (no
     *  such thing), 'far' (beyond REACH) or 'full' (MAX_THINGS on the floor and none on that square); the list is new */
    function putThing(list, id, sq) {
        if (THINGS.indexOf(id) < 0) { return { list, why: 'thing' }; }
        if (!inReach(sq)) { return { list, why: 'far' }; }
        const rest = list.filter((t) => !same(t.sq, sq));
        if (rest.length >= MAX_THINGS) { return { list, why: 'full' }; }
        return { list: rest.concat([{ id, sq: [sq[0], sq[1]] }]), why: null };
    }
    /** `list` without the thing on `sq` (a new list) */
    function takeThing(list, sq) { return list.filter((t) => !same(t.sq, sq)); }
    /** the square one square ahead of the robot's middle, along its heading (*Put it in front of the robot*) */
    function ahead(pose, start) {
        const h = (num(pose.heading) ? pose.heading : 0) * Math.PI / 180;
        return squareOf({ x: pose.x + SQUARE_MM * Math.cos(h), y: pose.y + SQUARE_MM * Math.sin(h) }, start);
    }
    /** the things as floor_pictures.js paintAll draws a course's pictures: { picture, rect } in the world's mm */
    function rects(list, start) {
        return list.map((t) => { const c = centreOf(t.sq, start); return { picture: t.id, rect: [c.x - SQUARE_MM / 2, c.y - SQUARE_MM / 2, c.x + SQUARE_MM / 2, c.y + SQUARE_MM / 2] }; });
    }

    /* ---- the pictures (24-unit paths; placeholders with the page's, OQ 685) ---------------------------------------- */
    const ICON = {
        // a ball with a stripe: play
        play: '<circle cx="12" cy="12" r="9.5" fill="#f2c200" stroke="#111518" stroke-width="1.4"/><path d="M3.6 9.5q8.4 3.2 16.8 0M3.6 14.5q8.4 3.2 16.8 0" fill="none" stroke="#1f6fd1" stroke-width="2.2"/>',
        // the lesson's page with a back arrow: back to the lesson
        lesson: '<rect x="8" y="3" width="13" height="18" rx="1.5" fill="#fff" stroke="#111518" stroke-width="1.4"/><path d="M11 8h7M11 11.5h7M11 15h5" stroke="#111518" stroke-width="1.3"/><path d="M9 12H2.5M5.5 8.5L2 12l3.5 3.5" fill="none" stroke="#1f6fd1" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
        // three lessons' pages with a back arrow: back to the lessons (lane floor17-1222q)
        lessons: '<rect x="13" y="2.5" width="9" height="13" rx="1.2" fill="#fff" stroke="#111518" stroke-width="1.3"/><rect x="10.5" y="5" width="9" height="13" rx="1.2" fill="#fff" stroke="#111518" stroke-width="1.3"/><rect x="8" y="7.5" width="9" height="13" rx="1.2" fill="#fff" stroke="#111518" stroke-width="1.3"/><path d="M10.5 14.5H2.5M6 10.5l-4 4 4 4" fill="none" stroke="#1f5fb4" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
        put: '<path d="M12 3v12" stroke="#111518" stroke-width="2.4" stroke-linecap="round"/><path d="M7 10.5l5 5 5-5" fill="none" stroke="#111518" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><rect x="5" y="18" width="14" height="3" rx="1" fill="#1e9e4a"/>',
        clear: '<rect x="3" y="14" width="18" height="6" rx="1" fill="#f4f5f6" stroke="#111518" stroke-width="1.3"/><circle cx="8" cy="10" r="3" fill="#8bc34a" stroke="#111518" stroke-width="1.2"/><rect x="13" y="7" width="5" height="6" fill="#c8955a" stroke="#111518" stroke-width="1.2"/><path d="M3 3l18 18" stroke="#d7263d" stroke-width="2.6" stroke-linecap="round"/>',
        no: '<circle cx="12" cy="12" r="10" fill="#f4f5f6" stroke="#111518" stroke-width="1.3"/><path d="M8 8l8 8M16 8l-8 8" stroke="#111518" stroke-width="2.4" stroke-linecap="round"/>',
    };
    const svg = (inner) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + inner + '</svg>';

    /** each lesson's and pair's things, while Junior mode stays open (cleared at its close) */
    const KEPT = new Map();
    /** review jrplay_r1 B1 (#399 rec 5: the play floor opens "when the lesson's work is done"): each lesson and pair whose
     *  work is done, while Junior mode stays open (cleared at its close, as KEPT) - so Back from the floor keeps Play */
    const DONE = new Set();
    /** What a lesson's work is (`open` the junior-open message): its Check passed (a happy face) where it names a check, or
     *  its Run challenge's level passed where it has one (either, with both); with neither, one Run of the page's that
     *  ended with no error and no Stop. Levels to look at alone (`challenge.look`, juniorPage.ts lookLevels: G1.3.10) are no
     *  Run challenge, so such a Run is its work too */
    function workOf(open) {
        const man = (open && open.manifest) || {};
        const check = typeof man.check === 'string' && man.check !== '';
        const challenge = !!(open && open.challenge);
        return { check, challenge, run: !check && (!challenge || open.challenge.look === true) };
    }

    function attach(win, page) {
        const doc = win.document;
        const T = (k, v) => page.text(k, v);
        const P = { open: null, play: false, empty: false, playable: false, on: true, pair: null, held: null, grab: null, press: null, running: false };
        win.__evnJuniorPlay = P;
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
        const btn = (id, icon, key, onclick, extra) => el('button', Object.assign({ type: 'button', id, class: 'jr-btn', 'aria-label': T(key), title: T(key), html: svg(ICON[icon]), onclick }, extra || {}));
        const $ = (id) => doc.getElementById(id);
        const pose = () => { const a = api(); const p = a && a.pose ? a.pose() : null; return isPose(p) ? p : null; };
        const start = () => { const a = api(); const s = a && a.start ? a.start() : null; return isPose(s) ? s : (pose() || { x: 0, y: 0, heading: 90 }); };
        const redraw = () => { const a = api(); if (a && a.redraw) { a.redraw(); } };
        const key = () => (P.empty ? 'floor' : '') + (P.open && P.open.lesson ? P.open.lesson : '') + '|' + (P.pair === null || P.pair === undefined ? '' : P.pair);
        const things = () => KEPT.get(key()) || [];
        const done = () => DONE.has(key());
        const workDone = () => { if (P.open && !P.play && !done()) { DONE.add(key()); drawButton(); } };
        const setThings = (list) => { KEPT.set(key(), list); };
        const pictures = () => win.evnFloorPictures || null;
        const say = (key2) => page.note(svg(ICON.no), key2);

        /* ---- the floor: the things drawn, and presses on them ---- */
        function overlay(ctx, k, dpr) {
            const FP = pictures();
            if (!FP) { return; }
            const st = start(), px = (n) => n * (dpr || 1) / k;
            const g = P.grab;
            const list = g ? things().filter((t) => !same(t.sq, g.from)) : things();
            for (const r of rects(list, st)) { FP.paintAll(ctx, [r]); }
            if (g) {
                const c = centreOf(g.sq, st);
                FP.paint(ctx, g.id, c.x, c.y, FILL * SQUARE_MM);
                ctx.save(); ctx.strokeStyle = '#111518'; ctx.lineWidth = px(4); ctx.setLineDash([px(8), px(6)]);
                ctx.strokeRect(c.x - SQUARE_MM / 2 + px(2), c.y - SQUARE_MM / 2 + px(2), SQUARE_MM - px(4), SQUARE_MM - px(4)); ctx.restore();
            }
        }
        /** a thing put on a square: true when it went down, else the child is told why (in place, JD-15) */
        function put(id, sq) {
            const r = putThing(things(), id, sq);
            if (r.why) { say(r.why === 'full' ? 'play.note.full' : 'play.note.far'); return false; }
            setThings(r.list);
            drawTray();
            redraw();
            return true;
        }
        const floor = P.floor = {
            down(x, y) {
                if (!P.play) { return false; }
                const st = start(), sq = squareOf({ x, y }, st);
                if (P.held) { const id = P.held; hold(null); put(id, sq); return true; }
                // a press on the robot's body is the robot's (to drag it), as measure.js' ruler leaves it (review r1 n11)
                const p = pose(), a = api(), f = a && a.front ? a.front() : 0;
                if (p && num(f) && Math.hypot(x - p.x, y - p.y) < f) { return false; }
                const t = thingAt(things(), sq);
                if (!t) { return false; }
                P.grab = { id: t.id, from: sq, sq, moved: false };
                redraw();
                return true;
            },
            move(x, y) {
                const g = P.grab;
                if (!g) { return; }
                const sq = squareOf({ x, y }, start());
                if (!same(sq, g.sq)) { g.sq = sq; g.moved = true; redraw(); }
            },
            up() {
                const g = P.grab;
                if (!g) { return; }
                P.grab = null;
                if (!g.moved || same(g.sq, g.from)) {
                    // a tap on a thing takes it away (a press that came back to its own square is a tap too)
                    if (!g.moved) { setThings(takeThing(things(), g.from)); drawTray(); }
                    redraw();
                    return;
                }
                const r = putThing(takeThing(things(), g.from), g.id, g.sq);
                if (r.why) { say(r.why === 'full' ? 'play.note.full' : 'play.note.far'); } else { setThings(r.list); }
                drawTray();
                redraw();
            },
        };

        /* ---- the tray: a thing held (a tap), or dragged onto the floor ---- */
        function hold(id) {
            P.held = id;
            for (const b of doc.querySelectorAll('#jrPlayTray [data-thing]')) { b.setAttribute('aria-pressed', String(b.getAttribute('data-thing') === id)); }
            const putBtn = $('jrPlayPut');
            if (putBtn) { putBtn.hidden = !id; }
        }
        function ghost(id, x, y) {
            let g = $('jrPlayGhost');
            if (!id) { if (g) { g.remove(); } return; }
            const FP = pictures();
            if (!g) { g = el('div', { id: 'jrPlayGhost', class: 'jr-play-ghost', 'aria-hidden': 'true', html: FP ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' + FP.svg(id, 0, 0, 100) + '</svg>' : '' }); doc.body.append(g); }
            g.style.left = (x - 28) + 'px';
            g.style.top = (y - 28) + 'px';
        }
        function thingDown(e) {
            const id = e.currentTarget.getAttribute('data-thing');
            P.press = { id, x: e.clientX, y: e.clientY, moved: false };
            try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* jsdom, an old host */ }
        }
        function thingMove(e) {
            const pr = P.press;
            if (!pr) { return; }
            if (!pr.moved && Math.hypot(e.clientX - pr.x, e.clientY - pr.y) >= DRAG_PX) { pr.moved = true; }
            if (pr.moved) { ghost(pr.id, e.clientX, e.clientY); }
        }
        function thingUp(e) {
            const pr = P.press;
            if (!pr || !pr.moved) { return; }
            ghost(null);
            const a = api(), w = a && a.toWorld ? a.toWorld(e.clientX, e.clientY) : null;
            // a drag let go off the floor puts nothing down (the thing stays in the tray)
            if (w && num(w.x) && num(w.y)) { hold(null); put(pr.id, squareOf(w, start())); }
        }
        function thingClick(e) {
            const pr = P.press;
            P.press = null;
            if (pr && pr.moved) { return; }      // a drag's end, not a tap
            const id = e.currentTarget.getAttribute('data-thing');
            hold(P.held === id ? null : id);
        }
        function putAhead() {
            const p = pose();
            if (!P.held || !p) { return; }
            const id = P.held;
            hold(null);
            put(id, ahead(p, start()));
        }
        function clearAll() {
            setThings([]);
            hold(null);
            drawTray();
            redraw();
        }

        /* ---- the empty floor's picture card (lane floor17-1222q; src/junior/floorCards.js): the card the pair chose stays
         * beside its program, as the page's one step card, whose speaker says its words; no number and no other card ---- */
        function drawCard() {
            const box = $('jrCards'), card = box && box.querySelector('.jr-card');
            if (!P.empty || !P.open.floorCard || !card) { return; }
            let media = '';
            try { media = JSON.parse(($('cfg') || {}).textContent || '{}').junior.media || ''; } catch (e) { /* no picture: the words and their speaker stay */ }
            for (const b of box.querySelectorAll('#jrCardPrev, #jrCardNext')) { b.hidden = true; }
            const n = card.querySelector('.jr-card-n');
            if (n) { n.remove(); }
            if (media) { card.prepend(el('img', { class: 'jr-floor-card', alt: '', src: media.replace(/blockly\/media\/$/, 'junior/floor/') + P.open.floorCard + '.svg' })); }
        }

        /* ---- the slots ---- */
        function drawButton() {
            const box = page.slot('play');
            if (!box) { return; }
            box.replaceChildren();
            const out = !!P.open && !P.play && P.open.lessonPage === true;
            doc.body.classList.toggle('jr-way-back', out);
            if (P.empty && P.open.floorBack === null) { return; }   // nowhere to go back to: the teacher leaves by the gear
            if (out) {
                box.append(btn('jrLessonPage', 'lesson', 'control.lesson-page', () => {
                    page.saveNow();
                    // a sound recording still going is finished and sent first (record.js; phone449-1223p)
                    const rec = win.__evnJuniorRecord, go = () => page.post({ type: 'junior-lesson-page' });
                    if (rec && rec.state !== 'idle' && rec.finished) { rec.finished().then(go); } else { go(); }
                }, { disabled: P.running }));
            }
            if (P.play) {
                // lane floor17-1222q: the empty floor's way back is the list of lessons, and it is large
                // (in VS Code, `floorBack` 'lesson', it is the lesson opened last)
                const all = P.empty && P.open.floorBack !== 'lesson';
                box.append(btn('jrPlayBack', all ? 'lessons' : 'lesson', all ? 'control.back-to-lessons' : 'control.back-to-lesson', () => page.post({ type: 'junior-play', on: false }),
                    { disabled: P.running, class: P.empty ? 'jr-btn jr-play-out' : 'jr-btn' }));
            } else if (P.playable && P.on && done()) {
                box.append(btn('jrPlayBtn', 'play', 'control.play', () => page.post({ type: 'junior-play', on: true }), { disabled: P.running }));
            }
        }
        function drawTray() {
            const box = page.slot('play-tray');
            if (!box) { return; }
            box.replaceChildren();
            if (!P.play) { return; }
            const FP = pictures();
            box.setAttribute('role', 'group');
            box.setAttribute('aria-label', T('play.tray'));
            const row = THINGS.filter((id) => !FP || FP.PICTURES[id]).map((id) => el('button', {
                type: 'button', class: 'jr-btn jr-play-thing', 'data-thing': id, 'aria-pressed': String(P.held === id), 'aria-label': T('play.thing.' + id), title: T('play.thing.' + id),
                html: FP ? '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' + FP.svg(id, 0, 0, 100) + '</svg>' : '',
                onpointerdown: thingDown, onpointermove: thingMove, onpointerup: thingUp, onpointercancel: () => { P.press = null; ghost(null); }, onclick: thingClick,
            }));
            box.append(el('div', { class: 'jr-play-tray' }, ...row,
                btn('jrPlayPut', 'put', 'control.play-put', putAhead, { hidden: !P.held }),
                btn('jrPlayClear', 'clear', 'control.play-clear', clearAll, { hidden: !things().length })));
        }
        function drawSwitch() {
            const box = page.slot('teacher-play');
            if (!box) { return; }
            box.replaceChildren(el('div', { class: 'jr-switch' },
                el('button', { type: 'button', id: 'jrPlaySwitch', class: 'jr-tbtn', role: 'switch', 'aria-checked': String(!!P.on), onclick: () => page.post({ type: 'junior-setting', name: 'play', on: !P.on }) },
                    el('span', {}, T('teacher.play')), el('span', { class: 'jr-switch-state' }, T(P.on ? 'teacher.on' : 'teacher.off'))),
                el('p', { class: 'jr-teacher-why' }, T('teacher.play.note'))));
        }

        function mount(m) {
            P.open = m;
            P.play = !!m && m.playFloor === true;
            P.empty = P.play && m.emptyFloor === true;
            P.playable = !!m && m.playable === true;
            P.on = !m || m.play !== false;
            P.pair = m && typeof m.keepPair === 'string' ? m.keepPair : null;
            P.held = null; P.grab = null; P.press = null; P.running = false;
            ghost(null);
            const a = api();
            // the play floor holds sim.js' one overlay and floor (its manifest leaves measure.js' tools off); on a lesson
            // they are measure.js', which set them in its own 'open' (it loads first)
            if (P.play) {
                if (a && a.overlay) { a.overlay(overlay); }
                if (a && a.floor) { a.floor(floor); }
            } else if (!win.evnJuniorMeasure) {
                if (a && a.overlay) { a.overlay(null); }
                if (a && a.floor) { a.floor(null); }
            }
            drawButton();
            drawTray();
            drawSwitch();
            drawCard();
        }
        function unmount() {
            const a = api();
            if (P.play) {
                if (a && a.overlay) { a.overlay(null); }
                if (a && a.floor) { a.floor(null); }
            }
            ghost(null);
            P.open = null; P.play = false; P.empty = false; P.held = null; P.grab = null; P.press = null;
            // the layout closed: the things go with it (kept only while Junior mode stays open)
            KEPT.clear();
            DONE.clear();
        }

        page.on('open', mount);
        page.on('close', unmount);
        page.on('program', (m) => { if (m && !m.pick) { P.pair = m.pair === undefined ? null : m.pair; P.grab = null; drawButton(); drawTray(); redraw(); } });
        page.on('settings', (m) => { P.on = !m || m.play !== false; drawButton(); drawSwitch(); });
        page.on('run', () => { P.running = true; hold(null); drawButton(); });
        page.on('done', (m) => {
            const mine = P.running;
            P.running = false;
            // a lesson with no check and no Run challenge: its work is a Run of the page's that ended well (a Stop's
            // KeyboardInterrupt, or any error, is not)
            if (mine && !(m && m.err) && workOf(P.open).run) { workDone(); }
            drawButton();
        });
        page.on('check-face', (face) => { if (face === 'happy' && workOf(P.open).check) { workDone(); } });
        page.on('ch-faces', (m) => { if (m && m.passed === true && workOf(P.open).challenge) { workDone(); } });
        return P;
    }

    return { THINGS, MAX_THINGS, REACH, SQUARE_MM, DRAG_PX, ICON, squareOf, centreOf, inReach, putThing, takeThing, thingAt, ahead, rects, workOf, attach, _kept: KEPT, _done: DONE };
}));
