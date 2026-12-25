/* The real robot on the Junior page (lane jrpage16-1222q; docs/curriculum/JR_DESIGN.md JD-11; #421.7, #425.4).
 *
 *   - slot('real-robot'), among the robot's tools, away from Run, only where this window can reach a robot (`sendWay`; never on
 *     the lessons site): *Name the robot* (the name is said back and used in the sent note) and, with the teacher's switch
 *     on, *Send to robot*;
 *   - slot('teacher-robot'), behind the gear, only there too: the switch, off at first;
 *   - #jrNamePad, the letters a child names the robot with, by a tap, the switch scan or the keyboard.
 * A Send never starts a motor (src/juniorRobot.ts): the note says what the pair does next, and the robot's own button
 * starts the program. The page's Stop (page.js stop()) is told to be ready whenever the switch is on.
 * The extension's side is src/junior/juniorPage.ts: `junior-robot-send {source, seq}`, `junior-robot-stop {sim}` and
 * `junior-robot-name {name}`, answered by `junior-robot {op, state, why}` and `junior-robot-names {names}`. The names are
 * this computer's only. Every word is src/junior/strings.js' by key.
 *
 * Node (scripts/test_junior_page.js --only jrpage16): require('./robot.js') gives NAME_MAX, KEYS, push, noteOf, attach.
 */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) { module.exports = api; } else {
        root.evnJuniorRobot = api;
        if (root.evnJuniorPage) { api.attach(root, root.evnJuniorPage); }
    }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    /** a name's length (src/junior/juniorPage.ts ROBOT_NAME_MAX) */
    const NAME_MAX = 10;
    const KEYS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('');
    /** `name` with `ch` at its end ('' takes the last one off); a name too long, or a space at its start or twice, stays */
    function push(name, ch) {
        if (ch === '') { return name.slice(0, -1); }
        if (name.length >= NAME_MAX || (ch !== ' ' && KEYS.indexOf(ch) < 0) || (ch === ' ' && (!name || name.endsWith(' ')))) { return name; }
        return name + ch;
    }
    /** the note of an answer: [picture, key], or null (a Stop with no robot on a cable, of a run on the screen) */
    function noteOf(m, named) {
        if (m.op === 'stop') {
            if (m.state === 'stopped') { return ['robot', 'robot.stopped']; }
            return m.state === 'none' && m.sim ? null : ['off', 'robot.off'];
        }
        return { sent: ['robot', named ? 'robot.sent-named' : 'robot.sent'], stopped: ['robot', 'robot.not-sent'], none: ['cable', 'robot.none'], busy: ['no', 'robot.busy'],
            teacher: ['no', 'robot.teacher'] }[m.state] || ['no', 'robot.failed'];
    }

    const svg = (inner) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + inner + '</svg>';
    const BOT = '<circle cx="8" cy="20" r="2.4" fill="#111518"/><circle cx="18" cy="20" r="2.4" fill="#111518"/><rect x="4.5" y="11" width="17" height="8" rx="2" fill="#f4f5f6" stroke="#111518" stroke-width="1.4"/>';
    const ICON = {
        // an arrow into the robot
        send: BOT + '<path d="M13 1.5v7M9.8 5.8L13 9l3.2-3.2" fill="none" stroke="#111518" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
        // the robot with a name tag
        name: BOT + '<rect x="6" y="2" width="14" height="7" rx="1.5" fill="#fff" stroke="#111518" stroke-width="1.4"/><path d="M9 5.5h8" stroke="#111518" stroke-width="1.6"/>',
        robot: BOT + '<path d="M9 14.5l2.5 2.5 5-5" fill="none" stroke="#111518" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
        cable: BOT + '<path d="M13 11V6q0-3-4-3H3" fill="none" stroke="#111518" stroke-width="2"/><rect x="1" y="1" width="5" height="4" rx="1" fill="#fff" stroke="#111518" stroke-width="1.3"/>',
        // the power sign
        off: '<path d="M7 6.5a8 8 0 1 0 10 0" fill="none" stroke="#111518" stroke-width="2.4" stroke-linecap="round"/><path d="M12 3v8" stroke="#111518" stroke-width="2.4" stroke-linecap="round"/>',
        no: '<circle cx="12" cy="12" r="10" fill="#f4f5f6" stroke="#111518" stroke-width="1.3"/><path d="M8 8l8 8M16 8l-8 8" stroke="#111518" stroke-width="2.4" stroke-linecap="round"/>',
        del: '<path d="M8 5h13v14H8l-6-7z" fill="#f4f5f6" stroke="#111518" stroke-width="1.4"/><path d="M12 9l5 6M17 9l-5 6" stroke="#111518" stroke-width="1.6"/>',
        yes: '<path d="M4 13l5 5L20 6" fill="none" stroke="#111518" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
        close: '<path d="M6 6l12 12M18 6L6 18" stroke="#111518" stroke-width="2.6" stroke-linecap="round"/>',
    };

    function attach(win, page) {
        const doc = win.document;
        const T = (k, v) => page.text(k, v);
        const P = { on: false, way: false, names: {}, pair: '', sending: false, seq: 0, typed: '' };
        const el = (tag, at, ...kids) => {
            const e = doc.createElement(tag);
            for (const [k, v] of Object.entries(at || {})) {
                if (k === 'html') { e.innerHTML = v; } else if (k.startsWith('on')) { e.addEventListener(k.slice(2), v); } else if (typeof v === 'boolean') { e[k] = v; } else { e.setAttribute(k, v); }
            }
            e.append(...kids);
            return e;
        };
        const btn = (id, icon, label, onclick, at) => el('button', Object.assign({ type: 'button', class: 'jr-btn', id, 'aria-label': label, title: label, html: svg(ICON[icon]), onclick }, at || {}));
        const name = () => P.names[P.pair] || '';

        function draw() {
            const box = page.slot('real-robot');
            if (!box) { return; }
            // lane jrsite17-1222q: where no robot can be reached (the lessons site) there is none to name
            if (!P.way) { box.replaceChildren(); closePad(false); return; }
            const label = name() ? T('robot.name.is', { NAME: name() }) : T('robot.name');
            const tag = btn('jrName', 'name', label, openPad);
            if (name()) { tag.classList.add('jr-named'); tag.append(el('span', { class: 'jr-robot-name' }, name())); }
            const kids = [tag];
            if (P.on) { kids.push(btn('jrSend', 'send', T('robot.send'), send, { disabled: P.sending, 'aria-busy': String(P.sending) })); }
            const had = doc.activeElement && box.contains(doc.activeElement) ? doc.activeElement.id : null;
            box.replaceChildren(...kids);
            if (had) { const b = doc.getElementById(had); if (b && !b.disabled) { b.focus(); } }
        }
        function drawSwitch() {
            const box = page.slot('teacher-robot');
            if (!box) { return; }
            box.replaceChildren(...(P.way ? [el('div', { class: 'jr-switch' },
                el('button', { type: 'button', id: 'jrSendSwitch', class: 'jr-tbtn', role: 'switch', 'aria-checked': String(P.on), onclick: () => page.post({ type: 'junior-setting', name: 'send', on: !P.on }) },
                    el('span', {}, T('robot.send')), el('span', { class: 'jr-switch-state' }, T(P.on ? 'teacher.on' : 'teacher.off'))),
                el('p', { class: 'jr-teacher-why' }, T('teacher.robot.note')))] : []));
        }
        function settings(m) {
            P.way = !!m && m.sendWay === true;
            P.on = P.way && m.send === true;
            page.robotStop(P.on);
            draw(); drawSwitch();
        }

        function send() {
            if (!P.on || P.sending) { return; }
            const source = page.uploadSource();     // null: not now, the page has said why
            if (!source) { return; }
            P.sending = true;
            P.seq++;
            draw();
            page.note(svg(ICON.send), 'robot.sending');
            page.post({ type: 'junior-robot-send', source, seq: P.seq });
        }
        function answer(m) {
            // the answer to another pair's send, or another lesson's: its note would name this one's robot and program
            if (m.op === 'send' && m.seq !== P.seq) { return; }
            if (m.op === 'send') { P.sending = false; if (m.why) { page.teacherWhy(String(m.why)); } draw(); }
            const n = noteOf(m, !!name());
            if (n) { page.note(svg(ICON[n[0]]), n[1], { NAME: name() }); }
        }

        /* ---- the name pad ---- */
        const pad = () => doc.getElementById('jrNamePad');
        function openPad() { P.typed = name(); drawPad(); const f = pad().querySelector('[data-letter]'); if (f) { f.focus(); } }
        function closePad(back) { const o = pad(); if (o) { o.hidden = true; o.replaceChildren(); } if (back === false) { return; } const b = doc.getElementById('jrName'); if (b) { b.focus(); } }
        function key(ch) {
            P.typed = push(P.typed, ch);
            const show = doc.getElementById('jrNameShown');
            if (show) { show.textContent = P.typed; }
        }
        function keep() { page.post({ type: 'junior-robot-name', name: P.typed.trim() }); closePad(); }
        function drawPad() {
            const o = pad();
            if (!o) { return; }
            o.replaceChildren(el('div', { class: 'jr-pin jr-name-pad' },
                el('div', { class: 'jr-pin-title', id: 'jrNameTitle' }, T('robot.name.ask')),
                el('div', { class: 'jr-name-shown', id: 'jrNameShown', role: 'status', 'aria-live': 'polite' }, P.typed),
                el('div', { class: 'jr-name-keys' }, ...KEYS.map((c) => el('button', { type: 'button', class: 'jr-btn jr-key', 'data-letter': c, onclick: () => key(c) }, c))),
                el('div', { class: 'jr-row' }, btn('jrNameCancel', 'close', T('robot.name.leave'), closePad), btn('jrNameSpace', 'name', T('robot.name.space'), () => key(' '), { html: svg('<path d="M4 9v6h16V9" fill="none" stroke="#111518" stroke-width="2.4"/>') }),
                    btn('jrNameDel', 'del', T('pad.delete'), () => key('')), btn('jrNameKeep', 'yes', T('robot.name.keep'), keep))));
            o.hidden = false;
            o.onkeydown = (e) => {
                if (e.ctrlKey || e.metaKey || e.altKey) { return; }
                const c = e.key.length === 1 && e.key !== ' ' ? e.key.toUpperCase() : e.key === 'Backspace' ? '' : null;
                if (e.key === 'Escape') { closePad(); } else if (c !== null && (c === '' || KEYS.indexOf(c) >= 0)) { key(c); } else { return; }
                e.preventDefault(); e.stopPropagation();
            };
        }

        page.on('open', (m) => { P.seq++; P.names = (m && m.robotNames) || {}; P.pair = ''; P.sending = false; P.typed = ''; settings(m); });
        page.on('settings', settings);
        page.on('close', () => { P.on = false; page.robotStop(false); });
        page.on('program', (m) => { if (P.pair !== (m.pair || '')) { P.pair = m.pair || ''; P.seq++; P.sending = false; } draw(); });
        page.on('message', (m) => {
            if (m.type === 'junior-robot') { answer(m); }
            if (m.type === 'junior-robot-names') { P.names = m.names || {}; draw(); if (name()) { page.note(svg(ICON.name), 'robot.name.is', { NAME: name() }); } }
        });
        page.on('robot-stop', (sim) => { if (P.on) { page.post({ type: 'junior-robot-stop', sim: !!sim }); } });
        return P;
    }

    return { NAME_MAX, KEYS, push, noteOf, attach };
}));
