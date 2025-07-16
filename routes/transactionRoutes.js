const express = require('express');
const router = express.Router();
const { getCharityRequestsTransactions } = require('../controllers/transactionController');

// Charity transaction history
router.get('/charity-requests-transactions', getCharityRequestsTransactions);

module.exports = router;
