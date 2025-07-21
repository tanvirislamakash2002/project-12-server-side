const express = require('express');
const router = express.Router();

// Import controller
const {
  submitCharityRequest,
  getCharityRequests,
  updateCharityRequestStatus
} = require('../controllers/charityController');

// Import middlewares
const verifyJWT = require('../middlewares/verifyJWT');
const verifyAdmin = require('../middlewares/verifyAdmin');
const verifyUser = require('../middlewares/verifyUser');

// User submits a new charity role request
router.post('/charity-request', verifyJWT, verifyUser, submitCharityRequest);

// Admin gets all charity requests
router.get('/charity-requests', verifyJWT, verifyAdmin, getCharityRequests);

// Admin approves/rejects a charity request
router.patch('/charity-requests/:id', verifyJWT, verifyAdmin, updateCharityRequestStatus);

module.exports = router;
