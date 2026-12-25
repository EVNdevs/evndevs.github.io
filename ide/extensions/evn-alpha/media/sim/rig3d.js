/* A lesson's machine in the 3D view (lane view3d17, #408 finding 4): on a body rig course (src/sim/engine/rig.ts: the arm
 * bench, the balancer, its stand and its held bench, the lab benches) the 3D view draws the rig and never the class robot.
 * Loaded by sim.js the first time 3D is open on such a course, and never before (its start reads no byte more).
 *
 * Everything is drawn from the rig's own numbers, which the worker posts (workerCore.ts): the geom's `bodyRig` has the
 * bodies (shape, wheel, `com`, `at`), the joints (`a`, `b`, `at`, `axis`, `limits`, whether a `motor` drives it) and the IMU, all mm in the rig's
 * frame; each snapshot's `rigAt` has where the rig stands and where each body is now, as the engine has it:
 *     [x, y, z of the rig's origin, its rotation x y z w,  then a body: x, y, z of its centre of mass, its rotation x y z w]
 * A body's shape is centred on its centre of mass (rig.ts), so it is drawn there; a joint fixed to the world is drawn from
 * the origin; what joins two bodies is drawn from the joint to the body it carries, so an arm turns about its own axle.
 * Simple solids only: the column, the stand's legs, a slider's rail and an arm's bar have no size in the rig and are drawn
 * to hold what has one. What is not drawn is said in one line (line()).
 *
 * No DOM: the global EVNRig3D = { draw, parts, frame, line }, on render3d.js' Scene3D (its box, cyl and sph). */
