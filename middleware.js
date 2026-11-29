const Listing = require("./models/listing");
const ExpressError = require("./utils/ExpressError.js");
const {reviewSchema, listingSchema} = require("./schema.js");
const {Review} = require("./models/review.js");

module.exports.isLoggedIn = (req, res, next) => {
    if(!req.isAuthenticated()){
        req.session.redirectUrl = req.originalUrl;
        req.flash("error", "You must be logged in to create listing.");
        return res.redirect("/login");
    }
    next();
};

module.exports.isLoggedInReview = (req, res, next) => {
    if(!req.isAuthenticated()){
        req.session.redirectUrl = req.originalUrl.replace("/reviews", "");
        req.flash("error", "You must be logged in to create a review.");
        return res.redirect("/login");
    }
    next();
};

module.exports.saveRedirectUrl = (req, res, next) => {
    // if(req.query.returnTo){
    //     req.session.redirectUrl = req.query.returnTo;
    // }
    if(req.query.redirect){
        req.session.redirectUrl = req.query.redirect;
    }
    next();
};

module.exports.saveReturnTo = (req, res, next) => {
    req.session.returnTo = req.query.returnTo;
    next();
};

module.exports.isOwner = async (req, res, next) => {
    let {id} = req.params;
    let listing = await Listing.findById(id);
    if(!listing.owner._id.equals(res.locals.currUser._id)){
        req.flash("error", "You don't have permission to edit");
        return res.redirect(`/listings/${id}`);
    }
    next();
};

module.exports.isReviewAuthor = async (req, res, next) => {
    let { id, reviewId } = req.params;
    let review = await Review.findById(reviewId);
    if(!review.author._id.equals(res.locals.currUser._id)){
        req.flash("error", "You are not the author of this review.");
        return res.redirect(`/listings/${id}`);
    }
    next();
};

module.exports.validateReview = (req, res, next)=>{
    let {error} = reviewSchema.validate(req.body);
    if(error){
        let errMsg = error.details.map((el)=>el.message).join(",");
        throw new ExpressError(400, errMsg);
    }
    next();
};

module.exports.validateListing = (req, res, next)=>{
    let {error} = listingSchema.validate(req.body);
    if(error){
        let errMsg = error.details.map((el)=>el.message).join(",");
        throw new ExpressError(400, errMsg);
    }
    next();
};

module.exports.validateDatesNull = (req, res, next) => {
    let {id} = req.params;
    let {checkin, checkout, guests} = req.body;
    if(checkin == '' || checkout == "Add date"){
        req.flash("error", "Please select all the fields to continue");
        return res.redirect(`/listings/${id}`);
    }
    next();
};

module.exports.isLoggedInToBook = (req, res, next) => {
    if(!req.isAuthenticated()){
        req.session.redirectUrl = req.originalUrl.replace("/bookings", "");
        req.flash("error", "You must be logged in to reserve a booking");
        return res.redirect("/login");
    }
    next();
};

module.exports.isLoggedInToCancel = (req, res, next) => {
    if(!req.isAuthenticated()){
        req.session.redirectUrl = "/listings";
        req.flash("error", "You must be logged in to reserve a booking");
        return res.redirect("/login");
    }
    next();
};

module.exports.isAuthenticated = (req, res, next) => {
    if (req.isAuthenticated()) {
        return next();
    }
    req.flash("error", "You must be logged in to change password");
    res.redirect("/login");
};