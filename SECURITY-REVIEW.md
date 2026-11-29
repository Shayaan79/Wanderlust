# Security review of Wanderlust

I ran Semgrep on Wanderlust, my Node.js/Express/MongoDB vacation-rental project, in November 2026 and went through every finding by hand. This file is my record of what I ran, what came up, what I decided about each result, and what I changed.

## What I ran

I used the Semgrep OSS command line tool with three community rulesets:

```
semgrep --config p/owasp-top-ten --config p/javascript --config p/nodejs
```

That ran 77 rules over the 52 git-tracked files in the repo (another 204 files were skipped by `.semgrepignore`). Earlier I had also done a baseline OWASP ZAP scan of the running app, which found 117 endpoints and raised 12 alerts (4 medium, 4 low, 4 informational). ZAP looks at the app from the outside and Semgrep reads the code, so I treated them as two different views of the same project.

One thing to know about Semgrep's output: it marks every finding as "Blocking" by default. I didn't treat that as a severity rating. The severity column below is my own judgement.

## What came up

The first scan gave me 6 findings. One was an open redirect in `routes/auth.js`, and the other five were all session-cookie checks on the same line in `app.js`. After I fixed the open redirect and scanned again, I was down to 5 findings, all of them cookie checks.

| # | Rule | Where | My verdict | Severity |
|---|---|---|---|---|
| 1 | `express-open-redirect` | `routes/auth.js:61` | Real issue | Medium |
| 2 | `express-cookie-session-default-name` | `app.js` | Real issue | Low |
| 3 | `express-cookie-session-no-secure` | `app.js` | False positive | n/a |
| 4 | `express-cookie-session-no-expires` | `app.js` | False positive | n/a |
| 5 | `express-cookie-session-no-domain` | `app.js` | Fine as is | n/a |
| 6 | `express-cookie-session-no-path` | `app.js` | Fine as is | n/a |

## How I handled each one

### 1. Open redirect (real, fixed)

The login code did `res.redirect(req.query.redirectUrl)` with nothing checking the value. That means someone could send a victim a link that starts on my site and, after login, drops them on any site the attacker likes. That is a handy trick for phishing.

I fixed it by only allowing redirects to paths on my own site. The target has to start with a single `/`. Anything that starts with `//` or `/\`, and anything that isn't a string, falls back to a default page. When I scanned again, the finding was gone.

This was the most useful result of the whole exercise. A basic ZAP baseline scan didn't flag it, and Semgrep spotted it straight away from the code.

### 2. Default cookie name (real, low risk, fixed)

I hadn't set a name for the session cookie, so it was using the `express-session` default, `connect.sid`. That makes it easy for anyone to tell what the app is running on. It's a small thing, but it cost me one line to fix, so I set a custom name (`wl.sid`).

### 3 and 4. "secure" and "expires" not set (false positives)

Both are set, just not where the rule looks. I pass the cookie settings to `session()` as a variable called `sessionOptions`, and the rules don't seem to follow that variable.

- `secure: isProd` makes the cookie HTTPS-only in production. I deliberately don't force it on locally, because it would break login over plain HTTP. In production the app also sets `trust proxy` so the flag works behind a proxy.
- `maxAge` is 7 days, and the session store (`connect-mongo`) has its own 24-hour TTL.

The cookie also has `httpOnly: true` and `sameSite: "lax"`.

### 5 and 6. "domain" and "path" not set (left alone)

I left `domain` unset on purpose. Without it the cookie only goes to the exact host that set it, which is tighter than setting a domain (that would also send it to subdomains). The default `path` of `/` is what this app needs. I didn't change either one just to quiet the scanner.

## Other protections already in the app

- Helmet, with a Content-Security-Policy that lists exactly which script, image and connect sources are allowed, and `X-Powered-By` turned off
- CSRF tokens tied to the session on login, signup and logout, with a 403 when the token is missing or wrong
- Role-based access control, with Passport.js local login and Google OAuth

## Things I noticed but haven't fixed

These didn't come from Semgrep. I spotted them while reading `app.js` again.

- The error handler shows `err.message` to the user for anything except CSRF errors. In production that could leak internal details, so server errors should get a generic message.
- `saveUninitialized` is `true`, so every anonymous visitor gets a stored session. Switching it to `false` would keep the session store smaller.
- The Google OAuth callback URL is hard-coded to `http://localhost:8080`. It needs to come from an environment variable before the app is deployed.

## Limits of this review

- I only used Semgrep's free community rules. Dependency (supply-chain) scanning and cross-file analysis need a logged-in account, so I didn't run them.
- Static analysis finds patterns in code. It can't prove that something is actually exploitable, which is partly why I paired it with ZAP.
- This covers the code as it was when I scanned it. It isn't a full security audit.
