const express = require('express');
const router = express.Router();

// Import your donation controller
const donationController = require('../controllers/donationController');

// If you use middlewares:
const verifyFBToken = require('../middlewares/verifyFBToken');

// Define your routes:

// Add new donation
router.post('/add-donation', donationController.addDonation);

// Get all donations (protected)
router.get('/donations', verifyFBToken, donationController.getDonations);

// Get single donation by ID
router.get('/donation/:id', donationController.getDonationById);

// Delete donation by ID
router.delete('/donation/:id', donationController.deleteDonation);

// Update donation status
router.patch('/donations/:id', donationController.updateDonationStatus);

module.exports = router;
