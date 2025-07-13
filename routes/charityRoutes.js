const express = require('express');
const router = express.Router();

// Import controller
const {
  submitCharityRequest,
  getCharityRequests,
  updateCharityRequestStatus
} = require('../controllers/charityController');

// Import middlewares
const verifyFBToken = require('../middlewares/verifyFBToken');
const verifyAdmin = require('../middlewares/verifyAdmin');

// User submits a new charity role request
router.post('/charity-request', submitCharityRequest);

// Admin gets all charity requests
router.get('/charity-requests', verifyFBToken, verifyAdmin, getCharityRequests);

// Admin approves/rejects a charity request
router.patch('/charity-requests/:id', verifyFBToken, verifyAdmin, updateCharityRequestStatus);

module.exports = router;
