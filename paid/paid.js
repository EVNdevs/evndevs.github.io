/* /paid/ (LMS_DESIGN.md §7.1 "The code"; PLAN.md B5): the Payment Link's success address, /paid/#{CHECKOUT_SESSION_ID}
 * (or ?session_id= where Stripe refuses a fragment: host-owed H3). In order: the session id is read, kept as a pending
 * session, and removed from the address bar; then each pending session's paid id is posted to /api/stripe/code, again
 * every 15 s for up to 10 minutes while it answers "pending" or 429. A paid answer whose reference is the SHA-256 of a
 * pending secret shows the code, a copy button and the last day to send exactly as the site gave it, and moves the code
 * to this browser's shown codes; no matching secret shows the lost-code message. Shown codes stay behind "Show my
 * codes" until the site answers them spent or refunded, or their `until` passes.
 */
(function () {
    'use strict';
    var P = window.EvnPay, C = window.EvnBuyConfig || { CONTACT: '' }, el = P.el;
    var store = new P.Store(window.localStorage);
    var post = window.fetch.bind(window);
    var news, status, codes;

    function say(box, kids, cls) {
        var p = el('div', { className: 'pay-note' + (cls ? ' ' + cls : '') }, kids);
        box.appendChild(p);
        return p;
    }

    function watch(session) {
        var start = Date.now();
        var waiting = say(status, [el('span', { className: 'spinner', ariaHidden: 'true' }, []), 'Checking your payment...']);
        var once = function () {
            P.ask(session, post).then(function (a) { return P.settle(store, session, a); }).then(function (r) {
                if (r.state === 'pending' || r.state === 'busy') {
                    if (Date.now() - start >= P.POLL_FOR_MS) { waiting.remove(); say(status, [P.STILL]); return; }
                    setTimeout(once, P.POLL_MS);
                    return;
                }
                waiting.remove();
                if (r.state === 'shown' && r.unsaved) {
                    news.appendChild(el('h2', {}, ['Your new code']));
                    say(news, [P.UNSAVED], 'pay-warn');
                    news.appendChild(P.codeCard(r.code, r.last));
                } else if (r.state === 'shown') {
                    news.appendChild(el('h2', {}, ['Your new code']));
                    news.appendChild(el('p', {}, ['Paste this code into the EVN extension where it asks for a code. ' +
                        'It is kept in this browser too: reopen this page and press Show my codes.']));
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
                    say(status, ['The EVN server could not answer just now. Reopen this page later: your purchase is kept in this browser.'], 'pay-warn');
                }
            }).catch(function () {                              // never a spinner for ever (review lmsB5 r1 sec S1)
                waiting.remove();
                say(status, ['Something went wrong while checking your payment. Reopen this page later: your purchase is kept in this browser.'], 'pay-warn');
            });
        };
        once();
    }

    function showCodes() {
        codes.textContent = '';
        var list = store.list('codes');
        if (!list.length) { codes.appendChild(el('p', {}, ['This browser holds no codes.'])); return; }
        list.forEach(function (e) { codes.appendChild(P.codeCard(e.code, e.last)); });
    }

    document.addEventListener('DOMContentLoaded', function () {
        news = document.getElementById('paid-new');
        status = document.getElementById('paid-status');
        codes = document.getElementById('paid-codes');
        store.sweep(Date.now());
        var session = P.sessionFrom(window.location.hash, window.location.search);
        if (session) {
            store.addSession(session, Date.now());
            window.history.replaceState(null, '', window.location.pathname);
        }
        store.list('sessions').forEach(function (e) { watch(e.session); });
        store.list('codes').forEach(function (e) {
            P.recheck(store, e, post).then(function (r) {
                if (r === 'spent') { say(status, ['A code you bought has been used, so it is no longer listed.']); }
                if (r === 'refunded') { say(status, ['A code you bought was refunded, so it is no longer listed.']); }
            });
        });
        document.getElementById('paid-show').addEventListener('click', showCodes);
    });
})();
