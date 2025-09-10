const express = require("express");
const router = express.Router({mergeParams: true});
const { isLoggedIn, isAuthenticated } = require("../middleware");
const wrapAsync = require("../utils/wrapAsync.js");
const {renderProfile, editProfile, passwordCheck, changePassword, setPassword} = require("../controllers/profiles.js");

//Render Profile Page
router.get("/", isLoggedIn, wrapAsync(renderProfile));

//Edit Profile
router.post("/edit", isLoggedIn, wrapAsync(editProfile));

//Set Password
router.post("/set-password", isAuthenticated, setPassword);

//Change Password
router.post("/password-check", isAuthenticated, passwordCheck);
router.post("/change-password", isAuthenticated, changePassword);

module.exports = router;