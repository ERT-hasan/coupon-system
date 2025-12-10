const express = require('express');
const bodyParser = require('body-parser');

const couponsRouter = require('./routes/coupons');
const authRouter = require('./routes/auth');

const app = express();

app.use(bodyParser.json());

app.use('/api/auth', authRouter);
app.use('/api/coupons', couponsRouter);

// simple healthcheck
app.get('/', (req, res) => res.json({ ok: true, message: 'Coupon system API' }));

module.exports = app;
