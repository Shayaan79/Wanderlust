const express = require("express");
const router = express.Router({mergeParams: true});
const passport = require("passport");
const { User } = require("../models/user.js");
const wrapAsync = require("../utils/wrapAsync.js");

function safeRedirect(target, fallback = "/listings") {
  if (typeof target !== "string") return fallback;
  if (!target.startsWith("/") || target.startsWith("//") || target.startsWith("/\\")) return fallback;
  return target;
}

const generateUsername = async (email) => {
  let baseUsername = email.split("@")[0];
  let username = baseUsername;
  let counter = 1;

  while(await User.findOne({username: username})){
    username = `${baseUsername}${counter}`;
    counter++;
  }

  return username;
};

router.get("/google", (req, res, next)=>{
  const returnTo = req.query.returnTo;
  const state = Buffer.from(JSON.stringify({ returnTo })).toString('base64')
  passport.authenticate('google', { scope: ['profile', 'email'], prompt: 'select_account', state: state })(req, res, next);
});

router.get("/google/callback", 
  passport.authenticate('google', {
    failureRedirect: '/login',
    failureFlash: true 
  }),
  wrapAsync(async (req, res) => {
    try{
        const state = JSON.parse(Buffer.from(req.query.state, 'base64').toString());
        redirectUrl = state.returnTo;
    } catch (err) {
        console.log('Error parsing state:', err);
    }
    const user = await User.findById(req.user._id);

    if(!user.username){
      const generatedUsername = await generateUsername(user.email);
      user.username = generatedUsername;
      await user.save();

      req.flash('success', 'Successfully logged in with Google!');
      return res.redirect(`/auth/account-setup?redirectUrl=${encodeURIComponent(redirectUrl)}`);
    }

    req.flash('success', 'Successfully logged in with Google!');
    res.redirect(safeRedirect(redirectUrl));
  }
));

router.get("/account-setup", (req, res) => {
  if (!req.user) {
      req.flash('error', 'Please log in first');
      return res.redirect('/login');
  }

  if(!req.user.needsPasswordSetup){
    return res.redirect(safeRedirect(req.query.redirectUrl));
  }

  const redirectUrl = req.query.redirectUrl;
  res.render("users/accountSetup.ejs", { redirectUrl, user: req.user });
});

router.post("/account-setup", async (req, res)=>{
  try{
    const {username, email, password} = req.body;
    const {redirectUrl} = req.query;
  
    let user = await User.findById(req.user._id);
  
    if (!user) {
      throw new Error("User not found");
    }
  
    user.username = username;
    user.email = email;
    await user.setPassword(password);
    user.needsPasswordSetup = false;
    
    await user.save();
  
    res.redirect(safeRedirect(redirectUrl));
  } catch(err) {
    console.log("Error: ", err);
  }
});

module.exports = router;