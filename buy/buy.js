/* /buy/ (LMS_DESIGN.md §7.1 "Buying"; PLAN.md B5): the extension's *Buy a re-test* / *Buy a badge* open
 * https://evn.coresg.tech/buy/#<purpose>. The page draws a 32-byte secret, keeps it in this browser with the purpose and
 * the time, and sends the browser to that purpose's Payment Link with only ?client_reference_id=<SHA-256 of the secret>.
 * Nothing about the learner, the licence or the device is read or sent. The Payment Links and prices are in
 * /buy/links.js, the owner's one place; while a purpose's link or price is empty the page does not list it, and says "Not
 * on sale yet" only when the address asks for it by name (lane launch14-1222p: at launch the page is the three licences').
 * Every visit also asks about each pending purchase once (§7.1: "every later visit to /buy/ or /paid/ checks each
 * pending session again").
 *
 * The licences (docs/design/SHOP_KEY_DESIGN.md §3, §5) are bought the same way: a fresh secret kept with its purpose
 * ('licence-learner', 'licence-class', 'licence-school'), the Payment Link given only its SHA-256. Their part
 * of the page is drawn only while a licence link and its price are set (each with the terms' address, TERMS), which scripts/buy_pages.js allows only while
 * src/profile/features.ts SHOP_SWITCH is on; a pending licence secret is asked about once a visit (/api/shop/keys).
 * A Singapore school that can pay through Vendors@Gov does not pay here: the school's card says so, with its price.
 */
