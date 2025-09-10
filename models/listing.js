const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const {Review} = require("./review.js");
const Booking = require("./booking.js");

const listingSchema = new Schema({
    title: {
        type: String,
        required: true,
    },
    description: String,
    image: {
        url: String,
        filename: String,
    },
    price: Number,
    location: String,
    country: String,
    reviews: [
        {
            type: Schema.Types.ObjectId,
            ref: "Review",
        }
    ],
    bookings: [
        {
            type: Schema.Types.ObjectId,
            ref: "Booking",
        }
    ],
    owner: {
        type: Schema.Types.ObjectId,
        ref: "User",
    },
    maxGuests: {
        type: Number,
        default: 2,
    },
    category: {
        type: String,
        enum: ["Rooms", "Iconic Cities", "Mountains", "Castles", "Pools", "Camping", "Farms", "Arctic", "Domes", "Boats"],
    }
});

listingSchema.post("findOneAndDelete", async(listing)=>{
    if(listing){
        await Review.deleteMany({_id: {$in: listing.reviews}});
        await Booking.deleteMany({_id: {$in: listing.bookings}});
    }
});

listingSchema.methods.isAvailable = async (checkIn, checkOut) => {
    return await Booking.checkAvailability(this._id, checkIn, checkOut);
};

const Listing = mongoose.model("Listing", listingSchema);
module.exports = Listing;