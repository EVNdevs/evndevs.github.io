/* THE OWNER FILLS THIS FILE, and only this file, before the paid re-test is switched on (LMS_DESIGN.md §7.1 "Buying";
 * PLAN.md B5). Each sold purpose has one Stripe Payment Link (one item, quantity not adjustable, no promotion code) and
 * the price the buy page states beside it; CONTACT is the address a buyer mails with a purchase's date when their code is
 * lost (§7.1, "A lost code").
 *
 *   LINKS[purpose]   the Payment Link's address, exactly as Stripe gives it: https://buy.stripe.com/...
 *   PRICES[purpose]  the price as the buyer should read it, for example 'S$12' (the page prints it as written)
 *   CONTACT          an e-mail address, for example 'someone@example.com'
 *
 * While a purpose's link or price is empty, /buy/ says that purpose is not on sale yet and shows no button. Each purpose
 * goes on sale with its own switch: 'retest' with src/profile/features.ts RETEST_SWITCH; the two badges have no switch
 * yet (Stage 3), so their links stay empty. scripts/buy_pages.js, run by scripts/prepublish.js (the VSIX) and
 * scripts/publish_public.py (the site), refuses: with RETEST_SWITCH on, an empty or test-mode (buy.stripe.com/test_...)
 * 'retest' link, an empty 'retest' price or a CONTACT that is not an address; any link set while its switch is off.
 * The Payment Links' addresses are published nowhere but here (§7.1). Never a test link in a commit to main.
 */
window.EvnBuyConfig = Object.freeze({
    LINKS: Object.freeze({
        'retest': '',
        'badge-retest': '',
        'badge-teacher': ''
    }),
    PRICES: Object.freeze({
        'retest': '',
        'badge-retest': '',
        'badge-teacher': ''
    }),
    CONTACT: ''
});
