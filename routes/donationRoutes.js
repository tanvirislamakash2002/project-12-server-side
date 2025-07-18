const express = require('express');
const router = express.Router();

// Import your donation controller
const donationController = require('../controllers/donationController');

// If you use middlewares:
const verifyFBToken = require('../middlewares/verifyFBToken');
const verifyAdmin = require('../middlewares/verifyAdmin');

// Define your routes:

// Add new donation
router.post('/add-donation', donationController.addDonation);

// PATCH: Update a donation by ID
router.patch('/donation/:id', donationController.updateDonation);

// Get all donations (protected)
router.get('/donations', verifyFBToken, donationController.getDonations);

// Get single donation by ID
router.get('/donation/:id', donationController.getDonationById);

// Delete donation by ID
router.delete('/donation/:id', donationController.deleteDonation);

// Update donation status
router.patch('/donations/:id', donationController.updateDonationStatus);

// Get all featured donations (public)
router.get('/donations/featured', donationController.getFeaturedDonations);

// Admin: mark donation as featured
router.patch('/donations/:id/feature', verifyFBToken, donationController.markDonationFeatured);

// get top contributor
router.get('/top-restaurants', donationController.getTopRestaurants);

module.exports = router;
