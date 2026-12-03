/* CAM-3 (docs/design/CHALLENGE_CAMERA.md §6 "CAM-3"; src/sim/retestCamPage.ts, src/sim/retestCamPanel.ts): the re-test
 * camera page's script. One job camera worker (dist/sim/camworker.js, from a blob of its fetched bundle as media/sim/sim.js
 * camJobStart makes it), given the robot models (window.EVNModels) after its init, as the panel gives them.
 *
 *   host -> page   { type: 'post', msgs: [...] }      each message to the camera worker, in order (sim.js onChCam's posts)
 *   page -> host   { type: 'ready', kind, reason, renderer }   once: kind null = no WebGL in a worker (reason why)
 *                  { type: 'frame', cam, run, k, tExpUs, eLenUs, tAvailUs, mime, bytes }   each frame drawn
 *                  { type: 'error', message }          a camera's error (camWorker.ts), for the host's log
 */
(function () {
    'use strict';
    const vscode = acquireVsCodeApi();
    const state = document.getElementById('state');
    const say = (t) => { if (state) { state.textContent = t; } };
    let w;
    let drawn = 0;
    let shown = 0;
    const renderer = () => {
        try {
            const gl = document.createElement('canvas').getContext('webgl');
            const info = gl && gl.getExtension('WEBGL_debug_renderer_info');
            return !gl ? 'no WebGL on the page' : String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
        } catch (e) { return 'unknown'; }
    };
    window.addEventListener('message', (ev) => {
        const m = ev.data;
        if (!m || m.type !== 'post' || !Array.isArray(m.msgs) || !w) { return; }
        for (const x of m.msgs) { w.postMessage(x); }
    });
    (async () => {
        try {
            const r = await fetch(document.body.dataset.camworker);
            if (!r.ok) { throw new Error(`camworker.js: ${r.status}`); }
            w = new Worker(URL.createObjectURL(new Blob([await r.text()], { type: 'text/javascript' })), { name: 'EVN re-test cameras' });
        } catch (e) {
            say('The camera could not start.');
            vscode.postMessage({ type: 'ready', kind: null, reason: String((e && e.message) || e), renderer: renderer() });
            return;
        }
        let ready;
        const ok = new Promise((res) => { ready = res; });
        w.onmessage = (ev) => {
            const d = ev.data || {};
            if (d.op === 'ready') { ready(d); return; }
            if (d.op === 'error') { vscode.postMessage({ type: 'error', message: `camera ${d.cam}: ${d.message}` }); return; }
            if (d.op !== 'frame') { return; }
            drawn++;
            if (drawn - shown >= 30) { shown = drawn; say(`Drawing the re-test's frames: ${drawn} so far.`); }
            vscode.postMessage({ type: 'frame', cam: d.cam, run: d.run, k: d.k, tExpUs: d.tExpUs, eLenUs: d.eLenUs, tAvailUs: d.tAvailUs, mime: d.mime, bytes: new Uint8Array(d.bytes) });
        };
        w.onerror = (ev) => ready({ kind: null, reason: (ev && ev.message) || 'the camera worker did not start' });
        w.postMessage({ op: 'init' });
        w.postMessage({ op: 'models', models: window.EVNModels || {} });
        const d = await ok;
        if (!d.kind) { w.terminate(); w = undefined; say('The camera could not start: this window has no WebGL in a Web Worker.'); }
        else { say('Ready: the re-test\'s frames are drawn here.'); }
        vscode.postMessage({ type: 'ready', kind: d.kind || null, reason: d.reason || '', renderer: renderer() });
    })();
}());
