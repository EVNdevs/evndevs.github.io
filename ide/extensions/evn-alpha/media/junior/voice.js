/* The Junior page's words, voice and cues (docs/curriculum/JR_DESIGN.md JD-8, JD-9, JD-14; increment JR5's page half).
 *
 * A module of the Junior page (media/junior/page.js, JR2a), wired through the page's own seams only: its slots
 * ('caption', 'speaker', 'teacher-read-aloud', 'teacher-sounds'), its hooks (on: 'inject', 'open', 'close', 'tap',
 * 'note', 'cards', 'settings', 'robot') and setCue(). Loaded with the page's scripts when the layout opens
 * (src/junior/juniorPage.ts juniorPageCfg); the panel's reader (dist/sim/reader.js, `EVNReader`: src/access/reader.ts)
 * is already on every Simulator panel.
 *
 * - **Captions, always on** (JD-8): every word the page says is shown in the caption slot with its picture, whether or
 *   not it is spoken, and whether or not the device has a voice. A note (page.js note(), a refusal) and a step card are
 *   their own captions on screen, so they are spoken, never shown twice.
 * - **Read aloud on tap** (owner, OQ 1344 (a)): a speaker on each block of the program that has words (a clickable
 *   picture field at its front: a press there still drags the block) and on the step card, the caption and each note (at
 *   its end, jr-ide2); in the
 *   toolbox the block is its own speaker, a tap saying its label as it holds it (JD-8; owner, OQ 1740 (a): no speaker
 *   on a toolbox block); a speaker focused by keyboard or switch says its words. Nothing is spoken by itself
 *   unless the teacher turns on *Read aloud by itself* for the device (`evn.junior.readAloud`, off by default, kept by
 *   the host per device); then a placed block, a card shown and a note are read as they come. Speech is reader.ts': only
 *   a local voice for the page's language, looked up for every utterance (OQ 91, OQ 688); with none, every speaker is
 *   shown crossed, the caption stays and nothing is spoken.
 * - **Generated cues** (owner, OQ 1340 (a)): Web Audio, no files. cue(name) always draws its visual (JD-9) and plays
 *   its sound only when the device's sounds are on (`evn.junior.sounds`, off by default, the teacher's switch), except
 *   a lesson's own: G1.2.3's motor hum and G1.4.6's tone with each flash play while the sounds are off (LESSON_CUES).
 *   Each cue's sound is at most 0.5 s (JD-9); the motor hum is no cue of its own length: it lasts while the wheels turn,
 *   its pitch following their speed from the panel's snapshots (sim.js, through page.js robot()).
 *
 * Every word is src/junior/strings.js' by key (JD-14): this file writes no user-facing literal (a row lints it).
 *
 * Node (scripts/test_junior_page.js): require('./voice.js') gives the pure parts (SOUNDS, LESSON_CUES, allowed,
 * soundLength, humFreq, Sounds) and attach(window), which wires the module to a page on a jsdom window.
 */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) { module.exports = api; } else { root.evnJuniorVoice = api; api.attach(root); }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    /* ---- the pure parts ------------------------------------------------------------------------------------------- */

    /** every moment a cue marks (JD-9) */
    const CUES = ['block-placed', 'block-removed', 'run', 'stop', 'ended', 'happy', 'sad', 'light-on', 'light-off', 'motor'];
    /** JD-9: no cue's sound longer than this (s) */
    const CUE_MAX_S = 0.5;
    /**
     * Each cue's sound (OQ 1340 (a)): notes { f (Hz), t (start, s), d (length, s), type (oscillator), gain (peak) }. A cue
     * with no entry is visual only (a removed block, a sad face, the light going off).
     */
    const SOUNDS = {
        // a soft click on a placed block
        'block-placed': [{ f: 1400, t: 0, d: 0.035, type: 'triangle', gain: 0.12 }],
        // a rising pair on Run (C5 then G5), a falling pair on Stop and at the end
        'run': [{ f: 523.25, t: 0, d: 0.12, type: 'sine', gain: 0.16 }, { f: 783.99, t: 0.13, d: 0.16, type: 'sine', gain: 0.16 }],
        'stop': [{ f: 783.99, t: 0, d: 0.12, type: 'sine', gain: 0.16 }, { f: 523.25, t: 0.13, d: 0.16, type: 'sine', gain: 0.16 }],
        'ended': [{ f: 783.99, t: 0, d: 0.12, type: 'sine', gain: 0.16 }, { f: 523.25, t: 0.13, d: 0.16, type: 'sine', gain: 0.16 }],
        // a short chime on a happy face (C6 and E6, the second a little after)
        'happy': [{ f: 1046.5, t: 0, d: 0.34, type: 'sine', gain: 0.12 }, { f: 1318.5, t: 0.08, d: 0.34, type: 'sine', gain: 0.1 }],
        // a tone with each flash: the light coming on
        'light-on': [{ f: 880, t: 0, d: 0.12, type: 'sine', gain: 0.14 }],
    };
    /** the motor hum: its pitch from the wheels' mean speed (deg/s), off below HUM_FROM (a held wheel's hunt) */
    const HUM = { type: 'triangle', gain: 0.05, f0: 80, perDegS: 0.1, max: 220, from: 5, glide: 0.05 };
    /** the lessons that teach with a sound (owner, OQ 1340 (a)): that cue plays while the device's sounds are off.
     *  G1.2.3 "Watch the robot and listen to the motor"; G1.4.6 "You may hear a sound with each flash" (rows hold each
     *  lesson's words) */
    const LESSON_CUES = { 'G1.2.3': ['motor'], 'G1.4.6': ['light-on'] };
    /** a Stop's falling pair is not played again by the end it brings this soon after (ms) */
    const STOP_ENDED_MS = 1500;
    /** the speaker on a block, in workspace units: a block picture's own size (junior_blocks.js PICTURE_SIZE), 50 px at
     *  the Junior zoom (page.js ZOOM 1.4): over the 44 px target and JD-2's 48 px picture */
    const SPEAKER_SIZE = 36;
    /** a visual cue's pulse (ms) */
    const PULSE_MS = 450;

    /** may cue `name` sound now? the device's sounds on, or the lesson teaches with it */
    function allowed(name, soundsOn, lesson) {
        if (!SOUNDS[name] && name !== 'motor') { return false; }
        if (soundsOn) { return true; }
        const own = LESSON_CUES[String(lesson || '')];
        return !!own && own.indexOf(name) >= 0;
    }
    /** a cue's sound's length (s): its last note's end; 0 for a visual-only cue */
    function soundLength(name) {
        return (SOUNDS[name] || []).reduce((m, n) => Math.max(m, n.t + n.d), 0);
    }
    /** the hum's pitch for the wheels' speeds (deg/s): 0 (silent) while they are still */
    function humFreq(wheels) {
        const w = (Array.isArray(wheels) ? wheels : []).map(Number).filter(Number.isFinite);
        if (!w.length) { return 0; }
        const mean = w.reduce((a, v) => a + Math.abs(v), 0) / w.length;
        if (mean < HUM.from) { return 0; }
        return Math.min(HUM.max, HUM.f0 + HUM.perDegS * mean);
    }

    /** The sounds on a window's Web Audio: made when first wanted, nothing when the window has none */
    function Sounds(win) { this.win = win; this.ctx = null; this.hum = null; }
    Sounds.prototype.context = function () {
        if (!this.ctx) {
            const AC = this.win && (this.win.AudioContext || this.win.webkitAudioContext);
            if (typeof AC !== 'function') { return null; }
            try { this.ctx = new AC(); } catch (e) { return null; }
        }
        // a context made outside a tap starts suspended (the autoplay rule): the next cue, after a tap, resumes it
        if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') { try { void this.ctx.resume(); } catch (e) { /* the next one */ } }
        return this.ctx;
    };
    /** plays cue `name`'s notes; true when it was played */
    Sounds.prototype.play = function (name) {
        const notes = SOUNDS[name];
        const ctx = notes ? this.context() : null;
        if (!ctx) { return false; }
        const t0 = ctx.currentTime;
        for (const n of notes) {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = n.type || 'sine';
            o.frequency.setValueAtTime(n.f, t0 + n.t);
            g.gain.setValueAtTime(0.0001, t0 + n.t);
            g.gain.exponentialRampToValueAtTime(n.gain, t0 + n.t + Math.min(0.01, n.d / 4));
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.t + n.d);
            o.connect(g); g.connect(ctx.destination);
            o.start(t0 + n.t);
            o.stop(t0 + n.t + n.d);
        }
        return true;
    };
    /** the hum at `f` Hz (0: off), gliding to it */
    Sounds.prototype.humTo = function (f) {
        if (!f) {
            const h = this.hum;
            this.hum = null;
            if (h && this.ctx) {
                const t = this.ctx.currentTime;
                try { h.g.gain.setTargetAtTime(0.0001, t, HUM.glide); h.o.stop(t + 4 * HUM.glide); } catch (e) { /* already stopped */ }
            }
            return;
        }
        const ctx = this.context();
        if (!ctx) { return; }
        if (!this.hum) {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = HUM.type;
            o.frequency.setValueAtTime(f, ctx.currentTime);
            g.gain.setValueAtTime(0.0001, ctx.currentTime);
            o.connect(g); g.connect(ctx.destination);
            o.start(ctx.currentTime);
            this.hum = { o, g };
        }
        this.hum.o.frequency.setTargetAtTime(f, ctx.currentTime, HUM.glide);
        this.hum.g.gain.setTargetAtTime(HUM.gain, ctx.currentTime, HUM.glide);
    };

    /* the pictures (wordless SVG): the speaker, and the speaker crossed (no voice on the device) */
    const SPEAKER = '<path d="M3 9h4l5-4v14l-5-4H3z" fill="#f4f5f6" stroke="#111518" stroke-width="1.4" stroke-linejoin="round"/>';
    const WAVES = '<path d="M15 9a4 4 0 0 1 0 6M17.5 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="#111518" stroke-width="1.6" stroke-linecap="round"/>';
    const CROSS = '<path d="M15 9l6 6M21 9l-6 6" stroke="#d7263d" stroke-width="2" stroke-linecap="round"/>';
    const speakerSvg = (voice) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + SPEAKER + (voice ? WAVES : CROSS) + '</svg>';

    /* ---- the module on a page ------------------------------------------------------------------------------------- */

    /**
     * Wire the module to window `win`'s Junior page (win.evnJuniorPage). Returns the module's state (tests read it), or
     * null when the window has no Junior page.
     */
    function attach(win) {
        const P = win && win.evnJuniorPage;
        if (!P || typeof P.on !== 'function') { return null; }
        if (win.__evnJuniorVoice) { return win.__evnJuniorVoice; }
        const V = {
            win, doc: win.document, P, open: null, B: null, lesson: null,
            readAloud: false, sounds: false, voice: false, reader: null, audio: new Sounds(win),
            lastStop: -Infinity, led: null, ledWatch: null, hum: 0, holding: false, played: [], said: [], caption: null, hint: null, wrapped: false, live: false,
        };
        win.__evnJuniorVoice = V;
        const T = (key, values) => (win.evnJuniorStrings ? win.evnJuniorStrings.text(key, values) : key);
        const $ = (sel) => V.doc.querySelector(sel);
        function el(tag, attrs, ...kids) {
            const e = V.doc.createElement(tag);
            for (const [k, v] of Object.entries(attrs || {})) {
                if (v === undefined || v === null || v === false) { continue; }
                if (k.startsWith('on') && typeof v === 'function') { e.addEventListener(k.slice(2), v); } else if (k === 'html') { e.innerHTML = v; } else { e.setAttribute(k, v === true ? '' : String(v)); }
            }
            for (const k of kids) { if (k !== null && k !== undefined) { e.append(k); } }
            return e;
        }

        /* ---- speech (reader.ts: local voices only) ---- */
        function lang() { return (V.doc.documentElement && V.doc.documentElement.lang) || 'en'; }
        function reader() {
            if (V.reader) { return V.reader; }
            const R = win.EVNReader;
            if (!R || typeof R.Reader !== 'function') { return null; }
            const reduced = () => { try { return !!(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
            V.reader = new R.Reader(win, lang(), { voice: () => '', rate: () => 0.9, reduced, changed: () => undefined, noVoice: () => setVoice(false) });
            return V.reader;
        }
        /** the device has a local voice (or not): every speaker shows it */
        function setVoice(ok) {
            V.voice = !!ok;
            for (const b of V.doc.querySelectorAll('#jr .jr-speak')) { drawSpeakerButton(b); }
            const ws = V.P._state && V.P._state.ws;
            if (ws && ws.getAllBlocks) { for (const b of ws.getAllBlocks(false)) { redrawIcon(b); } }
            const fl = ws && ws.getFlyout && ws.getFlyout();
            if (fl && fl.getWorkspace) { for (const b of fl.getWorkspace().getAllBlocks(false)) { redrawIcon(b); } }
        }
        /** speaks `text` (el: the element read, highlighted while it is said) when a local voice is there */
        function speak(text, at) {
            V.said.push(text);
            if (V.said.length > 50) { V.said.shift(); }
            const r = reader();
            if (!r || !text) { return; }
            r.read([{ text, el: at || $('#jrCaption') || V.doc.body }]);
        }
        /**
         * The page says `text`: captioned always (opts.captioned: it is its own caption on screen already), spoken on a tap
         * (opts.tap) or, with the teacher's *Read aloud by itself* on, as it comes.
         */
        function say(text, opts) {
            const o = opts || {};
            if (!text) { return; }
            if (!o.captioned) { caption(text, o.pic); }
            if (o.tap || V.readAloud) { speak(text, o.el); }
        }

        /* ---- the caption (always on) ---- */
        function caption(text, pic) {
            const box = P.slot('caption');
            if (!box) { return; }
            V.caption = text;
            const had = V.doc.activeElement && V.doc.activeElement.id === 'jrCaptionSpeak';
            box.replaceChildren(...[
                speakerButton('jrCaptionSpeak', () => { if (V.caption) { speak(V.caption, $('#jrCaptionText')); } }),
                pic ? el('span', { class: 'jr-caption-pic', 'aria-hidden': 'true' }, pic) : null,
                el('span', { class: 'jr-caption-text', id: 'jrCaptionText' }, text)].filter(Boolean));
            // the caption's speaker rebuilt keeps a keyboard user's focus (review r2 N8)
            if (had) { const b = $('#jrCaptionSpeak'); if (b) { V.refocus = true; b.focus(); V.refocus = false; } }
        }

        /* ---- the speakers ---- */
        function drawSpeakerButton(b) {
            const key = V.voice ? 'control.speaker' : 'control.speaker.none';
            b.innerHTML = speakerSvg(V.voice);
            b.setAttribute('aria-label', T(key));
            b.setAttribute('title', T(key));
            b.classList.toggle('jr-novoice', !V.voice);
        }
        /** a speaker button: a tap says its words, and so does a focus by keyboard or switch (JD-8; review r1 S3), never a
         *  pointer's own focus */
        function speakerButton(id, onclick) {
            const b = el('button', { type: 'button', id, class: 'jr-btn jr-speak', onclick, onfocus: () => { if (V.refocus) { return; } let kb = false; try { kb = b.matches(':focus-visible'); } catch (e) { kb = false; } if (kb) { onclick(); } } });
            drawSpeakerButton(b);
            return b;
        }
        /** the step card's speaker (the 'speaker' slot, beside the cards): reads the card shown */
        function drawCardSpeaker() {
            const box = P.slot('speaker');
            if (!box) { return; }
            const card = $('#jrCards .jr-card');
            box.replaceChildren(card ? speakerButton('jrCardSpeak', () => sayCard(true)) : '');
        }
        function cardText() {
            const t = $('#jrCards .jr-card-text');
            return t ? t.textContent.replace(/\s+/g, ' ').trim() : '';
        }
        function sayCard(tap) { const c = $('#jrCards .jr-card'); if (c) { say(cardText(), { tap, captioned: true, el: c }); } }

        /** a block's spoken label now (junior.js `say` of its fields' values), or '' for a block with none */
        function labelOf(block) {
            const J = win.evnJunior;
            if (!J || !block) { return ''; }
            const c = (J.CATALOGUE || []).find((x) => x.type === block.type);
            // a standard block (G2's word blocks) has no spoken label yet: no speaker, nothing said (review r3 cut S6's
            // reading of their faces: B4, B5; the done-file's Left)
            if (!c || typeof c.say !== 'function') { return block.type === 'jr_start' ? T('say.jr_start') : ''; }
            const f = {};
            for (const k of Object.keys(c.fields || {})) { const v = block.getFieldValue ? block.getFieldValue(k) : null; f[k] = v === null || v === undefined ? c.fields[k] : v; }
            try { return c.say(f); } catch (e) { return ''; }
        }
        /** a block's picture for its caption: the block's own picture file (its first image field), wordless */
        function pictureOf(block) {
            const FI = V.B && V.B.Blockly && V.B.Blockly.FieldImage;
            let src = null;
            try {
                for (const input of block.inputList || []) {
                    for (const f of input.fieldRow || []) { if (!src && FI && f instanceof FI && f.name !== SPEAK_FIELD) { src = f.getValue(); } }
                }
            } catch (e) { src = null; }
            return src ? el('img', { src, alt: '', width: '40', height: '40' }) : null;
        }
        /** a block's label said (the caption's words are what is read: a block's own SVG is never scrolled to) */
        function sayBlock(block, tap) {
            const text = labelOf(block);
            if (text) { say(text, { tap, pic: pictureOf(block) }); }
        }

        /* the speaker on each block that has words (owner OQ 1344 (a)): a clickable picture field at the front of the
         * block's first row. A field, never a Blockly icon (review jr5page_r1 B2): a press on a field that moves past the
         * drag radius still drags its block, while a press on an icon drags nothing. Only a block type with a spoken label
         * gets one (junior.js `say`, and the start block), never a shadow (review r1 B1: a speaker that says nothing).
         * Only in the program: in the toolbox the block itself is its speaker (a tap says its label as it holds it, JD-8),
         * since a speaker on each toolbox block widens the flyout past the workspace (measured in Chromium at 1318 x 600:
         * G1's 586 -> 749 px of the 811 px workspace, G2.2.7's 707 -> 830 px); owner, OQ 1740 (a): keep it so */
        const SPEAK_FIELD = 'JR_SPEAK';
        function speakerUri() {
            const s = SPEAKER_SIZE / 24;
            return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + SPEAKER_SIZE + ' ' + SPEAKER_SIZE + '">'
                + '<rect x="0.6" y="0.6" width="' + (SPEAKER_SIZE - 1.2) + '" height="' + (SPEAKER_SIZE - 1.2) + '" rx="8" fill="#ffffff" fill-opacity="0.92" stroke="#111518" stroke-width="1.2"/>'
                + '<g transform="scale(' + s + ')">' + SPEAKER + (V.voice ? WAVES : CROSS) + '</g></svg>');
        }
        function speakerField(Blockly) {
            const f = new Blockly.FieldImage(speakerUri(), SPEAKER_SIZE, SPEAKER_SIZE, T(V.voice ? 'control.speaker' : 'control.speaker.none'), (fld) => {
                const b = fld.getSourceBlock();
                if (b && !b.isShadow()) { sayBlock(b, true); }
            });
            // marked, so the page's own rows tell the speaker from the block's picture
            const iv = f.initView.bind(f);
            f.initView = () => { iv(); const g = f.getSvgRoot(); if (g) { g.classList.add('jr-speak-field'); } };
            // TODO 2509 (jr5page r2 S3 / S7, JD-13): Blockly's keyboard navigation landing on the speaker says the block's
            // words, as a DOM speaker's keyboard focus does (speakerButton); a pointer's own focus says nothing (its click
            // does). Blockly's focus manager calls onNodeFocus before it moves the DOM focus, so the check is a microtask
            // later. A switch child hears a program block when the scan lights it (page.js scanLit, TODO 2495 / 2496)
            const nf = typeof f.onNodeFocus === 'function' ? f.onNodeFocus.bind(f) : null;
            f.onNodeFocus = () => {
                if (nf) { nf(); }
                const at = f.getFocusableElement ? f.getFocusableElement() : null;
                Promise.resolve().then(() => {
                    let kb = false;
                    try { kb = !!at && at === V.doc.activeElement && at.matches(':focus-visible'); } catch (e) { kb = false; }
                    const b = f.getSourceBlock();
                    if (kb && b && !b.isShadow()) { sayBlock(b, true); }
                });
            };
            return f;
        }
        /** the block types that get a speaker: those with words of their own (a Junior block's `say`, the start block) */
        function speakingTypes(B) {
            return (B.junior.CATALOGUE || []).filter((c) => typeof c.say === 'function' && !c.same).map((c) => c.type).concat([(B.jrb && B.jrb.JR_START) || 'jr_start']);
        }
        function redrawIcon(b) {
            const f = b && b.getField ? b.getField(SPEAK_FIELD) : null;
            if (!f) { return; }
            // no change event: a redraw is never an undo step (review r2 B3: the voice comes after the program, Undo then
            // flipped the speakers back to crossed and undid nothing of the child's)
            try { f.setValue(speakerUri(), false); f.setAlt(T(V.voice ? 'control.speaker' : 'control.speaker.none')); } catch (e) { /* a block being disposed */ }
        }
        /** each speaking block type made on the program's workspace while the layout is open gets the speaker */
        function wrapBlocks(B) {
            if (V.wrapped || !B || !B.Blockly || !B.junior || !B.Blockly.FieldImage) { return; }
            const Blockly = B.Blockly;
            V.wrapped = true;
            for (const t of speakingTypes(B)) {
                const def = Blockly.Blocks[t];
                if (!def || def.__jrSpeaker) { continue; }
                const init = def.init;
                def.init = function () {
                    init.call(this);
                    if (V.live && this.workspace && this.workspace.rendered && !this.workspace.isFlyout && this.inputList.length && !this.getField(SPEAK_FIELD)) {
                        this.inputList[0].insertFieldAt(0, speakerField(Blockly), SPEAK_FIELD);
                    }
                };
                def.__jrSpeaker = true;
            }
        }

        /* ---- the teacher's two switches (the gear's pane, JD-15) ---- */
        function drawSwitches() {
            const sw = (slotName, id, key, noteKey, on, name) => {
                const box = P.slot(slotName);
                if (!box) { return; }
                box.replaceChildren(el('div', { class: 'jr-switch' },
                    el('button', { type: 'button', id, class: 'jr-tbtn', role: 'switch', 'aria-checked': String(!!on), onclick: () => P.post({ type: 'junior-setting', name, on: !on }) },
                        el('span', {}, T(key)), el('span', { class: 'jr-switch-state' }, T(on ? 'teacher.on' : 'teacher.off'))),
                    el('p', { class: 'jr-teacher-why' }, T(noteKey))));
            };
            sw('teacher-read-aloud', 'jrReadAloudBtn', 'teacher.read-aloud', 'teacher.read-aloud.note', V.readAloud, 'readAloud');
            sw('teacher-sounds', 'jrSoundsBtn', 'teacher.sounds', 'teacher.sounds.note', V.sounds, 'sounds');
        }
        function settings(m) {
            V.readAloud = m.readAloud === true;
            V.sounds = m.sounds === true;
            if (!V.sounds && !allowed('motor', false, V.lesson)) { V.audio.humTo(0); V.hum = 0; }
            drawSwitches();
        }

        /* ---- the cues (JD-9): the visual always, the sound when allowed ---- */
        function pulse(e, cls) {
            if (!e || !e.classList) { return; }
            const c = cls || 'jr-cue-pulse';
            e.classList.remove(c);
            void e.getBoundingClientRect();
            e.classList.add(c);
            setTimeout(() => e.classList.remove(c), PULSE_MS);
        }
        function visual(name, arg) {
            const stage = $('#jrStage');
            switch (name) {
                case 'block-placed': pulse(arg && arg.getSvgRoot ? arg.getSvgRoot() : $('#jrBlockly')); break;
                case 'block-removed': pulse($('#jrBin')); break;
                case 'run': pulse($('#jrRun')); if (stage) { stage.classList.add('jr-cue-running'); } break;
                case 'stop': pulse($('#jrStop')); break;
                case 'ended': if (stage) { stage.classList.remove('jr-cue-running'); } pulse(stage); break;
                case 'happy': case 'sad': pulse($('#jrFaces'), 'jr-cue-' + name); break;
                // the light's visual is the LED indicator itself, JR2b's (media/junior/step.js drawLed: lit, its spoken name,
                // its 3 Hz cap, N16): nothing is drawn on it here, never a pulse faster than the cap (verify B6)
                case 'light-on': case 'light-off': break;
                case 'motor': if (stage) { stage.classList.toggle('jr-cue-motor', !!arg); } break;
            }
            if (stage) { stage.setAttribute('data-cue', name); }
        }
        function cue(name, arg) {
            if (CUES.indexOf(name) < 0 || !V.open) { return; }
            visual(name, arg);
            const now = Date.now();
            // TODO 2510 (review d_r1 B1): a Stop stops the robot: no hum until a frame played shows its wheels turning (a
            // film's restart sends none for a while)
            if (name === 'stop') { V.lastStop = now; robot({ wheels: [] }); }
            if (name === 'ended' && now - V.lastStop < STOP_ENDED_MS) { return; }
            if (name !== 'motor' && allowed(name, V.sounds, V.lesson) && V.audio.play(name)) { V.played.push(name); if (V.played.length > 50) { V.played.shift(); } }
            if (name === 'block-placed' && arg) { sayBlock(arg, false); }
        }
        /** the robot now (sim.js through page.js robot()): the wheels' speeds for the hum (the flashes are the LED
         *  indicator's: watchLed) */
        function robot(st) {
            if (!V.open || !st) { return; }
            // TODO 2510 (jr5page verify N10): while the robot stands still on screen (a Step's hold, a film waiting) no
            // hum, whatever the last frame's wheels; the next frame played after it sets it again
            const f = V.holding ? 0 : humFreq(st.wheels);
            if ((f > 0) !== (V.hum > 0)) { visual('motor', f > 0); }
            V.hum = f;
            V.audio.humTo(f > 0 && allowed('motor', V.sounds, V.lesson) ? f : 0);
        }
        /** the flashes as the LED indicator shows them (step.js drawLed's `jr-led-on`, at most 3 a second): a tone each
         *  time the shown light comes on, in step with what the child sees (verify B6, S9); the state at the open is no
         *  flash (review r1 N1) */
        function watchLed() {
            if (V.ledWatch) { V.ledWatch.disconnect(); V.ledWatch = null; }
            const box = P.slot('led');
            V.led = box ? box.classList.contains('jr-led-on') : null;
            if (!box || typeof win.MutationObserver !== 'function') { return; }
            V.ledWatch = new win.MutationObserver(() => {
                const on = box.classList.contains('jr-led-on');
                if (on === V.led) { return; }
                V.led = on;
                cue(on ? 'light-on' : 'light-off');
            });
            V.ledWatch.observe(box, { attributes: true, attributeFilter: ['class'] });
        }

        /* ---- the page's hooks ---- */
        P.on('inject', (B) => { V.B = B; V.live = true; wrapBlocks(B); });
        P.on('open', (m) => {
            V.open = m || true;
            V.lesson = m && m.lesson;
            // a reopen on an open layout (page.js closeLayout(true)) sends no close: what was playing stops here (review r1 N2)
            V.audio.humTo(0);
            if (V.reader) { V.reader.stop(); }
            V.hum = 0; V.holding = false; V.caption = null; V.hint = null; V.lastStop = -Infinity;
            watchLed();
            V.doc.body.classList.add('jr-captions');
            const box = P.slot('caption');
            if (box) { box.setAttribute('role', 'region'); box.setAttribute('aria-label', T('page.caption')); box.setAttribute('aria-live', 'polite'); }
            settings(m || {});
            drawCardSpeaker();
            const r = reader();
            // a voice that comes after reader.ts' wait (VOICE_WAIT_MS) still reaches the speakers: voiceschanged is followed
            // for the page's life
            const syn = (() => { try { return win.speechSynthesis; } catch (e) { return null; } })();
            if (r && syn && typeof syn.addEventListener === 'function' && !V.followVoices) {
                V.followVoices = true;
                try { syn.addEventListener('voiceschanged', () => { if (V.open && V.reader) { setVoice(V.reader.local().length > 0); } }); } catch (e) { V.followVoices = false; }
            }
            if (r && r.local().length) { setVoice(true); } else {
                setVoice(false);
                if (r) { void r.ready().then((ok) => { if (V.open) { setVoice(ok); } }); }
            }
            if (V.readAloud) { sayCard(false); }
        });
        P.on('close', () => {
            V.open = null; V.live = false;
            V.audio.humTo(0); V.hum = 0; V.holding = false;
            if (V.ledWatch) { V.ledWatch.disconnect(); V.ledWatch = null; }
            if (V.reader) { V.reader.stop(); }
            V.doc.body.classList.remove('jr-captions');
        });
        P.on('tap', (block) => { sayBlock(block, true); });
        P.on('step-still', (on) => { V.holding = on; if (on && V.open) { robot({ wheels: [] }); } });
        // TODO 2495: the switch scan lighting a toolbox block is the switch child's pointing at it: said as a tap's is
        P.on('scan-lit', (block) => { sayBlock(block, true); });
        // JD-8 (jr-ide2, jr-ide's Left): a note has the speaker a step card has, at its end: a tap (or a focus by keyboard or
        // switch) says it. Spoken by itself only with *Read aloud by itself* on, as before: nothing new is said by default.
        // page.js note() rebuilds the note's children each time, so the speaker is the note shown's
        P.on('note', (n) => {
            if (!n || !n.text) { return; }
            if (n.el && typeof n.el.append === 'function') { const t = n.text, at = n.el; at.append(speakerButton('jrNoteSpeak', () => speak(t, at))); }
            say(n.text, { captioned: true, el: n.el });
        });
        // lane hint410-1218p (#410 item 1; JD-8: captioned always, spoken on a tap): a sad face's hint (page.js checkDraw) stays
        // in the caption with its speaker while the face shows; the note before it said it (by itself only with *Read aloud by
        // itself* on), so it is not said again here. The face gone (an edit, another program, a happy face), the hint goes
        // with it unless the caption has said something else since
        P.on('check-hint', (h) => {
            if (h && h.text) { V.hint = String(h.text); caption(V.hint); return; }
            const box = P.slot('caption');
            if (V.hint !== null && V.hint !== undefined && V.caption === V.hint && box) { box.replaceChildren(); V.caption = null; }
            V.hint = null;
        });
        P.on('cards', () => { if (!V.open) { return; } drawCardSpeaker(); if (V.readAloud) { sayCard(false); } });
        P.on('settings', settings);
        P.on('robot', robot);
        P.setCue(cue);
        V.cue = cue; V.robot = robot; V.say = say; V.labelOf = labelOf;
        return V;
    }

    return { CUES, CUE_MAX_S, SOUNDS, HUM, LESSON_CUES, STOP_ENDED_MS, SPEAKER_SIZE, allowed, soundLength, humFreq, Sounds, attach };
}));
