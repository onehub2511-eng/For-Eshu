# FOR ESHU — FROM DAKSHU

**“A little corner of the internet, made with care.”**

A private, responsive, multi-screen digital keepsake with a custom D&E monogram, warm editorial typography and a carefully ordered photo gallery. The frontend uses separate HTML pages and plain HTML/CSS/ES modules. An Express API stores personal entries in SQLite. There are no AI services, public registrations, hidden read receipts, geolocation features, behavioural trackers or invented photo/memory entries.

Milestone timestamp: **27 November 2026, 8:17 PM IST** (`2026-11-27T20:17:00+05:30`). The timer is calculated from that absolute timestamp and presented in `Asia/Kolkata`.

## What is included

- Thirteen separate screen pages with desktop sidebar, mobile navigation, touch-swipe navigation, keyboard navigation and direct-link support.
- Real-time milestone chronometer.
- An `Earlier gifts` archive screen collecting the four original sites you supplied: `https://beyond-the-stars-five.vercel.app`, `https://dhwani-lovely.netlify.app`, `https://dhwani-a-little-world-bouquet.netlify.app` and `https://gift-theta-blush.vercel.app`. Each opens its original site in a separate tab; the archive does not mirror or alter those sites.
- Original-letter display that stores the text in the authenticated SQLite API. The letter starts empty until Dakshu pastes the original text into the Letter screen.
- Four editable “Open when” envelopes. Their message bodies start empty so Dakshu can write them personally; each opening is recorded transparently.
- An editorial gallery featuring the 11 real photographs supplied in the latest archive, plus a private multi-photo importer for adding more later. The images are orientation-corrected and optimized as WebP, displayed chronologically by their filenames/date metadata, and kept fully visible in matching frames without inventing captions or memories. The gallery and home hero load them through signed-in-only API routes.
- Private notes, mood check-ins, search, mood/date filters and edit/delete actions.
- Persistent bucket list, including only the three requested starter ideas for each newly created account.
- Memory constellation with deterministic star positions based on saved memory IDs.
- Song links and a locally authored random-question collection.
- User preferences, sign-out and a clear-saved-content action.
- Private invitation-only accounts, password hashing, secure session cookies, CSRF checks, exact-origin CORS, rate limits and authenticated APIs.
- SQLite WAL mode, persistent uploads and a backup script.

## Requirements

- Node.js 22, 24 or 26 LTS (recommended: Node.js 26). The native SQLite dependency is pinned to a release line that provides prebuilt binaries for these Node.js LTS versions.
- npm.
- A persistent local filesystem for the SQLite database and uploaded photographs.

## Run locally (Windows CMD or macOS/Linux terminal)

On Windows, the supplied `FIX-INSTALL-WINDOWS.cmd` helper removes only an incomplete `node_modules` folder and stale `package-lock.json`, installs the dependencies, and runs the project checks. Close any editor or running Node server that is using this folder before launching it.

Alternatively, run `npm install` directly. The project uses `better-sqlite3` 12.10.1 or newer within major version 12, which includes Node.js 26 prebuilt binaries; a local Visual C++ build toolchain should not be needed on supported Windows x64 systems.

```bash
npm install
```

Create the first private account. Replace `eshu` with the username you want:

```bash
npm run create-user -- eshu
```

The script asks for a password (12 characters minimum). There is no public signup page or registration endpoint.

Start the application:

```bash
npm start
```

Open `http://localhost:3000/slides/01-welcome.html`. The local app uses `./data/eshu_space.db` and `./data/uploads` by default. Source photographs are included in the ZIP under `data/supplied-photos/`.

Development auto-restart:

```bash
npm run dev
```

Create a database-and-photo backup:

```bash
npm run backup
```

Backups are written beneath the database directory in `backups/<timestamp>/`. Copy a backup to a separate, private location; a backup on the same disk is not a disaster-recovery plan.

## Personal content to add

**Original letter:** open the Letter screen and choose **Edit original text**. Paste the exact original Hinglish letter. The text is saved in the private SQLite database and displayed as entered; it is not placed in Netlify's public static files or rewritten.

**Open When notes:** open the Open When screen and choose **Write your own note** on each envelope. These begin empty and save the wording you enter exactly.

**Photographs:** the ZIP includes all 11 supplied photographs in `data/supplied-photos/` as optimized WebP files. They appear automatically in the signed-in Gallery and the Home feature frame after the project is deployed; there is no manual re-upload step. The photo files are included in this project because the GitHub repository is intended to remain private. Keep that repository set to **Private** before pushing, and only invite people who are allowed to view these photographs. The Express API serves bundled images through authenticated routes rather than exposing them as public static URLs. The Gallery importer remains available for adding more pictures later. Photos uploaded through **Moments** remain attached to their individual memory records.

## Deploy the frontend to Netlify

