require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const app = express();
app.disable("x-powered-by");
app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                ...helmet.contentSecurityPolicy.getDefaultDirectives(),
                "img-src": ["'self'", "data:", "https://res.cloudinary.com"],
                "script-src": [
                    "'self'",
                    "https://cdn.jsdelivr.net"
                ],
                "connect-src": [
                    "'self'",
                    "https://cdn.jsdelivr.net"
                ],
            },
        },
    })
);
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const cookieParser = require("cookie-parser");
const MongoStore = require('connect-mongo');
const MONGO_URL = process.env.MONGO_URL;
const ExpressError = require("./utils/ExpressError.js");
const session = require("express-session");
const flash = require("connect-flash");
const passport = require("passport");
const GoogleStrategy = require( 'passport-google-oauth2' ).Strategy;
const LocalStrategy = require("passport-local");
const {User} = require("./models/user.js");
const { x } = require("joi");
const {initScheduledJobs} = require("./utils/scheduler.js");
const { generateToken } = require("./utils/csrf");

const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");
const bookingRouter = require("./routes/booking.js");
const profileRouter = require("./routes/profile.js");
const authRouter = require("./routes/auth.js");

main()
    .then(()=>{
        console.log("Connected to DB.");
        initScheduledJobs();
    })
    .catch((err)=>{
        console.log(err);
    });
async function main(){
    await mongoose.connect(MONGO_URL);
}

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.json());
app.use(express.urlencoded({extended: true}));
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "/public")));
app.use(cookieParser(process.env.SESSION_SECRET));
app.engine("ejs", ejsMate);

const isProd = process.env.NODE_ENV === "production";
if (isProd) app.set("trust proxy", 1);

const sessionOptions = {
    name: "wl.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: true,
    store: MongoStore.create({
      mongoUrl: MONGO_URL,
      ttl: 24 * 60 * 60,
    }),
    cookie: {
        maxAge: 7 * 24 * 60 * 60 * 1000,
        httpOnly: true,
        secure: isProd,
        sameSite: "lax",
    },
};

app.use(session(sessionOptions));
app.use((req, res, next) => {
    res.locals.csrfToken = generateToken(req);
    next();
});
app.use(flash());

app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: "http://localhost:8080/auth/google/callback",
    passReqToCallback   : true
  },
  async function(request, accessToken, refreshToken, profile, done) {
    // User.findOrCreate({ googleId: profile.id }, function (err, user) {
    //   return done(err, user);
    // });
    try{
        let user = await User.findOne({"googleId":profile.id});
        if(user){
            return done(null, user);
        } else {
            const newUser = new User({
                googleId: profile.id,
                email: profile.emails && profile.emails.length > 0 ? profile.emails[0].value : null,
                needsPasswordSetup: true,
            });
            await newUser.save();
            return done(null, newUser);
        }
    } catch(err) {
        return done(err);
    }
  }
));

passport.serializeUser(function(user, done){
    done(null, user.id);
});
passport.deserializeUser(async function(id, done){
    try{
        const user = await User.findById(id);
        done(null, user);
    } catch(err){
        done(err, null);
    }
});

app.use((req, res, next) => {
    if (!req.session.returnTo && 
        req.originalUrl !== "/login" && 
        req.originalUrl !== "/signup" && 
        !req.originalUrl.startsWith("/auth") &&
        req.method === "GET" &&
        !req.originalUrl.includes('undefined')
    ) {
        req.session.returnTo = req.originalUrl;
    }
    res.locals.request = req;
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");
    res.locals.currUser = req.user;
    res.locals.returnTo = req.session.returnTo;
    next();
});

// app.get("/auth/google", (req, res, next)=>{
//     console.log("Starting Google auth, returnTo:", req.session.returnTo);
//     passport.authenticate('google', { scope: ['profile', 'email'], prompt: 'select_account' })(req, res, next);
// });
// app.get("/auth/google/callback", 
//   passport.authenticate('google', { 
//     failureRedirect: '/login',
//     failureFlash: true 
//   }),
//   (req, res) => {
//     console.log("Google callback, returnTo:", req.session.returnTo);
//     req.flash('success', 'Successfully logged in with Google!');
//     const redirectUrl = req.session.returnTo;
//     delete req.session.returnTo;
//     res.redirect(redirectUrl);
//   }
// );
app.use("/auth", authRouter);
app.use("/profile", profileRouter);
app.use("/listings", listingRouter);
app.use("/listings/:id/reviews", reviewRouter);
app.use("/listings/:id/bookings", bookingRouter);
app.use("/", userRouter);

app.all("*", (req, res, next)=>{
    next(new ExpressError(404, "Page not found!"));
});

app.use((err, req, res, next)=>{
    const status = err.statusCode || err.status || 500;
    const message = status === 403 ? "Invalid or missing CSRF token." : err.message || "Something went wrong.";

    res.status(status).render("error.ejs", { message });
});

app.listen(8080, ()=>{
    console.log("Server listening to port 8080.");
});