// frontend/src/utils/plans.js

export const STANDARDIZED_PLANS = [
  {
    id: "free-starter",
    category: "all",
    categoryLabel: "Free Plan",
    name: "Free Starter (30 Days)",
    price: "₹0",
    priceNum: 0,
    originalPrice: "₹499",
    limit: 2,
    days: 30,
    featured: 0,
    tag: "FREE",
    badge: "FREE",
    desc: "2 free listings for 1 month (Active by default).",
    features: [
      "2 Free Property Listings",
      "1 Month (30 Days) Listing Validity",
      "Active by Default for All Accounts",
      "Direct Buyer Phone & Inquiries",
      "Standard Search Placement",
    ],
  },
  {
    id: "gold-499",
    category: "all",
    categoryLabel: "Gold Pack",
    name: "Gold Plan (90 Days)",
    price: "₹499",
    priceNum: 499,
    originalPrice: "₹1499",
    limit: 10,
    days: 90,
    featured: 2,
    tag: "POPULAR",
    badge: "POPULAR",
    desc: "10 listings quota for 3 months (90 days).",
    features: [
      "10 Property Listings Quota",
      "3 Months (90 Days) Extended Validity",
      "2 Featured Boost Slots",
      "Verified Badge on Listings",
      "Direct WhatsApp & Phone Leads",
    ],
  },
  {
    id: "pro-999",
    category: "all",
    categoryLabel: "Pro Pack",
    name: "Pro Plan (270 Days)",
    price: "₹999",
    priceNum: 999,
    originalPrice: "₹2999",
    limit: 30,
    days: 270,
    featured: 5,
    tag: "BEST VALUE",
    badge: "BEST VALUE",
    desc: "30 listings quota for 9 months (270 days).",
    features: [
      "30 Property Listings Quota",
      "9 Months (270 Days) Full Validity",
      "5 Featured Boost Slots",
      "Gold Verified Top Ranking",
      "Priority Direct Client Leads",
    ],
  },
];

export const OWNER_PLANS = STANDARDIZED_PLANS;
export const AGENT_PLANS = STANDARDIZED_PLANS;

/**
 * Returns the single matching plan object from STANDARDIZED_PLANS for a given activePlan name.
 * Defaults to Free Starter (30 Days) when empty/unset.
 */
export function getActivePlanPreset(userActivePlan) {
  const userPlan = String(userActivePlan || "").trim();
  if (!userPlan) return STANDARDIZED_PLANS[0];

  const lUser = userPlan.toLowerCase();

  // Exact name match first
  const exact = STANDARDIZED_PLANS.find((p) => p.name.toLowerCase() === lUser);
  if (exact) return exact;

  // Canonical Free Starter match (never match substrings like "0" inside "90")
  if (lUser.includes("free") || lUser.includes("starter") || lUser.includes("फ्री")) {
    return STANDARDIZED_PLANS[0];
  }

  // Canonical Pro Plan (₹999 / 270 Days) match
  if (lUser.includes("pro plan") || lUser.includes("270") || lUser.includes("999") || lUser.includes("9 month")) {
    return STANDARDIZED_PLANS[2];
  }

  // Canonical Gold Plan (₹499 / 90 Days) match
  if (lUser.includes("gold") || lUser.includes("499") || lUser.includes("3 month")) {
    return STANDARDIZED_PLANS[1];
  }

  return STANDARDIZED_PLANS[0];
}

/**
 * Checks whether a given plan preset matches the user's single active plan.
 * Guarantees at most ONE plan card is marked as Active Now.
 */
export function isUserPlanActive(userActivePlan, plan) {
  if (!plan) return false;
  const activePreset = getActivePlanPreset(userActivePlan);
  return activePreset ? activePreset.id === plan.id : false;
}
