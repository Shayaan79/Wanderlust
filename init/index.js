if(process.env.NODE_ENV != "production"){
    require("dotenv").config();
}
const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");
const {User} = require("../models/user.js");
const MONGO_URL = process.env.MONGO_URL;
const { cloudinary } = require("../cloudConfig.js");
main()
    .then(()=>{
        console.log("Connected to DB.");
    })
    .catch((err)=>{
        console.log(err);
    });
async function main(){
    await mongoose.connect(MONGO_URL);
}
const initDB = async () => {
    await Listing.deleteMany({});

    let listingsToInsert = initData.data.map((obj) => ({...obj, owner: '6b094f91b836514774274c18'}));

    for(let listing of listingsToInsert){
        try{
            const result = await cloudinary.uploader.upload(listing.image.url, {
                folder: "wanderlust_listings",
            });

            listing.image.url = result.secure_url;
            listing.image.filename = result.public_id;

            console.log(`Successfully uploaded image for: ${listing.title}`);
        } catch (error) {
            console.error(`Error uploading image for ${listing.title}:`, error);
            listing.image = {};
        }
    }

    const insertedListings = await Listing.insertMany(listingsToInsert);
    console.log("Data was initialized.");
    const user = await User.findById('6b094f91b836514774274c18');
    insertedListings.forEach(listing => user.listings.push(listing._id));
    await user.save();
    console.log("Done.");
}
initDB();