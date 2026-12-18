# Threats: bridge-lords
<!-- sec-baseline: generated stub. Fill in the TODO-free answers below, then delete this line to keep your edits. -->

What this is: a web app (html, js, py). Routes found in the code: 0 (0 change data).

STRIDE = six ways an attacker hurts an app. For each: what could go wrong here, and what stops it.

## 1. Spoofing: someone pretends to be another user
- Login routes: none found.
- Stops it: passwords hashed with argon2id/bcrypt, login rate limit, session cookie HttpOnly + Secure + SameSite, webhooks check a signature.

## 2. Tampering: someone changes data they shouldn't
- Routes that change data: none found.
- Stops it: every write route checks who is logged in and that the record belongs to them; input schemas (zod/pydantic) reject unknown fields; SQL uses placeholders.

## 3. Repudiation: someone says "I didn't do that"
- Money and role changes: none found.
- Stops it: an append-only audit log (who, what, when, IP) for logins and money/role/data changes, kept at least 90 days.

## 4. Information disclosure: data leaks out
- Watch: error pages with stack traces, `.env` or `.git` reachable on the web, API responses that return more fields than the screen needs, secrets in the repo (gitleaks scans every commit).
- Stops it: security headers (CSP, HSTS, frame-ancestors, Referrer-Policy, Permissions-Policy), NODE_ENV=production, only the needed columns in responses.

## 5. Denial of service: someone floods it until it stops
- Expensive routes (AI, uploads): none found.
- Stops it: rate limits (nginx limit_req or app middleware), body size limits, timeouts on every outside call.

## 6. Elevation of privilege: a normal user gets admin powers
- Admin / role routes: none found.
- Stops it: role checked on the server for every admin route (never only hidden in the UI); role changes written to the audit log.

## Biggest risk right now
Write one line here after the first review (e.g. "no rate limit on /api/login").
