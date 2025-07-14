const express = require("express");
const router = express.Router();
const reviewController = require("../controllers/reviewController");

router.get("/donation-reviews/", reviewController.getReviews);
router.post("/donation-reviews/", reviewController.addReview);
router.delete("/donation-reviews/:id", reviewController.deleteReview);

module.exports = router;
