const express = require('express');
const router = express.Router();

// Import controller
const { createPaymentIntent } = require('../controllers/paymentController');

// Payment intent route
router.post('/create-payment-intent', createPaymentIntent);


module.exports = router;
