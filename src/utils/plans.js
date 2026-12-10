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
 * Normalize a MongoDB Subscription document into the canonical frontend plan shape.
 */
export function normalizeDbPlan(raw = {}) {
  const priceNum = Number(raw.price) || 0;
  const days = Number(raw.validityDays || raw.days) || (
    raw.billingCycle === "yearly" ? 365 : raw.billingCycle === "half-yearly" ? 270 : raw.billingCycle === "quarterly" ? 90 : 30
  );
  const limit = Number(raw.listingLimit !== undefined ? raw.listingLimit : raw.limit) || 0;
  const featured = Number(raw.featuredLimit !== undefined ? raw.featuredLimit : raw.featured) || 0;
  const tag = raw.badge || raw.tag || (priceNum === 0 ? "FREE" : "PLAN");
  const cycleLabels = {
    "one-time": "One-Time",
    monthly: "Monthly",
    quarterly: "Quarterly",
    "half-yearly": "Half-Yearly",
    yearly: "Yearly",
  };
  const featuresList = Array.isArray(raw.features)
    ? raw.features.map((f) => String(f).trim()).filter(Boolean)
    : String(raw.features || "")
        .split(",")
        .map((f) => f.trim())
        .filter(Boolean);

  return {
    id: String(raw._id || raw.id || raw.name || "plan"),
    _id: raw._id || raw.id,
    category: (raw.targetAudience || "All").toLowerCase(),
    targetAudience: raw.targetAudience || "All",
    categoryLabel: raw.targetAudience && raw.targetAudience !== "All"
      ? `${raw.targetAudience} Plan`
      : (priceNum === 0 ? "Free Plan" : (cycleLabels[raw.billingCycle] || "Plan")),
    name: String(raw.name || "").trim(),
    price: `₹${priceNum.toLocaleString("en-IN")}`,
    priceNum,
    originalPrice: raw.originalPrice || "",
    limit,
    days,
    featured,
    billingCycle: raw.billingCycle || "monthly",
    tier: raw.tier || (priceNum === 0 ? "free" : "silver"),
    tag,
    badge: tag,
    desc: raw.desc || `${limit} listing${limit === 1 ? "" : "s"} quota for ${days} days${featured > 0 ? ` • ${featured} featured slot${featured > 1 ? "s" : ""}` : ""}.`,
    features: featuresList,
    isActive: raw.isActive !== false,
  };
}

/**
 * Returns the single matching plan object from a dynamic plansList (or STANDARDIZED_PLANS fallback)
 * for a given activePlan name. Defaults to the first free/first available plan when empty.
 */
export function getActivePlanPreset(userActivePlan, plansList = STANDARDIZED_PLANS) {
  const pool = Array.isArray(plansList) && plansList.length > 0 ? plansList : STANDARDIZED_PLANS;
  const userPlan = String(userActivePlan || "").trim();
  if (!userPlan) return pool[0];

  const lUser = userPlan.toLowerCase();

  // Exact name match first (supports custom Admin-created plans in real time)
  const exact = pool.find((p) => String(p.name || "").trim().toLowerCase() === lUser);
  if (exact) return exact;

  // Canonical Free Starter match (never match substrings like "0" inside "90")
  if (lUser.includes("free") || lUser.includes("starter") || lUser.includes("फ्री")) {
    return pool.find((p) => p.priceNum === 0 || String(p.name || "").toLowerCase().includes("free")) || pool[0];
  }

  // Canonical Pro Plan (₹999 / 270 Days) match
  if (lUser.includes("pro plan") || lUser.includes("270") || lUser.includes("9 month")) {
    return pool.find((p) => String(p.name || "").toLowerCase().includes("pro plan") || p.days === 270) || pool[pool.length - 1];
  }

  // Canonical Gold Plan (₹499 / 90 Days) match
  if (lUser.includes("gold") || lUser.includes("499") || lUser.includes("3 month")) {
    return pool.find((p) => String(p.name || "").toLowerCase().includes("gold") || p.priceNum === 499) || pool[Math.min(1, pool.length - 1)];
  }

  return pool[0];
}

/**
 * Checks whether a given plan matches the user's single active plan.
 * Guarantees at most ONE plan card is marked as Active Now.
 */
export function isUserPlanActive(userActivePlan, plan, plansList = STANDARDIZED_PLANS) {
  if (!plan) return false;
  const lUser = String(userActivePlan || "").trim().toLowerCase();
  if (lUser && String(plan.name || "").trim().toLowerCase() === lUser) {
    return true;
  }
  const activePreset = getActivePlanPreset(userActivePlan, plansList);
  return activePreset ? (activePreset.id === plan.id || activePreset.name === plan.name) : false;
}
