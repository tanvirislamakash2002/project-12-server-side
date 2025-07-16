const express = require('express');
const router = express.Router();

const checkAndCreate = require('../controllers/donationRequests/checkAndCreate');
const pickupActions = require('../controllers/donationRequests/pickupActions');
const restaurantActions = require('../controllers/donationRequests/restaurantActions');
const charityActions = require('../controllers/donationRequests/charityActions');
const adminActions = require('../controllers/donationRequests/adminActions');
// Check & create
router.get('/donation-requests/check', checkAndCreate.checkRequest);
router.post('/donation-requests', checkAndCreate.createRequest);
router.get('/donation-requests/latest', checkAndCreate.getLatestDonationRequests);

// Pickup
router.patch('/donation-requests/:id/confirm-pickup', pickupActions.confirmPickup);

// Restaurant
router.get('/donation-requests', restaurantActions.getRequestsForRestaurant);
router.patch('/donation-requests/:id/accept', restaurantActions.acceptRequest);
router.patch('/donation-requests/:id/reject', restaurantActions.rejectRequest);

// Charity
router.get('/donation-requests/my', charityActions.getMyRequests);
router.get('/donation-requests/pickups', charityActions.getMyPickups);
router.delete('/donation-requests/:id', charityActions.cancelRequest);
router.get('/donation-requests/received', charityActions.getReceivedDonations);

// admin Actions
router.get('/donation-requests/all', adminActions.getAllRequests);
router.delete('/admin/donation-requests/:id', adminActions.deleteRequest);

module.exports = router;
