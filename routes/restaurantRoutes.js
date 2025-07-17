const express = require('express');
const router = express.Router();
const { getDonationStats } = require('../controllers/restaurantStatsController');

router.get('/restaurant-donation-stats', getDonationStats);

module.exports = router;
