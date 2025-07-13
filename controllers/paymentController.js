// controllers/paymentController.js

const stripe = require('../config/stripe');

// POST: Create a Stripe Payment Intent
const createPaymentIntent = async (req, res) => {
  try {
    const { amount, metadata } = req.body;

    if (!amount) {
      return res.status(400).json({ message: 'Amount is required' });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: 'usd',
      payment_method_types: ['card'],
      metadata: metadata || {} // Optional: attach any custom metadata
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id
    });

  } catch (err) {
    console.error('Stripe payment error:', err);
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  createPaymentIntent
};
