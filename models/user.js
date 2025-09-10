const { required } = require("joi");
const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const passportLocalMongoose = require("passport-local-mongoose");

const userSchema = new Schema({
    email: {
        type: String,
        required: true,
    },
    googleId: {
        type: String,
        unique: true,
        sparse: true,
    },
    needsPasswordSetup: {
        type: Boolean,
        default: false,
    },
    bookings: [
        {
            type: Schema.Types.ObjectId,
            ref: "Booking",
        }
    ],
    listings: [
        {
            type: Schema.Types.ObjectId,
            ref: "Listing",
        }
    ],
    reviews: [
        {
            type: Schema.Types.ObjectId,
            ref: "Review",
        }
    ],
});

userSchema.plugin(passportLocalMongoose);

const User = mongoose.model("User", userSchema);
module.exports = {
  User,
  userSchema
};