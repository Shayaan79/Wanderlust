const {User} = require("../models/user.js");

module.exports.renderSignUpForm = (req, res)=>{
    const redirectUrl = req.query.redirect || "/listings";
    res.render("users/signup.ejs", {req, redirectUrl});
};

module.exports.signUpUser = async(req, res)=>{
    try{
        const redirectUrl = req.body.redirectUrl || req.query.redirect || '/listings';
        let {username, email, password} = req.body;
        const newUser = new User({email, username});
        const registeredUser = await User.register(newUser, password);
        req.login(registeredUser, (err) => {
            if(err){
                next(err);
            }
            req.flash("success", "Welcome to Wanderlust!");
            res.redirect(redirectUrl);
        });
    } catch (e) {
        req.flash("error", e.message);
        res.redirect("/signup");
    }
};

module.exports.renderLoginForm = (req, res)=>{
    const redirectUrl = req.query.redirect || "/listings";
    console.log("Redirect URL: ",redirectUrl);
    res.render("users/login.ejs", {req, redirectUrl});
};

module.exports.loginUser = async (req, res) => {
    req.flash("success", "Welcome back to Wanderlust!");
    let redirectUrl = req.body.redirectUrl || req.query.redirect || '/listings';
    res.redirect(redirectUrl);
};

module.exports.logoutUser = (req, res, next) => {
    const redirectUrl = req.body.redirectUrl || "/listings";

    req.logout((err) => {
        if (err) {
            return next(err);
        }

        req.flash("success", "You are logged out!");

        const finalRedirect = redirectUrl === "/profile"
            ? "/listings"
            : redirectUrl;

        res.redirect(finalRedirect);
    });
};

module.exports.usernames = async (req, res) => {
    try{
        const users = await User.find({}, "username");
        const usernames = users.map(user => user.username).filter(username => username);
        res.json({ usernames });
    } catch (err) {
        console.log("Error in fetching usernames: ", err);
        res.status(500).json({ error: "Failed to fetch usernames", details: err.message });
    }
};