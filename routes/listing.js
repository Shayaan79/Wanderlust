if(process.env.NODE_ENV != "production"){
    require("dotenv").config();
}
const express = require("express");
const router = express.Router();
const Listing = require("../models/listing");
const wrapAsync = require("../utils/wrapAsync.js");
const {isLoggedIn, isOwner, validateListing} = require("../middleware.js");
const listingsController = require("../controllers/listings.js");
const multer = require("multer");
const {storage} = require("../cloudConfig.js");
const upload = multer({ storage });
//Index, Create
router
    .route("/")
    .get(listingsController.index)
    .post(isLoggedIn, upload.single("listing[image]"), validateListing, wrapAsync(listingsController.createListing));
    
//New Route
router.get("/new", isLoggedIn, listingsController.renderNewForm);

//API
router.get("/api", listingsController.handleEmptySearch);
router.get("/api/filter", listingsController.getCategoricalListings);
router.get("/api/suggestions", listingsController.searchSuggestions);
router.get("/api/search", listingsController.handleSearch);
//Show, Update, Delete

router
    .route("/:id")
    .get(wrapAsync(listingsController.showListing))
    .put(isLoggedIn, isOwner, upload.single("listing[image]"), validateListing, wrapAsync(listingsController.updateListing))
    .delete(isLoggedIn, isOwner, wrapAsync(listingsController.deleteListing));

//Edit Route
router.get("/:id/edit", isLoggedIn, isOwner, wrapAsync(listingsController.renderEditForm));

router.get("/:id/getMaxGuests", listingsController.getMaxGuests);


module.exports = router;