/* The badge panel's script (src/badge/panel.ts draws the page, src/badge/badgeHost.ts answers; LMS_DESIGN §8 L7c). It only
 * posts what the learner pressed: a *Copy* button's id (the extension writes the clipboard), the level picked, the name
 * form, *Ask for this badge*, *Ask again*, the attestation form (its text and voucher: the host previews it) and its
 * *Ask for this badge*. The extension redraws the page by replacing it, which forgets this script's
 * variables (review L7c r1 S1): the level picked comes back drawn into the name form (its data-challenge / data-n, kept by
 * the host), and the half-typed name and voucher are kept in the webview's own state (vscode.setState) and put back. */
(function () {
    'use strict';
    const vscode = acquireVsCodeApi();
    const form = () => document.getElementById('name');
    const typed = () => { const f = form(); return f ? { name: String(f.elements.name.value), voucher: String(f.elements.voucher.value) } : null; };
    const kept = vscode.getState();
    if (kept && form()) { form().elements.name.value = String(kept.name || ''); form().elements.voucher.value = String(kept.voucher || ''); }
    document.addEventListener('input', () => { const t = typed(); if (t) { vscode.setState(t); } });
    document.addEventListener('click', (ev) => {
        const b = ev.target && ev.target.closest ? ev.target.closest('button') : null;
        if (!b) { return; }
        if (b.classList.contains('copy')) { vscode.postMessage({ type: 'copy', text: b.getAttribute('data-copy') || '' }); }
        if (b.classList.contains('pick')) { vscode.postMessage({ type: 'pick', challenge: b.getAttribute('data-challenge'), n: Number(b.getAttribute('data-n')) }); }
        if (b.classList.contains('again')) { vscode.postMessage({ type: 'again', item: b.getAttribute('data-item') }); }
    });
    document.addEventListener('submit', (ev) => {
        const f = ev.target;
        ev.preventDefault();
        if (f.id === 'name') {
            const at = f.hasAttribute('data-challenge') ? { challenge: f.getAttribute('data-challenge'), n: Number(f.getAttribute('data-n')) } : {};
            vscode.postMessage({ type: 'preview', ...at, ...typed() });
        }
        if (f.id === 'ask') { vscode.postMessage({ type: 'ask', challenge: f.getAttribute('data-challenge'), n: Number(f.getAttribute('data-n')) }); }
        if (f.id === 'attestAsk') { vscode.postMessage({ type: 'attestAsk' }); }
        if (f.id === 'attest') { vscode.postMessage({ type: 'attest', text: String(f.elements.text.value), voucher: String(f.elements.voucher.value) }); }
    });
}());
