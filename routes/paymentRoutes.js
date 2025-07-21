const express = require('express');
const router = express.Router();

// Import controller
const { createPaymentIntent } = require('../controllers/paymentController');

// Import middlewares
const verifyJWT = require('../middlewares/verifyJWT');
const verifyUser = require('../middlewares/verifyUser');

// Payment intent route
router.post('/create-payment-intent', verifyJWT, verifyUser, createPaymentIntent);


module.exports = router;
