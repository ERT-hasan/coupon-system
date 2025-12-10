const store = require('../data/store');

/**
 * Validate basic coupon shape and add defaults.
 */
function validateAndNormalize(c) {
  if (!c || !c.code) throw new Error('coupon must include unique code');
  if (!c.discountType || !['FLAT', 'PERCENT'].includes(c.discountType)) {
    throw new Error('discountType must be FLAT or PERCENT');
  }
  if (typeof c.discountValue !== 'number') {
    throw new Error('discountValue must be a number');
  }
  // dates
  if (!c.startDate || !c.endDate) throw new Error('startDate and endDate required');
  const start = new Date(c.startDate);
  const end = new Date(c.endDate);
  if (isNaN(start) || isNaN(end)) throw new Error('invalid startDate or endDate');

  // normalize eligibility
  c.eligibility = c.eligibility || {};
  // usage limit may be undefined
  if (c.usageLimitPerUser !== undefined && typeof c.usageLimitPerUser !== 'number') {
    throw new Error('usageLimitPerUser must be a number if provided');
  }
  // store parsed dates to avoid many conversions later
  c._start = start;
  c._end = end;
  // ensure unique code policy: reject duplicates
  return c;
}

function computeCartValue(cart) {
  if (!cart.items || !Array.isArray(cart.items)) return 0;
  return cart.items.reduce((sum, it) => sum + (it.unitPrice || 0) * (it.quantity || 0), 0);
}

/**
 * Create coupon in memory. Policy: if code already exists -> reject with error.
 */
exports.createCoupon = (coupon) => {
  const normalized = validateAndNormalize(coupon);
  const existing = store.coupons.find((x) => x.code === normalized.code);
  if (existing) {
    throw new Error(`coupon with code ${normalized.code} already exists`);
  }
  // initialize usageCounts map
  normalized.usageCounts = {}; // { userId: count }
  store.coupons.push(normalized);
  return normalized;
};

exports.listCoupons = () => store.coupons;

/**
 * Returns true if coupon is within validity window (inclusive)
 */
function isWithinDate(coupon, now = new Date()) {
  return coupon._start <= now && now <= coupon._end;
}

/**
 * Check usage limit
 */
function hasUsageRemaining(coupon, userId) {
  if (!coupon.usageLimitPerUser) return true;
  const used = coupon.usageCounts && coupon.usageCounts[userId] ? coupon.usageCounts[userId] : 0;
  return used < coupon.usageLimitPerUser;
}

/**
 * Check eligibility object against user + cart
 */
function matchesEligibility(coupon, user, cart) {
  const e = coupon.eligibility || {};
  // user-based
  if (e.allowedUserTiers && e.allowedUserTiers.length > 0) {
    if (!e.allowedUserTiers.includes(user.userTier)) return false;
  }
  if (e.minLifetimeSpend !== undefined) {
    if ((user.lifetimeSpend || 0) < e.minLifetimeSpend) return false;
  }
  if (e.minOrdersPlaced !== undefined) {
    if ((user.ordersPlaced || 0) < e.minOrdersPlaced) return false;
  }
  if (e.firstOrderOnly) {
    if ((user.ordersPlaced || 0) > 0) return false;
    // if ordersPlaced=0 -> ok
  }
  if (e.allowedCountries && e.allowedCountries.length > 0) {
    if (!e.allowedCountries.includes(user.country)) return false;
  }

  // cart-based
  const cartValue = computeCartValue(cart);
  if (e.minCartValue !== undefined) {
    if (cartValue < e.minCartValue) return false;
  }

  const items = cart.items || [];
  // categories: applicableCategories means coupon is valid if at least one item matches
  if (e.applicableCategories && e.applicableCategories.length > 0) {
    const hasApplicable = items.some(it => e.applicableCategories.includes(it.category));
    if (!hasApplicable) return false;
  }
  // excludedCategories must not appear
  if (e.excludedCategories && e.excludedCategories.length > 0) {
    const hasExcluded = items.some(it => e.excludedCategories.includes(it.category));
    if (hasExcluded) return false;
  }
  if (e.minItemsCount !== undefined) {
    const totalCount = items.reduce((s, it) => s + (it.quantity || 0), 0);
    if (totalCount < e.minItemsCount) return false;
  }

  return true;
}

/**
 * compute discount amount numeric for a coupon given cartValue
 */
function computeDiscountAmount(coupon, cartValue) {
  if (coupon.discountType === 'FLAT') {
    return Math.min(coupon.discountValue, cartValue); // cannot exceed cart value
  } else {
    // PERCENT
    let d = (coupon.discountValue / 100) * cartValue;
    if (coupon.maxDiscountAmount !== undefined) {
      d = Math.min(d, coupon.maxDiscountAmount);
    }
    // also cannot exceed cart value
    return Math.min(d, cartValue);
  }
}

/**
 * Determine best coupon per assignment rules.
 * Return object: { coupon, discount } or null
 */
exports.findBestCouponFor = (user, cart) => {
  const now = new Date();
  const cartValue = computeCartValue(cart);

  const eligible = [];

  for (const c of store.coupons) {
    if (!isWithinDate(c, now)) continue;
    if (!hasUsageRemaining(c, user.userId)) continue;
    if (!matchesEligibility(c, user, cart)) continue;

    const discount = computeDiscountAmount(c, cartValue);
    if (discount <= 0) continue;

    eligible.push({
      coupon: c,
      discount
    });
  }

  if (eligible.length === 0) return null;

  // Sort per rules:
  // 1. Highest discount amount (desc)
  // 2. If tie, earliest endDate (asc)
  // 3. If still tie, lexicographically smaller code (asc)
  eligible.sort((a, b) => {
    if (b.discount !== a.discount) return b.discount - a.discount;
    const aEnd = a.coupon._end.getTime();
    const bEnd = b.coupon._end.getTime();
    if (aEnd !== bEnd) return aEnd - bEnd;
    return a.coupon.code.localeCompare(b.coupon.code);
  });

  const best = eligible[0];

  // Optionally: do NOT mutate usage counts here (we only select best coupon).
  // The assignment didn't require applying/consuming the coupon at "best" call;
  // but if you want to mark usage as used when an order completes, you would
  // provide another API to consume the coupon. For demo, we'll expose a helper:
  return {
    coupon: {
      code: best.coupon.code,
      description: best.coupon.description,
      discountType: best.coupon.discountType,
      discountValue: best.coupon.discountValue,
      maxDiscountAmount: best.coupon.maxDiscountAmount,
      startDate: best.coupon.startDate,
      endDate: best.coupon.endDate,
      eligibility: best.coupon.eligibility,
      usageLimitPerUser: best.coupon.usageLimitPerUser
    },
    discount: parseFloat(best.discount.toFixed(2)),
    cartValue: parseFloat(cartValue.toFixed(2))
  };
};

/**
 * Optional helper to mark a coupon as used by a user (to be called after checkout).
 * not exposed as route by default but available for extension.
 */
exports.consumeCouponForUser = (code, userId) => {
  const c = store.coupons.find(x => x.code === code);
  if (!c) throw new Error('coupon not found');
  c.usageCounts[userId] = (c.usageCounts[userId] || 0) + 1;
  return true;
};
