const express = require('express');
const router = express.Router();

const {
  toggleFavorite,
  checkFavorite,
  getFavorites,
  deleteFavorite,
} = require('../controllers/favoriteController');

// Toggle
router.post('/favorites/toggle', toggleFavorite);

// Check
router.get('/favorites/check', checkFavorite);

// ✅ New: Get all favorites
router.get('/favorites', getFavorites);

// ✅ New: Delete one favorite by ID
router.delete('/favorites/:id', deleteFavorite);

module.exports = router;
