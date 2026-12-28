/* Junior mode's blocks in the blocks editor (docs/design/JR_JUNIOR_MODE.md §4.2, increment J2).
 *
 * The Junior blocks are data (src/junior/junior.js CATALOGUE, increment J1): this file only draws them. It registers a
 * Blockly block type for each catalogue entry (`jr_...`) and for the program's start (`jr_start`):
 *   - a picture (an image field: the picture's file, media/junior/pictures/<id>.svg, JR_DESIGN.md JD-2 / JR4, drawn by
 *     src/junior/pictures.js; each a marked placeholder until the owner's set, OQ 685 / OQ 1341),
 *   - its number on a number pad (N25: tap the number; a pad of 0-9 and OK, at most as many digits as its largest
 *     value; a stepper of - / + as the access alternative; the arrow keys step it too),
 *   - its spoken label (the record's words, junior.js `say`) as the picture's alt text, so Blockly's ARIA composer
 *     reads it, and as the block's tooltip.
 * A Junior block has no generator: the editor turns the Junior program into standard blocks (junior.js toStandard) and
 * the one generator writes the Python. The editor's own blocks in G2's cut toolbox (`same` entries: Timing's ms
 * *wait*, Logic's *if*, *or*, ...) are evn_blocks.js's and are not registered here.
 *
 * Also here: the Junior toolbox from a lesson's list of block types (the lesson manifest, design §4.6; without one the
 * grade's blocks), and the Junior workspace's greying: a stack that does not hang from the start block, and every
 * block after a *forever* (N20) or an *end* (OQ 1580 (a)), is disabled (`EVN_JR_NOT_RUN`), as evn_blocks.js applySections greys the standard
 * editor's loose stacks.
 *
 * Browser: a classic script after blockly_compressed.js, evn_blocks.js and junior.js (the global evnJunior); it sets
 * the global evnJuniorBlocks. Node (test_junior.js, test_blocks_a11y.js): require(...)(Blockly, junior).
 */
