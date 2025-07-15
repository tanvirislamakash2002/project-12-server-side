// routes/donationRequestRoutes.js
const express = require('express');
const router = express.Router();
const donationRequestController = require('../controllers/donationRequestController');

// check if already requested
router.get('/donation-requests/check', donationRequestController.checkRequest);

// create new request
router.post('/donation-requests', donationRequestController.createRequest);

// confirm pickup
router.patch('/donation-requests/:id/confirm-pickup', donationRequestController.confirmPickup);

// get my requests
router.get('/donation-requests', donationRequestController.getMyRequests);

// cancel my requests
router.delete('/donation-requests/:id', donationRequestController.cancelRequest);

module.exports = router;
