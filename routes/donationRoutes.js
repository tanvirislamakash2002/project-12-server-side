const express = require('express');
const router = express.Router();

// Import your donation controller
const donationController = require('../controllers/donationController');

// If you use middlewares:
const verifyJWT = require('../middlewares/verifyJWT');
const verifyRestaurant = require('../middlewares/verifyRestaurant');
const verifyAdmin = require('../middlewares/verifyAdmin');

// Define your routes:

// Add new donation
router.post('/add-donation', verifyJWT, verifyRestaurant, donationController.addDonation);

// PATCH: Update a donation by ID
router.patch('/donation/:id', verifyJWT, verifyRestaurant, donationController.updateDonation);

// Get all donations (protected)
router.get('/donations', verifyJWT, donationController.getDonations);

// Get single donation by ID
router.get('/donation/:id', verifyJWT, donationController.getDonationById);

// Delete donation by ID
router.delete('/donation/:id', verifyJWT, verifyRestaurant, donationController.deleteDonation);

// Update donation status
router.patch('/donations/:id', verifyJWT, verifyAdmin, donationController.updateDonationStatus);

// Get all featured donations (public)
router.get('/donations/featured', donationController.getFeaturedDonations);

// mark donation as featured
router.patch('/donations/:id/feature',  verifyJWT, verifyAdmin,donationController.markDonationFeatured);

// get top contributor
router.get('/top-restaurants', donationController.getTopRestaurants);


router.get('/donations/all', donationController.getAllDonations);
module.exports = router;
