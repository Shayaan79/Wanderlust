const Booking = require("../models/booking.js");
const Listing = require("../models/listing.js");

module.exports.reserveBooking = async (req, res) => {
    const {id} = req.params;
    const {checkin, checkout, guests} = req.body;
    const guestId = req.user._id;

    const listing = await Listing.findById(id);
    if(!listing){
        req.flash("error", "Listing not found");
        return res.redirect("/listings");
    }

    const checkInDate = new Date(checkin);
    const checkOutDate = new Date(checkout);

    if (isNaN(checkInDate.getTime()) || isNaN(checkOutDate.getTime())) {
        req.flash("error", "Invalid date format. Please use a valid date.");
        return res.redirect(`/listings/${id}`);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (checkInDate < today) {
        req.flash("error", "Check-in date cannot be in the past");
        return res.redirect(`/listings/${id}`);
    }
    if (checkOutDate <= checkInDate) {
        req.flash("error", "Check-out date must be after check-in date");
        return res.redirect(`/listings/${id}`);
    }

    const isAvailable = await Booking.checkAvailability(id, checkInDate, checkOutDate);
    if (!isAvailable) {
        req.flash("error", "Selected dates are not available");
        return res.redirect(`/listings/${id}`);
    }

    if (guests > listing.maxGuests) {
        req.flash("error", `Maximum ${listing.maxGuests} guests allowed`);
        return res.redirect(`/listings/${id}`);
    }

    const newBooking = new Booking({
        listing: listing,
        guest: guestId,
        checkIn: checkInDate,
        checkOut: checkOutDate,
        guests: guests,
        totalPrice: 0,
        status: "confirmed",
    });

    const totalPrice = newBooking.calculateTotalPrice(listing.price);
    newBooking.totalPrice = totalPrice;

    await newBooking.save();

    listing.bookings.push(newBooking._id);
    await listing.save();

    req.user.bookings.push(newBooking._id);
    await req.user.save();

    // await newBooking.populate([
    //     { path: 'listing'},
    //     { path: 'guest'},
    //     { path: "reviews"}
    // ]);

    await newBooking.populate([
                        {
                            path: "listing",
                            populate: { path: "reviews" }
                        },
                        {
                            path: "guest"
                        }
                    ]);

    res.render("bookings/booking.ejs", {booking: newBooking});
};

module.exports.sendUnavailableDates = async (req, res) => {
    const {id} = req.params;
    const bookings = await Booking.find(
        {listing: id, status: "confirmed"},
        "checkIn checkOut"
    );
    res.json(bookings);
};

module.exports.renderCancellationPage = async (req, res) => {
    const {id, bookingId} = req.params;
    const booking = await Booking.findById(bookingId)
                                    .populate({
                                        path: "listing",
                                        populate: {
                                            path: "reviews",
                                        }
                                    });
    res.render("bookings/cancellation.ejs", {id, booking});
};

module.exports.cancelBooking = async (req, res) => {
    let {id, bookingId} = req.params;
    let listing = await Listing.findById(id);
    await Booking.findByIdAndDelete(bookingId);
    listing.bookings.pull(bookingId);
    req.user.bookings.pull(bookingId);
    await listing.save();
    await req.user.save();
    req.flash("success", "Cancelled booking")
    res.redirect(`/listings/${id}`);
};