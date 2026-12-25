/* The pictures printed on a Junior course's floor squares (OQ 2392 (b), the owner 2026-11-23 ~10:20 SGT: "Placeholders
 * now"; lane jr-printables2, s1130c). G01.md G1.3: "Every square carries a small picture (a tree, a bench, a pond, a
 * gate ...) and children name squares only by their pictures". The record names each zoo square's picture (G01.md G1.3,
 * "The zoo's squares"); the zoo-trip course files carry them (`field.arena.pictures`: `{ picture, rect }`, a look only -
 * no sensor reads it, COURSE_FORMAT_DESIGN.md A2-N1); the simulator draws them (media/sim/sim.js on the 2D floor,
 * media/sim/render3d.js on the 3D floor's texture) and the printables pack's paper zoos draw the same drawings
 * (scripts/jr_printables_sheets.js), so paper and screen match. Since OQ 7913 (a) (lane pics-1212) the delivery street's
 * squares too: neighbourhood-delivery-1..3 v3 carry the post office, the houses, the bakery and the house with a cat, the
 * printables' street glyphs (jr_printables_sheets.js DRAW), and G1.2's lesson pictures draw them from the course; since
 * the follow-up (the owner 2026-12-12: "Paint the numbers") each house carries its number 1 to 8, as the lesson pictures
 * and the paper mat do (STREET, DIGITS, NUMBERED below).
 *
 * Placeholders: every drawing here waits on the designer's set (OQ 1341 (c)); swapping one is its entry in PICTURES.
 *
 * Each picture is a list of primitives in a 100 x 100 box, y down (SVG's), drawn inside its square at FILL of the
 * square's side: { c: [cx, cy, r] } a circle, { e: [cx, cy, rx, ry] } an ellipse, { r: [x, y, w, h] } a rectangle,
 * { p: 'M...' } an SVG path; each with `f` (fill, absent: none) and `s` (stroke width, absent: 2; 0: none), the stroke
 * INK unless `k` names another; `num` marks a house number's stroke (drawn like any path; a lesson picture that leaves the
 * numbers off skips it). No colour here but INK (every outline's, as on paper, and a few fills: the penguin, eyes, a nose) is within 48 (RGB distance) of a Junior colour (red, blue, green, yellow:
 * wristband.js and the block pictures) or of a simulator floor paint (course.ts AREA_INK: the hedges' green, the yellow,
 * blue, red, black and the dust's grey), so a floor picture is never read as a colour cue (test_jr_printables.js P-floorpic).
 *
 * Data and pure functions only (no DOM): Node require('.../media/junior/floor_pictures.js'); a page's classic script sets
 * the global evnFloorPictures (src/sim/simPanel.ts loads it before render3d.js and sim.js).
 */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) { module.exports = api; }
    if (root) { root.evnFloorPictures = api; }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    const INK = '#111518';
    /** a picture's side, as a share of its square's side */
    const FILL = 0.8;
    // WATER: #8fd0ee until #417 made the left side the light blue #8faae0 (40 apart in RGB, under P-floorpic's 48);
    // #a6e3f0 is 63 from it and further from every other Junior colour and floor paint
    const BROWN = '#8d5a2b', TRUNK = '#7a4a22', LEAF = '#1b5e20', LEAF2 = '#558b2f', GREY = '#8c8c8c', STONE = '#d5d8db',
        WATER = '#a6e3f0', WAVE = '#2a6f97', PINK = '#f48fb1', ORANGE = '#f08a24', PURPLE = '#9575cd', WOOD = '#c8955a',
        CREAM = '#fff3d6', SAND = '#e0c49a', SLATE = '#78909c', PALE = '#ffe7a3', ROOF = '#c4553a', LOAF = '#d9a35b', CAT = '#8a8f94';

    /** lane jrleft2-1204p (grade-g1g2-1204p's Left; G01.md G1.1 "a star printed in the middle, a yellow smiley ring 60 mm
     *  across round the star"): the visitor mat's star piece as the printables draw it (scripts/jr_printables_maps.js
     *  starPiece: a 24 mm star, a ring whose outside is 60 mm across, a thin inner circle 46 mm across, 8 smileys 4.8 mm
     *  across between them), at STAR_MM mm a box. Drawn in a rect of side STAR_MM / FILL (75 mm, robot-says-hello-3 v3), the
     *  ring's outside is the 30 mm circle round the star inside which a visit earns all 40 closeness points. No fill but INK
     *  and white: the mat's yellow shows through, as on paper */
    const STAR_MM = 60;
    function starRing() {
        const u = 100 / STAR_MM, c = 50, r2 = (v) => Math.round(v * 100) / 100;
        const star = [];
        for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + i * Math.PI / 5, rr = (i % 2 ? 12 * 0.42 : 12) * u;
            star.push(`${i ? 'L' : 'M'}${r2(c + rr * Math.cos(a))} ${r2(c + rr * Math.sin(a))}`);
        }
        const out = [{ c: [c, c, r2((STAR_MM / 2 - 0.6) * u)], s: r2(1.2 * u) }, { c: [c, c, r2((STAR_MM / 2 - 7) * u)], s: r2(0.4 * u) }];
        for (let i = 0; i < 8; i++) {
            const a = i * Math.PI / 4 + Math.PI / 8, rr = (STAR_MM / 2 - 3.8) * u, x = c + rr * Math.cos(a), y = c + rr * Math.sin(a), r = 2.4 * u, k = r2(0.35 * u);
            out.push({ c: [r2(x), r2(y), r2(r)], f: '#ffffff', s: k }, { c: [r2(x - r * 0.35), r2(y - r * 0.25), r2(r * 0.12)], f: INK, s: 0 },
                { c: [r2(x + r * 0.35), r2(y - r * 0.25), r2(r * 0.12)], f: INK, s: 0 },
                { p: `M${r2(x - r * 0.5)} ${r2(y + r * 0.15)}Q${r2(x)} ${r2(y + r * 0.75)} ${r2(x + r * 0.5)} ${r2(y + r * 0.15)}`, s: k });
        }
        out.push({ p: star.join('') + 'Z', f: INK, s: r2(0.4 * u) });
        return out;
    }

    const PICTURES = {
        tree: [{ r: [43, 55, 14, 37], f: TRUNK }, { c: [50, 38, 30], f: LEAF }, { c: [38, 32, 8], f: LEAF2, s: 0 }, { c: [60, 44, 7], f: LEAF2, s: 0 }],
        'palm-tree': [{ p: 'M48 92Q44 64 52 36L58 36Q52 64 56 92Z', f: TRUNK },
            { p: 'M55 34Q35 16 12 30Q34 26 55 38Z', f: LEAF }, { p: 'M55 34Q75 14 92 30Q72 26 55 38Z', f: LEAF },
            { p: 'M55 34Q40 40 26 60Q44 44 56 38Z', f: LEAF }, { p: 'M55 34Q72 42 82 62Q66 44 54 38Z', f: LEAF }, { c: [55, 36, 5], f: BROWN }],
        pond: [{ e: [50, 56, 44, 30], f: WATER }, { p: 'M24 54Q32 48 40 54', k: WAVE, s: 2.5 }, { p: 'M52 66Q60 60 68 66', k: WAVE, s: 2.5 },
            { p: 'M46 44Q54 38 62 44', k: WAVE, s: 2.5 }],
        flowers: [{ p: 'M30 92L30 56M50 92L50 46M70 92L70 58', s: 3, k: LEAF }, { e: [40, 78, 8, 4], f: LEAF2, s: 1 },
            { c: [30, 50, 11], f: PINK }, { c: [30, 50, 4.5], f: ORANGE, s: 1 }, { c: [50, 38, 11], f: PURPLE }, { c: [50, 38, 4.5], f: ORANGE, s: 1 },
            { c: [70, 52, 11], f: PINK }, { c: [70, 52, 4.5], f: ORANGE, s: 1 }],
        fountain: [{ r: [16, 70, 68, 20], f: STONE }, { r: [44, 34, 12, 36], f: STONE }, { p: 'M50 32Q30 18 20 66M50 32Q70 18 80 66', k: WAVE, s: 3 },
            { e: [50, 70, 30, 5], f: WATER, s: 1.5 }],
        kiosk: [{ r: [20, 44, 60, 46], f: CREAM }, { r: [32, 56, 36, 18], f: '#ffffff' }, { p: 'M14 44L22 22L78 22L86 44Z', f: '#ffffff' },
            { p: 'M22 22L30 44L38 22L46 44L54 22L62 44L70 22L78 44', s: 0 }, { p: 'M26 22L22 44L34 44L38 22ZM50 22L46 44L58 44L62 22ZM74 22L70 44L82 44L78 22Z', f: ORANGE, s: 1 }],
        balloons: [{ p: 'M34 48L50 92M50 40L50 92M66 48L50 92', s: 1.5 }, { e: [34, 34, 13, 16], f: PURPLE }, { e: [66, 34, 13, 16], f: ORANGE },
            { e: [50, 26, 13, 16], f: PINK }],
        rock: [{ p: 'M12 86L22 52L44 34L70 40L88 64L84 86Z', f: GREY }, { p: 'M44 34L50 58L70 40M50 58L36 86', s: 1.5 }],
        slide: [{ p: 'M22 90L22 30M36 90L36 30', s: 3 }, { p: 'M22 44L36 44M22 58L36 58M22 72L36 72', s: 2 },
            { p: 'M36 30Q60 34 70 70L86 86L78 92L62 74Q54 44 36 40Z', f: ORANGE }],
        swing: [{ p: 'M14 92L26 14L74 14L86 92', s: 3.5, k: BROWN }, { p: 'M42 14L42 66M58 14L58 66', s: 1.5 }, { r: [36, 66, 28, 7], f: PURPLE }],
        signpost: [{ r: [46, 26, 8, 66], f: BROWN }, { p: 'M20 24L74 24L84 32L74 40L20 40Z', f: WOOD }, { p: 'M80 48L26 48L16 56L26 64L80 64Z', f: WOOD }],
        mushroom: [{ p: 'M40 56L38 90L62 90L60 56Z', f: CREAM }, { p: 'M14 58Q16 20 50 18Q84 20 86 58Z', f: '#a1887f' },
            { c: [34, 40, 5], f: '#ffffff', s: 1 }, { c: [56, 30, 5], f: '#ffffff', s: 1 }, { c: [68, 46, 4], f: '#ffffff', s: 1 }],
        'picnic-table': [{ r: [12, 36, 76, 10], f: WOOD }, { p: 'M24 46L16 88M76 46L84 88', s: 4, k: BROWN }, { r: [8, 62, 84, 7], f: WOOD }],
        'ice-cream': [{ p: 'M34 48L66 48L50 92Z', f: SAND }, { p: 'M40 56L58 70M38 64L56 80M60 56L42 70M62 64L46 80', s: 1 }, { c: [50, 38, 18], f: PINK },
            { c: [42, 22, 6], f: '#ffffff', s: 1 }],
        lamp: [{ r: [46, 30, 8, 62], f: SLATE }, { r: [36, 88, 28, 6], f: SLATE }, { p: 'M34 30L66 30L58 10L42 10Z', f: PALE }],
        'map-board': [{ p: 'M30 66L26 92M70 66L74 92', s: 4, k: BROWN }, { r: [12, 14, 76, 54], f: CREAM }, { p: 'M20 58L36 34L52 50L64 26L80 46', s: 2, k: WAVE },
            { c: [64, 26, 4], f: ORANGE, s: 1 }],
        bridge: [{ p: 'M6 74Q50 22 94 74L94 84Q50 40 6 84Z', f: WOOD }, { p: 'M6 74Q50 22 94 74', s: 2.5 }, { p: 'M22 60L22 48M36 50L36 38M50 46L50 34M64 50L64 38M78 60L78 48', s: 2 },
            { p: 'M10 92Q30 86 50 92Q70 98 90 92', k: WAVE, s: 2.5 }],
        tent: [{ p: 'M50 14L90 88L10 88Z', f: '#ff8a65' }, { p: 'M50 14L60 88L40 88Z', f: CREAM }, { p: 'M50 14L50 6', s: 2 }],
        umbrella: [{ p: 'M50 30L50 92', s: 3 }, { p: 'M10 44Q14 12 50 10Q86 12 90 44Z', f: '#ffffff' }, { p: 'M10 44Q14 12 50 10L30 44ZM50 10L70 44L90 44Q86 12 50 10Z', f: PURPLE, s: 1 }],
        cactus: [{ p: 'M42 90L42 22Q50 12 58 22L58 90Z', f: '#66bb6a' }, { p: 'M42 56L28 56Q22 56 22 48L22 36Q28 30 32 36L32 46L42 46', f: '#66bb6a' },
            { p: 'M58 50L72 50Q78 50 78 42L78 30Q72 24 68 30L68 40L58 40', f: '#66bb6a' }, { r: [32, 88, 36, 6], f: BROWN }],
        hut: [{ r: [22, 46, 56, 44], f: WOOD }, { p: 'M12 50L50 16L88 50Z', f: BROWN }, { r: [42, 62, 16, 28], f: TRUNK }],
        bin: [{ p: 'M26 30L74 30L68 92L32 92Z', f: SLATE }, { r: [20, 20, 60, 10], f: SLATE }, { p: 'M42 40L42 82M58 40L58 82', s: 1.5 }],
        bench: [{ r: [12, 40, 76, 12], f: WOOD }, { r: [12, 58, 76, 8], f: WOOD }, { p: 'M22 66L22 88M78 66L78 88', s: 4, k: BROWN }],
        lion: [{ c: [50, 50, 40], f: '#e39b2d' }, { c: [50, 52, 24], f: '#f6d27a' }, { c: [42, 46, 3], f: INK, s: 0 }, { c: [58, 46, 3], f: INK, s: 0 },
            { p: 'M46 58L54 58L50 62Z', f: INK, s: 0 }],
        giraffe: [{ p: 'M44 92L44 30L72 18L74 30L56 36L56 92Z', f: '#f2b45a' }, { c: [50, 56, 4], f: '#9a5b1c', s: 0 }, { c: [50, 74, 4], f: '#9a5b1c', s: 0 },
            { c: [63, 26, 2], f: INK, s: 0 }],
        // TODO 7966 (bk-junior-1212): the grey trunk (2.03:1 on yellow) cased in INK, 2 units wider each side, as the paper
        // casing does (jr_printables_sheets.js casing, OQ 2590 (a)), so the simulator's floor meets the owner's 3:1 too; the
        // casing first, under the head (review b2_r1 N1: drawn after it, its edge and cap showed over the grey head)
        elephant: [{ p: 'M74 50Q90 62 82 90', s: 11 }, { e: [46, 52, 32, 26], f: GREY }, { p: 'M74 50Q90 62 82 90', s: 7, k: GREY }, { e: [40, 46, 12, 14], f: '#e0e0e0' },
            { c: [66, 44, 2.5], f: INK, s: 0 }],
        penguin: [{ e: [50, 52, 24, 38], f: INK }, { e: [50, 58, 15, 28], f: '#ffffff', s: 0 }, { p: 'M45 30L55 30L50 37Z', f: ORANGE, s: 0 },
            { c: [44, 24, 2.5], f: '#ffffff', s: 0 }, { c: [56, 24, 2.5], f: '#ffffff', s: 0 }],
        // jrleft2-1204p: the visitor mat's star in its smiley ring (robot-says-hello-3 v3's two mats), not a zoo square's
        'star-ring': starRing(),
        // OQ 7913 (a) (lane pics-1212): the post office's envelope (the printables' glyph, r = 0.3 of the side), white on the
        // course's blue start box (STREET below has the houses)
        'post-office': [{ r: [20, 29, 60, 42], f: '#ffffff' }, { p: 'M20 29L50 52L80 29' }],
    };

    /** OQ 7913 (a) (the owner 2026-12-12: "Paint them on the course"; lane pics-1212): the delivery street's squares
     *  (neighbourhood-delivery-1..3 v3; G01.md G1.2: the post office, houses 1 to 8, the bakery at 5, a cat at house 7's
     *  window), each the printables' glyph (scripts/jr_printables_sheets.js DRAW post / house / bakery / cat) at its r =
     *  0.3 of the square's side (37.5 units here), centred; the houses and the bakery 6 units lower (as the kit's house()
     *  drew them), so the box's top-left corner stays clear for the house's number. The house's door is the lesson
     *  pictures' (the kit's house()). The post office's envelope sits on the course's blue start box (painted first;
     *  12.5-87.5 units), whose blue shows round it, as the paper's blue card does. A house is drawn only numbered (NUMBERED) */
    const STREET = {
        house: [{ p: 'M22 52L50 24L78 52Z', f: ROOF }, { r: [27.5, 52, 45, 34], f: '#ffffff' }, { r: [44, 69, 12, 17], f: BROWN }],
        bakery: [{ p: 'M20 67Q50 22 80 67Z', f: LOAF }, { p: 'M39 52L44 65M56 50L61 65', s: 1.5 }],
        'house-with-cat': [{ p: 'M22 52L50 24L78 52Z', f: ROOF }, { r: [27.5, 52, 45, 34], f: '#ffffff' }, { r: [36, 54, 28, 24], f: PALE },
            { p: 'M43 64L44 55L49 60ZM57 64L56 55L51 60Z', f: CAT, s: 1.5 }, { c: [50, 67, 7.5], f: CAT, s: 1.5 },
            { c: [47.3, 66, 1], f: INK, s: 0 }, { c: [52.7, 66, 1], f: INK, s: 0 }],
    };
    /** the OQ 7913 follow-up (the owner 2026-12-12: "Paint the numbers"; lane pics-1212): each house's number in its box's
     *  top-left corner, where the lesson pictures (the kit's street_houses: x 0.1, baseline 0.3, 0.24 of the square in
     *  bold) and the paper mat (jr_printables_sheets.js) print it: one INK stroke NUMBER_W wide (no text primitive here, so
     *  the screen and the kit draw the same lines with no font), each digit 11.25 x 18 units (about 0.17 of the square
     *  tall: 50 mm on a 300 mm square) in x 3-14.25, y 5.5-23.5, clear of the roof and the loaf */
    const NUMBER_W = 4;
    const DIGITS = {
        1: 'M5.81 9.44L9.75 5.5L9.75 23.5',
        2: 'M4.35 10A4.27 4.27 0 1 1 12.12 12.45L4.12 23.5L13.35 23.5',
        3: 'M4.96 8.06A4.05 4.05 0 1 1 8.62 13.82L7.05 13.82M8.62 13.82A4.84 4.84 0 1 1 4.24 20.71',
        4: 'M10.88 23.5L10.88 5.5L3.9 17.88L13.69 17.88',
        5: 'M12.9 5.5L5.48 5.5L4.8 13.38A5.74 5.74 0 1 1 3.54 20.63',
        6: 'M12.45 6.62Q4.35 5.95 3.45 18.1A5.18 5.18 0 0 0 13.8 18.1A5.18 5.18 0 0 0 3.45 18.1',
        7: 'M3.9 5.5L13.35 5.5L7.05 23.5',
        8: 'M8.62 14.28A4.05 4.39 0 0 1 8.62 5.5A4.05 4.39 0 0 1 8.62 14.28A4.95 4.61 0 0 0 8.62 23.5A4.95 4.61 0 0 0 8.62 14.28',
    };
    /** the street's numbered pictures (the course files' ids: words only, the loader's form): id -> [its STREET drawing, its number] */
    const NUMBERED = {
        'house-one': ['house', 1], 'house-two': ['house', 2], 'house-three': ['house', 3], 'house-four': ['house', 4],
        'bakery-five': ['bakery', 5], 'house-six': ['house', 6], 'house-with-cat-seven': ['house-with-cat', 7], 'house-eight': ['house', 8],
    };
    for (const [id, [base, n]] of Object.entries(NUMBERED)) { PICTURES[id] = [...STREET[base], { p: DIGITS[n], s: NUMBER_W, num: n }]; }
    /** the word a picture's square is called by (the teacher's caption on paper) */
    const WORDS = { 'star-ring': 'star', 'palm-tree': 'palm tree', 'picnic-table': 'picnic table', 'ice-cream': 'ice cream', 'map-board': 'map board',
        'post-office': 'post office', 'house-one': 'house 1', 'house-two': 'house 2', 'house-three': 'house 3', 'house-four': 'house 4',
        'bakery-five': 'house 5, bakery', 'house-six': 'house 6', 'house-with-cat-seven': 'house 7, a cat', 'house-eight': 'house 8' };
    const word = (id) => WORDS[id] || id;

    const f2 = (v) => { const r = Math.round(v * 100) / 100; return String(Object.is(r, -0) ? 0 : r); };
    /** one picture as SVG markup, its box's top-left at (x, y), side s (in the caller's units: a nested <svg> of viewBox 0 0 100 100) */
    const own = (id) => (Object.prototype.hasOwnProperty.call(PICTURES, id) ? PICTURES[id] : null);
    function svg(id, x, y, s) {
        const P = own(id);
        if (!P) { throw new Error(`no floor picture ${id}`); }
        const out = [`<svg x="${f2(x)}" y="${f2(y)}" width="${f2(s)}" height="${f2(s)}" viewBox="0 0 100 100" data-floorpic="${id}">`];
        for (const q of P) {
            const sw = q.s === undefined ? 2 : q.s;
            const paint = ` fill="${q.f || 'none'}"` + (sw ? ` stroke="${q.k || INK}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"` : '');
            if (q.c) { out.push(`<circle cx="${q.c[0]}" cy="${q.c[1]}" r="${q.c[2]}"${paint}/>`); }
            else if (q.e) { out.push(`<ellipse cx="${q.e[0]}" cy="${q.e[1]}" rx="${q.e[2]}" ry="${q.e[3]}"${paint}/>`); }
            else if (q.r) { out.push(`<rect x="${q.r[0]}" y="${q.r[1]}" width="${q.r[2]}" height="${q.r[3]}"${paint}/>`); }
            else { out.push(`<path d="${q.p}"${paint}/>`); }
        }
        out.push('</svg>');
        return out.join('');
    }

    /** one picture drawn on a 2D canvas whose transform is world mm with y up (the simulator's floor): centred on (cx, cy), side s mm
     *  (Path2D reads the path data; absent - an old canvas - paths are skipped and the circles, ellipses and rectangles drawn) */
    function paint(ctx, id, cx, cy, s) {
        const P = own(id);
        if (!P) { return false; }
        ctx.save();
        ctx.translate(cx - s / 2, cy + s / 2);
        ctx.scale(s / 100, -s / 100);
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        const P2 = typeof Path2D === 'function' ? Path2D : null;
        for (const q of P) {
            let path = null;
            if (q.p) { if (!P2) { continue; } path = new P2(q.p); } else {
                ctx.beginPath();
                if (q.c) { ctx.arc(q.c[0], q.c[1], q.c[2], 0, 2 * Math.PI); }
                else if (q.e) { ctx.ellipse(q.e[0], q.e[1], q.e[2], q.e[3], 0, 0, 2 * Math.PI); }
                else { ctx.rect(q.r[0], q.r[1], q.r[2], q.r[3]); }
            }
            const sw = q.s === undefined ? 2 : q.s;
            if (q.f) { ctx.fillStyle = q.f; if (path) { ctx.fill(path); } else { ctx.fill(); } }
            if (sw) { ctx.strokeStyle = q.k || INK; ctx.lineWidth = sw; if (path) { ctx.stroke(path); } else { ctx.stroke(); } }
        }
        ctx.restore();
        return true;
    }

    /** a course's pictures (geom.pictures: [{ picture, rect }]) on a world-mm canvas: each centred in its rect at FILL */
    function paintAll(ctx, pictures) {
        for (const p of pictures || []) {
            const [x0, y0, x1, y1] = p.rect;
            paint(ctx, p.picture, (x0 + x1) / 2, (y0 + y1) / 2, FILL * Math.min(x1 - x0, y1 - y0));
        }
    }

    /** every fill and stroke colour a picture uses (the rows' colour check) */
    function colours() {
        const out = new Set();
        for (const P of Object.values(PICTURES)) { for (const q of P) { if (q.f) { out.add(q.f.toLowerCase()); } if (q.k) { out.add(q.k.toLowerCase()); } } }
        return [...out];
    }

    return { INK, FILL, STAR_MM, PICTURES, IDS: Object.keys(PICTURES), word, svg, paint, paintAll, colours };
}));
