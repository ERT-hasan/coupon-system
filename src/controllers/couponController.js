const couponService = require('../services/couponService');

/**
 * Create coupon API
 * Expects coupon JSON in request body following schema from assignment.
 */
exports.createCoupon = (req, res) => {
  try {
    const coupon = req.body;
    const result = couponService.createCoupon(coupon);
    return res.status(201).json({ ok: true, coupon: result });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};

exports.listCoupons = (req, res) => {
  const all = couponService.listCoupons();
  res.json({ ok: true, coupons: all });
};

/**
 * Best coupon API
 * Expects:
 * {
 *   user: { userId, userTier, country, lifetimeSpend, ordersPlaced },
 *   cart: { items: [ { productId, category, unitPrice, quantity }, ... ] }
 * }
 */
exports.bestCoupon = (req, res) => {
  try {
    const { user, cart } = req.body;
    if (!user || !cart) {
      return res.status(400).json({ error: 'user and cart required in body' });
    }

    const result = couponService.findBestCouponFor(user, cart);
    return res.json({ ok: true, bestCoupon: result });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};
