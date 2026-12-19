/* EVN's paid codes in the buyer's browser: the shared script of /buy/ and /paid/ (LMS_DESIGN.md §7.1, "Buying", "The
 * code", "The secret and the reference"; docs/session/2026-12-13_lmslaunch/PLAN.md B5). No dependency; the same file runs
 * in the browser (window.EvnPay) and in Node (module.exports), so scripts/test_buy_pages.js checks the functions the
 * pages run against learn/tests/stripe_code_fixture.json, the fixture stripe.php and stripe.js share.
 *
 *   - the secret `k`: 32 random bytes, drawn by /buy/ and kept in this browser's localStorage only;
 *   - the reference: SHA-256 of the 32 bytes, 64 lowercase hex digits (the checkout's client_reference_id);
 *   - the paid id: SHA-256 of the ASCII bytes `EVNPAY1.` + the checkout session id (what /api/stripe/code is asked);
 *   - the code: `EVNPAY1.<session id>.<k in 43 base64url characters, no padding>`.
 *
 * localStorage holds exactly three lists (and nothing about the learner, the licence or the device): pending secrets
 * {k, purpose, at}, pending sessions {session, at} and shown codes {code, until, last}. sweep(now) drops a pending
 * secret or session 30 days after `at`, and a shown code once its `until` has passed everywhere. The colour-scheme
 * button writes the site's own `evn-theme` key when pressed, as every page of the site does.
 */