'use strict';
(() => {
    const root = typeof self !== 'undefined' ? self : globalThis;
    const PALE = '#c7d3e6', DARK = '#5c6670', DISC = '#828d96', HUB = '#dfe4ea', TAN = '#c89c62', PIN = '#1f2428', BOARD = '#5f9e88', RAIL = '#9aa3ab';
    /** how the view first shows it: turned off its back to its right side (rad), the side the lessons' drawings show it from (an arm
     *  on a bench from the other side: its angle grows anticlockwise there, 0 level to the right, as they draw it); how
     *  far up; how much of the view's height it fills; and where its middle is (view3d.js START_AT, FOLLOW_LOW), above the
     *  lines at the view's foot */
    const TURN = 1, ELEV = 0.4, TALL = 0.45, AT = [[0, -0.1], [-0.15, -0.1]], LOW = 0.1;
    const hex = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16) / 255);
    const add = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
    const len = (a) => Math.hypot(a[0], a[1], a[2]);
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
    const O = [0, 0, 0], X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
    /** v turned by q = [x, y, z, w] */
    const turn = (q, v) => { const u = [q[0], q[1], q[2]], t = cross(u, v).map((x) => 2 * x); return add(add(v, t, q[3]), cross(u, t)); };
    /** a model matrix (column major): the unit mesh's x, y, z axes laid along the world vectors ex, ey, ez, at p */
    const mat = (ex, ey, ez, p) => [...ex, 0, ...ey, 0, ...ez, 0, ...p, 1];
    const times = (v, k) => [v[0] * k, v[1] * k, v[2] * k];

    /** where the rig is in this snapshot: its own frame and each body's, `p` a rig-frame point's place now; null without it */
    function where(rig, s) {
        const a = s && s.rigAt, n = rig && rig.bodies && rig.bodies.length;
        if (!n || !Array.isArray(a) || a.length !== 7 + 7 * n) { return null; }
        const frame = (k, c) => { const o = a.slice(k, k + 3), q = a.slice(k + 3, k + 7); return { q, o, p: (v) => add(o, turn(q, add(v, c, -1))), d: (v) => turn(q, v) }; };
        const at = { world: frame(0, O) };
        rig.bodies.forEach((b, i) => { at[b.name] = frame(7 + 7 * i, add(b.at || O, b.com || O)); });
        return at;
    }

    /** the rig's drawn parts in the world now: [{ of, mesh: 'box' | 'cyl' | 'sph', m, c }], `of` the body, joint or base it
     *  is; [] when the snapshot does not say where the machine is */
    function parts(rig, s) {
        const at = where(rig, s), out = [];
        if (!at) { return out; }
        const put = (of, mesh, m, c) => { out.push({ of, mesh, m, c }); };
        /** a box sx x sy x sz centred at the rig-frame point c of frame F */
        const box = (of, F, c, [sx, sy, sz], col) => put(of, 'box', mat(times(F.d(X), sx), times(F.d(Y), sy), times(F.d(Z), sz), F.p(c)), col);
        /** a cylinder (radius r, w long along ax) centred there */
        const cyl = (of, F, c, ax, r, w, col) => {
            const k = unit(ax), e = unit(cross(Math.abs(k[2]) > 0.9 ? X : Z, k)), f = cross(k, e);
            put(of, 'cyl', mat(times(F.d(e), r), times(F.d(f), r), times(F.d(k), w), F.p(c)), col);
        };
        /** a bar from a to b (rig-frame points of F), t wide and w deep along `side` */
        const bar = (of, F, a, b, side, t, w, col) => {
            const d = add(b, a, -1), k = unit(d), e = unit(side), f = cross(k, e);
            put(of, 'box', mat(times(F.d(f), t), times(F.d(e), w), times(F.d(k), len(d)), F.p(times(add(a, b), 0.5))), col);
        };
        const W = at.world, by = Object.fromEntries(rig.bodies.map((b) => [b.name, b])), com = (b) => add(b.at || O, b.com || O);
        const joints = rig.joints || [], wheelOf = (j) => j.kind === 'hinge' && by[j.b] && by[j.b].wheel;
        /** a point of the world's: straight down to the floor from the rig-frame point c */
        const post = (of, c, r, col) => { const p = W.p(c); if (p[2] > 1) { put(of, 'box', mat(times(X, 2 * r), times(Y, 2 * r), [0, 0, p[2]], [p[0], p[1], p[2] / 2]), col); } };

        for (const b of rig.bodies) {
            const F = at[b.name], c = com(b), q = b.shape || {};
            if (b.wheel) {
                // the tyre, a pale disc on both faces and a spoke across it, so a turning wheel is seen to turn
                const { d, w } = b.wheel, ax = b.wheel.axis || Y, sp = Math.abs(ax[2]) > 0.9 ? X : Z;
                cyl(b.name, F, c, ax, d / 2, w, DARK);
                cyl(b.name, F, c, ax, 0.3 * d, w + 2, HUB);
                bar(b.name, F, add(c, sp, -0.42 * d), add(c, sp, 0.42 * d), ax, 5, w + 3, PIN);
            } else if (q.sphere) {
                const r = q.sphere.d / 2;
                put(b.name, 'sph', mat(times(F.d(X), r), times(F.d(Y), r), times(F.d(Z), r), F.p(c)), TAN);
            } else if (q.cylinder) { cyl(b.name, F, c, q.cylinder.axis || Y, q.cylinder.d / 2, q.cylinder.w, TAN); } else if (q.box && joints.some((j) => wheelOf(j) && j.a === b.name)) {
                // a robot's body: two side plates and three decks, whose outside is the rig's box; its sensors stand in it
                const [x, y, z] = q.box, T = 5, imus = (rig.sensors || []).filter((n) => n.kind === 'imu' && n.body === b.name);
                for (const k of [1, -1]) { box(b.name, F, add(c, [0, k * (y - T) / 2, 0]), [x, T, z], PALE); }
                const mid = imus.length ? add(b.at || O, imus[0].at || O)[2] - 6 : c[2];
                for (const h of [c[2] - (z - T) / 2, mid, c[2] + (z - T) / 2]) { box(b.name, F, [c[0], c[1], h], [x - 2, y - 2 * T, T], DISC); }
                for (const n of imus) { box('imu', F, add(b.at || O, n.at || O), [24, 24, 6], BOARD); }
            } else if (q.box) { box(b.name, F, c, q.box, TAN); }
        }

        joints.forEach((j, i) => {
            const of = `joint ${i + 1}`, A = at[j.a], B = at[j.b], b = by[j.b], J = j.at || O, ax = unit(j.axis || Y);
            if (!A || !B) { return; }
            if (wheelOf(j)) {
                // the wheel's motor, inboard of it on the body, and its housing up to the body's lowest deck
                const a = by[j.a], sd = Math.sign(J[1]) || 1, half = b.wheel.w / 2, m = add(J, ax, -sd * (half + 28) * (Math.sign(ax[1]) || 1));
                cyl(of, A, m, ax, 0.32 * b.wheel.d, 48, DARK);
                if (a && a.shape && a.shape.box) { const low = com(a)[2] - a.shape.box[2] / 2 + 5; if (low > m[2]) { box(of, A, [m[0], m[1], (m[2] + low) / 2], [0.5 * b.wheel.d, 40, low - m[2]], DARK); } }
                return;
            }
            if (j.kind === 'slider') {
                // the rail beside the body's middle, over all its travel, on two posts
                const c = com(b), h = b.shape && b.shape.box ? b.shape.box : [40, 40, 40], lim = j.limits || [-200, 200], side = [0, h[1] / 2 - 4, -h[2] / 2 - 5];
                const e = lim.map((v, k) => add(add(c, ax, v + (k ? 1 : -1) * (h[0] / 2 + 10)), side));
                bar(of, W, e[0], e[1], Y, 10, 8, RAIL);
                for (const k of e) { post('base', add(k, Z, -5), 5, DARK); }
                return;
            }
            const c = com(b);
            if (j.kind !== 'hinge') { bar(of, B, J, c, Y, 12, 12, PALE); return; }
            // a hinge that carries an arm: the bar is drawn on the arm's own frame, from the axle to the body's middle. On the
            // world it turns before the column that carries the motor; on a cart, beside the cart, which it would run through
            const cart = by[j.a], out2 = cart && cart.shape && cart.shape.box ? cart.shape.box[1] / 2 + 8 : 0;
            const from = add(J, ax, -out2), to = add(c, ax, -out2), body = b.shape || {}, half = body.cylinder ? body.cylinder.w / 2 : body.sphere ? body.sphere.d / 2 : 20;
            bar(of, B, from, to, ax, 14, 10, PALE);
            cyl(of, B, from, ax, 11, 14, HUB);
            cyl(of, B, from, ax, 4, 18, PIN);
            if (out2) { cyl(of, B, times(add(to, c), 0.5), ax, 4, out2, PIN); cyl(of, A, add(J, ax, -out2 / 2), ax, 6, out2, DARK); return; }
            // the motor and its column behind the arm, as seen from the side where its angle grows anticlockwise (TURN)
            const m = add(J, ax, -half - 20);
            cyl('motor', A, add(J, ax, -(half + 10) / 2), ax, 6, half + 10, PIN);
            cyl('motor', A, m, ax, 28, 26, DISC);
            const p = W.p(add(m, ax, -6));
            if (j.a === 'world' && p[2] > 24) {
                // the column under the motor and its foot, upright on the floor whatever way the arm starts
                const f = unit([W.d(X)[0], W.d(X)[1], 0]), g = cross(Z, f);
                put('base', 'box', mat(times(f, 40), times(g, 24), [0, 0, p[2]], [p[0], p[1], p[2] / 2]), DARK);
                put('base', 'box', mat(times(f, 130), times(g, 90), [0, 0, 14], [p[0], p[1], 7]), DARK);
            }
        });

        if (rig.base === 'stand') {
            // the fall stand: the axle on two bearings, two legs from each to the floor, outside the wheels
            const wide = Math.max(30, ...rig.bodies.map((b) => Math.abs(com(b)[1]) + (b.wheel ? b.wheel.w / 2 : b.shape && b.shape.box ? b.shape.box[1] / 2 : 0))), h = W.o[2];
            const f = unit([W.d(X)[0], W.d(X)[1], 0]);
            for (const k of [1, -1]) {
                const c = W.p([0, k * (wide + 9), 0]), g = W.d(Y);
                put('base', 'cyl', mat(times(f, 11), times(Z, 11), times(g, -14), c), RAIL);
                for (const e of [1, -1]) {
                    const foot = add([c[0], c[1], 0], f, e * 0.55 * h), d = add(c, foot, -1), kk = unit(d);
                    put('base', 'box', mat(times(cross(g, kk), 9), times(g, 8), d, times(add(c, foot), 0.5)), RAIL);
                }
            }
        }
        return out;
    }

    /** the machine drawn into render3d.js' scene (Scene3D.frame, in the robot's place) */
    function draw(sc, vp, s, rig) {
        for (const q of parts(rig, s)) { sc.draw(vp, q.m, hex(q.c), { mesh: sc[q.mesh] }); }
    }

    /** what the camera frames: where the machine stands (a bench: its base, which an arm's load moves about; a robot on its
     *  wheels: its pose) and its box, front and rear from there; the view's turn */
    function frame(rig, s) {
        const at = where(rig, s);
        if (!at) { return null; }
        const W = at.world, bench = rig.base !== 'floor' || (rig.joints || []).some((j) => j.a === 'world');
        const h = Math.atan2(W.d(X)[1], W.d(X)[0]) * 180 / Math.PI;
        const pose = bench || !s.pose ? { x: W.o[0], y: W.o[1], z: 0, heading: h } : { ...s.pose, z: 0 };
        // the box holds the machine at every turn of its joints: each body's reach from the joint that carries it
        let long = 60, wide = 60, high = 0;
        for (const b of rig.bodies) {
            const c = add(b.at || O, b.com || O), q = b.shape || {}, r = b.wheel ? b.wheel.d / 2 : q.sphere ? q.sphere.d / 2 : q.cylinder ? q.cylinder.d / 2 : q.box ? Math.max(q.box[0], q.box[2]) / 2 : 0;
            const j = (rig.joints || []).find((x) => x.b === b.name), J = j && j.kind === 'hinge' ? j.at || O : null, z0 = W.o[2];
            const reach = j && j.kind === 'slider' ? Math.max(...(j.limits || [200]).map(Math.abs)) : J ? len(add(c, J, -1)) : Math.hypot(c[0], c[2]) * (bench ? 1 : 0.4);
            long = Math.max(long, reach + r); wide = Math.max(wide, Math.abs(c[1]) + 45);
            high = Math.max(high, z0 + (J ? J[2] + reach : c[2]) + r);
        }
        return { pose, body: { front: long, rear: long, width: 2 * wide, height: high, turn: TURN - ((rig.joints || []).some((j) => j.a === 'world' && j.kind === 'hinge') ? Math.PI : 0), elev: ELEV, tall: TALL, at: AT, low: LOW } };
    }

    /** the one line under the view: what of the machine it does not draw. A motor is drawn at a wheel and at a hinge on the bench
     *  itself (parts()); a cart's, and its pendulum's, are not */
    function line(rig) {
        const wheel = new Set(rig.bodies.filter((b) => b.wheel).map((b) => b.name)), off = (rig.joints || []).filter((j) => j.motor && !(j.kind === 'hinge' && (wheel.has(j.b) || j.a === 'world'))).length;
        const no = [...(rig.base === 'held' ? ['the hand that holds the robot'] : []), ...(off ? [off > 1 ? 'the motors' : 'the motor'] : []), 'the EVN board'];
        return `Simple solids. Not drawn: ${no.join(', ')} and the cables.`;
    }

    const api = { draw, parts, frame, line };
    root.EVNRig3D = api;
    if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
})();
