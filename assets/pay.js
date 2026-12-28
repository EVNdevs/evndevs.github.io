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
 * localStorage holds exactly four lists (and nothing about the learner, the licence or the device): pending secrets
 * {k, purpose, at}, pending sessions {session, at}, shown codes {code, until, last} and shown licences {k, purpose, at,
 * until, orders} (docs/design/SHOP_KEY_DESIGN.md §5: a licence purchase's secret, kept to ask /api/shop/keys again, and
 * the orders the site answered). A pending secret or session is kept 30 days from `at`, a shown code or licence to its
 * `until` (a licence without one 30 days from `at`). This computer's clock may be wrong, so its word alone drops nothing
 * that can be asked about: the site is asked first, and only what it has no payment for goes (letGo), the page saying so.
 * What does not read (a damaged entry, a list cut short) hides nothing else and stays where it is until the person
 * removes it (Store.parts); a licence whose secret still reads is asked about again, which mends it.
 *
 * The shop (SHOP_KEY_DESIGN §3, §5): a licence is bought as a code is - a fresh secret stored with its purpose, the
 * checkout's client_reference_id its SHA-256 - but no code is made: /paid/ posts the secret {k} to /api/shop/keys and
 * shows the keys the site answers. The licence purposes are sold only while src/profile/features.ts SHOP_SWITCH is on
 * (scripts/buy_pages.js keeps their links empty while it is off, and /buy/ lists no licence then). The colour-scheme
 * button writes the site's own `evn-theme` key when pressed, as every page of the site does.
 */
