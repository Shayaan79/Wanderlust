const Listing = require("../models/listing.js");
const { cloudinary } = require("../cloudConfig");

module.exports.index = async (req, res)=>{
    const allListings = await Listing.find({}).populate("reviews");
    res.render("listings/index.ejs", {allListings});
};

module.exports.renderNewForm = (req, res)=>{
    res.render("listings/new.ejs");
};

module.exports.showListing = async (req, res)=>{
    const {id} = req.params;
    let listing = await Listing.findById(id).populate({path: "reviews", populate: {path: "author"}}).populate("owner").populate({path: "bookings", populate: {path: "guest"}});
    if(!listing){
        req.flash("error", "Listing you requested for does not exist!");
        return res.redirect("/listings");
    }
    res.render("listings/show.ejs", {listing});
};

module.exports.createListing = async (req, res)=>{
    let url = req.file.path;
    let filename = req.file.filename;
    let newListing = new Listing(req.body.listing);
    newListing.owner = req.user._id;
    newListing.image = {url, filename};
    await newListing.save();
    req.user.listings.push(newListing._id);
    await req.user.save();
    req.flash("success", "New Listing Created!");
    res.redirect("/listings");
};

module.exports.renderEditForm = async (req, res)=>{
    const {id} = req.params;
    let listing = await Listing.findById(id);
    if(!listing){
        req.flash("error", "Listing you requested for does not exist!");
        res.redirect("/listings");
    }
    let originalImageUrl = listing.image.url.replace("/upload", "/upload/w_250");
    res.render("listings/edit.ejs", {listing, originalImageUrl});
};

module.exports.updateListing = async (req, res)=>{
    const {id} = req.params;
    let listing = await Listing.findByIdAndUpdate(id, {...req.body.listing});
    if(typeof req.file !== "undefined"){
        let url = req.file.path;
        let filename = req.file.filename;
        listing.image = {url, filename};
        await listing.save();
    }
    req.flash("success", "Listing Updated!");
    res.redirect(`/listings/${id}`);
};

module.exports.deleteListing = async (req, res)=>{
    let {id} = req.params;
    const listing = await Listing.findById(id);
    await cloudinary.uploader.destroy(listing.image.filename);
    await Listing.findByIdAndDelete(id);
    req.user.listings.pull(id);
    await req.user.save();
    req.flash("success", "Listing Deleted!");
    res.redirect("/listings");
};

module.exports.getMaxGuests = async (req, res) => {
    let {id} = req.params;
    const listing = await Listing.findById(id, "maxGuests");
    if (!listing) {
        return res.status(404).json({ error: "Listing not found" });
    }
    res.json({ maxGuests: listing.maxGuests });
};

module.exports.getCategoricalListings = async (req, res) => {
    try{
        const {category} = req.query;
        let filter = {};

        switch(category){
             case 'rooms':
                filter.category = 'Rooms';
                break;
            case 'iconic-cities':
                filter.category = 'Iconic Cities';
                break;
            case 'mountains':
                filter.category = 'Mountains';
                break;
            case 'castles':
                filter.category = 'Castles';
                break;
            case 'pools':
                filter.category = 'Pools';
                break;
            case 'camping':
                filter.category = 'Camping';
                break;
            case 'farms':
                filter.category = 'Farms';
                break;
            case 'arctic':
                filter.category = 'Arctic';
                break;
            case 'domes':
                filter.category = 'Domes';
                break;
            case 'boats':
                filter.category = 'Boats';
                break;
            default:
                filter = {};
        }

        const listings = await Listing.find(filter).populate("reviews");
        res.json({listings});
    } catch (err) {
        console.error("Error filtering listings: ", err);
        res.status(500).json({error: "Internal server error"});
    }
};

module.exports.handleSearch = async (req, res) => {
    try{
        const {q} = req.query;

        const searchFilter = {
            $or: [
                { title: { $regex: q, $options: "i"} },
                { location: { $regex: q, $options: "i"} },
                { country: { $regex: q, $options: "i"} },
            ]
        };

        const listings = await Listing.find(searchFilter).populate("reviews");

        res.json({listings});
    } catch (error) {
        console.error("Error searching listings: ", error);
        res.status(500).json({ error: "Internal server error" });
    }
};

module.exports.searchSuggestions = async (req, res) => {
    try{
        const {q} = req.query;

        const suggestions = await Listing.aggregate([
            {
                $match : {
                    $or: [
                        { location: { $regex: q, $options: "i" } },
                        { country: { $regex: q, $options: "i" } }
                    ]
                }
            },
            {
                $group: {
                    _id: null,
                    locations: { $addToSet: "$location" },
                    countries: { $addToSet: "$country" },
                }
            }
        ]);

        let allSuggestions = [];
        if(suggestions.length > 0){
            allSuggestions = [...suggestions[0].locations, ...suggestions[0].countries];
        }

        const filteredSuggestions = allSuggestions.filter(item => item.toLowerCase().includes(q.toLowerCase())).slice(0, 5);

        res.json({ suggestions: filteredSuggestions });
    } catch(error) {
        console.error("Error fetching suggestions: ", error);
        res.status(500).json({error: "Internal server error"});
    }
};

module.exports.handleEmptySearch = async (req, res)=>{
    try {
        const listings = await Listing.find({}).populate("reviews");
        res.json({ listings });
    } catch (err) {
        console.error("Backend Error in handleEmptySearch:", err);
        res.status(500).json({ error: "Failed to fetch listings", details: err.message });
    }
};