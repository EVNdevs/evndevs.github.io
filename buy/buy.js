/* /buy/ (LMS_DESIGN.md §7.1 "Buying"; PLAN.md B5): the extension's *Buy a re-test* / *Buy a badge* open
 * https://evn.coresg.tech/buy/#<purpose>. The page draws a 32-byte secret, keeps it in this browser with the purpose and
 * the time, and sends the browser to that purpose's Payment Link with only ?client_reference_id=<SHA-256 of the secret>.
 * Nothing about the learner, the licence or the device is read or sent. The Payment Links and prices are in
 * /buy/links.js, the owner's one place; while a purpose's link or price is empty it is shown as not on sale yet.
 * Every visit also asks about each pending purchase once (§7.1: "every later visit to /buy/ or /paid/ checks each
 * pending session again").
 */
(function () {
    'use strict';
    var P = window.EvnPay, C = window.EvnBuyConfig || { LINKS: {}, PRICES: {}, CONTACT: '' }, el = P.el;
    var store = new P.Store(window.localStorage);

    function onSale(purpose) {
        var price = C.PRICES[purpose];
        return P.linkOk(C.LINKS[purpose]) && typeof price === 'string' && price.trim() !== '';     // buy_pages.js' predicate
    }

    function buy(purpose, button) {
        button.disabled = true;
        var k = P.newSecret();
        store.addSecret(k, purpose, Date.now());
        P.referenceOf(k).then(function (ref) {
            window.location.assign(C.LINKS[purpose] + '?client_reference_id=' + ref);
        }, function () { button.disabled = false; });
    }

    function card(purpose) {
        var w = P.WHAT[purpose];
        var kids = [el('h2', {}, [w.title]), el('p', {}, [w.text])];
        if (purpose === 'retest') { kids.push(el('p', { className: 'pay-need' }, [P.NEEDS_KEY])); }
        if (onSale(purpose)) {
            var b = el('button', { type: 'button', className: 'btn btn-primary pay-btn', textContent: 'Buy for ' + C.PRICES[purpose] });
            b.dataset.purpose = purpose;
            b.addEventListener('click', function () { buy(purpose, b); });
            kids.push(el('p', { className: 'pay-price' }, ['Price: ' + C.PRICES[purpose]]), b,
                el('p', { className: 'pay-small' }, ['After paying, Stripe brings you back here for your code.']));
        } else {
            kids.push(el('p', { className: 'pay-off' }, ['Not on sale yet.']));
        }
        return el('section', { className: 'pay-card', id: 'buy-' + purpose }, kids);
    }

    function render() {
        var purpose = window.location.hash.replace(/^#/, '');      // compared as it is: never decoded
        var list = P.PURPOSES.indexOf(purpose) >= 0 ? [purpose] : P.PURPOSES;
        var box = document.getElementById('buy-choices');
        box.textContent = '';
        list.forEach(function (p) { box.appendChild(card(p)); });
        if (list.length === 1) {
            box.appendChild(el('p', {}, [el('a', { href: '#all' }, ['See everything you can buy'])]));
        }
    }

    // a pending purchase whose payment has since been confirmed: its code is waiting on the code page
    function checkPending() {
        var note = document.getElementById('buy-pending');
        store.list('sessions').forEach(function (e) {
            P.ask(e.session, window.fetch.bind(window)).then(function (a) { return P.settle(store, e.session, a); }).then(function (r) {
                if (r.state === 'shown' && !r.unsaved) {
                    note.appendChild(el('p', { className: 'pay-note' }, ['A code you bought is ready. ', el('a', { href: '../paid/' }, ['Open your codes']), '.']));
                } else if (r.state === 'shown') {                      // this browser would not store it: show it here
                    note.appendChild(el('p', { className: 'pay-note pay-warn' }, [P.UNSAVED]));
                    note.appendChild(P.codeCard(r.code, r.last));
                } else if (r.state === 'nomatch') {                    // review lmsB5 r1 B N5: never a silent drop
                    note.appendChild(el('p', { className: 'pay-note pay-warn' }, [P.lostText(C.CONTACT)]));
                } else if (r.state === 'refunded') {
                    note.appendChild(el('p', { className: 'pay-note' }, ['A purchase of yours was refunded, so it has no code.']));
                }
            }, function () { /* asked again on the next visit */ });
        });
    }

    document.addEventListener('DOMContentLoaded', function () {
        store.sweep(Date.now());
        render();
        window.addEventListener('hashchange', render);
        // back from Stripe through the page cache: the pressed button is drawn afresh (review lmsB5 r1 sec N4 / B N4)
        window.addEventListener('pageshow', function (ev) { if (ev.persisted) { render(); } });
        checkPending();
    });
})();