1. Push this project to the Git repository.
2. Create a Netlify site from that repository.
3. Use the repository root as the base directory, leave the build command blank, and publish `frontend`. `netlify.toml` already sets the publish directory.
4. Deploy the Express backend to Render first, then copy the Render service hostname.
5. In `netlify.toml`, replace `YOUR-RENDER-SERVICE.onrender.com` in the `/api/*` proxy rule with the real Render hostname. Commit and redeploy.
6. Set Render's `FRONTEND_ORIGIN` to the exact Netlify site origin, without a trailing slash, for example `https://your-site.netlify.app`.

The same-origin Netlify proxy is the recommended production path. It means the browser uses the Netlify origin for API calls and keeps the session cookie first-party. If you choose to call Render directly instead, set `window.FOR_ESHU_API_BASE` in `frontend/js/config.js` to the Render origin and set `FRONTEND_ORIGIN` on Render; cross-site cookie/privacy settings in browsers can make direct cross-origin cookie sessions less reliable.

## Deploy the backend to Render

The `render.yaml` blueprint defines a single Node web service and a 1 GB persistent disk mounted at `/var/data`.

Required service settings:

| Setting | Value |
|---|---|
| Root directory | Repository root |
| Build command | `npm install` |
| Start command | `npm start` |
| `NODE_ENV` | `production` |
| `DATABASE_PATH` | `/var/data/eshu_space.db` |
| `UPLOADS_DIR` | `/var/data/uploads` |
| `SESSION_SECRET` | At least 32 random characters; use Render's generated secret |
| `FRONTEND_ORIGIN` | Exact Netlify site origin |

Keep exactly one running API service instance for this SQLite deployment. Do not scale horizontally: the database is a local file with one persistent-disk writer. Do not put the SQLite database or uploads in `frontend` or commit them to Git.

After the first deployment, open the Render Shell and create the invitation account:

```bash
npm run create-user -- eshu
```

Use a private username/password combination and do not share the credentials in source control.

## Hosting cost notes (checked 28 November 2026)

- **Netlify Free:** currently listed at US$0/month with a 300-credit monthly limit. Static hosting can fit this project's simple frontend, subject to current plan limits and usage. See [Netlify pricing](https://www.netlify.com/pricing/) and [Netlify credit-plan documentation](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/).
- **Render:** its current pricing page lists the smallest always-on web-service compute tier at US$7/month. Render persistent SSD disks are currently listed at US$0.25 per GB per month, and persistent disks require a paid service. A 1 GB disk therefore adds about US$0.25/month; estimate **about US$7.25/month before tax** for that smallest compute tier plus the configured 1 GB disk. Actual billing, minimums, region, usage and prices can change. See [Render pricing](https://render.com/pricing) and [Persistent Disks documentation](https://render.com/docs/disks).
- Do **not** treat Render's free/ephemeral filesystem as durable storage. Without a persistent disk, local file changes can be lost after a restart or deploy. The SQLite file and user-uploaded photos need that disk.

Prices are in USD. This estimate excludes taxes, payment conversion, custom domains and optional services. Recheck provider pricing before enabling a paid deployment.

## Security and privacy notes

- Passwords are hashed with bcryptjs (12 rounds).
- Sessions use random opaque tokens; only HMAC digests are stored in SQLite. Cookies are HttpOnly and Secure in production.
- Authenticated mutations require a session-bound CSRF token.
- CORS allows only the exact configured frontend origin (plus local development origin outside production).
- Login and general API traffic are rate limited.
- API endpoints scope each note, mood, list item, memory, collection photograph, photo and song to the signed-in account.
- Uploaded photographs are size-limited and checked against JPG/PNG/WebP/GIF file signatures. Bundled and uploaded collection photographs are served through authenticated API routes, not public static URLs. The 11 optimized photographs are included in the private Git repository and served by authenticated API routes. Keep the GitHub repository set to **Private**; changing it to public would expose those source files to anyone browsing the repository.
- SQLite queries are parameterised; foreign keys are enabled.
- The clear-content action removes the signed-in account's saved records and photo files but keeps the account available for another sign-in.
- Keep `.env`, SQLite databases, uploads, backups and passwords private.

This is a personal keepsake application, not a high-assurance service for highly sensitive information. Keep the account invitation limited and maintain independent backups.

## Useful commands

```bash
npm run check     # check required files and JavaScript syntax
npm run backup    # SQLite and upload backup
npm run create-user -- <username>
npm start
```

## Repository contents

The shared D&E monogram lives at `frontend/assets/icons/eshu-monogram.svg`; the cross-screen design refinements live in `frontend/css/polish.css`. The gallery is ordered by its recorded dates (earliest first) and displays all source photographs uncropped.

See `docs/DEPLOYMENT.md`, `docs/SECURITY.md`, `docs/TESTING.md` and `docs/QA-REPORT.md` for deployment, operational security, manual tests and the latest verification report.


## Earlier gift websites

The `Earlier gifts` screen keeps the four original sites together and opens each original in a new tab. It does not embed or copy the other sites, so their existing hosting and content stay independent.
