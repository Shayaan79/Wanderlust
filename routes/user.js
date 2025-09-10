const express = require("express");
const router = express.Router({mergeParams: true});
const wrapAsync = require("../utils/wrapAsync");
const passport = require("passport");
const { saveRedirectUrl } = require("../middleware.js");
const usersController = require("../controllers/users.js");

//Signup Routes
router
    .route("/signup")
    .get(saveRedirectUrl, usersController.renderSignUpForm)
    .post(saveRedirectUrl, wrapAsync(usersController.signUpUser));

//Login Routes
router
    .route("/login")
    .get(saveRedirectUrl, usersController.renderLoginForm)
    .post(saveRedirectUrl,
        passport.authenticate("local", {
            failureRedirect: "/login",
            failureFlash: true,
        }),
        usersController.loginUser
    );

//Logout Route
router.get("/logout", saveRedirectUrl, usersController.logoutUser);
router.get("/getUsernames", usersController.usernames);

module.exports = router;