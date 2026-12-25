/* The robot's sides in Junior mode (docs/curriculum/JR_DESIGN.md JD-2, increment JR4; need N14 of
 * docs/design/JR_JUNIOR_MODE.md): the right side red **and** with the wristband's shape, the left side blue with no
 * shape, so colour is never the only cue (README §9 JR "Access"). The same shape is on the *turn right* and *steer
 * right* pictures (src/junior/pictures.js draws them from SHAPES here), so a child matches the band on their wrist,
 * the robot's side and the block.
 *
 * The shape is the owner's. OQ 1341 was ruled (c) on 2026-11-21: a shape no other Junior picture uses (a hand is
 * already *stop* and *wait for my button*, a star *star turn* and G1.1.7's star mats). OQ 1650 asks which: CANDIDATES
 * (heart, moon, bolt; docs/curriculum/jr_shapes/index.html is the owner's preview), and DEFAULT_SHAPE is the one drawn
 * until the owner picks. **Swapping it** is one line: DEFAULT_SHAPE here (or a shape id passed to sides()), then
 * `node src/junior/pictures.js --write` redraws the two right-turn pictures (src/junior/test_junior.js fails while the
 * files lag). JR2a's controls must not use the picked shape.
 *
 * Who turns it on: the Simulator panel's page (media/sim/sim.js) draws the sides when the extension posts
 * `{ type: 'junior-sides', shape }` (a shape id; `shape: null` or `on: false` turns them off). The Junior layout posts it:
 * src/junior/juniorPage.ts sends `junior-sides` (the default shape) when a lesson opens and `on: false` when it closes
 * (jr-ide5, ctl-micro's Left). The page draws them in the 2D view (paint2d, in the robot's frame) and
 * passes parts3d's boxes to the 3D view and the cameras (media/sim/render3d.js robot(), through sim.js body3()).
 *
 * Data and pure functions only (no DOM): Node require('.../media/junior/wristband.js'); a page's classic script sets
 * the global evnJuniorWristband (src/sim/simPanel.ts loads it before render3d.js and sim.js).
 */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) { module.exports = api; }
    if (root) { root.evnJuniorWristband = api; }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    /** the side colours (JD-2: *turn right* red, *turn left* blue), and the shape's colour on the red. The two differ in
     * lightness, so they stay two greys on a black-and-white copy (#417, owner 2026-12-18: "Light blue left"): the red
     * L* 47.2, the blue the brand palette's light blue (media/theme/evn-palette.json dark.codeFn) L* 69.4, 22 apart
     * (tools/host_tests/test_jr_sides_lstar.py, at least its SIDES_MIN_DL). The light blue is 2.33:1 on white, so every
     * picture edges it in a dark outline (the same row's (d)); paint2d below draws no edge (#417 r1 S5: the simulator's
     * own view is not yet edged, grey417-1218p's done-file Left); it is 7.9:1 on the dark Junior page. Was #1f6fd1, L* 47.3: one grey. */
    const RIGHT = '#d7263d';
    const LEFT = '#8faae0';
    const MARK = '#ffffff';
    /** each shape's box: its path is drawn in [0, BOX] x [0, BOX], y down (SVG's), filled even-odd */
    const BOX = 24;

    const f2 = (v) => String(Math.round(v * 100) / 100);
    /** a circle as a path: two arcs, clockwise (sweep 1) or not */
    const circle = (cx, cy, r, sweep = 1) => `M${f2(cx + r)} ${f2(cy)}A${f2(r)} ${f2(r)} 0 1 ${sweep} ${f2(cx - r)} ${f2(cy)}A${f2(r)} ${f2(r)} 0 1 ${sweep} ${f2(cx + r)} ${f2(cy)}Z`;
    /** the sun's eight rays: a triangle each, from r0 out to r1, its base `w` wide */
    function rays(n, r0, r1, w) {
        let d = '';
        for (let i = 0; i < n; i++) {
            const a = (i / n) * 2 * Math.PI - Math.PI / 2, c = Math.cos(a), s = Math.sin(a), px = -s * w / 2, py = c * w / 2;
            const bx = 12 + c * r0, by = 12 + s * r0;
            d += `M${f2(bx + px)} ${f2(by + py)}L${f2(12 + c * r1)} ${f2(12 + s * r1)}L${f2(bx - px)} ${f2(by - py)}Z`;
        }
        return d;
    }

    /** a crescent moon: the outer circle (12, 12) radius R less a circle of radius r whose centre is (dx, dy) from it, its
     * horns up and to the right; the outer edge the long way round from the top horn, the inner edge back */
    function crescent(R, r, dx, dy) {
        const d = Math.hypot(dx, dy), a = (R * R - r * r + d * d) / (2 * d), h = Math.sqrt(R * R - a * a);
        const px = 12 + a * dx / d, py = 12 + a * dy / d;
        const p1 = [px + h * dy / d, py - h * dx / d], p2 = [px - h * dy / d, py + h * dx / d];
        return `M${f2(p1[0])} ${f2(p1[1])}A${f2(R)} ${f2(R)} 0 1 0 ${f2(p2[0])} ${f2(p2[1])}A${f2(r)} ${f2(r)} 0 0 1 ${f2(p1[0])} ${f2(p1[1])}Z`;
    }

    /** The candidate shapes (OQ 1341 (c)), each a path in the BOX, even-odd, with its English name (for the owner's
     * pick and the picture's <title>; never shown to a child as a word). jr45 drew heart, sun and ring-dot; lane
     * jr4shapes (s1121d) checked each against every Junior picture, mat and card (docs/curriculum/jr_shapes/) and added
     * moon and bolt: the sun reads as *how bright* / *light on* / the star (rays), the ring with a dot as the wheel, the
     * eye and the mats' ring. CANDIDATES are the three put to the owner (OQ 1650); every id here can be drawn. */
    const SHAPES = {
        heart: { name: 'heart', d: 'M12 21.2C12 21.2 2.6 14.9 2.6 8.6C2.6 5.3 5.2 2.8 8.3 2.8C10 2.8 11.3 3.7 12 5.1C12.7 3.7 14 2.8 15.7 2.8C18.8 2.8 21.4 5.3 21.4 8.6C21.4 14.9 12 21.2 12 21.2Z' },
        sun: { name: 'sun', d: circle(12, 12, 5.4) + rays(8, 7.2, 11.6, 3.4) },
        'ring-dot': { name: 'ring with a dot', d: circle(12, 12, 10.6) + circle(12, 12, 7, 0) + circle(12, 12, 3.4) },
        moon: { name: 'moon', d: crescent(10.4, 8.8, 5.6, -3.6) },
        bolt: { name: 'lightning bolt', d: 'M13 1.5L4.2 13.8L10.4 13.8L7.4 22.6L19.8 9.4L13.4 9.4L18.6 1.5Z' },
    };
    /** the three shapes put to the owner (OQ 1650, lane jr4shapes' recommendation first) */
    const CANDIDATES = ['heart', 'moon', 'bolt'];
    /** the shape drawn until the owner rules OQ 1341 / 1650 (a placeholder: the design's option (c), its first
     * candidate). **The owner's pick is this one line** (a CANDIDATES id), then `node src/junior/pictures.js --write`. */
    const DEFAULT_SHAPE = 'heart';

    /** The sides to draw: plain data (a page posts it, a worker receives it). `shape`: a SHAPES id; none: DEFAULT_SHAPE. */
    function sides(shape) {
        const id = shape == null ? DEFAULT_SHAPE : String(shape);
        const s = SHAPES[id];
        if (!s) { throw new Error('no wristband shape "' + id + '" (the shapes: ' + Object.keys(SHAPES).join(', ') + ')'); }
        return { right: RIGHT, left: LEFT, mark: MARK, shape: { id, d: s.d, box: BOX } };
    }

    /**
     * The 2D view's layout (the robot's frame: x forward, y left, mm; sim.js robotShape's numbers: `front` > 0, `rear` < 0,
     * `half` the body's half width): a strip along each long edge of the body, the right one (y < 0) red, the left blue,
     * and the shape's square in the middle of the right strip.
     */
    function layout2d(body) {
        const front = Number(body.front), rear = Number(body.rear), half = Number(body.half);
        const w = Math.max(8, Math.min(40, half * 0.4));
        const len = front - rear;
        const size = Math.min(w * 0.9, len * 0.5);
        return {
            right: { x0: rear, x1: front, y0: -half, y1: -half + w },
            left: { x0: rear, x1: front, y0: half - w, y1: half },
            mark: { cx: (front + rear) / 2, cy: -half + w / 2, size },
        };
    }

    /**
     * Draw the sides on a 2D context in the robot's frame (the canvas's y up, as sim.js's world: robot() has already
     * translated and rotated to the pose). The shape's top points forward and it reads unmirrored from above: a box
     * point (u, v) goes to x = cx - k (v - c), y = cy - k (u - c). `P2D` is the page's Path2D (none: the strips only).
     */
    function paint2d(ctx, body, s, P2D) {
        if (!s) { return; }
        const L = layout2d(body);
        ctx.save();
        ctx.fillStyle = s.right;
        ctx.fillRect(L.right.x0, L.right.y0, L.right.x1 - L.right.x0, L.right.y1 - L.right.y0);
        ctx.fillStyle = s.left;
        ctx.fillRect(L.left.x0, L.left.y0, L.left.x1 - L.left.x0, L.left.y1 - L.left.y0);
        if (typeof P2D === 'function' && s.shape) {
            const k = L.mark.size / s.shape.box, c = s.shape.box / 2;
            ctx.translate(L.mark.cx, L.mark.cy);
            ctx.transform(0, -k, -k, 0, k * c, k * c);
            ctx.fillStyle = s.mark;
            ctx.fill(new P2D(s.shape.d), 'evenodd');
        }
        ctx.restore();
    }

    /**
     * The 3D view's parts (the robot's frame: x forward, y left, z up, mm; sim.js body3's numbers: `front`, `rear` each
     * from the axle, `width`, `height`, `clearance`), and `wheelDiameter`: a panel down each side of the body, from the
     * clearance to the top, the right one red, the left blue; the shape a thin square on the right panel's outer face,
     * above the wheel where the body stands taller than it, else behind it, else in the middle. Each part is
     * { x, y, z, sx, sy, sz } (a centre and a size), the panels with their `colour`.
     */
    function parts3d(body, s, wheelDiameter) {
        if (!s) { return null; }
        const front = Number(body.front), rear = Number(body.rear), width = Number(body.width);
        const height = Number(body.height), clearance = Number(body.clearance), D = Number(wheelDiameter) || 0;
        const T = 2, len = front + rear, xm = (front - rear) / 2, tall = height - clearance;
        const panel = (side, colour) => ({ x: xm, y: side * (width / 2 + T / 2), z: clearance + tall / 2, sx: len, sy: T, sz: tall, colour });
        let mark;
        if (height - D >= 16) {
            const size = Math.min(height - D - 4, len * 0.5, 40);
            mark = { x: xm, z: (D + height) / 2, size };
        } else if (rear - D / 2 >= 12) {
            const space = rear - D / 2;
            mark = { x: -(rear + D / 2) / 2, z: clearance + tall / 2, size: Math.min(space - 2, tall - 4, 40) };
        } else {
            mark = { x: xm, z: clearance + tall / 2, size: Math.max(4, Math.min(len * 0.4, tall - 4, 40)) };
        }
        return {
            panels: [panel(-1, s.right), panel(1, s.left)],
            mark: { x: mark.x, y: -(width / 2 + T + 0.3), z: mark.z, sx: mark.size, sy: 0.6, sz: mark.size },
            // the mark's texture (render3d.js draws it: the side's red, the shape in `markColour` over its middle 80 %)
            shape: s.shape, colour: s.right, markColour: s.mark,
        };
    }

    return { RIGHT, LEFT, MARK, BOX, SHAPES, CANDIDATES, DEFAULT_SHAPE, sides, layout2d, paint2d, parts3d };
}));
