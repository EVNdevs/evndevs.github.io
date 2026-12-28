/* THE OWNER FILLS THIS FILE, and only this file, before the paid re-test is switched on (LMS_DESIGN.md §7.1 "Buying";
 * PLAN.md B5). Each sold purpose has one Stripe Payment Link (one item, quantity not adjustable, no promotion code) and
 * the price the buy page states beside it; CONTACT is the address a buyer mails with a purchase's date when their code is
 * lost (§7.1, "A lost code").
 *
 *   LINKS[purpose]   the Payment Link's address, exactly as Stripe gives it: https://buy.stripe.com/...
 *   PRICES[purpose]  the price as the buyer should read it, for example 'S$12' (the page prints it as written)
 *   CONTACT          an e-mail address, for example 'someone@example.com'
 *   TERMS            the terms of sale's page (OQ 8480, 8943), for example 'https://evn.coresg.tech/terms/': the address the
 *                    licences' Payment Links ask a buyer to accept; /buy/ links it under each licence
 *
 * While a purpose's link or price is empty (or TERMS, for a licence), /buy/ does not list it, and says it is not on sale yet when the address asks
 * for it by name (/buy/#retest). Each purpose
 * goes on sale with its own switch: 'retest' with src/profile/features.ts RETEST_SWITCH; the two badges have no switch
 * yet (Stage 3), so their links stay empty. The licences (docs/design/SHOP_KEY_DESIGN.md §3) go on sale with
 * features.ts SHOP_SWITCH, one link each: 'licence-learner' (US$60 a year, one price everywhere; OQ 8471),
 * 'licence-class' (US$600 a year, 50 learners, 50 keys; OQ 8477) and 'licence-school' (US$6,000 a year, 3,000 keys).
 * 'licence-school-sg' (S$6,000) is a price with no link: a Singapore school that can pay through Vendors@Gov does not pay
 * here, and the owner issues its keys (OQ 84 (b)). While SHOP_SWITCH is off, /buy/ lists no licence at all. scripts/buy_pages.js, run by
 * scripts/prepublish.js (the VSIX) and scripts/publish_public.py (the site), refuses: with a purpose's switch on, an
 * empty or test-mode (buy.stripe.com/test_...) link, an empty price, a licence price that is not the ruled one (its
 * SHOP_PRICES) or a CONTACT that is not an address; any link or licence price set while its switch is off; a link that
 * is no purpose's, a school's among them; and with SHOP_SWITCH on, no TERMS page or no shop key in the release.
 * The Payment Links' addresses are published nowhere but here (§7.1). Never a test link in a commit to main.
 */
window.EvnBuyConfig = Object.freeze({
    LINKS: Object.freeze({
        'retest': '',
        'badge-retest': '',
        'badge-teacher': '',
        'licence-learner': 'https://buy.stripe.com/14AcN4dMi0iO31m6kVfrW00',
        'licence-class': 'https://buy.stripe.com/00w7sKfUqfdIbxSgZzfrW01',
        'licence-school': 'https://buy.stripe.com/cNi00i23A0iO7hCfVvfrW02'
    }),
    PRICES: Object.freeze({
        'retest': '',
        'badge-retest': '',
        'badge-teacher': '',
        'licence-learner': 'US$60',
        'licence-class': 'US$600',
        'licence-school': 'US$6,000',
        'licence-school-sg': 'S$6,000'
    }),
    CONTACT: 'kenneth@coresg.tech',
    TERMS: 'https://evn.coresg.tech/terms/'
});
