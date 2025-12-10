const store = require('../data/store');

/**
 * Demo login endpoint.
 * The assignment requires a hard-coded demo login:
 * Email: hire-me@anshumat.org
 * Password: HireMe@2025!
 *
 * Returns user context (no real auth tokens).
 */
exports.login = (req, res) => {
  const { email, password } = req.body;
  const demo = store.demoUser;

  if (!email || !password) {
    return res.status(400).json({ error: 'email and password required' });
  }

  if (email === demo.email && password === demo.password) {
    // Return user context that can be used by "best coupon" API
    const userContext = {
      userId: demo.userId,
      userTier: demo.userTier,
      country: demo.country,
      lifetimeSpend: demo.lifetimeSpend,
      ordersPlaced: demo.ordersPlaced
    };
    return res.json({ ok: true, user: userContext });
  }

  return res.status(401).json({ error: 'invalid credentials' });
};