(function () {
    'use strict';
    var P = window.EvnPay, C = window.EvnBuyConfig || { LINKS: {}, PRICES: {}, CONTACT: '' }, el = P.el;
    var store = new P.Store(P.storageOf(window));

    function onSale(purpose) {
        var price = C.PRICES[purpose];
        return P.linkOk(C.LINKS[purpose]) && typeof price === 'string' && price.trim() !== '';     // buy_pages.js' predicate
    }

    // `purpose` names the Payment Link in links.js and is kept with the secret
    function buy(purpose, button) {
        button.disabled = true;
        var k = P.newSecret();
        try {
            store.addSecret(k, purpose, Date.now());
        } catch (e) {                                       // never on to Stripe with a secret this browser did not keep
            button.disabled = false;
            var next = button.nextSibling;
            if (!next || next.className !== 'pay-note pay-warn') {
                button.parentNode.insertBefore(el('p', { className: 'pay-note pay-warn', role: 'alert' }, [P.NOT_KEPT]), next);
            }
            return;
        }
        P.referenceOf(k).then(function (ref) {
            window.location.assign(C.LINKS[purpose] + '?client_reference_id=' + ref);
        }, function () { button.disabled = false; });
    }

    function card(purpose) {
        var w = P.WHAT[purpose];
        var kids = [el('h2', { id: 'buy-' + purpose + '-h' }, [w.title]), el('p', {}, [w.text])];
        if (purpose === 'retest') { kids.push(el('p', { className: 'pay-need' }, [P.NEEDS_KEY])); }
        if (onSale(purpose)) {
            var b = el('button', { type: 'button', className: 'btn btn-primary pay-btn', textContent: 'Buy for ' + C.PRICES[purpose] });
            b.dataset.purpose = purpose;
            b.addEventListener('click', function () { buy(purpose, b); });
            kids.push(el('p', { className: 'pay-price' }, ['Price: ' + C.PRICES[purpose]]), b,
                el('p', { className: 'pay-small' }, ['After paying, Stripe brings you back here for your code.']));
            b.setAttribute('aria-describedby', 'buy-' + purpose + '-h');
        } else {
            kids.push(el('p', { className: 'pay-off' }, ['Not on sale yet.']));
        }
        return el('section', { className: 'pay-card', id: 'buy-' + purpose }, kids);
    }

    /** a licence's card (SHOP_KEY_DESIGN §3): its price and one button while on sale; else it draws nothing, unless the address
     *  asked for this licence by name (`alone`), which then says it is not on sale yet. None is on sale without its terms */
    function shopCard(purpose, alone) {
        var terms = typeof C.TERMS === 'string' && /^https:\/\//.test(C.TERMS), sale = terms && onSale(purpose);
        if (!sale && !alone) { return null; }
        var w = P.WHAT[purpose];
        var kids = [el('h2', { id: 'buy-' + purpose + '-h' }, [w.title]), el('p', {}, [w.text])];
        if (!sale) {
            kids.push(el('p', { className: 'pay-off' }, ['Not on sale yet.']));
        } else {
            var last = P.recentPurchase(store, purpose, Date.now());
            if (last.at) {
                kids.push(el('p', { className: 'pay-note pay-warn' }, last.paid ? ['You bought one on ' + P.dayOf(last.at) + ': buy another only if you mean to.']
                    : ['You started buying one on ' + P.dayOf(last.at) + '. If you paid, look at ', el('a', { href: '../paid/' }, ['Your keys and codes']), ' before you buy again.']));
            }
            var b = el('button', { type: 'button', className: 'btn btn-primary pay-btn', textContent: 'Buy for ' + C.PRICES[purpose] });
            b.dataset.purpose = purpose;
            b.addEventListener('click', function () { buy(purpose, b); });
            kids.push(el('p', { className: 'pay-price' }, [P.SHOP_WHO[purpose] + ': ' + C.PRICES[purpose] + ' a year']));
            if (purpose === 'licence-school') { kids.push(el('p', { className: 'pay-small' }, [P.schoolText(C.CONTACT, C.PRICES['licence-school-sg'])])); }   // who does not pay here, before the button
            if (purpose !== 'licence-learner') { P.teacherLines(C.CONTACT, purpose).forEach(function (t) { kids.push(el('p', {}, [t])); }); }     // the choice the next page asks for, before the button
            b.setAttribute('aria-describedby', 'buy-' + purpose + '-h');    // which licence: three "Buy for ..." in a list of buttons told a listener the price alone
            kids.push(b);
            kids.push(el('p', { className: 'pay-small' }, [P.SHOP_NAME[purpose]]));
            P.shopLines(purpose).forEach(function (t) { kids.push(el('p', { className: 'pay-small' }, [t])); });
            kids.push(el('p', { className: 'pay-small' }, ['Paying accepts EVN\'s ', el('a', { href: C.TERMS }, ['terms of sale']), ': what you get, refunds, and who may buy.']));
            kids.push(el('p', { className: 'pay-small' }, ['After paying, Stripe brings you back to EVN, where ' + (purpose === 'licence-learner' ? 'your key is shown' : purpose === 'licence-class' ? 'your keys are shown' : 'your keys are files to download') + ', in this browser.']));
        }
        return el('section', { className: 'pay-card', id: 'buy-' + purpose }, kids);
    }

    function render() {
        var purpose = window.location.hash.replace(/^#/, '');      // compared as it is: never decoded
        var list = P.PURPOSES.indexOf(purpose) >= 0 ? [purpose] : P.PURPOSES;
        var box = document.getElementById('buy-choices');
        box.textContent = '';
        var alone = list.length === 1;
        list.forEach(function (p) {
            var c = P.SHOP_PURPOSES.indexOf(p) >= 0 ? shopCard(p, alone) : (alone || onSale(p)) ? card(p) : null;
            if (c) { box.appendChild(c); }
        });
        if (!box.firstChild) { box.appendChild(el('p', { className: 'pay-off' }, ['Nothing is on sale here yet.'])); }
        // the heading names what the page lists: the licences (as the page is written), or a code too
        var codes = alone ? P.CODE_PURPOSES.indexOf(purpose) >= 0 : P.CODE_PURPOSES.some(onSale);
        var head = !codes ? 'Buy EVN Learn' : alone ? 'Buy a re-test or a badge' : 'Buy EVN Learn, a re-test or a badge';
        document.querySelector('h1').textContent = head;
        document.title = head + ' \u00b7 EVN';
        if (alone) {
            box.appendChild(el('p', {}, [el('a', { href: '#all' }, ['See everything you can buy'])]));
        }
    }

    // a pending purchase whose payment has since been confirmed: its code is waiting on the code page
    function checkPending() {
        var note = document.getElementById('buy-pending');
        var ended = function (name, e) { note.appendChild(el('p', { className: 'pay-note' }, [P.endedText(name, e, C.CONTACT)])); };
        store.sweep(Date.now()).forEach(function (e) { ended('secrets', e); });
        if (store.unread()) {                                   // it may be a licence already paid for: said before the button is pressed
            note.appendChild(el('p', { className: 'pay-note pay-warn' }, ['Part of what this browser kept of your purchases is damaged. Did you buy from EVN here before? Look at ',
                el('a', { href: '../paid/' }, ['Your keys and codes']), ' before you buy again.']));
        }
        store.list('sessions').forEach(function (e) {
            P.ask(e.session, window.fetch.bind(window)).then(function (a) { return P.settle(store, e.session, a); }).then(function (r) {
                if (store.letGo('sessions', e, r.state, Date.now())) {
                    ended('sessions', e);
                } else if (r.state === 'shown' && !r.unsaved) {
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

    // a pending licence purchase the site now answers for: /paid/ shows its keys, or how it stands (held, refunded)
    function checkShop() {
        var note = document.getElementById('buy-pending');
        store.list('secrets').filter(function (e) { return P.SHOP_PURPOSES.indexOf(e.purpose) >= 0; }).forEach(function (e) {
            P.askShop(e.k, window.fetch.bind(window)).then(function (a) { return P.settleShop(store, e, a); }).then(function (r) {
                if (store.letGo('secrets', e, r.state, Date.now())) {
                    note.appendChild(el('p', { className: 'pay-note' }, [P.endedText('secrets', e, C.CONTACT)]));
                } else if (r.state === 'found' && !P.givesKeys(r.orders)) {
                    note.appendChild(el('p', { className: 'pay-note' }, ['EVN has the licence purchase you made: ', el('a', { href: '../paid/' }, ['see how it stands']), r.unsaved ? '.' : ' (press Show my keys there).']));
                } else if (r.state === 'found' && !r.unsaved) {
                    note.appendChild(el('p', { className: 'pay-note' }, ['A licence you bought is ready. ', el('a', { href: '../paid/' }, ['Open your keys']), '.']));
                } else if (r.state === 'found') {                       // this browser would not store it: show it here
                    note.appendChild(el('p', { className: 'pay-note pay-warn' }, [P.UNSAVED_KEYS]));
                    r.orders.forEach(function (o) { note.appendChild(P.shopView(o, C.CONTACT)); });
                }
            }, function () { /* asked again on the next visit */ });
        });
    }

    document.addEventListener('DOMContentLoaded', function () {
        render();
        window.addEventListener('hashchange', render);
        // back from Stripe through the page cache: the pressed button is drawn afresh (review lmsB5 r1 sec N4 / B N4)
        window.addEventListener('pageshow', function (ev) { if (ev.persisted) { render(); } });
        checkPending();
        checkShop();
    });
})();
