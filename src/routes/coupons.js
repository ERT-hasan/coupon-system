const express = require('express');
const router = express.Router();
const couponController = require('../controllers/couponController');

// Create coupon
router.post('/', couponController.createCoupon);

// Optional: list all coupons (debugging)
router.get('/', couponController.listCoupons);

// Best coupon: POST /api/coupons/best
router.post('/best', couponController.bestCoupon);

module.exports = router;
