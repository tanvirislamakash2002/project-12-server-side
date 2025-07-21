const express = require('express');
const router = express.Router();
const { getDonationStats } = require('../controllers/restaurantStatsController');

// Import middlewares
const verifyJWT = require('../middlewares/verifyJWT');
const verifyRestaurant = require('../middlewares/verifyRestaurant');

router.get('/restaurant-donation-stats', verifyJWT, verifyRestaurant, getDonationStats);

module.exports = router;
