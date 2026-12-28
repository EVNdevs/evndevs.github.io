/* /paid/ (LMS_DESIGN.md §7.1 "The code"; PLAN.md B5): the Payment Link's success address, /paid/#{CHECKOUT_SESSION_ID}
 * (or ?session_id= where Stripe refuses a fragment: host-owed H3). In order: the session id is read, kept as a pending
 * session, and once it is stored removed from the address bar; then each pending session's paid id is posted to /api/stripe/code, again
 * every 15 s for up to 10 minutes while it answers "pending" or 429. A paid answer whose reference is the SHA-256 of a
 * pending secret shows the code, a copy button and the last day to send exactly as the site gave it, and moves the code
 * to this browser's shown codes; no matching secret shows the lost-code message. Shown codes stay behind "Show my
 * codes" until the site answers them spent or refunded, or has nothing for them once their `until` has passed.
 *
 * Licences (docs/design/SHOP_KEY_DESIGN.md §5): the Payment Links of a licence return to /paid/#shop (the fragment only
 * says "this was a licence"; it is removed from the address bar). Each pending licence secret is posted as {k} to
 * /api/shop/keys: every 15 s for up to 10 minutes when back from Stripe (or within the hour it was stored), else once a
 * visit. The orders the site answers are shown (shopView: the keys, held, refunded, replacing, reissued, disputed, test
 * mode) and kept in this browser behind "Show my keys" until their `until` (pay.js letGo), each purchase with "Remove from this
 * browser"; every kept licence is asked about again on each visit, so a refunded one is marked withdrawn (UX-B3).
 * Nothing the site sends is drawn as HTML: every text is a text node (pay.js el()).
 */
