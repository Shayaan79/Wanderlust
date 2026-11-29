const express = require("express");
const router = express.Router({mergeParams: true});
const wrapAsync = require("../utils/wrapAsync.js");
const {isLoggedInReview, validateReview, isLoggedIn, isReviewAuthor} = require("../middleware.js");
const reviewsController = require("../controllers/reviews.js");

//Reviews
//Review Post Route
router.post("/", isLoggedInReview, validateReview, wrapAsync(reviewsController.createReview));

//Review Delete Route
router.delete("/:reviewId", isLoggedInReview, isReviewAuthor, wrapAsync(reviewsController.deleteReview));

module.exports = router;