(function (root) {
    'use strict';

    var PREFIX = 'EVNPAY1.';
    var DAY_MS = 86400000;
    var KEEP_MS = 30 * DAY_MS;             // a pending secret or session is dropped 30 days after it was stored (K-12 n1)
    var POLL_MS = 15000;                   // /paid/ asks again every 15 s ...
    var POLL_FOR_MS = 10 * 60000;          // ... for up to 10 minutes
    var API = 'https://learn.coresg.tech/api/stripe/code';
    var PURPOSES = ['retest', 'badge-retest', 'badge-teacher'];
    var KEYS = { secrets: 'evn-pay-secrets', sessions: 'evn-pay-sessions', codes: 'evn-pay-codes' };
    var SESSION_RE = /^cs_(live|test)_[A-Za-z0-9]+$/;
    var ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

    /* ---- encodings and hashes ------------------------------------------------------------------------------------ */

    /** base64url of `bytes` (a Uint8Array), no padding */
    function b64url(bytes) {
        var out = '', i;
        for (i = 0; i + 2 < bytes.length; i += 3) {
            var n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
            out += ALPHABET[n >> 18] + ALPHABET[(n >> 12) & 63] + ALPHABET[(n >> 6) & 63] + ALPHABET[n & 63];
        }
        if (bytes.length - i === 1) {
            var a = bytes[i] << 16;
            out += ALPHABET[a >> 18] + ALPHABET[(a >> 12) & 63];
        } else if (bytes.length - i === 2) {
            var b = (bytes[i] << 16) | (bytes[i + 1] << 8);
            out += ALPHABET[b >> 18] + ALPHABET[(b >> 12) & 63] + ALPHABET[(b >> 6) & 63];
        }
        return out;
    }

    /** the bytes of a base64url text, or null unless re-encoding them gives the same text (the canonical form only) */
    function fromB64url(text) {
        if (typeof text !== 'string' || !/^[A-Za-z0-9_-]*$/.test(text) || text.length % 4 === 1) { return null; }
        var bytes = new Uint8Array(Math.floor(text.length * 3 / 4)), bits = 0, acc = 0, j = 0;
        for (var i = 0; i < text.length; i++) {
            acc = (acc << 6) | ALPHABET.indexOf(text[i]);
            bits += 6;
            if (bits >= 8) { bits -= 8; bytes[j++] = (acc >> bits) & 255; }
        }
        return b64url(bytes) === text ? bytes : null;
    }

    function webCrypto() {
        var c = typeof crypto !== 'undefined' ? crypto : (typeof globalThis !== 'undefined' ? globalThis.crypto : undefined);
        if (!c || !c.subtle || !c.getRandomValues) { throw new Error('this browser has no Web Crypto'); }
        return c;
    }

    /** SHA-256 of `bytes`, 64 lowercase hex digits (async) */
    function sha256Hex(bytes) {
        return webCrypto().subtle.digest('SHA-256', bytes).then(function (d) {
            var a = new Uint8Array(d), s = '';
            for (var i = 0; i < a.length; i++) { s += (a[i] < 16 ? '0' : '') + a[i].toString(16); }
            return s;
        });
    }

    function ascii(text) {
        var a = new Uint8Array(text.length);
        for (var i = 0; i < text.length; i++) { a[i] = text.charCodeAt(i) & 127; }
        return a;
    }

    /** the reference of secret `k` (32 bytes): SHA-256 of the bytes, never of their text */
    function referenceOf(k) { return sha256Hex(k); }

    /** the paid id of checkout session `session`: SHA-256 of `EVNPAY1.` + the session id */
    function paidIdOf(session) { return sha256Hex(ascii(PREFIX + session)); }

    /** the code a buyer pastes into the extension */
    function codeOf(session, k) { return PREFIX + session + '.' + b64url(k); }

    /** the checkout session id of a code, or null */
    function sessionOfCode(code) {
        var p = typeof code === 'string' ? code.split('.') : [];
        return p.length === 3 && p[0] + '.' === PREFIX && SESSION_RE.test(p[1]) ? p[1] : null;
    }

    /** the checkout session id from the fragment, else from the query's `session_id`; null unless it is one */
    function sessionFrom(hash, search) {
        var h = String(hash || '').replace(/^#/, '');
        if (SESSION_RE.test(h)) { return h; }
        var m = /(?:^\?|&)session_id=([^&#]*)/.exec(String(search || ''));
        var q = m ? m[1] : '';
        return SESSION_RE.test(q) ? q : null;
    }

    /** whether `link` is a Payment Link address: https://buy.stripe.com/ and a path, no query or fragment of its own (the
     *  page adds ?client_reference_id=). One predicate for /buy/'s "on sale" and scripts/buy_pages.js' build check. */
    function linkOk(link) { return typeof link === 'string' && /^https:\/\/buy\.stripe\.com\/[^?#\s@]+$/.test(link); }

    /** 32 fresh random bytes */
    function newSecret() { return webCrypto().getRandomValues(new Uint8Array(32)); }

    /* ---- the store: three lists in localStorage ------------------------------------------------------------------ */

    var DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
    var VALID = {
        secrets: function (e) { return e && typeof e.k === 'string' && fromB64url(e.k) && e.k.length === 43 && PURPOSES.indexOf(e.purpose) >= 0 && typeof e.at === 'number'; },
        sessions: function (e) { return e && typeof e.session === 'string' && SESSION_RE.test(e.session) && typeof e.at === 'number'; },
        codes: function (e) { return e && sessionOfCode(e.code) && typeof e.until === 'string' && DAY_RE.test(e.until) && typeof e.last === 'string'; }
    };

    /** whether day `until` (YYYY-MM-DD) has ended everywhere at time `now` (ms): its end at UTC-12 is past */
    function untilPassed(until, now) { return now >= Date.parse(until + 'T12:00:00Z') + DAY_MS; }

    function Store(storage) { this.s = storage; }
    Store.prototype.list = function (name) {
        var v;
        try { v = JSON.parse(this.s.getItem(KEYS[name]) || '[]'); } catch (e) { v = []; }
        return Array.isArray(v) ? v.filter(VALID[name]) : [];
    };
    Store.prototype.put = function (name, list) {
        if (list.length) { this.s.setItem(KEYS[name], JSON.stringify(list)); } else { this.s.removeItem(KEYS[name]); }
    };
    Store.prototype.addSecret = function (k, purpose, at) {
        this.put('secrets', this.list('secrets').concat([{ k: b64url(k), purpose: purpose, at: at }]));
    };
    Store.prototype.addSession = function (session, at) {
        var l = this.list('sessions');
        if (!l.some(function (e) { return e.session === session; })) { this.put('sessions', l.concat([{ session: session, at: at }])); }
    };
    Store.prototype.addCode = function (code, until, last) {
        var l = this.list('codes').filter(function (e) { return e.code !== code; });
        this.put('codes', l.concat([{ code: code, until: until, last: last }]));
    };
    Store.prototype.drop = function (name, pred) {
        this.put(name, this.list(name).filter(function (e) { return !pred(e); }));
    };
    /** drops a pending secret or session 30 days after it was stored, and a shown code once its `until` has passed */
    Store.prototype.sweep = function (now) {
        this.drop('secrets', function (e) { return now - e.at >= KEEP_MS; });
        this.drop('sessions', function (e) { return now - e.at >= KEEP_MS; });
        this.drop('codes', function (e) { return untilPassed(e.until, now); });
    };

    /* ---- asking the site ------------------------------------------------------------------------------------------ */

    /** POST the paid id of `session` to /api/stripe/code. Resolves {state: 'pending' | 'busy' | 'paid' | 'error', body} */
    function ask(session, fetchFn) {
        return paidIdOf(session).then(function (pid) {
            return fetchFn(API, {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ paid_id: pid }),
                credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer'
            });
        }).then(function (r) {
            if (r.status === 429) { return { state: 'busy' }; }
            if (r.status !== 200) { return { state: 'error', status: r.status }; }
            return r.json().then(function (b) {
                if (b && b.state === 'pending') { return { state: 'pending' }; }
                if (b && b.state === 'paid' && /^[0-9a-f]{64}$/.test(b.reference) && DAY_RE.test(b.until)
                    && typeof b.last_day_to_send === 'string') { return { state: 'paid', body: b }; }
                return { state: 'error', status: 200 };
            }, function () { return { state: 'error', status: 200 }; });    // a 200 that is not JSON (a proxy's page)
        }, function () { return { state: 'busy' }; });          // offline or blocked: asked again, as a 429 is
    }

    /** What an answer for pending session `session` means, with the store updated. Resolves one of
     *  {state: 'shown', code, last} (a new code, moved to the shown codes; `unsaved` when this browser refused to store
     *  it: the secret and the session are then kept, so a later visit stores it again), 'known' (its code was shown before and is
     *  kept behind "Show my codes"), 'spent' (used: dropped), 'refunded' (the
     *  payment was refunded or disputed: no code), 'nomatch' (no secret in this browser: mail EVN), or the answer's
     *  'pending' / 'busy' / 'error' (the session stays pending). */
    function settle(store, session, answer) {
        if (answer.state !== 'paid') { return Promise.resolve(answer); }
        var b = answer.body, secrets = store.list('secrets');
        var dropSession = function () { store.drop('sessions', function (e) { return e.session === session; }); };
        return Promise.all(secrets.map(function (e) { return referenceOf(fromB64url(e.k)); })).then(function (refs) {
            var i = refs.indexOf(b.reference);
            var shown = store.list('codes').filter(function (e) { return sessionOfCode(e.code) === session; });
            if (i < 0) {
                dropSession();
                if (shown.length) {                               // its code was shown before: it is in "Show my codes"
                    if (b.spent || b.refunded) { store.drop('codes', function (e) { return sessionOfCode(e.code) === session; }); }
                    return { state: b.spent ? 'spent' : b.refunded ? 'refunded' : 'known' };
                }
                return { state: 'nomatch' };
            }
            // a paid code is never lost on this device (review lmsB5 r1 sec S1): its secret and session leave the store
            // only after the code is in it; a store that refuses the write (the origin's quota, which the browser IDE
            // shares) keeps both and the page shows the code to write down
            var k = secrets[i].k;
            var code = codeOf(session, fromB64url(k));
            var done = function () { store.drop('secrets', function (e) { return e.k === k; }); dropSession(); };
            if (b.spent) { store.drop('codes', function (e) { return e.code === code; }); done(); return { state: 'spent' }; }
            if (b.refunded) { done(); return { state: 'refunded' }; }
            try {
                store.addCode(code, b.until, b.last_day_to_send);
            } catch (e) {
                return { state: 'shown', code: code, last: b.last_day_to_send, unsaved: true };
            }
            done();
            return { state: 'shown', code: code, last: b.last_day_to_send };
        });
    }

    /** Asks about one shown code; drops it when the site answers it spent or refunded. Resolves 'spent', 'refunded' or 'kept'. */
    function recheck(store, entry, fetchFn) {
        var session = sessionOfCode(entry.code);
        return ask(session, fetchFn).then(function (a) {
            if (a.state === 'paid' && (a.body.spent || a.body.refunded)) {
                store.drop('codes', function (e) { return e.code === entry.code; });
                return a.body.spent ? 'spent' : 'refunded';
            }
            return 'kept';
        });
    }

    /* ---- the pages' shared parts ---------------------------------------------------------------------------------- */

    /** what each purpose is, in the extension's words (src/sim/voucher.ts VOUCHER_PURPOSES' labels) */
    var WHAT = {
        'retest': { title: 'A re-test', text: 'EVN runs your saved program again on its own computer and sends back a signed result. Use it in the EVN extension with Send for re-test.' },
        'badge-retest': { title: 'A badge for a re-test result', text: 'A signed badge for a level your re-test passed, which anyone can check online.' },
        'badge-teacher': { title: "A badge from a teacher's attestation", text: 'A signed badge for a level your teacher has attested you passed.' }
    };

    /** what a re-test code needs on the device (review lmsB5 r1 B S1): the extension sends a re-test only with an EVN
     *  licence key entered (src/sim/outboxHost.ts sendOnce: "Enter your licence key first"); the free period and the
     *  14-day trial (OQ 39) have none. A statement of what the extension does, not a licence policy. */
    var NEEDS_KEY = 'You need an EVN licence key entered in the EVN extension to send a re-test. Without one (in the free ' +
        'period or the free trial) the extension cannot send it, so the code cannot be used.';

    /** a DOM element: el('p', {className: 'x'}, ['text', child]); text is always text, never HTML */
    function el(tag, props, kids) {
        var e = document.createElement(tag);
        Object.keys(props || {}).forEach(function (k) { if (k === 'dataset') { Object.assign(e.dataset, props[k]); } else { e[k] = props[k]; } });
        (kids || []).forEach(function (c) { e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
        return e;
    }

    /** one code as a card: the code, a copy button and the last day to send, as the site gave it */
    function codeCard(code, last) {
        var copy = el('button', { type: 'button', className: 'btn btn-ghost pay-btn', textContent: 'Copy the code' });
        copy.addEventListener('click', function () {
            var done = function () { copy.textContent = 'Copied'; };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(code).then(done, function () { copy.textContent = 'Select the code and copy it'; });
            } else { copy.textContent = 'Select the code and copy it'; }
        });
        return el('div', { className: 'pay-code' }, [
            el('p', { className: 'pay-code-text', dataset: { code: code } }, [code]),
            copy,
            el('p', { className: 'pay-last' }, ['Last day to send: ' + last])
        ]);
    }

    /** the lost-code sentence (§7.1, "A lost code"), with the address the owner set in /buy/links.js */
    function lostText(contact) {
        return 'This browser holds no secret for this purchase, so its code cannot be shown here. That happens when the ' +
            'purchase was not started from the buy page in this browser, or when this browser\'s saved data was cleared. ' +
            'Mail EVN' + (contact ? ' at ' + contact : '') + ' with the date of the purchase, and you will get a replacement code.';
    }

    /** a code this browser refused to store (its storage is full): the secret stays, so a later visit stores it again */
    var UNSAVED = 'This browser could not save your code (its storage for this site is full). Write the code down or ' +
        'copy it somewhere safe now. Reopening this page later tries to save it again.';

    var STILL = 'The payment is still being confirmed (a bank transfer can take days). Reopen this page later.';

    var api = {
        PREFIX: PREFIX, PURPOSES: PURPOSES, KEYS: KEYS, API: API, KEEP_MS: KEEP_MS, POLL_MS: POLL_MS, POLL_FOR_MS: POLL_FOR_MS,
        b64url: b64url, fromB64url: fromB64url, sha256Hex: sha256Hex, referenceOf: referenceOf, paidIdOf: paidIdOf,
        codeOf: codeOf, sessionOfCode: sessionOfCode, linkOk: linkOk, sessionFrom: sessionFrom, newSecret: newSecret, untilPassed: untilPassed,
        Store: Store, ask: ask, settle: settle, recheck: recheck, WHAT: WHAT, NEEDS_KEY: NEEDS_KEY, el: el, codeCard: codeCard, lostText: lostText,
        STILL: STILL, UNSAVED: UNSAVED
    };

    /* ---- the page chrome: the stored colour scheme before the first paint, the theme and menu buttons -------------- */
    if (typeof document !== 'undefined') {
        try {
            var t = localStorage.getItem('evn-theme');
            if (t === 'light' || t === 'dark') { document.documentElement.setAttribute('data-theme', t); }
        } catch (e) { /* private window, blocked storage: the media query decides */ }
        document.addEventListener('DOMContentLoaded', function () {
            var rootEl = document.documentElement;
            var dark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
            var theme = document.getElementById('theme-btn'), menu = document.getElementById('menu-btn'), nav = document.getElementById('nav');
            if (theme) {
                theme.addEventListener('click', function () {
                    var set = rootEl.getAttribute('data-theme');
                    var now = set === 'light' || set === 'dark' ? set : (dark && dark.matches ? 'dark' : 'light');
                    var next = now === 'dark' ? 'light' : 'dark';
                    rootEl.setAttribute('data-theme', next);
                    try { localStorage.setItem('evn-theme', next); } catch (e) { /* this page only */ }
                });
            }
            if (menu && nav) {
                menu.addEventListener('click', function () {
                    var open = nav.classList.toggle('open');
                    menu.setAttribute('aria-expanded', open ? 'true' : 'false');
                });
            }
        });
    }

    if (typeof module !== 'undefined' && module.exports) { module.exports = api; } else { root.EvnPay = api; }
})(typeof window !== 'undefined' ? window : this);
