const express = require('express');
const router = express.Router();
const { getCharityRequestsTransactions } = require('../controllers/transactionController');

// Import middlewares
const verifyJWT = require('../middlewares/verifyJWT');

// Charity transaction history
router.get('/charity-requests-transactions',verifyJWT, getCharityRequestsTransactions);

module.exports = router;
