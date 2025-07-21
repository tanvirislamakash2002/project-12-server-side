const express = require("express");
const router = express.Router();
const reviewController = require("../controllers/reviewController");

// Import middlewares
const verifyJWT = require('../middlewares/verifyJWT');

router.get("/donation-reviews",verifyJWT, reviewController.getReviews);
router.post("/donation-reviews",verifyJWT, reviewController.addReview);
router.delete("/donation-reviews/:id",verifyJWT, reviewController.deleteReview);

module.exports = router;
