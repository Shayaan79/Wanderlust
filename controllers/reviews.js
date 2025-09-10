const Listing = require("../models/listing.js");
const {Review} = require("../models/review.js");

module.exports.createReview = async (req, res)=>{
    let listing = await Listing.findById(req.params.id);
    let newReview = new Review(req.body.review);
    newReview.author = req.user._id;
    newReview.listing = listing._id;
    listing.reviews.push(newReview);
    await newReview.save();
    await listing.save();
    req.user.reviews.push(newReview._id);
    await req.user.save();
    req.flash("success", "New Review Created!");
    res.redirect(`/listings/${listing._id}`);
};

module.exports.deleteReview = async (req, res)=>{
    let {id, reviewId} = req.params;
    await Listing.findByIdAndUpdate(id, {$pull: {reviews: reviewId}});
    await Review.findByIdAndDelete(reviewId);
    await req.user.reviews.pull(reviewId);
    req.flash("success", "Review Deleted!");
    console.log(req.session.redirectUrl);
    res.redirect(`/listings/${id}`);
};