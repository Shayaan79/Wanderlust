const express = require("express");
const router = express.Router({ mergeParams: true });
const wrapAsync = require("../utils/wrapAsync.js");
const bookingsController = require("../controllers/bookings.js");
const {validateDatesNull, isLoggedInToBook, isLoggedInToCancel} = require("../middleware.js");

router
    .route("/")
    .post(isLoggedInToBook, validateDatesNull, wrapAsync(bookingsController.reserveBooking));

router.get("/unavailable", wrapAsync(bookingsController.sendUnavailableDates));
router.get("/:bookingId/delete", wrapAsync(bookingsController.renderCancellationPage));
router.delete("/:bookingId", isLoggedInToCancel, wrapAsync(bookingsController.cancelBooking));
module.exports = router;