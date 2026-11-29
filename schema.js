const Joi = require("joi");

module.exports.listingSchema = Joi.object({
    listing : Joi.object({
        title : Joi.string().required(),
        description : Joi.string().required(),
        image : Joi.string().allow("", null),
        price : Joi.number().required().min(0),
        location : Joi.string().required(),
        country: Joi.string().required(),
    }).required()
});
module.exports.reviewSchema = Joi.object({
    review : Joi.object({
        rating: Joi.number().required().min(1).max(5),
        createdAt: Joi.date(),
        comment: Joi.string().required(),
    }).required(),
});
module.exports.bookingSchema = Joi.object({
    booking : Joi.object({
        checkIn: Joi.date().required().min(new Date()),
        checkOut: Joi.date().required().min(new Date()),
        totalPrice: Joi.number().required(),
        guests: Joi.number().required(),
    }).required(),
});