/**
 * In-memory store for coupons and demo user
 */
const demoUser = {
  userId: 'demo-hireme-1',
  email: 'hire-me@anshumat.org',
  password: 'HireMe@2025!',
  userTier: 'NEW',
  country: 'IN',
  lifetimeSpend: 0,
  ordersPlaced: 0
};

/**
 * seed example coupons (optional, helpful for quick testing)
 */
const coupons = [
  {
    code: 'WELCOME100',
    description: 'Flat ₹100 off for new users',
    discountType: 'FLAT',
    discountValue: 100,
    startDate: '2025-01-01T00:00:00Z',
    endDate: '2026-12-31T23:59:59Z',
    usageLimitPerUser: 1,
    eligibility: {
      firstOrderOnly: true,
      allowedUserTiers: ['NEW']
    }
  },
  {
    code: 'TENPERCENT',
    description: '10% off on orders >= ₹2000 (max ₹500)',
    discountType: 'PERCENT',
    discountValue: 10,
    maxDiscountAmount: 500,
    startDate: '2025-01-01T00:00:00Z',
    endDate: '2026-12-31T23:59:59Z',
    usageLimitPerUser: 5,
    eligibility: {
      minCartValue: 2000
    }
  },
  {
    code: 'ELECTRO50',
    description: '₹50 off on electronics if you buy at least 1 item',
    discountType: 'FLAT',
    discountValue: 50,
    startDate: '2025-01-01T00:00:00Z',
    endDate: '2026-12-31T23:59:59Z',
    eligibility: {
      applicableCategories: ['electronics']
    }
  }
].map(c => {
  // initialize usage counts
  c.usageCounts = {};
  // parse and store Date objects so isWithinDate() works correctly
  c._start = new Date(c.startDate);
  c._end = new Date(c.endDate);
  return c;
});

module.exports = {
  demoUser,
  coupons
};
