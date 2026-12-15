/* BCAM-1b: the frame viewer's page (src/sim/frameViewer.ts; docs/design/BCAM.md §6). The extension sends the picture as
 * base64; this decodes it with the options BCAM.md §3.4 measured equal to the desktop's cv2.imread, draws it at its own
 * size (the canvas's backing store is the picture's: the CSS box may be smaller, and the readout reads backing pixels), and
 * puts the HSV readout (hsvreadout.js, EVNHsv) under it without a pause (a still picture). It posts `drawn` once a picture
 * (or its error) is shown. */
(function () {
    'use strict';
    const vs = acquireVsCodeApi();
    const $ = (id) => document.getElementById(id);
    let ro = null;
    let sayTimer = 0;
    let seq = 0;     // the newest picture sent: an older decode that ends later is not drawn (review bcam_1b N5)
    /** the page's one live region: cleared, then set, so the same line twice is said twice */
    function say(text) {
        const r = $('fvSay');
        r.textContent = '';
        clearTimeout(sayTimer);
        sayTimer = setTimeout(() => { r.textContent = text; }, 30);
    }
    function bytesOf(b64) {
        const s = atob(b64);
        const u = new Uint8Array(s.length);
        for (let i = 0; i < s.length; i++) { u[i] = s.charCodeAt(i); }
        return u;
    }
    function shown(m, why) {
        $('fvName').textContent = m.name || 'Frame viewer';
        const e = $('fvErr');
        e.hidden = !why;
        e.textContent = why || '';
    }
    /** a PNG with a pixel under full alpha: its colour goes through the canvas's premultiplied store (review bcam_1b S2) */
    function seeThrough(c) {
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        for (let i = 3; i < d.length; i += 4) { if (d[i] !== 255) { return true; } }
        return false;
    }
    /** no picture: none left on screen to be read as this file's (review bcam_1b N4; r2 N1, N2), and an older decode still
     *  running is not drawn over the alert (r2 N3) */
    function none(m, why) {
        seq++;
        const c = $('fvC');
        c.width = 0;
        c.height = 0;
        c.setAttribute('aria-label', 'No picture');
        if (ro) { ro.clear(); }
        $('fvX').hidden = true;
        shown(m, why);
        $('fvSize').textContent = '';
    }
    async function draw(m) {
        const c = $('fvC');
        const my = ++seq;
        try {
            const bm = await createImageBitmap(new Blob([bytesOf(m.b64)], { type: m.mime }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
            if (my !== seq) { bm.close(); return; }
            // the backing store at the picture's own size (BCAM-1b row (1): a scaled canvas would read other pixels at other x, y)
            c.width = bm.width;
            c.height = bm.height;
            c.getContext('2d').drawImage(bm, 0, 0);
            bm.close();
            shown(m, '');
            const alpha = m.mime === 'image/png' && seeThrough(c)
                ? ' Some pixels are see-through: on those the line may differ from what OpenCV reads, and a fully or nearly see-through one reads 0, 0, 0.' : '';
            $('fvSize').textContent = `${c.width} × ${c.height} pixels. Point at the picture, tap it, or focus it and use the arrow keys: the line under it reads that pixel.${alpha}`;
            c.setAttribute('aria-label', `The picture ${m.name}, ${c.width} by ${c.height} pixels`);
            if (!ro) { ro = EVNHsv.attach(c, $('fvHsv'), { say, mark: $('fvX'), pad: $('fvPad'), pause: false }); } else { ro.refresh(); }
        } catch (err) {
            if (my !== seq) { return; }
            none(m, `This picture could not be decoded (${String(err && err.message || err).slice(0, 120)}).`);
        }
        vs.postMessage({ type: 'drawn', w: c.width, h: c.height });
    }
    window.addEventListener('message', (e) => {
        const m = e.data;
        if (!m || typeof m.type !== 'string') { return; }
        if (m.type === 'image') { void draw(m); }
        if (m.type === 'empty') { none(m, m.why); vs.postMessage({ type: 'drawn', w: 0, h: 0 }); }
    });
    vs.postMessage({ type: 'ready' });
}());
