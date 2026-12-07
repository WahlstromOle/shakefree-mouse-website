// The two links that change at launch. Every button on the site uses these.
// MICROSOFT STORE: the app's Store listing.
export const STORE = "https://apps.microsoft.com/detail/9NXR1GRZ2P77"; // no country in the link, so the Store shows each visitor their own
// FREEMIUS: the checkout, one plan paid monthly, yearly or once. billing_cycle preselects one.
const CHECKOUT = "https://checkout.freemius.com/app/47600/plan/83815/?billing_cycle=";
// All three choices with Yearly preselected, for the Buy now buttons (without the two extra options Lifetime can't be chosen)
export const BUY = CHECKOUT + "annual&billing_cycle_selector=list&show_monthly=true";
// One per plan, for the "Choose …" buttons on the plan cards
export const BUY_MONTHLY = CHECKOUT + "monthly";
export const BUY_YEARLY = CHECKOUT + "annual";
export const BUY_LIFETIME = CHECKOUT + "lifetime";