(function (root, factory) {
    // the pictures' folder (media/junior/pictures/, JR_DESIGN.md JD-2, JR4): beside this script's own folder, so any page
    // that serves media/ (the blocks editor's webview, the Simulator panel's, the browser IDE) finds them under its own
    // policy (img-src the webview's source); Node: the folder's file URL. opts.pictureBase (a URL ending in "/") overrides.
    if (typeof module === 'object' && module.exports) {
        const base = require('url').pathToFileURL(require('path').join(__dirname, '..', 'junior', 'pictures')).href + '/';
        module.exports = (B, j, opts) => factory(B, j, Object.assign({ pictureBase: base }, opts));
    } else {
        const s = root.document && root.document.currentScript;
        let base = null;
        try { base = s && s.src ? new URL('../junior/pictures/', s.src).href : null; } catch (e) { base = null; }
        // without junior.js (a page that does not load it, a failed load) there is no Junior mode, and the editor is the standard one
        root.evnJuniorBlocks = root.evnJunior ? factory(root.Blockly, root.evnJunior, { pictureBase: base }) : null;
    }
}(typeof self !== 'undefined' ? self : this, function (Blockly, junior, opts) {
    'use strict';

    const JR_START = junior.JR_START;
    /** TODO 2326 / 2508 (JD-14): every word this file shows or speaks is the string table's (src/junior/strings.js, carried
     *  by junior.js as STRINGS), read by key - a face's words (face.<type>, unit.<word>), the group words (group.<id>), the
     *  pad's names (pad.*) and the start block's word; test_junior.js lints the file for none of them written here */
    const W = (key) => junior.STRINGS.text(key);
    const F = (type) => W('face.jr_' + type), U = (word) => W('unit.' + word);
    const NOT_RUN = 'EVN_JR_NOT_RUN';
    const PAD_FIELD = 'field_jr_pad';
    const PICTURE_SIZE = 36;

    /** a toolbox group -> its block style and category (evn_blocks.js PALETTE's names) and the category's word */
    const GROUPS = [
        ['move', 'evn_motor'], ['turn', 'evn_motor'], ['speed', 'evn_motor'], ['light', 'evn_output'], ['time', 'evn_time'],
        ['loop', 'loop'], ['sense', 'evn_sense'], ['logic', 'logic'],
    ].map(([g, s]) => [g, s, W('group.' + g)]);
    const STYLE = Object.fromEntries(GROUPS.map(([g, s]) => [g, s]));

    /** Each Junior block's face, left to right: 'pic' (its picture), a field name, an input name, or words. G1's
     * picture blocks show a picture and their number; G2's word blocks show words too (G02.md "Language and tools":
     * "G2.1 still has icons with words under them"). */
    const FACE = {
        jr_forward: ['pic', 'N'], jr_back: ['pic', 'N'], jr_nudge: ['pic'], jr_nudge_back: ['pic'],
        jr_turn_right: ['pic'], jr_turn_left: ['pic'], jr_star_turn: ['pic'], jr_light_on: ['pic'], jr_light_off: ['pic'],
        jr_wait: ['pic', 'N'], jr_slow: ['pic'], jr_fast: ['pic'], jr_normal: ['pic', F('normal')], jr_wait_button: ['pic'],
        jr_repeat: ['pic', 'N', 'DO'], jr_drive: ['pic'], jr_stop: ['pic'],
        jr_drive_cm: ['pic', F('drive_cm'), 'CM', U('cm')], jr_back_cm: ['pic', F('back_cm'), 'CM', U('cm')],
        jr_wheel_turns: ['pic', F('wheel_turns'), 'TURNS', U('times')], jr_wheel_turns_back: ['pic', F('wheel_turns_back'), 'TURNS', U('times')],
        jr_turn_part: ['pic', F('turn_part'), 'DIR', U('a'), 'PART'],
        jr_dice_turn: ['pic', F('dice_turn')], jr_steer_left: ['pic', F('steer_left')], jr_steer_right: ['pic', F('steer_right')],
        jr_forever: ['pic', F('forever'), 'DO'], jr_wait_until: ['pic', F('wait_until'), 'COND'], jr_wait_part: ['pic', F('wait_part'), 'BIT', U('of a second')],
        jr_bumper: ['pic', F('bumper')], jr_sees: ['pic', F('sees'), 'COLOR', U('?')], jr_colour: ['pic', F('colour')],
        jr_brightness: ['pic', F('brightness')], jr_robot_distance: ['pic', F('robot_distance')],
        jr_set_led: ['pic', F('set_led'), 'ON'], jr_toggle_light: ['pic', F('toggle_light')], jr_stalled: ['pic', F('stalled')],
        jr_end: ['pic', F('end')],
    };
    /** the number fields: their largest value and their step (junior.js's ranges: the pad 0-99, centimetres 0-500, wheel
     * turns in quarters 0-99, OQ 1561 (a)) */
    const PADS = { N: { max: junior.PAD_MAX, step: 1 }, CM: { max: 500, step: 1 }, TURNS: { max: junior.PAD_MAX, step: 0.25 } };
    const DROPDOWNS = {
        DIR: [['right', 'right'], ['left', 'left']],
        PART: [['quarter', 'quarter'], ['half', 'half'], ['third', 'third']],
        // OQ 614 (a): junior.js WAIT_PART_MS's keys, in its order
        BIT: [['half', 'half'], ['quarter', 'quarter'], ['tenth', 'tenth'], ['twentieth', 'twentieth']],
        COLOR: Object.keys(junior.COLOUR_WORD).map((k) => [junior.COLOUR_WORD[k], k]),
    };

    /** where the picture files are (a URL ending in "/"), or null: none known (a page whose script has no URL) */
    const PICTURE_BASE = opts && typeof opts.pictureBase === 'string' && opts.pictureBase ? opts.pictureBase : null;
    /** The picture of a picture id (JR_DESIGN.md JD-2, JR4): its file, media/junior/pictures/<id>.svg (each a placeholder,
     * `data-placeholder="1"`, until the owner's set replaces it: OQ 685, OQ 1341). With no folder known, a wordless
     * placeholder tile drawn here (a dashed square), so nobody takes it for the real picture. */
    function pictureUri(id) {
        if (PICTURE_BASE) { return PICTURE_BASE + encodeURIComponent(String(id || '')) + '.svg'; }
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" data-placeholder="1"><title>placeholder picture: ' + id + '</title>'
            + '<rect x="1.5" y="1.5" width="33" height="33" rx="7" fill="#ffffff" fill-opacity="0.9" stroke="#111518" stroke-width="1.5" stroke-dasharray="3 2"/></svg>';
        return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
    }

    /** the spoken label's words without the block's values (the picture's alt text: the values are read from their own
     * fields): `say` of the block's defaults with each default value's text taken out */
    function altOf(c) {
        let s = c.say(Object.assign({}, c.fields));
        for (const k of Object.keys(c.fields || {})) {
            const v = k === 'COLOR' ? junior.COLOUR_WORD[c.fields[k]] : String(c.fields[k]);
            s = s.replace(new RegExp('(^|\\s)' + v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s|$)'), '$1');
        }
        return s.replace(/\s+/g, ' ').trim();
    }

    /* ---- the number pad ------------------------------------------------------------------------------------------- */

    const QUARTERS = ['', '¼', '½', '¾'];
    /** 2.75 -> "2¾" */
    function padText(v, step) {
        if (step >= 1) { return String(v); }
        const whole = Math.floor(v), q = Math.round((v - whole) * 4);
        return (whole || !q ? String(whole) : '') + QUARTERS[q];
    }

    let FieldPad = null;
    function definePad() {
        if (FieldPad || !Blockly.FieldNumber) { return; }
        /** A number field edited on a pad (N25). Its value is FieldNumber's (min 0, the field's max, its step), so a file
         * with a value outside the range is put right by Blockly's own validation as any number field's is. */
        FieldPad = class extends Blockly.FieldNumber {
            constructor(value, max, step, validator, config) {
                super(value, 0, max, step, validator, config);
                this.padMax = max;
                this.padStep = step;
            }
            /* the JSON's config is FieldNumber's too (its configure_ sets min, max and precision from it): all three given */
            static fromJson(o) { return new FieldPad(o.value, o.max, o.step || 1, undefined, Object.assign({}, o, { min: 0, max: o.max, precision: o.step || 1 })); }
            getText_() { return padText(Number(this.getValue()), this.padStep); }
            /** the pad: digits (at most the largest value's), quarters for a step of ¼, ⌫, OK, and - / + */
            showEditor_() {
                Blockly.DropDownDiv.clearContent();
                const div = Blockly.DropDownDiv.getContentDiv();      // after clearContent, which may make a new one
                const pad = document.createElement('div');
                pad.className = 'jrPad';
                // big targets for small fingers (the page's own CSS is the standard editor's: the pad styles itself)
                Object.assign(pad.style, { display: 'grid', gridTemplateColumns: 'repeat(3, 48px)', gap: '6px', padding: '6px' });
                pad.setAttribute('role', 'group');
                pad.setAttribute('aria-label', W('pad.name'));
                const shown = document.createElement('output');
                shown.className = 'jrPadShown';
                shown.setAttribute('aria-live', 'polite');
                Object.assign(shown.style, { gridColumn: '1 / -1', textAlign: 'center', fontSize: '24px', fontWeight: '600', minHeight: '32px' });
                pad.appendChild(shown);
                const maxDigits = String(Math.floor(this.padMax)).length;
                // the pad starts at the field's value; the first digit starts a new number, a quarter key keeps the whole part
                // (r1 S2: 2 then ½ is 2½)
                const v0 = Number(this.getValue()) || 0;
                let typed = String(Math.floor(v0));
                let quarter = Math.round((v0 - Math.floor(v0)) * 4);
                let fresh = true;
                const current = () => Number(typed || '0') + quarter / 4;
                const show = () => { shown.textContent = padText(current(), this.padStep); };
                const ok = (v) => v >= 0 && v <= this.padMax;
                const press = (label, aria, fn) => {
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.textContent = label;
                    b.setAttribute('aria-label', aria);
                    Object.assign(b.style, { minWidth: '48px', minHeight: '48px', fontSize: '20px', borderRadius: '10px', cursor: 'pointer' });
                    b.addEventListener('click', (e) => { e.preventDefault(); fn(); show(); });
                    pad.appendChild(b);
                    return b;
                };
                const digit = (d) => {
                    if (fresh) { typed = ''; quarter = 0; fresh = false; }
                    if (typed.length >= maxDigits) { return; }
                    const next = (typed === '0' ? '' : typed) + d;
                    if (ok(Number(next) + quarter / 4)) { typed = next; }
                };
                /** ⌫ and the Backspace key alike: the quarter first, then the last digit */
                const back = () => { fresh = false; if (quarter) { quarter = 0; } else { typed = typed.slice(0, -1); } };
                const step = (sign) => {
                    fresh = false;
                    const v = Math.round((current() + sign * this.padStep) * 4) / 4;
                    if (ok(v)) { typed = String(Math.floor(v)); quarter = Math.round((v - Math.floor(v)) * 4); }
                };
                const done = () => { this.setValue(current()); Blockly.DropDownDiv.hideIfOwner(this, true); };
                for (const d of [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]) { press(String(d), String(d), () => digit(String(d))).className = 'jrPadDigit'; }
                if (this.padStep < 1) {
                    for (let q = 1; q <= 3; q++) { press(QUARTERS[q], W('pad.quarter.' + q), () => { fresh = false; if (ok(Number(typed || '0') + q / 4)) { quarter = q; } }); }
                }
                press('⌫', W('pad.delete'), back);
                press('−', W('pad.less'), () => step(-1));
                press('+', W('pad.more'), () => step(1));
                press(W('pad.ok'), W('pad.ok'), done).className = 'jrPadOk';
                // the keyboard: digits, Backspace, the arrows step, Enter is OK, Escape leaves the value as it was
                pad.addEventListener('keydown', (e) => {
                    if (e.ctrlKey || e.metaKey || e.altKey) { return; }
                    if (/^[0-9]$/.test(e.key)) { digit(e.key); } else if (e.key === 'Backspace') { back(); } else if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { step(1); } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { step(-1); } else if (e.key === 'Enter') { done(); } else if (e.key === 'Escape') { Blockly.DropDownDiv.hideIfOwner(this, true); } else { return; }
                    e.preventDefault();
                    e.stopPropagation();
                    show();
                });
                show();
                div.appendChild(pad);
                Blockly.DropDownDiv.setColour('#ffffff', '#111518');
                div.style.maxHeight = 'none';   // Blockly's 300 px cut the last row (+ and OK) off the frame (walk20-1223p)
                Blockly.DropDownDiv.showPositionedByField(this, () => { div.style.maxHeight = ''; });
                const first = pad.querySelector('button');
                if (first) { first.focus(); }
            }
        };
        Blockly.fieldRegistry.register(PAD_FIELD, FieldPad);
    }

    /* ---- the block types ------------------------------------------------------------------------------------------ */

    /** the Blockly JSON definition of catalogue entry c (exported for the tests) */
    function definition(c) {
        const def = { type: c.type, style: STYLE[c.group] + '_blocks', tooltip: c.say(Object.assign({}, c.fields)) };
        const args = [];
        const words = [];
        for (const p of FACE[c.type] || ['pic']) {
            if (p === 'pic') {
                args.push({ type: 'field_image', src: pictureUri(c.picture), width: PICTURE_SIZE, height: PICTURE_SIZE, alt: altOf(c) });
            } else if (PADS[p]) {
                args.push({ type: PAD_FIELD, name: p, value: c.fields[p], max: PADS[p].max, step: PADS[p].step });
            } else if (DROPDOWNS[p]) {
                args.push({ type: 'field_dropdown', name: p, options: DROPDOWNS[p] });
            } else if (p === c.body) {
                // a statement input takes two arguments: its row's end, then the input
                args.push({ type: 'input_dummy' });
                words.push('%' + args.length);
                args.push({ type: 'input_statement', name: p });
            } else if ((c.values || []).indexOf(p) >= 0) {
                args.push({ type: 'input_value', name: p, check: 'Boolean' });
            } else {
                words.push(p);
                continue;
            }
            words.push('%' + args.length);
        }
        def.message0 = words.join(' ');
        def.args0 = args;
        if (c.output) { def.output = c.output; } else { def.previousStatement = null; def.nextStatement = null; }
        if (c.values) { def.inputsInline = true; }
        return def;
    }

    /* ---- the picture's place in its block's face (OQ 1343) ------------------------------------------------------- */

    /** The top left of a w x h picture centred in the face [left, right] x [top, bottom] (pure; test_junior.js). */
    function faceLayout(f) {
        return { x: f.left + (f.right - f.left - f.w) / 2, y: f.top + (f.bottom - f.top - f.h) / 2 };
    }

    /** whether `type` is a block this file draws (a catalogue block or the start; a `same` entry is the editor's own) */
    const isJuniorType = (type) => type === JR_START || (!!junior.BY_TYPE[type] && !junior.BY_TYPE[type].same);

    /**
     * Centre each Junior picture in its block's face (OQ 1343, the owner: "Icon alignment on the block is slightly high
     * and left"). The renderer (zelos) puts a picture at the row's left padding and its row's middle; a statement block is
     * wider than its picture (the notch sets its least width) and its top edge carries the notch, so the picture sat left
     * and high. Here, from the block's own measured rows (no number per block):
     *   - across, the face runs from the row's left edge to the next element after the picture (its number field, a
     *     dropdown, its words), or to the row's right edge when the picture is the last thing on it;
     *   - down, from the block's top edge less the notch (NOTCH_HEIGHT, when the block has one) or the input row above,
     *     to the input row below (a repeat's mouth) or the body's bottom (the bottom row's baseline: the tab hangs below).
     * The picture is centred in that box; the row's other fields move down with it, so a number stays level with its
     * picture; an input on the row (an inline value slot and the block plugged into it) is not moved. A value block (an
     * output: the sensing blocks' round and hexagonal ends) is left as the renderer draws it.
     * `info`: a zelos, geras or thrasos RenderInfo after its finalize_ (rows, elements, xPos, centerline set). Returns the
     * faces it centred.
     */
    function faceAlign(info) {
        const T = Blockly.blockRendering && Blockly.blockRendering.Types;
        const out = [];
        if (!T || info.outputConnection || !info.block_ || !isJuniorType(info.block_.type)) { return out; }
        const rows = info.rows;
        for (let r = 0; r < rows.length; r++) {
            const row = rows[r];
            if (!T.isInputRow(row)) { continue; }
            const els = row.elements;
            const k = els.findIndex((e) => T.isField(e) && e.field instanceof Blockly.FieldImage);
            if (k < 0) { continue; }
            const pic = els[k];
            let prev = null, next = null;
            for (let q = r - 1; q >= 0 && !prev; q--) { if (T.isInputRow(rows[q])) { prev = rows[q]; } }
            for (let q = r + 1; q < rows.length && !next; q++) { if (T.isInputRow(rows[q])) { next = rows[q]; } }
            const top = prev ? prev.yPos + prev.height : (info.topRow && info.topRow.hasPreviousConnection ? info.constants_.NOTCH_HEIGHT : 0);
            const bottom = next ? next.yPos : info.bottomRow.baseline;
            const after = els.slice(k + 1).find((e) => !T.isSpacer(e));
            const left = row.xPos, right = after ? after.xPos : row.xPos + row.width;
            const at = faceLayout({ left, right, top, bottom, w: pic.width, h: pic.height });
            const dy = at.y + pic.height / 2 - pic.centerline;
            pic.xPos = at.x;
            // only fields move with the picture (its number, words, dropdown): an input (jr_wait_until's inline condition)
            // keeps zelos' centring in its row, so a plugged block never leaves the face (jricons review r1 B1)
            for (const e of els) { if (T.isField(e)) { e.centerline += dy; } }
            out.push({ left, right, top, bottom, x: at.x, y: at.y, w: pic.width, h: pic.height });
        }
        return out;
    }

    let faceInstalled = false;
    /** faceAlign after each renderer's own layout, for the Junior blocks only (a standard block is never touched). The
     * Junior page draws with zelos; the blocks editor draws a Junior document with `evn.blocks.renderer`'s choice, zelos,
     * geras or thrasos, and each of the three has its own finalize_, so each is patched (jricons r1 S3: zelos alone left
     * the picture at the row's left and middle under geras and thrasos) */
    function installFaceAlign() {
        if (faceInstalled) { return; }
        faceInstalled = true;
        for (const r of ['zelos', 'geras', 'thrasos']) {
            const Info = Blockly[r] && Blockly[r].RenderInfo;
            if (!Info || typeof Info.prototype.finalize_ !== 'function') { continue; }
            const base = Info.prototype.finalize_;
            Info.prototype.finalize_ = function () {
                base.call(this);
                faceAlign(this);
            };
        }
    }

    let registered = false;
    /** Register the Junior block types (once). They have no generator: toStandard writes the program. */
    function register() {
        if (registered) { return; }
        registered = true;
        definePad();
        installFaceAlign();
        const defs = [{
            type: JR_START, message0: '%1 ' + W('face.jr_start'), args0: [{ type: 'field_image', src: pictureUri('start-flag'), width: PICTURE_SIZE, height: PICTURE_SIZE, alt: W('say.jr_start') }],
            nextStatement: null, style: 'evn_start_blocks', tooltip: 'The program starts here: blocks under it run, top to bottom.',
        }];
        for (const c of junior.CATALOGUE) {
            if (c.same) { continue; }
            defs.push(definition(c));
        }
        Blockly.common.defineBlocksWithJsonArray(defs);
        // the tooltip follows the block's numbers (the spoken label of what the block says now)
        for (const c of junior.CATALOGUE) {
            if (c.same || !Object.keys(c.fields || {}).length) { continue; }
            const def = Blockly.Blocks[c.type];
            const init = def.init;
            def.init = function () {
                init.call(this);
                this.setTooltip(() => { const f = {}; for (const k of Object.keys(c.fields)) { f[k] = this.getFieldValue(k); } return c.say(f); });
            };
        }
    }

    /* ---- the toolbox ---------------------------------------------------------------------------------------------- */

    /** the toolbox entry of a block type, with the shadows it starts with */
    function item(type) {
        const num = (n) => ({ shadow: { type: 'math_number', fields: { NUM: n } } });
        switch (type) {
            case 'jr_wait_until': return { kind: 'block', type, inputs: { COND: { shadow: { type: 'logic_boolean', fields: { BOOL: 'TRUE' } } } } };
            // *set LED to* starts with true in its slot (G2.2.2's bug hunt *set LED to on*); *bumper pressed?* goes over it
            case 'jr_set_led': return { kind: 'block', type, inputs: { ON: { shadow: { type: 'logic_boolean', fields: { BOOL: 'TRUE' } } } } };
            case 'evn_wait': return { kind: 'block', type, inputs: { TIME: num(500) } };
            case 'logic_operation': return { kind: 'block', type, fields: { OP: 'OR' } };
            case 'logic_compare': return { kind: 'block', type, inputs: { B: num(0) } };
            case 'evn_color': return { kind: 'block', type, fields: { COLOR: 'RED' } };
            // G2.4's word toolbox (jrc-sweep-g2 r1 S7): drive / straight / turn with the editor's own numbers
            // (evn_blocks.js TOOLBOX, Robot): G2.4 has no number block, so a fresh block needs a number to type into
            case 'evn_drivebase_straight': return { kind: 'block', type, inputs: { DISTANCE: num(300) } };
            case 'evn_drivebase_turn': return { kind: 'block', type, inputs: { ANGLE: num(90) } };
            case 'evn_drivebase_drive': return { kind: 'block', type, inputs: { SPEED: num(200), TURN: num(0) } };
            default: return { kind: 'block', type };
        }
    }

    /** the category a standard type outside the catalogue goes in, above FLAT_MAX (G2.4's cut toolbox, JD-3) */
    const OTHER = ['other', 'evn_motor', W('group.other')];
    /** a toolbox of at most this many entries is one flat flyout (JR_DESIGN.md JD-3; src/junior/manifest.js FLAT_MAX) */
    const FLAT_MAX = 12;

    /**
     * The Junior toolbox (JR_DESIGN.md JD-3; increment JR1): the lesson's list of block types (its manifest's `toolbox`,
     * in its order), else every catalogue block of the lesson's grade and the grades below it. With `opts.junior` (the
     * toolbox of a Junior file: the blocks editor's Junior mode, the Junior page) a listed type is kept only when it is a
     * catalogue block, as a Junior program can hold no other (junior.js toStandard; review jr1_r1 B2); without it (a
     * word-blocks file's cut toolbox, G2.4) a block the editor registers is kept too. The start block and a type nothing
     * registers are left out.
     *   - At most FLAT_MAX entries: one flat flyout in the list's order, no categories (`flyoutToolbox`), for band A.
     *   - Above it, or with `opts.categories` (the blocks editor, whose workspace is made with the standard category
     *     toolbox: Blockly cannot change a toolbox's kind in place): categories by group in a fixed order, the list's
     *     order inside each; standard types outside the catalogue last, in one category.
     *   - With `opts.editor` (the blocks editor's own category toolbox, evn_blocks.js TOOLBOX) on a word-blocks file (not
     *     `opts.junior`; G2.4's cut toolbox on the Junior page): always categories, whatever the length, each named and
     *     coloured as the editor's top-level category that holds the type ("The wait block is in Timing", G2.4.4), in the
     *     order the list first names one, the list's order inside each; a type the editor holds nowhere last, in one
     *     category. The word blocks are too wide for a flat flyout beside the program in a small window (jrg24tb: 917-1527
     *     px at 125 %; the owner 2026-11-22: "Narrower word toolbox"): one category at a time fits, opened over the robot's
     *     side (media/junior/page.js JuniorGridFlyout.getX).
     * Returns Blockly's toolbox JSON.
     */
    function toolboxFor(opts) {
        const list = opts && Array.isArray(opts.list) ? opts.list : null;
        const grade = Number(opts && opts.grade) || 1;
        const std = !(opts && opts.junior);
        const known = (t) => typeof t === 'string' && t !== JR_START && (!!junior.BY_TYPE[t] || (std && !!(Blockly.Blocks && Blockly.Blocks[t])));
        const types = list ? list.filter((t, i) => known(t) && list.indexOf(t) === i)
            : junior.CATALOGUE.filter((c) => c.grade <= grade).map((c) => c.type);
        if (opts && opts.editor && !opts.junior) { return editorCategories(types, opts.editor); }
        // lane jrplay-1218p: `flat` keeps a longer list flat (a Grade 1 play floor, JD-17: no word categories for non-readers)
        if ((types.length <= FLAT_MAX || (opts && opts.flat)) && !(opts && opts.categories)) {
            return { kind: 'flyoutToolbox', contents: types.map(item) };
        }
        const contents = [];
        for (const [group, style, name] of GROUPS.concat([OTHER])) {
            const here = types.filter((t) => (junior.BY_TYPE[t] ? junior.BY_TYPE[t].group : 'other') === group);
            if (here.length) { contents.push({ kind: 'category', name, categorystyle: style + '_category', contents: here.map(item) }); }
        }
        return { kind: 'categoryToolbox', contents };
    }

    /** a word-blocks toolbox in the editor's categories (toolboxFor's `opts.editor`): each type under the editor's top-level
     *  category that first holds it (a nested one counts for its top), the categories in the order `types` first names
     *  one */
    function editorCategories(types, editor) {
        const home = {};
        const walk = (items, top) => {
            for (const c of items || []) {
                if (c.kind === 'category') { walk(c.contents, top || c); } else if (c.kind === 'block' && top && !(c.type in home)) { home[c.type] = top; }
            }
        };
        walk(editor && editor.contents, null);
        const cats = [], other = [];
        for (const t of types) {
            const top = home[t];
            if (!top) { other.push(item(t)); continue; }
            let c = cats.find((x) => x.top === top);
            if (!c) { c = { top, entry: { kind: 'category', name: top.name, categorystyle: top.categorystyle, contents: [] } }; cats.push(c); }
            c.entry.contents.push(item(t));
        }
        const contents = cats.map((c) => c.entry);
        if (other.length) { contents.push({ kind: 'category', name: OTHER[2], categorystyle: OTHER[1] + '_category', contents: other }); }
        return { kind: 'categoryToolbox', contents };
    }

    /* ---- the Junior workspace ------------------------------------------------------------------------------------- */

    /** Grey (disable) what never runs: a stack not under the start block, and the blocks after a *forever* (N20) or an
     * *end* (OQ 1580 (a)): the catalogue's `final` blocks.
     * Idempotent; another disabled reason (the user's own) is left alone. No step of Undo (evn_blocks.js applySections). */
    function applySections(workspace) {
        const undoable = Blockly.Events.getRecordUndo();
        Blockly.Events.setRecordUndo(false);
        try { greyAll(workspace); } finally { Blockly.Events.setRecordUndo(undoable); }
        markEnds(workspace);
    }
    function greyAll(workspace) {
        const set = (b, dead) => { if (!b.isShadow() && b.hasDisabledReason(NOT_RUN) !== dead) { b.setDisabledReason(dead, NOT_RUN); } };
        const chain = (first, dead) => {
            for (let b = first; b; b = b.getNextBlock()) {
                set(b, dead);
                for (const input of b.inputList) {
                    const t = input.connection && input.connection.targetBlock();
                    if (t) { chain(t, dead); }
                }
                const c = junior.BY_TYPE[b.type];
                if (c && c.final) { dead = true; }
            }
        };
        for (const top of workspace.getTopBlocks(false)) { chain(top, top.type !== JR_START); }
    }
    /** OQ 2101 (c) (owner 2026-11-22): each *end* toStandard refuses for its place (junior.js misplacedEnds, on the
     *  workspace as it is saved) carries a warning (Blockly's warning icon, its text strings.js' warn.end-place), every
     *  other *end* none; set only when it changes, so applySections stays idempotent */
    function markEnds(workspace) {
        const ends = workspace.getBlocksByType('jr_end', false);
        if (!ends.length) { return; }
        const bad = new Set(junior.misplacedEnds({ workspace: Blockly.serialization.workspaces.save(workspace) }));
        const text = junior.STRINGS.text('warn.end-place');
        for (const b of ends) {
            const want = bad.has(b.id) ? text : null;
            const icon = b.getIcon && Blockly.icons ? b.getIcon(Blockly.icons.IconType.WARNING) : null;
            const now = icon && icon.getText ? icon.getText() : null;
            if (now !== want && typeof b.setWarningText === 'function') { b.setWarningText(want); }
        }
    }

    /** A Junior document -> Blockly state to load: the document's workspace, with a start block made when it has none
     * (a new Junior file), the start never deletable. */
    function workspaceState(doc) {
        const state = doc && doc.workspace && doc.workspace.blocks ? JSON.parse(JSON.stringify(doc.workspace)) : { blocks: { languageVersion: 0, blocks: [] } };
        const tops = state.blocks.blocks || (state.blocks.blocks = []);
        if (!tops.some((t) => t.type === JR_START)) { tops.unshift({ type: JR_START, id: 'jr:start', x: 20, y: 20 }); }
        for (const t of tops) { if (t.type === JR_START) { t.deletable = false; } }
        return state;
    }

    /** A new, empty Junior document for a lesson (the start block only; the robot is the lesson's or the file's id) */
    function emptyDocument(lesson, robot) {
        return { format: junior.FILE_FORMAT, version: junior.JUNIOR_VERSION, kind: junior.KIND, lesson: lesson || null, robot: robot || null,
            workspace: workspaceState(null) };
    }

    return { JR_START, NOT_RUN, PAD_FIELD, PICTURE_SIZE, GROUPS, FACE, FLAT_MAX, register, definition, toolboxFor, applySections, workspaceState, emptyDocument, pictureUri, altOf, padText, faceLayout, faceAlign };
}));
