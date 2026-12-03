/* The recorded answer on the Junior page (docs/curriculum/JR_DESIGN.md JD-12; increment JR7; owner OQ 1342 (a), ruled
 * 2026-11-21: "Record where allowed").
 *
 * Every G1-G2 lesson 10's alternative Proof is "a recorded explanation in Junior mode". A lesson whose `junior:` says
 * `record: true` gets a Record control in the page's slot('record') (media/junior/page.js):
 *   - **where the host grants the microphone** (JR8's standalone page; a browser tab): the child taps the microphone,
 *     speaks, taps the square to stop (two minutes at most); MediaRecorder makes the file, the page plays it back with
 *     Web Audio (the panel's policy has no media-src, and none is needed), and the bytes go to the extension's side
 *     (`junior-record-save`, src/junior/juniorRecord.ts), which keeps them in the pair's recordings folder on the device;
 *   - **elsewhere** (every VS Code webview: the workbench's two webview frames delegate no microphone, so the frame's
 *     permissions policy refuses it; the row is scripts/test_junior_record.js'), the control is the "your teacher
 *     records it" picture: the teacher records the answer with the device's own recorder app and hands the file in by
 *     the teacher's route, behind the gear's press and PIN (*Add a recording*, slot('teacher-record')): a file input on
 *     the page, so the device's own picker opens on every host (VS Code's open dialog cannot reach the device's files in
 *     the browser IDE, review jr7_r1 B1), and the bytes go to the host (`junior-record-add`), which checks them.
 * The teacher deletes (owner OQ 1730 (a), 2026-11-22): behind the gear, *Delete* beside each recording and *Delete this
 * lesson's recordings*, each asked first here (*Delete* / *Keep*, as *Start fresh* asks), then the host deletes for good
 * (`junior-record-delete`, `junior-record-delete-lesson`); the pane says the recorder app keeps its own copy. A recording
 * this page still holds (the last one made, for *Hear your answer*) is dropped when the host says any went.
 * Recordings stay on the device (OD-08): this file makes no network request of any kind (no fetch, XHR, socket, beacon
 * or upload: a row reads this file for them and one watches the browser's requests); its only way out is the panel's
 * postMessage to the extension's side, which writes under the projects folder.
 *
 * The probe (JD-12: "JR7's first row probes it on each host before any UI is built"): probe(win) reads, without asking
 * anything, the page's secure context, getUserMedia, MediaRecorder and the frame's permissions policy for `microphone`
 * (document.permissionsPolicy / featurePolicy where the browser has one). A host it cannot judge (no policy API) is
 * tried at the first tap; a refusal there (NotAllowedError, no microphone) turns the control into the teacher's route
 * for the layout's life. The page tells the host what it found (`junior-record-probe`), for the teacher's log.
 *
 * Every word is src/junior/strings.js' by key (page.text). Node (scripts/test_junior_record.js): require('./record.js')
 * gives the pure parts (probe, pickMime, toBase64, fromBase64, MAX_MS, MAX_BYTES, MIMES) and attach(win, page).
 */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) { module.exports = api; } else {
        root.evnJuniorRecord = api;
        if (root.evnJuniorPage) { api.attach(root, root.evnJuniorPage); }
    }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    /** a recording stops by itself after two minutes (a lesson 10's explanation is a sentence or two) */
    const MAX_MS = 120 * 1000;
    /** and at this many bytes (src/junior/juniorRecord.ts MAX_RECORDING: the host refuses more) */
    const MAX_BYTES = 4 * 1024 * 1024;
    /** MediaRecorder's types, in the order tried (src/junior/juniorRecord.ts extOfMime keeps each) */
    const MIMES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
    /** how often the seconds shown while recording are drawn */
    const TICK_MS = 250;
    /** a Stop tapped sooner is not taken (a double tap on Record), and a recording shorter is not kept (review jr7_r1 S3) */
    const MIN_MS = 800;
    /** the recorder's rate: two minutes of speech is then about 0.5 MB, far under MAX_BYTES (review jr7_r1 S5) */
    const BITS_PER_SECOND = 32000;
    /** a recorder app's file the teacher adds: at most this many bytes (src/junior/juniorRecord.ts MAX_ADDED) */
    const MAX_ADDED = 32 * 1024 * 1024;
    /** the files the teacher's picker offers (juniorRecord.ts AUDIO_TYPES' extensions) */
    const ACCEPT = 'audio/*,.webm,.ogg,.oga,.opus,.m4a,.mp4,.aac,.mp3,.wav,.flac,.3gp,.amr';

    /** What this host allows, asking nothing: { ok, why }. `why`: 'policy-allows' (the frame's policy delegates the
     *  microphone: a tap may still be refused), 'unknown' (no policy API to read: the first tap tells), or the refusal:
     *  'insecure', 'no-api', 'no-recorder', 'policy'. */
    function probe(win) {
        const nav = (win && win.navigator) || {};
        if (!win || win.isSecureContext !== true) { return { ok: false, why: 'insecure' }; }
        if (!nav.mediaDevices || typeof nav.mediaDevices.getUserMedia !== 'function') { return { ok: false, why: 'no-api' }; }
        if (typeof win.MediaRecorder !== 'function') { return { ok: false, why: 'no-recorder' }; }
        const doc = win.document || {};
        const pol = doc.permissionsPolicy || doc.featurePolicy;
        if (pol && typeof pol.allowsFeature === 'function') {
            return pol.allowsFeature('microphone') ? { ok: true, why: 'policy-allows' } : { ok: false, why: 'policy' };
        }
        return { ok: true, why: 'unknown' };
    }

    /** the first of MIMES this MediaRecorder makes, or '' (its own default) */
    function pickMime(MR) {
        if (!MR || typeof MR.isTypeSupported !== 'function') { return ''; }
        for (const m of MIMES) { try { if (MR.isTypeSupported(m)) { return m; } } catch (e) { /* the next */ } }
        return '';
    }

    function toBase64(bytes, btoaFn) {
        let bin = '';
        for (let i = 0; i < bytes.length; i += 0x8000) { bin += String.fromCharCode.apply(null, Array.prototype.slice.call(bytes.subarray(i, i + 0x8000))); }
        return btoaFn(bin);
    }
    function fromBase64(s, atobFn) {
        const bin = atobFn(String(s || ''));
        const b = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) { b[i] = bin.charCodeAt(i); }
        return b;
    }

    /* ---- the pictures (24-unit, wordless) ---- */
    const ICON = {
        mic: '<rect x="9" y="3" width="6" height="11" rx="3" fill="#e4572e" stroke="#111518" stroke-width="1.3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M8.5 21h7" fill="none" stroke="#111518" stroke-width="1.6"/>',
        stop: '<circle cx="12" cy="12" r="10" fill="#fde2e2" stroke="#111518" stroke-width="1.3"/><rect x="8" y="8" width="8" height="8" rx="1" fill="#d7263d"/>',
        hear: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="#2e86ab" stroke="#111518" stroke-width="1.3"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="#111518" stroke-width="1.6"/>',
        ask: '<rect x="12" y="3" width="5" height="9" rx="2.5" fill="#e4572e" stroke="#111518" stroke-width="1.2"/><path d="M10 10a4.5 4.5 0 0 0 9 0M14.5 14.5v2" fill="none" stroke="#111518" stroke-width="1.4"/><circle cx="6" cy="13" r="2.6" fill="#f3a712" stroke="#111518" stroke-width="1.2"/><path d="M2 21c0-3 2-5 4-5s4 2 4 5z" fill="#29335c" stroke="#111518" stroke-width="1.2"/>',
    };
    const svg = (name) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICON[name] + '</svg>';

    /**
     * The Record control on a page (page = media/junior/page.js' API: on, slot, post, text, note). Returns the state, for
     * the rows. Idempotent per window.
     */
    function attach(win, page) {
        if (win.__evnJuniorRecord) { return win.__evnJuniorRecord; }
        const R = {
            win, page, doc: win.document,
            on: false, lesson: null, pair: null, ready: false, probe: null, refused: null,
            state: 'idle', stream: null, rec: null, chunks: [], bytes: 0, owner: null, started: 0, timer: null, stopAt: null,
            last: null, list: [], playing: null, ac: null, pendingPlay: null, teacherNote: '', track: null,
            /** the teacher's Delete waiting for its answer (OQ 1730 (a)): { scope: 'one', file } or { scope: 'lesson' } */
            delAsk: null,
        };
        win.__evnJuniorRecord = R;
        const T = (k, v) => page.text(k, v);
        const el = (tag, attrs, ...kids) => {
            const e = R.doc.createElement(tag);
            for (const [k, v] of Object.entries(attrs || {})) {
                if (v === undefined || v === null || v === false) { continue; }
                if (k.startsWith('on') && typeof v === 'function') { e.addEventListener(k.slice(2), v); } else if (k === 'html') { e.innerHTML = v; } else { e.setAttribute(k, v === true ? '' : String(v)); }
            }
            for (const k of kids) { if (k !== null && k !== undefined) { e.append(k); } }
            return e;
        };
        const btn = (id, icon, key, onclick, extra) => el('button', Object.assign({ type: 'button', id, class: 'jr-btn jr-rec-btn', 'aria-label': T(key), title: T(key), html: svg(icon), onclick }, extra || {}));
        const refusedWhy = () => (R.refused || (R.probe && !R.probe.ok ? R.probe.why : null));

        page.on('open', (m) => {
            // a recording still going when another lesson opens is finished and kept as its own lesson's and pair's
            finish();
            R.on = !!(m && m.manifest && m.manifest.record === true);
            R.lesson = m ? m.lesson : null;
            R.pair = null; R.ready = false; R.last = null; R.list = []; R.refused = null; R.teacherNote = ''; R.delAsk = null;
            if (!R.on) { draw(); return; }
            R.probe = probe(win);
            page.post({ type: 'junior-record-probe', ok: R.probe.ok, why: R.probe.why });
            draw();
        });
        page.on('program', (m) => {
            if (!R.on) { return; }
            // a recording made for one pair is finished and kept as that pair's before the next pair's program shows
            if (R.state === 'recording' || R.state === 'asking') { finish(); }
            R.pair = m && typeof m.pair === 'string' ? m.pair : null;
            R.ready = !!(m && typeof m.text === 'string');
            // review jr-small_r1 N4: the teacher's last note (Deleted / Added) was the other pair's
            R.last = null; R.list = []; R.delAsk = null; R.teacherNote = '';
            if (R.ready) { page.post({ type: 'junior-record-list' }); }
            draw();
        });
        page.on('close', () => { finish(); R.on = false; });
        page.on('message', (m) => {
            switch (m && m.type) {
                // only the shown lesson's and pair's list (review jr7_r1 N1: a list answered for the pair before a switch)
                case 'junior-recordings': if (m.lesson === R.lesson && (m.pair === undefined ? null : m.pair) === R.pair) { R.list = Array.isArray(m.list) ? m.list : []; draw(); } return;
                case 'junior-record-saved': page.note(svg('mic'), 'record.note.saved'); return;
                case 'junior-record-refused': R.last = null; page.note('no', 'record.note.not-kept'); draw(); return;
                case 'junior-record-data': gotData(m); return;
                case 'junior-record-added':
                    R.teacherNote = [m.n ? T('teacher.record.added', { N: m.n }) : '', m.refused && m.refused.length ? T('teacher.record.refused', { NAMES: m.refused.join(', ') }) : ''].filter(Boolean).join(' ');
                    draw(); return;
                case 'junior-record-opened': if (!m.ok) { R.teacherNote = T('teacher.record.open-failed'); draw(); } return;
                case 'junior-record-deleted': deleted(m); return;
            }
        });

        /* ---- the child's control (slot 'record') ---- */
        function draw() {
            const box = page.slot('record');
            if (box) {
                box.replaceChildren();
                if (R.on) {
                    if (refusedWhy()) {
                        box.append(btn('jrRecAsk', 'ask', 'control.record-ask', () => page.note(svg('ask'), 'record.note.ask-teacher')));
                    } else {
                        const rec = R.state === 'recording';
                        // the name says what a tap does (Record / Stop recording); no aria-pressed beside it (review jr7_r1 N2)
                        box.append(btn('jrRec', rec ? 'stop' : 'mic', rec ? 'control.record-stop' : 'control.record', rec ? stopTap : start,
                            { class: 'jr-btn jr-rec-btn' + (rec ? ' jr-rec-on' : ''), disabled: R.state === 'asking' || R.state === 'saving' }));
                        if (rec) { box.append(el('span', { class: 'jr-rec-time', id: 'jrRecTime', 'aria-hidden': 'true' }, String(Math.floor((Date.now() - R.started) / 1000)))); }
                    }
                    if (R.last || R.list.length) {
                        box.append(btn('jrRecPlay', 'hear', 'control.record-play', playLatest, { disabled: R.state === 'recording' }));
                    }
                }
            }
            drawTeacher();
        }

        async function start() {
            if (!R.on || R.state !== 'idle') { return; }
            if (!R.ready) { page.note('no', 'record.note.no-pair'); return; }
            const owner = { lesson: R.lesson, pair: R.pair };
            R.state = 'asking';
            draw();
            let stream;
            try {
                stream = await win.navigator.mediaDevices.getUserMedia({ audio: true });
            } catch (e) {
                R.state = 'idle';
                refuse((e && e.name) || 'refused');
                return;
            }
            // the layout closed, or another pair came, while the browser asked: nothing is recorded
            if (R.state !== 'asking' || !R.on || owner.lesson !== R.lesson || owner.pair !== R.pair) { stopTracks(stream); if (R.state === 'asking') { R.state = 'idle'; draw(); } return; }
            const mime = pickMime(win.MediaRecorder);
            let rec;
            const o = mime ? { mimeType: mime, audioBitsPerSecond: BITS_PER_SECOND } : { audioBitsPerSecond: BITS_PER_SECOND };
            try { rec = new win.MediaRecorder(stream, o); } catch (e) { stopTracks(stream); R.state = 'idle'; refuse('no-recorder'); return; }
            R.stream = stream; R.rec = rec; R.chunks = []; R.bytes = 0; R.owner = owner; R.started = Date.now();
            rec.ondataavailable = (ev) => {
                if (ev.data && ev.data.size) { R.chunks.push(ev.data); R.bytes += ev.data.size; }
                // stopped before the cap, so what was said is kept (review jr7_r1 S5)
                if (R.bytes > MAX_BYTES * 0.9) { finish(); }
            };
            rec.onstop = () => { void keep(rec, mime, owner); };
            // a microphone that goes away (unplugged, taken by the system) ends the recording as a Stop would (N6)
            const track = stream.getAudioTracks ? stream.getAudioTracks()[0] : null;
            if (track) { track.addEventListener('ended', finish); }
            try { rec.start(1000); } catch (e) {
                // the microphone let go and the control usable again (review jr7_r1 S2)
                stopTracks(stream); R.stream = null; R.rec = null; R.state = 'idle'; refuse('no-recorder'); return;
            }
            R.state = 'recording';
            R.stopAt = setTimeout(finish, MAX_MS);
            R.timer = setInterval(() => { const t = R.doc.getElementById('jrRecTime'); if (t) { t.textContent = String(Math.floor((Date.now() - R.started) / 1000)); } }, TICK_MS);
            page.post({ type: 'junior-record-probe', ok: true, why: 'granted' });
            draw();
        }
        /** the microphone refused at the tap (or none there): the teacher's route for the rest of this layout */
        function refuse(why) {
            R.refused = why === 'NotAllowedError' || why === 'SecurityError' ? 'policy' : why === 'no-recorder' ? 'no-recorder' : 'refused';
            page.post({ type: 'junior-record-probe', ok: false, why: 'refused at the tap: ' + why });
            draw();
            page.note(svg('ask'), 'record.note.ask-teacher');
        }
        function stopTracks(stream) { try { stream.getTracks().forEach((t) => t.stop()); } catch (e) { /* gone */ } }
        /** the child's Stop: not taken before MIN_MS (a double tap on Record would keep nothing said) */
        function stopTap() { if (R.state === 'recording' && Date.now() - R.started >= MIN_MS) { finish(); } }
        /** stop recording; the recorder's stop event keeps what it made */
        function finish() {
            if (R.state === 'asking') { R.state = 'idle'; draw(); return; }
            if (R.state !== 'recording') { clearInterval(R.timer); R.timer = null; return; }
            R.state = 'saving';
            clearInterval(R.timer); clearTimeout(R.stopAt); R.timer = null; R.stopAt = null;
            try { R.rec.stop(); } catch (e) { void keep(R.rec, '', R.owner); }
            // the microphone let go at once (its light off), not when the file is made
            if (R.stream) { stopTracks(R.stream); R.stream = null; }
            draw();
        }
        async function keep(rec, mime, owner) {
            const chunks = R.chunks;
            const ms = Date.now() - R.started;
            R.chunks = []; R.rec = null;
            clearInterval(R.timer); clearTimeout(R.stopAt); R.timer = null; R.stopAt = null;
            const type = (rec && rec.mimeType) || mime || (chunks[0] && chunks[0].type) || '';
            try {
                // a recording too short to hold an answer (a pair switch or a close a moment after the tap) is not kept
                if (ms < MIN_MS) { return; }
                if (!chunks.length) { throw new Error('nothing recorded'); }
                const blob = new win.Blob(chunks, { type });
                const bytes = new Uint8Array(await blob.arrayBuffer());
                if (bytes.length > MAX_BYTES) { throw new Error('too long'); }
                if (owner && owner.lesson === R.lesson && owner.pair === R.pair) { R.last = { bytes, type }; }
                page.post({ type: 'junior-record-save', lesson: owner && owner.lesson, pair: owner && owner.pair, mime: type, ms, data: toBase64(bytes, win.btoa.bind(win)) });
            } catch (e) {
                page.note('no', 'record.note.not-kept');
            } finally {
                R.state = 'idle';
                draw();
            }
        }

        /* ---- playing back: Web Audio from the bytes (no media element, so the panel's policy needs no media-src) ---- */
        /** the AudioContext made and resumed inside the tap, before any round trip to the host: a browser lets audio start
         *  only from a tap (review jr7_r1 S6) */
        function unlock() {
            const AC = win.AudioContext || win.webkitAudioContext;
            if (!AC) { return; }
            try { R.ac = R.ac || new AC(); if (R.ac.state === 'suspended' && R.ac.resume) { void R.ac.resume(); } } catch (e) { /* play() says so */ }
        }
        function playLatest() {
            unlock();
            if (R.last) { play(R.last.bytes); return; }
            const top = R.list[0];
            if (!top) { page.note('no', 'record.note.none'); return; }
            R.pendingPlay = top.file;
            page.post({ type: 'junior-record-play', file: top.file });
        }
        function gotData(m) {
            if (!m.file || m.file !== R.pendingPlay) { if (!m.file && R.pendingPlay) { R.pendingPlay = null; page.note('no', 'record.note.cannot-play'); } return; }
            R.pendingPlay = null;
            play(fromBase64(m.data, win.atob.bind(win)));
        }
        async function play(bytes) {
            const AC = win.AudioContext || win.webkitAudioContext;
            try {
                if (!AC) { throw new Error('no Web Audio'); }
                if (R.playing) { try { R.playing.stop(); } catch (e) { /* ended */ } R.playing = null; }
                R.ac = R.ac || new AC();
                if (R.ac.state === 'suspended' && R.ac.resume) { await R.ac.resume(); }
                const buf = await R.ac.decodeAudioData(bytes.slice().buffer);
                const src = R.ac.createBufferSource();
                src.buffer = buf;
                src.connect(R.ac.destination);
                src.onended = () => { if (R.playing === src) { R.playing = null; } };
                R.playing = src;
                R.lastPlayed = { duration: buf.duration, channels: buf.numberOfChannels };
                src.start();
            } catch (e) {
                R.playError = String((e && e.message) || e);
                page.note('no', 'record.note.cannot-play');
            }
        }

        /* ---- the teacher's Delete (OQ 1730 (a)): asked first, then deleted for good by the host ---- */
        function askDelete(scope, file) { R.delAsk = scope === 'one' ? { scope, file } : { scope: 'lesson' }; draw(); }
        function answerDelete(yes) {
            const a = R.delAsk;
            R.delAsk = null;
            if (yes && a) { page.post(a.scope === 'one' ? { type: 'junior-record-delete', file: a.file } : { type: 'junior-record-delete-lesson' }); }
            draw();
        }
        function deleted(m) {
            const n = Number(m.n) || 0, failed = Array.isArray(m.failed) ? m.failed.filter((x) => typeof x === 'string') : [];
            // a recording gone from the device is not played from this page's memory either
            if (n) {
                R.last = null; R.pendingPlay = null;
                if (R.playing) { try { R.playing.stop(); } catch (e) { /* ended */ } R.playing = null; }
            }
            R.teacherNote = [T('teacher.record.deleted', { N: n }), failed.length ? T('teacher.record.not-deleted', { NAMES: failed.join(', ') }) : ''].filter(Boolean).join(' ');
            draw();
        }

        /* ---- the teacher's route (slot 'teacher-record', behind the gear's press and PIN) ---- */
        function drawTeacher() {
            const box = page.slot('teacher-record');
            if (!box) { return; }
            box.replaceChildren();
            if (!R.on) { return; }
            const why = refusedWhy();
            const rows = R.list.map((r) => el('li', { class: 'jr-rec-row', 'data-file': r.file },
                el('span', {}, r.at.replace(/^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})$/, '$1-$2-$3 $4:$5:$6') + ' (' + T(r.from === 'page' ? 'teacher.record.from.page' : 'teacher.record.from.app') + ')'),
                el('button', { type: 'button', class: 'jr-tbtn', 'data-play': r.file, onclick: () => { unlock(); R.pendingPlay = r.file; page.post({ type: 'junior-record-play', file: r.file }); } }, T('teacher.record.play')),
                el('button', { type: 'button', class: 'jr-tbtn', 'data-open': r.file, onclick: () => page.post({ type: 'junior-record-open', file: r.file }) }, T('teacher.record.open')),
                el('button', { type: 'button', class: 'jr-tbtn jr-danger', 'data-delete': r.file, onclick: () => askDelete('one', r.file) }, T('teacher.record.delete'))));
            const a = R.delAsk;
            const ask = a ? el('div', { class: 'jr-row', id: 'jrRecDelAsk', role: 'alertdialog', 'aria-label': T(a.scope === 'one' ? 'teacher.record.ask.one' : 'teacher.record.ask.lesson') },
                el('span', {}, T(a.scope === 'one' ? 'teacher.record.ask.one' : 'teacher.record.ask.lesson')),
                el('button', { type: 'button', class: 'jr-tbtn jr-danger', id: 'jrRecDelYes', onclick: () => answerDelete(true) }, T('teacher.record.ask.delete')),
                el('button', { type: 'button', class: 'jr-tbtn', id: 'jrRecDelKeep', onclick: () => answerDelete(false) }, T('teacher.record.ask.keep'))) : null;
            box.append(el('section', { class: 'jr-teacher-sec jr-rec-teacher' },
                el('h3', {}, T('teacher.record')),
                el('p', { class: 'jr-teacher-why', id: 'jrRecHow' }, why ? T('teacher.record.app', { WHY: T('teacher.record.why.' + why) }) : T('teacher.record.page')),
                el('button', { type: 'button', id: 'jrRecAdd', class: 'jr-tbtn', disabled: !R.ready, onclick: () => { const f = R.doc.getElementById('jrRecFile'); if (f) { f.value = ''; f.click(); } } }, T('teacher.record.add')),
                el('input', { type: 'file', id: 'jrRecFile', accept: ACCEPT, multiple: true, hidden: true, 'aria-hidden': 'true', tabindex: '-1', onchange: (e) => { void addFiles(e.target.files); } }),
                R.teacherNote ? el('p', { class: 'jr-teacher-why', id: 'jrRecNote' }, R.teacherNote) : null,
                rows.length ? el('ul', { id: 'jrRecList', class: 'jr-rec-list' }, ...rows) : el('p', { class: 'jr-teacher-why', id: 'jrRecList' }, T('teacher.record.none')),
                el('button', { type: 'button', id: 'jrRecDelLesson', class: 'jr-tbtn jr-danger', disabled: !R.ready, onclick: () => askDelete('lesson') }, T('teacher.record.delete-lesson')),
                ask,
                el('p', { class: 'jr-teacher-why', id: 'jrRecAppCopy' }, T('teacher.record.app-copy'))));
        }

        /** the teacher's picked files (the device recorder's), each read here and sent to the host, which checks it */
        async function addFiles(list) {
            const files = [], refused = [];
            for (const f of Array.from(list || [])) {
                if (!f || f.size > MAX_ADDED || !f.size) { refused.push(f ? f.name : ''); continue; }
                try { files.push({ name: f.name, data: toBase64(new Uint8Array(await f.arrayBuffer()), win.btoa.bind(win)) }); } catch (e) { refused.push(f.name); }
            }
            if (refused.length && !files.length) { R.teacherNote = T('teacher.record.refused', { NAMES: refused.join(', ') }); draw(); return; }
            page.post({ type: 'junior-record-add', files, refused });
        }

        return R;
    }

    return { MAX_MS, MAX_BYTES, MAX_ADDED, MIN_MS, BITS_PER_SECOND, MIMES, TICK_MS, ACCEPT, probe, pickMime, toBase64, fromBase64, attach };
}));
