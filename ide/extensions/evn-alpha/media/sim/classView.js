/* The class view's page (L10a; docs/design/LMS_DESIGN.md §6.7): the table of a class folder's hand-ins, drawn from the
 * host's `rows` message (src/sim/classViewHost.ts; the cells are classView.ts rowCells'). Every value from a file is set
 * with textContent, never as HTML (a pair's name is typed by a child and sealed as typed). The page posts only `ready`, `verify`,
 * `verify-all`, `open`, `csv`, `refresh`, `copy-link` (only which link: `page` or `vscode`), `reply` and `attest`, with a row's
 * index where one is meant. The class links (LMS_DESIGN §6.6) are the host's, of the key the view opens with, shown as text.
 * L10b2: a row's Reply and Attest are the host's (classView.ts replyAction / attestAction): on, or off with the host's words
 * beside it; the reply's text is typed in VS Code's own input box, never on this page.
 */
(function () {
    'use strict';
    const vs = acquireVsCodeApi();
    const $ = (id) => document.getElementById(id);
    const el = (tag, cls, text) => {
        const e = document.createElement(tag);
        if (cls) { e.className = cls; }
        if (text !== undefined) { e.textContent = String(text); }
        return e;
    };
    const button = (label, onClick, disabled) => {
        const b = el('button', 'cv-btn', label);
        b.type = 'button';
        b.disabled = !!disabled;
        b.addEventListener('click', onClick);
        return b;
    };

    /** a row action from the host: { on, why } or null (no button) */
    const action = (a) => (a && typeof a === 'object' ? { on: !!a.on, why: String(a.why || '') } : null);
    /** L10b2: a Reply / Attest button, off with the host's words beside it */
    const actionButton = (box, a, label, onClick) => {
        if (!a) { return; }
        box.appendChild(button(label, onClick, state.busy || !a.on));
        if (!a.on && a.why) { box.appendChild(el('span', 'cv-why', `${label}: ${a.why}`)); }
    };

    let state = { columns: [], rows: [], busy: false, folder: '', key: '', note: '', links: null };

    function draw() {
        $('cvFolder').textContent = state.folder;
        $('cvKey').textContent = state.key;
        $('cvNote').textContent = state.note || '';
        $('cvLinkPage').textContent = state.links ? state.links.page : '';
        $('cvLinkVscode').textContent = state.links ? state.links.vscode : '';
        $('cvCopyPage').disabled = !state.links;
        $('cvCopyVscode').disabled = !state.links;
        const hand = state.rows.filter((r) => r.kind === 'handin').length;
        const work = state.rows.filter((r) => r.kind === 'work').length, other = state.rows.length - hand - work;
        $('cvCount').textContent = `${hand} hand-in${hand === 1 ? '' : 's'}${work ? `, ${work} of sealed work` : ''}, ${other} other file${other === 1 ? '' : 's'}`;
        $('cvVerifyAll').disabled = state.busy || !hand;
        $('cvCsv').disabled = state.busy || !state.rows.length;
        $('cvRefresh').disabled = state.busy;
        const head = $('cvHead');
        head.replaceChildren();
        const hr = el('tr');
        for (const c of state.columns) { const th = el('th', '', c); th.scope = 'col'; hr.appendChild(th); }
        hr.appendChild(el('th', 'cv-actions', ''));
        head.appendChild(hr);
        const body = $('cvBody');
        body.replaceChildren();
        state.rows.forEach((r, i) => {
            const tr = el('tr', `cv-${r.kind} cv-v-${r.verified}`);
            r.cells.forEach((c, j) => {
                const td = el(j === 0 ? 'th' : 'td', '', c);
                if (j === 0) { td.scope = 'row'; }
                tr.appendChild(td);
            });
            const act = el('td', 'cv-actions');
            if (r.kind === 'handin') {
                act.appendChild(button('Verify', () => vs.postMessage({ type: 'verify', index: i }), state.busy));
                act.appendChild(button('Open', () => vs.postMessage({ type: 'open', index: i }), state.busy));
                actionButton(act, r.reply, 'Reply', () => vs.postMessage({ type: 'reply', index: i }));
                actionButton(act, r.attest, 'Attest', () => vs.postMessage({ type: 'attest', index: i }));
            }
            // a sealed work (src/sim/work.ts): files, not runs, so nothing to verify
            if (r.kind === 'work') { act.appendChild(button('Open', () => vs.postMessage({ type: 'open', index: i }), state.busy)); }
            tr.appendChild(act);
            body.appendChild(tr);
        });
    }

    window.addEventListener('message', (ev) => {
        const m = ev.data;
        if (!m || m.type !== 'rows') { return; }
        state = {
            columns: Array.isArray(m.columns) ? m.columns.map(String) : [],
            rows: Array.isArray(m.rows) ? m.rows.map((r) => ({ cells: Array.isArray(r.cells) ? r.cells.map(String) : [], kind: String(r.kind), verified: String(r.verified), reply: action(r.reply), attest: action(r.attest) })) : [],
            busy: !!m.busy, folder: String(m.folder || ''), key: String(m.key || ''), note: String(m.note || ''),
            links: m.links && typeof m.links.page === 'string' && typeof m.links.vscode === 'string' ? { page: m.links.page, vscode: m.links.vscode } : null,
        };
        draw();
    });

    $('cvVerifyAll').addEventListener('click', () => vs.postMessage({ type: 'verify-all' }));
    $('cvCsv').addEventListener('click', () => vs.postMessage({ type: 'csv' }));
    $('cvRefresh').addEventListener('click', () => vs.postMessage({ type: 'refresh' }));
    $('cvCopyPage').addEventListener('click', () => vs.postMessage({ type: 'copy-link', to: 'page' }));
    $('cvCopyVscode').addEventListener('click', () => vs.postMessage({ type: 'copy-link', to: 'vscode' }));
    vs.postMessage({ type: 'ready' });
}());
