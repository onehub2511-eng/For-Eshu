# Security and privacy

## Access model

There is no public signup endpoint. A server administrator creates invitation accounts with `npm run create-user -- <username>`. The browser cannot provision new users.

Passwords use bcryptjs with 12 rounds. Session tokens are generated from cryptographically secure random bytes; the database stores an HMAC digest rather than the cookie token. Sessions expire after 14 days. The browser cookie is HttpOnly, SameSite=None and Secure in production, and SameSite=Lax in local development.

## Browser/API boundary

- Configure exactly one production `FRONTEND_ORIGIN`.
- Do not use wildcard CORS with credentials.
- Authenticated mutations require the CSRF value associated with the current session.
- Use the Netlify same-origin proxy in production where possible.
- Never put `SESSION_SECRET`, database credentials or private content in frontend JavaScript.

## User content

Each API query is scoped to the authenticated user. Memory photographs are served through authenticated API routes, not static URLs. Uploads are limited to 10 MB per file and accepted only when their file signatures match JPG, PNG, WebP or GIF. The gallery importer stores images on the persistent upload disk and never trusts the original filename as a disk path. The original filename is not used on disk.

There are no location permissions, hidden read receipts, behavioural analytics or background activity trackers. Opening an envelope creates a visible log entry shown in the Open When screen.

## Operations

Use a paid Render service with a persistent disk for production SQLite and photo storage. Run `npm run backup` regularly and copy backups off the service disk. Limit access to the Render Shell and Netlify/Render dashboards. Rotate the `SESSION_SECRET` if session integrity may have been compromised; changing it invalidates existing sessions.

This implementation is intended for a small private keepsake, not regulated or highly sensitive records. Do not store passwords for other services, financial account information, identity documents or other high-risk material here.