(function (root) {
    'use strict';

    var PREFIX = 'EVNPAY1.';
    var DAY_MS = 86400000;
    var KEEP_MS = 30 * DAY_MS;             // a pending secret or session is dropped 30 days after it was stored (K-12 n1)
    var POLL_MS = 15000;                   // /paid/ asks again every 15 s ...
    var POLL_FOR_MS = 10 * 60000;          // ... for up to 10 minutes
    var ASK_MS = 30000;                    // an ask with no answer by then counts as none (inTime)
    var API = 'https://learn.coresg.tech/api/stripe/code';
    var SHOP_API = 'https://learn.coresg.tech/api/shop/keys';
    var CODE_PURPOSES = ['retest', 'badge-retest', 'badge-teacher'];
    var SHOP_PURPOSES = ['licence-learner', 'licence-class', 'licence-school'];
    var PURPOSES = CODE_PURPOSES.concat(SHOP_PURPOSES);
    var KEYS = { secrets: 'evn-pay-secrets', sessions: 'evn-pay-sessions', codes: 'evn-pay-codes', licences: 'evn-pay-licences' };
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
        codes: function (e) { return e && sessionOfCode(e.code) && typeof e.until === 'string' && DAY_RE.test(e.until) && typeof e.last === 'string'; },
        licences: function (e) {
            return e && typeof e.k === 'string' && e.k.length === 43 && fromB64url(e.k) && SHOP_PURPOSES.indexOf(e.purpose) >= 0 && typeof e.at === 'number';
        }
    };

    /** a stored licence whose secret reads, as the page uses it: its orders as normOrder gives them, never as stored; an
     *  order that does not read is kept beside them in `unread`, until the site's next answer replaces the entry */
    function keptLicence(e) {
        var old = Array.isArray(e.unread) ? e.unread : [], all = Array.isArray(e.orders) && e.orders.length ? e.orders : old.length ? [] : [null], orders = all.map(normOrder).filter(Boolean);
        var unread = all.filter(function (o) { return !normOrder(o); }).concat(old);
        var n = { k: e.k, purpose: e.purpose, at: e.at, until: e.until === '' || DAY_RE.test(e.until) ? e.until : untilOf(orders, ''), orders: orders };
        if (unread.length) { n.unread = unread; }
        return n;
    }

    /** whether day `until` (YYYY-MM-DD) has ended everywhere at time `now` (ms): its end at UTC-12 is past */
    function untilPassed(until, now) { return now >= Date.parse(until + 'T12:00:00Z') + DAY_MS; }

    /** the entries of a list cut short: {whole} those before the cut, {rest} its text from there; null where none is whole */
    function beforeCut(text) {
        var whole = [], depth = 0, from = 0, end = 0, quoted = false, i;
        if (!/^\s*\[/.test(text || '')) { return null; }
        for (i = text.indexOf('[') + 1; i < text.length; i++) {
            var c = text[i];
            if (quoted) { if (c === '\\') { i++; } else if (c === '"') { quoted = false; } continue; }
            if (!depth && !/[\s,{[]/.test(c)) { break; }          // something between two entries: the cut is there
            if (c === '"') { quoted = true; } else if (c === '{' || c === '[') { if (!depth++) { from = i; } } else if (c === '}' || c === ']') {
                if (!--depth) {
                    try { whole.push(JSON.parse(text.slice(from, i + 1))); } catch (e) { break; }
                    end = i + 1;
                }
            }
        }
        return whole.length ? { whole: whole, rest: text.slice(end).trim().replace(/^,\s*(?=.)/, '') } : null;      // a comma alone: another was there
    }

    function Store(storage) { this.s = storage; }
    /** list `name` as stored: {good} the entries that read, {bad} the others as they stand. Of a list that is no JSON
     *  list, the entries before the cut are read and the text from there is one bad entry */
    Store.prototype.parts = function (name) {
        var text = this.s.getItem(KEYS[name]), v;
        try { v = JSON.parse(text || '[]'); } catch (e) { v = null; }
        if (!Array.isArray(v)) {
            var cut = beforeCut(text);
            v = cut ? cut.whole.concat(cut.rest ? [{ text: cut.rest }] : []) : [{ text: text }];
        }
        var good = v.filter(VALID[name]);
        return { good: name === 'licences' ? good.map(keptLicence) : good, bad: v.filter(function (e) { return !VALID[name](e); }) };
    };
    Store.prototype.list = function (name) { return this.parts(name).good; };
    /** writes the entries `list`, and after them what does not read: a write never throws that away */
    Store.prototype.put = function (name, list) {
        var all = list.concat(this.parts(name).bad);
        if (all.length) { this.s.setItem(KEYS[name], JSON.stringify(all)); } else { this.s.removeItem(KEYS[name]); }
    };
    /** how many entries of the four lists do not read */
    Store.prototype.unread = function () {
        var store = this;
        return Object.keys(KEYS).reduce(function (n, name) { return n + store.parts(name).bad.length; }, 0);
    };
    /** throws away what does not read, when the person says so */
    Store.prototype.dropUnread = function () {
        var store = this;
        Object.keys(KEYS).forEach(function (name) {
            var p = store.parts(name);
            if (!p.bad.length) { return; }
            if (p.good.length) { store.s.setItem(KEYS[name], JSON.stringify(p.good)); } else { store.s.removeItem(KEYS[name]); }
        });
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
    /** an order as this browser keeps it: a school's 3,000 keys (over 1 MB; the whole site has about 5) are never kept, only
     *  that they were shown (`nokeys`): the page asks the site for them again */
    function keptOrder(o) {
        if (o.purpose !== 'licence-school') { return o; }
        var n = { nokeys: true };
        Object.keys(o).forEach(function (f) { if (f !== 'keys' && f !== 'withdrawn') { n[f] = o[f]; } });
        n.ids = o.ids.slice(0, 1);                              // mergeOrders and the recheck know an order by its first id
        return n;
    }

    /** keeps shown licence `entry` ({k, purpose, at, until, orders}), in place of an earlier one of the same secret */
    Store.prototype.addLicence = function (entry) {
        var l = this.list('licences'), at = l.map(function (e) { return e.k; }).indexOf(entry.k);
        l[at < 0 ? l.length : at] = { k: entry.k, purpose: entry.purpose, at: entry.at, until: entry.until, orders: entry.orders.map(keptOrder) };
        this.put('licences', l);
    };
    Store.prototype.drop = function (name, pred) {
        this.put(name, this.list(name).filter(function (e) { return !pred(e); }));
    };
    /** whether entry `e` of list `name` is past its days by this computer's clock at `now`, which may be wrong */
    Store.prototype.old = function (name, e, now) {
        return name === 'codes' || (name === 'licences' && e.until) ? untilPassed(e.until, now) : now - e.at >= KEEP_MS;
    };
    /** drops entry `e` of list `name` where it is old and the site, just asked, has nothing paid for it (`state` 'pending').
     *  Returns whether it went, for the page to say (endedText); a write the browser refuses is tried on the next visit */
    Store.prototype.letGo = function (name, e, state, now) {
        if (state !== 'pending' || e.unread || !this.old(name, e, now)) { return false; }
        var id = name === 'sessions' ? 'session' : name === 'codes' ? 'code' : 'k', same = function (x) { return x[id] === e[id]; };
        if (!this.list(name).some(same)) { return false; }
        try { this.drop(name, same); } catch (err) { return false; }
        return true;
    };
    /** drops each old press on Buy for a code that never came back from paying: with no session of it the site cannot be
     *  asked, and while any session waits (a damaged one too) its secret may be one of these, so none goes. Returns those that went */
    Store.prototype.sweep = function (now) {
        var store = this, old = function (e) { return CODE_PURPOSES.indexOf(e.purpose) >= 0 && store.old('secrets', e, now); };
        var waits = this.parts('sessions'), gone = waits.good.length + waits.bad.length ? [] : this.list('secrets').filter(old);
        try { if (gone.length) { this.drop('secrets', old); } } catch (e) { return []; }
        return gone;
    };

    /* ---- asking the site ------------------------------------------------------------------------------------------ */

    /** what `asked` answers, or {state: 'busy'} after ASK_MS without an answer: asked again, never waited for for ever */
    function inTime(asked) {
        var timer, late = new Promise(function (done) { timer = setTimeout(function () { done({ state: 'busy' }); }, ASK_MS); });
        return Promise.race([asked, late]).then(function (a) { clearTimeout(timer); return a; });
    }

    /** POST the paid id of `session` to /api/stripe/code. Resolves {state: 'pending' | 'busy' | 'paid' | 'error', body} */
    function ask(session, fetchFn) {
        var asked = paidIdOf(session).then(function (pid) {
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
        return inTime(asked);          // a code's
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

    /** Asks about one shown code; drops it when the site answers it spent or refunded, or has no payment for it after its
     *  last day (letGo). Resolves 'spent', 'refunded', 'ended' or 'kept'. */
    function recheck(store, entry, fetchFn) {
        var session = sessionOfCode(entry.code);
        return ask(session, fetchFn).then(function (a) {
            if (a.state === 'paid' && (a.body.spent || a.body.refunded)) {
                store.drop('codes', function (e) { return e.code === entry.code; });
                return a.body.spent ? 'spent' : 'refunded';
            }
            return store.letGo('codes', entry, a.state, Date.now()) ? 'ended' : 'kept';
        });
    }

    /* ---- the shop: a licence purchase's keys (SHOP_KEY_DESIGN §5) ------------------------------------------------- */

    var ORDER_STATES = ['issued', 'held', 'refunded', 'lost', 'replacing', 'reissued'];
    var BY_HAND = 'checked by EVN by hand';

    /** a short line of text from the site, or null: no control character, at most `max` characters */
    function line(v, max) { return typeof v === 'string' && v.length > 0 && v.length <= max && !/[\u0000-\u001f\u007f]/.test(v) ? v : null; }

    /** a licence id from the site, or null: the issuer's alphabet only (W- and S- ids both meet it; review S7: an id is a
     *  cell of the mail-merge file, so never a formula, a space or a look-alike sign) */
    var ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
    function licenceId(v) { return typeof v === 'string' && ID_RE.test(v) ? v : null; }

    /** the payload a licence key holds (EVNSIM1.<base64url JSON>.<signature>), unverified, or null */
    function payloadOf(key) {
        var parts = typeof key === 'string' ? key.split('.') : [];
        if (parts.length !== 3 || parts[0] !== 'EVNSIM1' || !/^[A-Za-z0-9_-]+$/.test(parts[1])) { return null; }
        var bytes = fromB64url(parts[1]);
        if (!bytes) { return null; }
        var text = '';
        for (var i = 0; i < bytes.length; i++) { text += String.fromCharCode(bytes[i]); }
        try { return JSON.parse(text); } catch (e) { return null; }
    }

    /** the last day a licence key holds in its own payload, or '' (review S2: a reissued order's day is its keys', never the
     *  earlier order's) */
    function keyUntil(key) {
        var p = payloadOf(key);
        return p && typeof p.until === 'string' && DAY_RE.test(p.until) ? p.until : '';
    }

    /** whether a licence key is a teacher licence key: its own payload unlocks `teacher` (SHOP_KEY_DESIGN §21.2; never read
     *  from a mark, an id or a place in the list, so a teacher key is never drawn or saved among the learners') */
    function opensTeacher(key) {
        var p = payloadOf(key);
        return !!p && Array.isArray(p.unlocks) && p.unlocks.indexOf('teacher') >= 0;
    }

    /** `keys` in two lists, {staff, learners} */
    function groupsOf(keys) {
        return { staff: keys.filter(function (k) { return opensTeacher(k.key); }), learners: keys.filter(function (k) { return !opensTeacher(k.key); }) };
    }

    /** a list of {id, key} as the site sent it, copied, or null unless every one is a short id and a printable key */
    function normKeys(v) {
        if (!Array.isArray(v)) { return null; }
        var out = [];
        for (var i = 0; i < v.length; i++) {
            var id = v[i] && licenceId(v[i].id), key = v[i] && typeof v[i].key === 'string' && /^[\x21-\x7e]{1,4096}$/.test(v[i].key) ? v[i].key : null;
            if (!id || !key) { return null; }
            out.push({ id: id, key: key });
        }
        return out;
    }

    /** one order of the site's answer (shop.php answerOf), reduced to what the page shows, or null when it is not one.
     *  Every field is copied, never the object: `live` is true only when the site says exactly true (else the test-mode
     *  note shows), `disputed` only when exactly true; a held reason is one of the site's two buyer texts. A refunded or
     *  lost order may carry the keys this browser showed before, marked `withdrawn` (mergeOrders); a school's order as this
     *  browser keeps it has none, marked `nokeys` (keptOrder). */
    function normOrder(o) {
        if (!o || typeof o !== 'object' || ORDER_STATES.indexOf(o.state) < 0 || SHOP_PURPOSES.indexOf(o.purpose) < 0) { return null; }
        var n = { state: o.state, purpose: o.purpose, count: typeof o.count === 'number' && o.count >= 0 && o.count <= 5000 ? o.count : 0,
            ids: Array.isArray(o.ids) ? o.ids.map(licenceId).filter(Boolean) : [] };
        var bare = o.nokeys === true && o.purpose === 'licence-school';
        if (bare) { n.nokeys = true; }
        if (o.state === 'issued' || o.state === 'reissued') {
            n.keys = bare ? [] : normKeys(o.keys);
            if (!n.keys) { return null; }
        }
        if (o.state === 'issued') {
            if (typeof o.until !== 'string' || !DAY_RE.test(o.until)) { return null; }
            n.until = o.until;
            n.disputed = o.disputed === true;
            n.live = o.live === true;
            // the keys EVN replaced one by one (SHOP_KEY_DESIGN §21.5): [{of, id}], the new ones already in their places
            n.swaps = (Array.isArray(o.swaps) ? o.swaps : []).filter(function (s) { return s && licenceId(s.of) && licenceId(s.id); })
                .map(function (s) { return { of: s.of, id: s.id }; });
        } else if (o.state === 'reissued') {
            // the latest last day its own keys hold (an offline key's payload), never inherited: '' when none says one
            n.until = n.keys.reduce(function (u, k) { var d = keyUntil(k.key); return d > u ? d : u; }, '');
            if (bare && typeof o.until === 'string' && DAY_RE.test(o.until)) { n.until = o.until; }
            if (!n.until) { delete n.until; }
        }
        if (o.state === 'held') { n.reason = o.reason === BY_HAND ? BY_HAND : 'being prepared'; }
        if ((o.state === 'refunded' || o.state === 'lost') && o.withdrawn === true && normKeys(o.keys)) {
            n.keys = normKeys(o.keys);
            n.withdrawn = true;
        }
        return n;
    }

    /** POST secret `k` (43 base64url characters) to /api/shop/keys. Resolves {state: 'pending' | 'busy' | 'error'} or
     *  {state: 'found', orders} (every order normOrder accepts; one it refuses makes the whole answer an error).
     *  With no answer after ASK_MS it is 'busy': the secret stays, so a later ask finds the keys */
    function askShop(k, fetchFn) {
        var asked = Promise.resolve().then(function () {
            return fetchFn(SHOP_API, {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ k: k }),
                credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer'
            });
        }).then(function (res) {
            if (res.status === 429) { return { state: 'busy' }; }               // this hour's asks are used up: asked again
            if (res.status !== 200) { return { state: 'error', status: res.status }; }
            return res.json().then(function (b) {
                if (b && b.state === 'pending') { return { state: 'pending' }; }
                if (b && b.state === 'found' && Array.isArray(b.orders) && b.orders.length) {
                    var orders = b.orders.map(normOrder);
                    if (orders.every(Boolean)) { return { state: 'found', orders: orders }; }
                }
                return { state: 'error', status: 200 };
            }, function () { return { state: 'error', status: 200 }; });
        }, function () { return { state: 'busy' }; });          // offline or blocked: asked again, as a 429 is
        return inTime(asked);          // a licence's
    }

    /** the last `until` of `orders` and `prev` ('' when none has one) */
    function untilOf(orders, prev) {
        return orders.reduce(function (u, o) { return o.until && o.until > u ? o.until : u; }, prev || '');
    }

    /** What an answer for pending shop secret `entry` ({k, purpose, at}) means, with the store updated: 'found' moves
     *  the secret to the shown licences (`unsaved` when this browser refused the write: the secret then stays, so a
     *  later visit stores it again); any other answer leaves the secret pending. A secret no longer pending was settled
     *  by another tab while the ask was out: 'found' while this browser still holds the purchase, else 'removed' (the
     *  buyer pressed Remove there), and nothing is stored either way. */
    function settleShop(store, entry, answer) {
        if (answer.state !== 'found') { return answer; }
        var holds = function (kind) { return store.list(kind).some(function (x) { return x.k === entry.k; }); };
        if (!holds('secrets')) { return holds('licences') ? { state: 'found', orders: answer.orders } : { state: 'removed' }; }
        try {
            store.addLicence({ k: entry.k, purpose: entry.purpose, at: entry.at, until: untilOf(answer.orders, ''), orders: answer.orders });
        } catch (e) {
            return { state: 'found', orders: answer.orders, unsaved: true };
        }
        store.drop('secrets', function (e) { return e.k === entry.k; });
        return { state: 'found', orders: answer.orders };
    }

    /** the site's fresh orders, each beside the one this browser showed before (same first id): a refunded or lost order
     *  keeps the keys shown before, marked withdrawn (round 1 UX-B3); a replacing order never keeps them (R2-S7) */
    function mergeOrders(old, fresh) {
        return fresh.map(function (f, i) {
            var o = old.filter(function (x) { return x.ids[0] && x.ids[0] === f.ids[0]; })[0] || (f.ids.length ? null : old[i]) || null;
            var n = normOrder(f);
            if (o && (n.state === 'refunded' || n.state === 'lost') && o.keys && o.keys.length) {
                n.keys = o.keys;
                n.withdrawn = true;
            }
            return n;
        });
    }

    /** Asks about one shown licence again (each visit: UX-B3) and keeps what the site answers. Resolves {state, entry,
     *  withdrawn, replaced, ready}: the counts of orders newly refunded or lost, newly reissued or replacing, newly issued. */
    function recheckLicence(store, entry, fetchFn) {
        return askShop(entry.k, fetchFn).then(function (a) {
            if (a.state !== 'found') { return { state: store.letGo('licences', entry, a.state, Date.now()) ? 'ended' : a.state, entry: entry, withdrawn: 0, replaced: 0, ready: 0 }; }
            var orders = mergeOrders(entry.orders, a.orders);
            var was = function (o) {
                var p = entry.orders.filter(function (x) { return x.ids[0] === o.ids[0]; })[0];
                return p ? p.state : '';
            };
            var count = function (states) {
                return orders.filter(function (o) { return states.indexOf(o.state) >= 0 && states.indexOf(was(o)) < 0; }).length;
            };
            // keys replaced one by one since the last visit count as replaced too
            var swapped = orders.filter(function (o) {
                var p = entry.orders.filter(function (x) { return x.ids[0] === o.ids[0]; })[0];
                return p && p.state === 'issued' && JSON.stringify(o.swaps || []) !== JSON.stringify(p.swaps || []);
            }).length;
            var next = { k: entry.k, purpose: entry.purpose, at: entry.at, until: untilOf(orders, entry.until), orders: orders };
            // review S1: a purchase removed from this browser while the ask was out stays removed
            if (!store.list('licences').some(function (x) { return x.k === entry.k; })) { return { state: 'removed', entry: entry, withdrawn: 0, replaced: 0, ready: 0 }; }
            try { store.addLicence(next); } catch (e) { /* the browser refused the write: the earlier entry stays */ }
            return { state: 'found', entry: next, withdrawn: count(['refunded', 'lost']), replaced: count(['reissued', 'replacing']) + swapped, ready: count(['issued']) };
        });
    }

    /** /buy/'s double-purchase warning for `purpose` (round 1 UX-S5): {at, paid} of the latest purchase of the last 30 days
     *  the site has confirmed, else of the latest press on Buy, which may have ended with nothing paid (`paid` false); `at`
     *  0 for neither */
    function recentPurchase(store, purpose, now) {
        var last = function (kind) {
            return store.list(kind).reduce(function (at, e) {
                return e.purpose === purpose && now - e.at < KEEP_MS && e.at > at ? e.at : at;
            }, 0);
        };
        var bought = last('licences');
        return { at: bought || last('secrets'), paid: bought > 0 };
    }

    /** one cell of a CSV file: a cell that a spreadsheet would read as a formula (its first character that is not a space,
     *  a no-break or zero-width space, is =, +, -, @, a full-width one of them, a tab or a carriage return) gains a
     *  leading ' (SHOP_KEY_DESIGN §5; review S7); a cell with a comma, a quote or a line break is quoted */
    function csvCell(v) {
        var s = v === null || v === undefined ? '' : String(v);
        if (/^[ \u00a0\u1680\u2000-\u200d\u2028\u2029\u202f\u205f\u2060\u3000\ufeff\u180e]*[=+\-@\uff1d\uff0b\uff0d\uff20\ufe62\ufe63\u2212\t\r]/.test(s)) { s = "'" + s; }
        return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }

    var CSV_HEAD = ['name', 'email', 'key', 'licence id', 'for', 'devices', 'last day'];

    /** keys as a mail-merge file: the header row, then one row a key, name and email blank for the buyer; `for` says teacher or
     *  learner, by the key itself (a teacher's file and a learners' file are never one: groupsOf) */
    function csvOf(keys, until) {
        return [CSV_HEAD].concat(keys.map(function (k) { return ['', '', k.key, k.id, opensTeacher(k.key) ? 'teacher' : 'learner', '2', until || '']; }))
            .map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n';
    }

    var KEY_USE = 'on two devices: paste it into EVN in VS Code or the browser, and at learn.coresg.tech';

    /** KEY_USE on the page: the same words, its two places as links, so that a buyer goes on from their key (shop473) */
    function keyUse(before) {
        var at = KEY_USE.split(/(browser|learn\.coresg\.tech)/), to = { 'browser': '../ide/', 'learn.coresg.tech': 'https://learn.coresg.tech/' };
        return [before + at[0]].concat(at.slice(1).map(function (t) { return to[t] ? el('a', { href: to[t] }, [t]) : t; }), ['.']);
    }

    /** where a teacher licence key signs in (learn/private/app.php's teacher pages) */
    var TEACHER_PAGE = 'https://learn.coresg.tech/teacher/';

    /** one key as the text of its file and of its mail: a teacher licence key's says first whom it is for */
    function keyText(k, until) {
        var staff = opensTeacher(k.key);
        return (staff ? 'An EVN Learn TEACHER licence key, for staff only. It opens the teacher pages, which hold the answers: never give it to a learner.\r\nTeacher pages: ' + TEACHER_PAGE + '\r\n' : 'Your EVN Learn licence key\r\n') + 'To use it, copy only the long line below.\r\n\r\n' + k.key + '\r\n\r\nLicence id: ' + k.id + '\r\n'
            + (until ? 'Valid until ' + until + ', ' + KEY_USE + '.\r\n' : 'Use it ' + KEY_USE + '.\r\n')
            + refusedText(staff ? 'licence-class' : 'licence-learner') + '\r\n';
    }

    /** the "Email it to myself" address: the buyer's own mail program, the key in the body (no server mail, UX-S3) */
    function mailtoOf(k, until) {
        return 'mailto:?subject=' + encodeURIComponent('My EVN Learn licence key') + '&body=' + encodeURIComponent(keyText(k, until));
    }

    /* ---- the pages' shared parts ---------------------------------------------------------------------------------- */

    /** what each purpose is, in the extension's words (src/sim/voucher.ts VOUCHER_PURPOSES' labels) */
    var WHAT = {
        'retest': { title: 'A re-test', text: 'EVN runs your saved program again on its own computer and sends back a signed result. Use it in the EVN extension with Send for re-test.' },
        'badge-retest': { title: 'A badge for a re-test result', text: 'A signed badge for a level your re-test passed, which anyone can check online.' },
        'badge-teacher': { title: "A badge from a teacher's attestation", text: 'A signed badge for a level your teacher has attested you passed.' },
        // the licences (SHOP_KEY_DESIGN §3): what the buyer gets
        'licence-learner': { title: 'A learner licence', text: 'One learner, one year: a key that opens EVN Learn (the lessons and the EVN simulator) on two devices.' },
        'licence-class': { title: 'A class licence', text: 'A class, one year: 50 keys, for 1 teacher and 49 learners, or for 50 learners. Each opens EVN Learn (the lessons and the EVN simulator) on two devices.' },
        'licence-school': { title: 'A school licence', text: 'A whole school, one year: 3,000 keys, for its teachers and learners. Each opens EVN Learn (the lessons and the EVN simulator) on two devices. They come at once, as files for a mail merge.' }
    };

    /** what a re-test code needs on the device (review lmsB5 r1 B S1): the extension sends a re-test only with an EVN
     *  licence key entered (src/sim/outboxHost.ts sendOnce: "Enter your licence key first"); the free period and the
     *  14-day trial (OQ 39) have none. A statement of what the extension does, not a licence policy. */
    var NEEDS_KEY = 'You need an EVN Learn licence key entered in the EVN extension to send a re-test. Without one (in the free ' +
        'period or the free trial) the extension cannot send it, so the code cannot be used.';

    /** a DOM element: el('p', {className: 'x'}, ['text', child]); text is always text, never HTML */
    function el(tag, props, kids) {
        var e = document.createElement(tag);
        Object.keys(props || {}).forEach(function (k) {
            if (k === 'dataset') { Object.assign(e.dataset, props[k]); } else if (k === 'role') { e.setAttribute(k, props[k]); } else { e[k] = props[k]; }   // an older browser has no e.role
        });
        (kids || []).forEach(function (c) { e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
        return e;
    }

    /** copies `text` and says so on `button`. A browser without a clipboard, or that refuses it (an app's own browser, a
     *  permission not given), is asked the older way; where that fails too the key or code as `shown` is selected, so the
     *  buyer has only to copy it */
    var asked = null;                                   // the button whose key or code is selected now, and its own words
    function copyOut(button, text, shown, what) {
        var alone = function () { if (asked && asked[0] !== button) { asked[0].textContent = asked[1]; asked = null; } };
        alone();
        var said = function () { button.textContent = 'Copied'; tell('Copied'); };
        var older = function () {
            var box = el('textarea', { value: text, readOnly: true, className: 'pay-copy' }, []), done = false;
            document.body.appendChild(box);
            box.focus({ preventScroll: true });
            box.setSelectionRange(0, text.length);
            try { done = document.execCommand('copy'); } catch (e) { /* not here either */ }
            box.remove();
            button.focus({ preventScroll: true });
            if (done) { said(); return; }
            alone();                                    // another button may have asked while this one waited for the clipboard
            if (shown) { window.getSelection().selectAllChildren(shown); asked = asked || [button, button.textContent]; }
            button.textContent = shown ? 'Now copy the ' + what + ': it is selected' : 'Not copied: use the download';
            tell(button.textContent);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(said, older); } else { older(); }
    }

    /** one code as a card: the code, a copy button and the last day to send, as the site gave it */
    function codeCard(code, last) {
        var copy = el('button', { type: 'button', className: 'btn btn-ghost pay-btn', textContent: 'Copy the code' });
        var shown = el('p', { className: 'pay-code-text', dataset: { code: code } }, [code]);
        copy.addEventListener('click', function () { copyOut(copy, code, shown, 'code'); });
        return el('div', { className: 'pay-code' }, [
            shown,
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

    var STILL = 'The payment is still being confirmed (a bank transfer can take days). Reopen this page later (in Safari, come back within seven days).';
    var LATER = 'Reopen this page later: your purchase is kept in this browser (in Safari, come back within seven days).';

    /* ---- the shop's views (SHOP_KEY_DESIGN §3, §5): built with el() only, every text from the site a text node -------- */

    /** whom each licence's price on /buy/ is for (SHOP_KEY_DESIGN §3; one link and one price each, wherever the buyer lives,
     *  OQ 8471). WHAT says "50 keys, for 1 teacher and 49 learners, or for 50 learners", never "seats": a key's `seats` are its devices */
    var SHOP_WHO = { 'licence-learner': 'One learner', 'licence-class': 'A class', 'licence-school': 'A school' };

    /** the first release of the extension that holds the shop key (docs/LAUNCH.md step 28b): an earlier one refuses the keys
     *  sold. scripts/open_shop.js writes the release's own number here; scripts/buy_pages.js refuses SHOP_SWITCH on in a release
     *  older than it, and any number but the release's whose changelog first names /buy/ */
    var SHOP_SINCE = '0.2.84';
    /** the first release whose reader takes a teacher licence key sold in the shop (SHOP_KEY_DESIGN §21.4): an earlier one
     *  refuses it. scripts/buy_pages.js refuses the class and the school link in a release older than it */
    var TEACHER_SINCE = '0.2.84';

    /** the name typed at checkout: a parent's for a child under 13 (OQ 8478 (a)); for a class the buyer's or the school's */
    var SHOP_NAME = {
        'licence-learner': 'The key carries the name typed at checkout, in the field "Licence name (parent\'s if under 13)": for a child ' +
            'under 13 a parent buys it, and types the parent\'s own name.',
        'licence-class': 'Every key carries the name typed at checkout, in the field "Licence name (parent\'s if under 13)": type your ' +
            'own name or the school\'s, never a learner\'s.',
        'licence-school': 'Every key carries the name typed at checkout, in the field "School name": type the school\'s name.'
    };

    /** /buy/'s lines under every licence (SHOP_KEY_DESIGN §3): the version a key needs, what EVN
     *  learns, a renewal (OQ 8479 (a)), tax (OQ 8472), a shared computer */
    var SHOP_LINES = [
        'In VS Code, a key bought here needs EVN\'s extension ' + SHOP_SINCE + ' or later: update it first. The browser IDE and ' +
            'learn.coresg.tech need nothing.',
        'What EVN learns from the purchase: the buyer\'s name and email and the licence name, from Stripe, and nothing more about the learner.',
        'A licence does not renew by itself. To keep using EVN Learn, buy again in its last month: the new key is a new licence, so ' +
            'learn.coresg.tech starts that learner\'s progress afresh. A file saved first with "Back up my progress" brings it back.',
        'The price includes no local tax.',
        'On a shared computer, remove your keys from this browser once you have them (/paid/).'
    ];

    /** the same lines for `purpose`: a class's and a school's teacher keys need TEACHER_SINCE; what EVN learns of a school is its
     *  name, and its keys come as files */
    function shopLines(purpose) {
        if (purpose === 'licence-learner') { return SHOP_LINES; }
        var lines = SHOP_LINES.map(function (t, i) { return i === 0 ? t.replace(SHOP_SINCE, TEACHER_SINCE) : t; });
        if (purpose !== 'licence-school') { return lines; }
        return lines.map(function (t, i) {
            return i === 1 ? 'What EVN learns: the buyer\'s name and email and the school\'s name, from Stripe; never a student\'s.'
                : i === 2 ? t.replace('that learner\'s', 'each learner\'s')
                : i === 4 ? 'On a shared computer, remove the purchase from this browser once you have the files (/paid/).' : t;
        });
    }

    /** what a class's or a school's own learners must be told: they never open /paid/ (review open464_r1 S3) */
    var TELL_VERSION = 'Write in that mail: in VS Code, the key needs EVN\'s extension ' + TEACHER_SINCE + ' or later.';

    /** what to do when an EVN that is not this new refuses a key of `purpose`: 0.2.82 says only that the key is wrong, and a page of the
     *  browser IDE open since before the shop's release still runs the old one (lane open464-1223p) */
    function refusedText(purpose) {
        return 'Does EVN refuse a key? In VS Code, update EVN\'s extension to ' + (purpose === 'licence-learner' ? SHOP_SINCE : TEACHER_SINCE) + ' or later first. In the browser, reload the page.';
    }

    /** /buy/'s line above a school licence's button: who buys elsewhere (the owner, 2026-12-22: schools paying through Vendors@Gov
     *  are issued by hand) */
    function schoolText(contact, sgPrice) {
        return 'A Singapore school that can pay through Vendors@Gov pays the discounted ' + sgPrice + ' a year and does not pay here, nor does a school that needs ' +
            'a purchase order or an invoice: ' + contactOf(contact) + '. Every other school pays here online.';
    }

    /** the day of time `at` (ms) as YYYY-MM-DD, in this browser's time zone */
    function dayOf(at) {
        var d = new Date(at), two = function (n) { return (n < 10 ? '0' : '') + n; };
        return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
    }

    function contactOf(contact) { return contact ? 'mail ' + contact : 'mail EVN'; }

    /** /buy/'s lines above a class's or a school's button (SHOP_KEY_DESIGN §21.1; OQ 9030): the choice the next page asks for */
    function teacherLines(contact, purpose) {
        var school = purpose === 'licence-school';
        return [
            school ? 'On the next page you choose how many of the 3,000 keys are teacher licence keys, up to 60. Not every number is offered: take the next one up, and keep the spare ones with staff.'
                : 'On the next page you choose: 1 teacher licence key and 49 learner keys, or 50 learner keys.',
            'A teacher licence key does all a learner key does. It also opens the teacher pages of learn.coresg.tech, which hold the answers, so never give it to a learner.',
            'Not sure? Choose ' + (school ? '60 teachers' : '1 teacher') + '. A wrong choice is put right free: ' + contactOf(contact) + '.'
        ];
    }

    /** /paid/'s first line above a class's or a school's keys: what was made, and what to do when it is not what was wanted */
    function splitText(keys, contact) {
        var g = groupsOf(keys), n = function (x, one) { return x.toLocaleString('en-US') + ' ' + one + (x === 1 ? '' : 's'); };
        return (g.staff.length ? 'You have ' + n(g.staff.length, 'teacher licence key') + ' and ' + n(g.learners.length, 'learner key') + '.'
            : 'You have ' + n(g.learners.length, 'learner key') + ' and no teacher licence key.')
            + ' Not what you wanted? Before you give them out, ' + contactOf(contact) + ' the licence id of a key nobody has yet: EVN changes it free, and sends the new key to the email address you paid with.';
    }

    /** the line that names the keys EVN replaced one by one ([{of, id}]), or '' */
    function swapText(swaps) {
        if (!swaps || !swaps.length) { return ''; }
        if (swaps.length > 5) { return swaps.length + ' keys were replaced, and the old ones no longer work: use the keys as they stand here now.'; }
        return swaps.map(function (s) { return 'Key ' + s.of + ' was replaced by ' + s.id + ': the old one no longer works.'; }).join(' ');
    }

    /** this browser's storage for the site, or, where it is blocked, one that holds nothing and keeps nothing (a write
     *  throws, as a full one's does): the page is drawn either way */
    function storageOf(win) {
        try { if (win.localStorage) { return win.localStorage; } } catch (e) { /* blocked */ }
        return { getItem: function () { return null; }, removeItem: function () { /* holds nothing */ },
            setItem: function () { throw new Error('storage is blocked'); } };
    }

    var NOT_KEPT = 'Nothing was bought: this browser cannot keep your purchase (its storage for this site is blocked or full), ' +
        'so your key could not come back to you here. Use another browser, not in a private window, or allow storage for this site.';

    var SHOP_TEXT = {
        held: function (c) {
            return 'Your payment is confirmed. Your licence is being prepared: reopen this page in a few hours. If it is not here ' +
                'tomorrow, ' + contactOf(c) + ' with the date of this purchase.';
        },
        byHand: function (c) {
            return 'Your payment is confirmed. EVN is checking this purchase by hand before its keys are made: reopen this page ' +
                'later. If they are not here tomorrow, ' + contactOf(c) + ' with the date of this purchase.';
        },
        refunded: 'This purchase was refunded (or reversed by your bank), so its keys no longer work.',
        replacing: 'EVN is replacing the keys of this purchase: the old ones no longer work. Reopen this page later for the new keys.',
        reissued: 'Your earlier keys were replaced: use these.',
        disputed: 'Your bank has questioned this payment; the keys keep working unless the bank reverses it.',
        test: 'A test purchase: these keys open nothing in EVN.'
    };

    /** back from a licence's checkout with no licence purchase in this browser (SHOP_KEY_DESIGN §5, "Lost") */
    function lostShopText(contact) {
        return 'This browser holds no licence purchase, so its keys cannot be shown here. That happens when the purchase ' +
            'was not started from the buy page in this browser, or when this browser\'s saved data was cleared. ' +
            (contact ? 'Mail ' + contact : 'Mail EVN') + ' with the date of the purchase, and EVN sends you its keys.';
    }

    /** a purchase paid whose secret this browser no longer holds: removed in another tab, or its saved data was cleared */
    function goneText(contact) {
        return 'A purchase is no longer kept in this browser: it was removed, or the browser\'s saved data was cleared. If you still ' +
            'need its keys, ' + contactOf(contact) + ' with the date of the purchase.';
    }

    /** back from Stripe where an older licence is kept and no purchase waits for its keys: the new one may be one of those kept
     *  (another tab had its answer), or was never this browser's */
    function noNewText(contact) {
        return 'Press Show my keys: the licence you just paid for is there if you started it from the buy page in this browser. ' +
            'If it is not there, its keys cannot be shown here. ' +
            (contact ? 'Mail ' + contact : 'Mail EVN') + ' with the date of the purchase, and EVN sends you its keys.';
    }

    /** /paid/ opened where nothing was bought (no purchase, no code, not back from a checkout) */
    function nothingText(contact) {
        return 'This browser holds nothing bought from EVN. Open this page in the browser you bought from; if that is gone, ' +
            contactOf(contact) + ' with the date of the purchase.';
    }

    /** ten minutes without an answer: the purchase stays, and whom to mail if it never comes (a sale the site has no row for) */
    function stillShop(contact) {
        return 'The payment is still being confirmed. ' + LATER + ' If you ' +
            'paid and your keys are not here tomorrow, ' + contactOf(contact) + ' with the date of the purchase.';
    }
    /** a press on Buy with a purchase pressed after it here: most likely nothing was paid, but two licences may have been */
    function alsoText(purpose, at, contact) {
        return 'You also started buying ' + WHAT[purpose].title.replace(/^A/, 'a') + ' on ' + dayOf(at) + '. If you did not pay for it, there is nothing to ' +
            'do. If you paid, reopen this page later: its keys show here once the payment is confirmed. If they are not here a day later, ' +
            contactOf(contact) + ' with that date.';
    }
    /** what the page says of an entry it no longer keeps (letGo, sweep) */
    function endedText(name, e, contact) {
        if (name === 'codes' || (name === 'licences' && e.until)) {
            return (name === 'codes' ? 'A code you bought' : 'The licence you bought on ' + dayOf(e.at)) + ' has ended (its last day was ' + e.until +
                '), so this browser no longer keeps it. If that day has not come yet, ' + contactOf(contact) + '.';
        }
        if (name === 'licences') {                               // answered before, and no last day: its keys were never made, or it was refunded first
            return 'EVN no longer lists the purchase of ' + WHAT[e.purpose].title.replace(/^A/, 'a') + ' that you made on ' + dayOf(e.at) + ', so this browser no longer keeps it. ' +
                'If it was not refunded, ' + contactOf(contact) + ' with that date.';
        }
        return 'You started buying ' + (PURPOSES.indexOf(e.purpose) >= 0 ? WHAT[e.purpose].title.replace(/^A/, 'a') : 'a code') + ' on ' + dayOf(e.at) + ', and no payment for it has been found since, ' +
            'so this browser no longer keeps it. If you paid, ' + contactOf(contact) + ' with that date.';
    }
    /** what this browser kept and cannot read */
    function unreadText(contact) {
        return 'Part of what this browser kept of your purchases is damaged and cannot be read. Nothing was deleted, and what can be read is shown ' +
            'as ever. If a purchase is missing, ' + contactOf(contact) + ' with its date.';
    }
    /** a licence with an order that does not read, in "Show my keys": the site was asked for it on this visit */
    function brokenText(at, contact) {
        return 'Part of this purchase is damaged in this browser. Reopen this page later: it asks EVN for the keys again. If they are not here a day ' +
            'later, ' + contactOf(contact) + ' with the date of the purchase, ' + dayOf(at) + '.';
    }
    var UNSAVED_KEYS = 'This browser could not save your keys (its storage for this site is full). Save them as a file or ' +
        'copy them somewhere safe now. Reopening this page later tries to save them again.';

    /** a button that copies `text`, the key as `shown` (none: a list of keys, which its file has too), then says so */
    function copyButton(label, text, shown) {
        var b = el('button', { type: 'button', className: 'btn btn-ghost pay-btn', textContent: label });
        b.addEventListener('click', function () { copyOut(b, text, shown, 'key'); });
        return b;
    }

    /** a button that saves `text` as file `name` (made only when pressed). The file is let go with the page, not before: an
     *  iPad asks its buyer first, and saves only after the answer; where a browser opens it instead, it is text to read */
    function saveButton(label, name, text, type) {
        var b = el('button', { type: 'button', className: 'btn btn-ghost pay-btn', textContent: label });
        b.addEventListener('click', function () {
            var url = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }));
            var a = el('a', { href: url, download: name }, []);
            document.body.appendChild(a);
            a.click();
            a.remove();
        });
        return b;
    }

    /** one learner key: the key, a copy button, its licence id, its last day, a file and a mail of it */
    function learnerKey(k, until) {
        var shown = el('p', { className: 'pay-code-text', dataset: { key: k.key } }, [k.key]);
        return el('div', { className: 'pay-key' }, [
            shown,
            copyButton('Copy the key', k.key, shown),
            el('p', {}, ['Licence id: ' + k.id]),
            el('p', { className: 'pay-last' }, keyUse(until ? 'Valid until ' + until + ', ' : 'Use it ')),
            saveButton('Save as a file', (opensTeacher(k.key) ? 'evn-TEACHER-licence-' : 'evn-licence-') + k.id.replace(/[^A-Za-z0-9-]/g, '_') + '.txt', keyText(k, until), 'text/plain'),
            ' ',
            el('a', { className: 'btn btn-ghost pay-btn', href: mailtoOf(k, until) }, ['Email it to myself'])
        ]);
    }

    /** the box of a purchase's teacher licence keys, apart from the learners' (SHOP_KEY_DESIGN §21.2), or null: none. A class's
     *  one key as a card; a school's as a file of their own */
    function staffBox(staff, purpose, until) {
        if (!staff.length) { return null; }
        var many = purpose === 'licence-school';
        var kids = [
            el('h4', {}, [staff.length === 1 ? 'Teacher licence key: not for learners' : 'Teacher licence keys: not for learners']),
            el('p', {}, [(staff.length === 1 ? 'It opens' : 'Each opens') + ' the teacher pages, which hold the answers. Keep ' + (staff.length === 1 ? 'it' : 'them') + ' with staff, and sign in with it at ',
                el('a', { href: TEACHER_PAGE }, [TEACHER_PAGE]), '.'])
        ];
        if (many) {
            kids.push(el('p', {}, [staff.length + ' keys, ' + staff[0].id + ' to ' + staff[staff.length - 1].id + (until ? ', each valid until ' + until : '') + '.']),
                saveButton('Download the teacher licence keys', 'evn-school-TEACHER-keys-staff-only' + (until ? '-until-' + until : '') + '.csv', csvOf(staff, until), 'text/csv'));
        } else {
            kids = kids.concat(staff.map(function (k) { return learnerKey(k, until); }));
        }
        return el('div', { className: 'pay-staff' }, kids);
    }

    /** a class's keys: the teacher's box, then the learners': a numbered table with a copy button a row, Copy all, the
     *  mail-merge file and the teacher's steps */
    function classKeys(all50, until, contact) {
        var groups = groupsOf(all50), keys = groups.learners;
        var n = keys.length;
        var rows = keys.map(function (k, i) {
            var shown = el('td', { role: 'cell', className: 'pay-code-text', dataset: { key: k.key } }, [k.key]);
            return el('tr', { role: 'row' }, [
                el('td', { role: 'cell' }, [String(i + 1)]),
                el('td', { role: 'cell' }, [k.id]),
                shown,
                el('td', { role: 'cell' }, [copyButton('Copy key ' + (i + 1) + ' of ' + n, k.key, shown)])
            ]);
        });
        var all = keys.map(function (k) { return k.id + '\t' + k.key; }).join('\n') + '\n';
        var box = staffBox(groups.staff, 'licence-class', until);
        return el('div', { className: 'pay-class' }, [el('p', {}, [splitText(all50, contact)])].concat(box ? [box] : [], [
            el('h4', {}, ['Learner keys']),
            // what a teacher needs of 49 keys stands before them: on a phone the list is 18,000 px long (shop473-1223p)
            copyButton('Copy all learner keys', all),
            ' ',
            saveButton('Download the learner keys for a mail merge', 'evn-class-learner-keys' + (until ? '-until-' + until : '') + '.csv', csvOf(keys, until), 'text/csv'),
            el('ol', { className: 'pay-steps' }, [
                el('li', {}, ['Fill in each learner\'s name and email in the file.']),
                el('li', {}, ['Mail each learner their own key, one key a learner. ' + TELL_VERSION]),
                el('li', {}, ['Keep the file: when a learner loses a key, ' + contactOf(contact) + ' its licence id, and EVN replaces that one key.'])
            ]),
            el('table', { role: 'table', className: 'pay-keys' }, [       // the roles are said: on a phone its rows are drawn as blocks (pay.css)
                el('caption', {}, ['The ' + n + ' learner keys of this class licence' + (until ? ', each valid until ' + until + ' on two devices' : '')]),
                el('thead', { role: 'rowgroup' }, [el('tr', { role: 'row' }, ['#', 'Licence id', 'Key', 'Copy'].map(function (t) { return el('th', { role: 'columnheader' }, [t]); }))]),
                el('tbody', { role: 'rowgroup' }, rows)
            ])
        ]));
    }

    /** a school's purchase before the site has given its keys again (or while it cannot): whom to mail if it never does */
    function noKeys(contact) {
        return 'This browser does not keep a school\'s keys: they come from learn.coresg.tech each time this page opens. If the ' +
            'download does not appear here in a minute, reload the page. If it is still not here tomorrow, ' + contactOf(contact) + ' with the date of this purchase.';
    }

    /** a school's keys (3,000): the teachers' file in its box, the learners' file, never a table; the ids they hold, and the steps */
    function schoolKeys(o, contact) {
        if (!o.keys || !o.keys.length) { return el('p', { className: 'pay-note' }, [noKeys(contact)]); }   // as this browser keeps it
        var until = o.until, groups = groupsOf(o.keys), keys = groups.learners;
        var box = staffBox(groups.staff, o.purpose, until);
        return el('div', { className: 'pay-school' }, [el('p', {}, [splitText(o.keys, contact)])].concat(box ? [box] : [], [
            el('h4', {}, ['Learner keys']),
            el('p', {}, keyUse(keys.length.toLocaleString('en-US') + ' keys, ' + keys[0].id + ' to ' + keys[keys.length - 1].id + (until ? ', each valid until ' + until : '') + ', ')),
            saveButton('Download the learner keys', 'evn-school-learner-keys' + (until ? '-until-' + until : '') + '.csv', csvOf(keys, until), 'text/csv'),
            el('ol', { className: 'pay-steps' }, [
                el('li', {}, [(box ? 'Download both files now. Each is' : 'Download the file now. It is') + ' a table with one key a row, ready for a mail merge: keep ' + (box ? 'them' : 'it') + ' where only staff can open ' + (box ? 'them' : 'it') + '.']),
                el('li', {}, ['Fill in a name and an email beside each key you give out, and mail each person their own key' + (box ? ': a teacher a key from the teachers\' file, a learner one from the learners\' file.' : '.') + ' ' + TELL_VERSION]),
                el('li', {}, ['Keep the file' + (box ? 's' : '') + ': when someone loses a key, ' + contactOf(contact) + ' its licence id. EVN mails a new one to the email address you paid with, and the file downloaded here then holds it.'])
            ])
        ]));
    }

    function keysOf(o, contact) {
        if (o.purpose === 'licence-school') { return [schoolKeys(o, contact)]; }
        if (o.purpose === 'licence-class') { return [classKeys(o.keys, o.until, contact)]; }
        return o.keys.map(function (k) { return learnerKey(k, o.until); });
    }

    /** under a purchase's keys on /paid/ (buyer469 F4, F8): who may use a key, what to do when one is lost, when somebody else
     *  has it and when a learner leaves, each as Help's "For whoever bought the licence" says it; and the terms of sale, once
     *  links.js names their page. No promise the terms do not make: whether a leaver's place goes to a new learner is OQ 13760 */
    function afterKeys(purpose, contact, terms) {
        var one = purpose === 'licence-learner', kids = [
            el('h3', {}, ['Later: a lost key, or one somebody else has']),
            el('p', {}, ['One key is for one learner. Is a key lost, or does somebody else have it? ' + contactOf(contact).replace(/^m/, 'M') + ' its licence id. EVN stops the old key and sends a new one to the email address you paid with. ' +
                'A new key starts with no ticks: where the old key is still signed in, open My progress at learn.coresg.tech and press Back up my progress first.'])
        ];
        if (!one) { kids.push(el('p', {}, ['Does a learner leave? Their key works until its last day. To have it stopped, ' + contactOf(contact) + ' its licence id.'])); }
        if (typeof terms === 'string' && /^https:\/\//.test(terms)) {
            kids.push(el('p', {}, ['The ', el('a', { href: terms }, ['terms of sale']), ' say what you bought, how a refund works and what happens when the year ends.']));
        }
        return el('div', { className: 'pay-note' }, kids);
    }

    /** one order of a licence purchase as the site answered it (normOrder's shape), for /paid/ */
    function shopView(o, contact) {
        var kids = [el('h3', {}, [WHAT[o.purpose].title])];
        var note = function (text, warn) { kids.push(el('p', { className: 'pay-note' + (warn ? ' pay-warn' : '') }, [text])); };
        if (o.state === 'issued' || o.state === 'reissued') {
            if (o.state === 'reissued') { note(SHOP_TEXT.reissued, true); }
            if (o.state === 'issued' && !o.live) { note(SHOP_TEXT.test, true); }
            if (o.disputed) { note(SHOP_TEXT.disputed, true); }
            if (swapText(o.swaps)) { note(swapText(o.swaps), true); }
            if (o.live || o.state === 'reissued') { note(refusedText(o.purpose)); }
            kids = kids.concat(keysOf(o, contact));
        } else if (o.state === 'held') {
            note(o.reason === BY_HAND ? SHOP_TEXT.byHand(contact) : SHOP_TEXT.held(contact));
        } else if (o.state === 'refunded' || o.state === 'lost') {
            note(SHOP_TEXT.refunded, true);
            (o.keys || []).forEach(function (k) {
                kids.push(el('p', { className: 'pay-withdrawn' }, ['Withdrawn: ' + k.id + ' ', el('s', {}, [k.key])]));
            });
        } else if (o.state === 'replacing') {
            note(SHOP_TEXT.replacing, true);
        }
        return el('div', { className: 'pay-code pay-licence', dataset: { state: o.state } }, kids);
    }

    /** keys484 (WCAG 4.1.3): a few words for a screen reader, in a part that is not seen; one after another, so that what two
     *  purchases have to say is all heard. The parts that hold a key or a code are no live region: a key was read out sign by
     *  sign, all 200 of them, and a class's 50 keys after one another. Never a key or a code here */
    function tell(text) {
        var part = document.getElementById('pay-said');
        if (!part) { return; }
        var line = part.appendChild(el('p', {}, [text]));
        window.setTimeout(function () { line.remove(); }, 20000);
    }

    /** what a listener is told of a purchase's order beside where its keys are: its name and the notes shown on it, never a key */
    function orderSaid(o, contact) {
        var notes = [].slice.call(shopView(o, contact).children).filter(function (n) { return n.classList.contains('pay-note'); });
        return notes.length ? [WHAT[o.purpose].title + '.'].concat(notes.map(function (n) { return n.textContent; })).join(' ') : '';
    }

    /** whether any of `orders` gives keys to save now (never a held, refunded or replaced one: review launch14_school_r1 B1) */
    function givesKeys(orders) { return orders.some(function (o) { return o.state === 'issued' || o.state === 'reissued'; }); }

    /** what /paid/ draws of `orders`, as text: two answers alike in it need no second drawing */
    function drawnOf(orders) {
        return JSON.stringify(orders.map(function (o) { return [o.purpose, o.state, o.reason, !!o.disputed, o.until, (o.keys || []).map(function (k) { return k.id; })]; }));
    }

    /** Safari's own rule (webkit.org/tracking-prevention, "7-Day Cap on All Script-Writeable Storage") */
    var SAFARI = 'Safari (iPad, iPhone, Mac) can clear them after seven days without a visit here, so save them now too.';

    /** the line above a purchase's new keys on /paid/ */
    function keptText(purpose) {
        return purpose === 'licence-school' ? 'Download each file below and keep it. The purchase is kept in this browser: reopen this page and press Show my keys to download them again. ' +
            'Safari (iPad, iPhone, Mac) can clear the purchase after seven days without a visit here. On a shared computer, press Remove from this browser once you have every file.'
            : 'They are kept in this browser too: reopen this page and press Show my keys. ' + SAFARI + ' On a shared computer, save them, then press Remove from this browser.';
    }

    /** one shown licence purchase for "Show my keys": its orders and "Remove from this browser" (calls `onRemove`) */
    function licenceCard(entry, contact, onRemove) {
        var remove = el('button', { type: 'button', className: 'btn btn-ghost pay-btn', textContent: 'Remove from this browser' });
        remove.addEventListener('click', function () { onRemove(entry); });
        return el('section', { className: 'pay-purchase' }, [el('p', { className: 'pay-small' }, ['Bought on ' + dayOf(entry.at)])]
            .concat(entry.orders.map(function (o) { return shopView(o, contact); }),
                entry.unread ? [el('p', { className: 'pay-note pay-warn' }, [brokenText(entry.at, contact)])] : [], [remove]));
    }

    var api = {
        PREFIX: PREFIX, PURPOSES: PURPOSES, KEYS: KEYS, API: API, KEEP_MS: KEEP_MS, POLL_MS: POLL_MS, POLL_FOR_MS: POLL_FOR_MS, ASK_MS: ASK_MS,
        b64url: b64url, fromB64url: fromB64url, sha256Hex: sha256Hex, referenceOf: referenceOf, paidIdOf: paidIdOf,
        codeOf: codeOf, sessionOfCode: sessionOfCode, linkOk: linkOk, sessionFrom: sessionFrom, newSecret: newSecret, untilPassed: untilPassed,
        Store: Store, ask: ask, settle: settle, recheck: recheck, WHAT: WHAT, NEEDS_KEY: NEEDS_KEY, el: el, tell: tell, orderSaid: orderSaid, codeCard: codeCard, lostText: lostText,
        endedText: endedText, unreadText: unreadText, STILL: STILL, UNSAVED: UNSAVED,
        CODE_PURPOSES: CODE_PURPOSES, SHOP_PURPOSES: SHOP_PURPOSES, SHOP_API: SHOP_API, SHOP_WHO: SHOP_WHO, SHOP_NAME: SHOP_NAME,
        LATER: LATER, SHOP_LINES: SHOP_LINES, SHOP_SINCE: SHOP_SINCE, TEACHER_SINCE: TEACHER_SINCE, SHOP_TEXT: SHOP_TEXT, teacherLines: teacherLines, splitText: splitText, swapText: swapText, opensTeacher: opensTeacher, groupsOf: groupsOf, shopLines: shopLines, refusedText: refusedText, schoolText: schoolText, keptText: keptText, givesKeys: givesKeys, drawnOf: drawnOf, storageOf: storageOf, NOT_KEPT: NOT_KEPT, stillShop: stillShop, UNSAVED_KEYS: UNSAVED_KEYS, normOrder: normOrder, keyUntil: keyUntil, licenceId: licenceId, askShop: askShop,
        settleShop: settleShop, mergeOrders: mergeOrders, recheckLicence: recheckLicence, recentPurchase: recentPurchase, csvCell: csvCell,
        csvOf: csvOf, keyText: keyText, afterKeys: afterKeys, lostShopText: lostShopText, noNewText: noNewText, goneText: goneText, alsoText: alsoText, nothingText: nothingText, mailtoOf: mailtoOf, dayOf: dayOf, shopView: shopView, licenceCard: licenceCard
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
