const express = require('express');
const router = express.Router();

const checkAndCreate = require('../controllers/donationRequests/checkAndCreate');
const pickupActions = require('../controllers/donationRequests/pickupActions');
const restaurantActions = require('../controllers/donationRequests/restaurantActions');
const charityActions = require('../controllers/donationRequests/charityActions');
const adminActions = require('../controllers/donationRequests/adminActions');

// Import middlewares
const verifyJWT = require('../middlewares/verifyJWT');
const verifyAdmin = require('../middlewares/verifyAdmin');
const verifyCharity = require('../middlewares/verifyCharity');
const verifyRestaurant = require('../middlewares/verifyRestaurant');

// Check & create
router.get('/donation-requests/check', verifyJWT, checkAndCreate.checkRequest);
router.post('/donation-requests', verifyJWT, verifyCharity, checkAndCreate.createRequest);
router.get('/donation-requests/latest', checkAndCreate.getLatestDonationRequests);

// Pickup
router.patch('/donation-requests/:id/confirm-pickup', verifyJWT, verifyCharity, pickupActions.confirmPickup);

// Restaurant
router.get('/donation-requests', verifyJWT, verifyRestaurant, restaurantActions.getRequestsForRestaurant);
router.patch('/donation-requests/:id/accept', verifyJWT, verifyRestaurant, restaurantActions.acceptRequest);
router.patch('/donation-requests/:id/reject', verifyJWT, verifyRestaurant, restaurantActions.rejectRequest);

// Charity
router.get('/donation-requests/my', verifyJWT, charityActions.getMyRequests);
router.get('/donation-requests/my/single', verifyJWT, charityActions.getMySingleRequest);
router.get('/donation-requests/pickups', verifyJWT, verifyCharity, charityActions.getMyPickups);
router.delete('/donation-requests/:id', verifyJWT, verifyCharity, charityActions.cancelRequest);
router.get('/donation-requests/received', verifyJWT, verifyCharity, charityActions.getReceivedDonations);

// admin Actions
router.get('/donation-requests/all', verifyJWT, verifyAdmin, adminActions.getAllRequests);
router.delete('/admin/donation-requests/:id', verifyJWT, verifyAdmin, adminActions.deleteRequest);

module.exports = router;