(function () {
    'use strict';
    var P = window.EvnPay, C = window.EvnBuyConfig || { CONTACT: '' }, el = P.el;
    var store = new P.Store(P.storageOf(window));
    var post = window.fetch.bind(window);
    var news, status, codes, keys, licences;
    // what the site answered this visit, by secret: a school's keys are only here, never in the browser's storage (pay.js
    // keptOrder), so Show my keys draws from it
    var fresh = {}, cards = {};         // by a purchase's secret: its orders as answered this visit; its card, once shown

    function say(box, kids, cls) {
        var p = el('div', { className: 'pay-note' + (cls ? ' ' + cls : '') }, kids);
        box.appendChild(p);
        return p;
    }

    /** asks for the code of `session`; `refused`: the browser would not store it, so only the page's address holds it;
     *  `entry`: as stored, on a visit that may let it go */
    function watch(session, refused, entry) {
        var start = Date.now(), kept, later = refused ? ' Reopen this page later, at this address.' : ' ' + P.LATER;
        if (refused) { kept = say(status, ["This browser could not store your purchase. Keep this page's address (a bookmark will do) to come back to this purchase."], 'pay-warn'); }
        var waiting = say(status, [el('span', { className: 'spinner', ariaHidden: 'true' }, []), 'Checking your payment...']);
        var once = function () {
            P.ask(session, post).then(function (a) { return P.settle(store, session, a); }).then(function (r) {
                if (entry && store.letGo('sessions', entry, r.state, Date.now())) { waiting.remove(); say(status, [P.endedText('sessions', entry, C.CONTACT)]); return; }
                if (r.state === 'pending' || r.state === 'busy') {
                    if (Date.now() - start >= P.POLL_FOR_MS) { waiting.remove(); say(status, [P.STILL]); return; }
                    setTimeout(once, P.POLL_MS);
                    return;
                }
                waiting.remove();
                if (kept && (r.state === 'known' || r.state === 'shown' && !r.unsaved)) { kept.remove(); }    // it could after all: the code is kept here
                if (r.state === 'shown') { P.tell('Your new code is on this page, under the heading Your new code.' + (r.unsaved ? ' ' + P.UNSAVED : '')); }
                if (r.state === 'shown' && r.unsaved) {
                    news.appendChild(el('h2', {}, ['Your new code']));
                    say(news, [P.UNSAVED], 'pay-warn');
                    news.appendChild(P.codeCard(r.code, r.last));
                } else if (r.state === 'shown') {
                    news.appendChild(el('h2', {}, ['Your new code']));
                    news.appendChild(el('p', {}, ['Paste this code into the EVN extension where it asks for a code. ' +
                        'It is kept in this browser too: reopen this page and press Show my codes. Safari (iPad, iPhone, Mac) can clear it after seven days without a visit here, so write it down too.']));
                    news.appendChild(P.codeCard(r.code, r.last));
                } else if (r.state === 'nomatch') {
                    say(status, [P.lostText(C.CONTACT)], 'pay-warn');
                } else if (r.state === 'known') {
                    say(status, ['The code of this purchase was shown before: press Show my codes to see it again.']);
                } else if (r.state === 'spent') {
                    say(status, ['The code of this purchase has been used.']);
                } else if (r.state === 'refunded') {
                    say(status, ['This purchase was refunded, so it has no code.'], 'pay-warn');
                } else if (r.state === 'error') {
                    say(status, ['The EVN server could not answer just now.' + later], 'pay-warn');
                }
            }).catch(function () {                              // never a spinner for ever (review lmsB5 r1 sec S1)
                waiting.remove();
                say(status, ['Something went wrong while checking your payment.' + later], 'pay-warn');
            });
        };
        once();
    }

    var isShop = function (e) { return P.SHOP_PURPOSES.indexOf(e.purpose) >= 0; };

    /* A press on Buy with a purchase pressed after it (its keys here, or its payment confirmed; kept from before, or found
     * on this visit) most likely ended with nothing paid: it is asked about once, with no wait, and one line says what to
     * do if it was paid (a buyer of two licences: review secfix16_r1 S1).
     * A press after every such purchase may be a payment on its way, so it is waited for, as is the one just come back from
     * Stripe (`due`) whatever else is here. */
    var back = false;                           // this visit is the return from paying: no press on Buy is let go on it, whatever the clock says
    var latest = 0, waits = [], newsOf = {};    // latest: when the last such purchase was pressed; newsOf: by a purchase's secret, what this visit drew of it

    function here(e, orders) {
        if (!P.givesKeys(orders) && !orders.some(function (o) { return o.state === 'held' || o.state === 'replacing'; })) { return; }
        latest = Math.max(latest, e.at || 0);
        waits.forEach(function (end) { end(); });
    }

    function watchShop(entry, poll, due) {
        var start = Date.now();
        var over = function () { return entry.at < latest && !due; };
        var asked = false, answered = false, told = false;
        var waiting = say(status, [el('span', { className: 'spinner', ariaHidden: 'true' }, []), 'Checking your licence purchase...']);
        var also = function () { waiting.remove(); if (!told) { told = true; say(status, [P.alsoText(entry.purpose, entry.at, C.CONTACT)]); } };
        waits.push(function () { if (over()) { waiting.remove(); if (answered) { also(); } } });
        var once = function () {
            if (asked && over()) { return; }
            asked = true;
            answered = false;                                  // one in flight may still find the keys
            P.askShop(entry.k, post).then(function (a) { return P.settleShop(store, entry, a); }).then(function (r) {
                answered = r.state !== 'found' && r.state !== 'removed';
                if (!back && store.letGo('secrets', entry, r.state, Date.now())) { answered = false; waiting.remove(); say(status, [P.endedText('secrets', entry, C.CONTACT)]); return; }
                if (answered && over()) { also(); return; }
                if (r.state === 'pending' || r.state === 'busy') {
                    if (!poll) { waiting.remove(); return; }           // a later visit: asked again on the next one
                    if (Date.now() - start >= P.POLL_FOR_MS) { waiting.remove(); say(status, [P.stillShop(C.CONTACT)]); return; }
                    window.setTimeout(once, P.POLL_MS);                // the licence's poll, as the code's
                    return;
                }
                waiting.remove();
                if (r.state === 'found') {
                    licences.hidden = false;
                    var gives = P.givesKeys(r.orders);
                    var mine = newsOf[entry.k] = news.appendChild(el('div', {}, [el('h2', {}, [gives ? 'Your licence keys' : 'Your licence purchase'])]));
                    P.tell(gives ? 'Your licence keys are on this page, under the heading Your licence keys.' + (r.unsaved ? ' ' + P.UNSAVED_KEYS : '') : 'Your licence purchase.');
                    r.orders.forEach(function (o) { var also = P.orderSaid(o, C.CONTACT); if (also) { P.tell(also); } });
                    if (gives && r.unsaved) {
                        say(mine, [P.UNSAVED_KEYS], 'pay-warn');
                    } else if (gives) {
                        mine.appendChild(el('p', {}, [P.keptText(entry.purpose)]));
                    }
                    fresh[entry.k] = r.orders;
                    r.orders.forEach(function (o) { mine.appendChild(P.shopView(o, C.CONTACT)); });
                    if (gives) { mine.appendChild(P.afterKeys(entry.purpose, C.CONTACT, C.TERMS)); }
                    here(entry, r.orders);
                } else if (r.state === 'removed') {
                    say(status, [P.goneText(C.CONTACT)]);
                } else if (r.state === 'error') {
                    say(status, ['The EVN server could not answer just now. ' + P.LATER], 'pay-warn');
                }
            }).catch(function () {
                answered = true;
                if (over()) { also(); return; }
                waiting.remove();
                say(status, ['Something went wrong while checking your licence purchase. ' + P.LATER], 'pay-warn');
            });
        };
        once();
    }

    /** one kept purchase's card, its orders as the site answered this visit where it has */
    function cardOf(e) {
        var now = { k: e.k, purpose: e.purpose, at: e.at, until: e.until, orders: e.orders, unread: e.unread };
        if (fresh[e.k]) { now.orders = fresh[e.k]; delete now.unread; }
        var card = P.licenceCard(now, C.CONTACT, function (gone) {
            if (window.confirm && !window.confirm('Remove these keys from this browser? Save every file first, the teachers\' and the learners\': this page cannot show them again.')) { return; }
            store.drop('licences', function (x) { return x.k === gone.k; });
            delete fresh[gone.k];                              // nothing of it stays on the page either
            if (newsOf[gone.k]) { newsOf[gone.k].remove(); delete newsOf[gone.k]; }
            showKeys();
            document.getElementById('paid-show-keys').focus();  // the button pressed went with its card
        });
        if (P.givesKeys(now.orders)) { card.appendChild(P.afterKeys(e.purpose, C.CONTACT, C.TERMS)); }
        return card;
    }

    function showKeys() {
        cards = {};
        keys.textContent = '';
        var list = store.list('licences');
        if (!list.length) { keys.appendChild(el('p', {}, ['This browser holds no licence keys.'])); P.tell('This browser holds no licence keys.'); return; }
        P.tell('Shown below this button: ' + (list.length === 1 ? '1 purchase.' : list.length + ' purchases.'));
        list.forEach(function (e) { cards[e.k] = keys.appendChild(cardOf(e)); });
    }

    /** purchase `e`'s card drawn again where it stands: the others are not touched, and a buyer on one of its buttons stays
     *  on that button of that order, or on the card where the order has it no more (never on another purchase's: review
     *  launch14_school_r2 B1; never on another order's, whose buttons have the same words: launch14_school_v4 V1) */
    function redraw(e) {
        var buttons = function (c) { return Array.prototype.slice.call(c.querySelectorAll('button, a')); };
        var partsOf = function (c) { return Array.prototype.slice.call(c.querySelectorAll('.pay-licence')); };
        var old = cards[e.k], on = document.activeElement, held = buttons(old).indexOf(on) >= 0;
        var card = cards[e.k] = cardOf(e);
        // the order the button stands in, by its place (the site answers a purchase's orders oldest first); -1: the card's own
        var place = -1;
        partsOf(old).forEach(function (part, i) { if (part.contains(on)) { place = i; } });
        var from = place < 0 ? old : partsOf(old)[place], to = place < 0 ? card : partsOf(card)[place];
        var was = buttons(from), at = was.indexOf(on), words = held ? on.textContent : '', now = to ? buttons(to) : [];
        keys.replaceChild(card, old);
        if (!held) { return; }
        // the button of the same words, or the one in its place where only the words changed ("Copied")
        var same = now.filter(function (b) { return b.textContent === words; })[0] || (now.length === was.length ? now[at] : null);
        if (!same) { card.tabIndex = -1; }
        (same || card).focus();
    }

    function showCodes() {
        codes.textContent = '';
        var list = store.list('codes');
        if (!list.length) { codes.appendChild(el('p', {}, ['This browser holds no codes.'])); P.tell('This browser holds no codes.'); return; }
        P.tell('Shown below this button: ' + (list.length === 1 ? '1 code.' : list.length + ' codes.'));
        list.forEach(function (e) { codes.appendChild(P.codeCard(e.code, e.last)); });
    }

    document.addEventListener('DOMContentLoaded', function () {
        news = document.getElementById('paid-new');
        status = document.getElementById('paid-status');
        codes = document.getElementById('paid-codes');
        keys = document.getElementById('paid-keys');
        licences = document.getElementById('paid-licences');
        back = window.location.hash === '#shop';
        var session = P.sessionFrom(window.location.hash, window.location.search);
        var refused = null, clean = function () { window.history.replaceState(null, '', window.location.pathname); };
        if (session) {
            // a browser that refuses the write: the purchase is asked for all the same, and stays in the address for a reload
            try { store.addSession(session, Date.now()); clean(); } catch (e) { refused = session; }
        }
        if (!session && !back) { store.sweep(Date.now()).forEach(function (e) { say(status, [P.endedText('secrets', e, C.CONTACT)]); }); }
        store.list('sessions').forEach(function (e) { watch(e.session, false, session ? null : e); });
        if (refused) { watch(refused, true); }
        if (store.unread()) {
            var no = null, told = say(status, [P.unreadText(C.CONTACT) + ' '], 'pay-warn'), rid = el('button', { type: 'button', className: 'btn btn-ghost pay-btn', textContent: 'Remove the damaged part' });
            rid.addEventListener('click', function () {
                if (window.confirm && !window.confirm('Remove the damaged part from this browser? If a purchase is missing, write to EVN first.')) { return; }
                try { store.dropUnread(); } catch (e) { if (!no) { no = say(status, ['This browser would not remove it. Try again later.'], 'pay-warn'); } return; }
                told.remove();
            });
            told.appendChild(rid);
        }
        store.list('codes').forEach(function (e) {
            P.recheck(store, e, post).then(function (r) {
                if (r === 'spent') { say(status, ['A code you bought has been used, so it is no longer listed.']); }
                if (r === 'ended') { say(status, [P.endedText('codes', e, C.CONTACT)]); }
                if (r === 'refunded') { say(status, ['A code you bought was refunded, so it is no longer listed.']); }
            });
        });
        document.getElementById('paid-show').addEventListener('click', showCodes);
        // the codes' part only where a code was bought (a licence buyer has none: lane launch14-1222p)
        var hasCodes = refused !== null || store.list('sessions').length > 0 || store.list('codes').length > 0
            || store.list('secrets').some(function (e) { return !isShop(e); });
        document.getElementById('paid-code-part').hidden = !hasCodes;

        if (back) { clean(); }
        var pendingShop = store.list('secrets').filter(isShop);
        if (pendingShop.length || store.list('licences').length) { licences.hidden = false; }
        if (back && !pendingShop.length) {
            say(status, [store.list('licences').length ? P.noNewText(C.CONTACT) : P.lostShopText(C.CONTACT)], 'pay-warn');
        } else if (!hasCodes && !pendingShop.length && !store.list('licences').length && !status.firstChild) {
            say(status, [P.nothingText(C.CONTACT)]);
        }
        var newest = pendingShop.reduce(function (n, e) { return !n || e.at >= n.at ? e : n; }, null);
        store.list('licences').forEach(function (e) { here(e, e.orders); });
        pendingShop.forEach(function (e) { watchShop(e, back || Date.now() - e.at < 3600000, back && e === newest); });
        store.list('licences').forEach(function (e) {
            P.recheckLicence(store, e, post).then(function (r) {
                if (r.state === 'ended') {
                    say(status, [P.endedText('licences', e, C.CONTACT)]);
                    if (cards[e.k]) { showKeys(); }
                }
                if (r.state === 'found') {
                    fresh[e.k] = r.entry.orders;
                    // pressed before the site answered: drawn again only where the answer is news
                    if (cards[e.k] && (e.unread || P.drawnOf(e.orders) !== P.drawnOf(r.entry.orders))) { redraw(r.entry); }
                }
                if (r.withdrawn) { say(status, ['A licence you bought was refunded (or reversed by your bank), so its keys no longer work: press Show my keys to see which.'], 'pay-warn'); }
                if (r.replaced) { say(status, ['The keys of a licence you bought were replaced: press Show my keys for the new ones.'], 'pay-warn'); }
                if (r.ready) { say(status, ['A licence you bought is ready: press Show my keys.']); }
            }, function () { /* asked again on the next visit */ });
        });
        document.getElementById('paid-show-keys').addEventListener('click', showKeys);
    });
})();
