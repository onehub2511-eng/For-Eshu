# QA checklist

Use Node.js 22, 24 or 26 LTS (26 recommended). On Windows, run `FIX-INSTALL-WINDOWS.cmd` to clean a previous partial install, install dependencies and run structural checks. Then provision a local account, run `npm start` and open `http://localhost:3000/slides/01-welcome.html`.

## Structure and navigation

- [ ] `npm run check` completes without syntax errors.
- [ ] Each of the 12 slide HTML files loads directly.
- [ ] Browser refresh keeps the current screen.
- [ ] Desktop sidebar navigation and mobile menu navigation work.
- [ ] Previous/next dock, keyboard arrows and horizontal touch swipe work.
- [ ] A vertical scroll does not trigger slide navigation.
- [ ] Browser back/forward works through normal page history.
- [ ] Layout has no horizontal overflow at 360, 390, 430, 768, 1024, 1366 and 1920 CSS pixels.
- [ ] The responsive stylesheet is the final local stylesheet on all pages, after any page-specific stylesheet.
- [ ] All 11 bundled photographs appear only for an authenticated session; the unauthenticated photo endpoint returns 401. The 4 sideways source images display upright.
- [ ] Gallery supports selecting and uploading multiple photos, shows progress, and displays optimized thumbnails.
- [ ] Lightbox next/previous buttons, keyboard arrows, touch swipes and close action work.

## Authentication and privacy

- [ ] Sign-in succeeds with the provisioned account.
- [ ] Direct access to a protected slide without a session redirects to sign-in.
- [ ] `/api/health` is available; private endpoints return 401 without a session.
- [ ] A mutation without a valid CSRF token returns 403.
- [ ] A non-allowlisted browser origin is rejected.
- [ ] Sign-out clears the session cookie and invalidates the session.

## Features

- [ ] Milestone counter is calculated from 27 November 2026 at 8:17 PM IST and updates every second.
- [ ] Letter editor saves the supplied original text privately, and the screen displays the exact text with full/typewriter/replay controls.
- [ ] Each Open When envelope starts empty, allows the account holder to write/edit their own text, and adds a visible history record when opened.
- [ ] Photo upload accepts a valid image under 10 MB and rejects invalid/oversized data.
- [ ] Gallery lightbox supports next/previous, Escape, keyboard arrows and mobile swipe.
- [ ] Memories can be created, edited and deleted; associated photos are removed on deletion.
- [ ] Notes can be created, searched, edited and deleted; the date filter works.
- [ ] Mood entries can be created, filtered, edited and deleted.
- [ ] Bucket-list entries can be created, edited, completed/uncompleted and deleted; completion time persists.
- [ ] Constellation positions remain the same after refresh for existing memories.
- [ ] Songs can be created, edited and deleted; links open in a new tab.
- [ ] Random questions change without calling any external service.
- [ ] Theme, text scaling and reduced-motion preferences persist locally; sound remains off unless explicitly enabled.
- [ ] Clear saved content deletes only the current account's saved entries and uploaded photos.

## Persistence and deploy

- [ ] Notes, moods, private letter, memories, photos, bucket-list items and songs survive an API server restart.
- [ ] SQLite is stored on `/var/data` in Render and the disk is mounted.
- [ ] Uploaded collection photos and memory photos remain available after a Render restart/redeploy.
- [ ] Clearing saved account data removes uploaded collection files as well as memory uploads.
- [ ] Manual backup includes both SQLite and uploaded photos.
- [ ] Restore procedure is tested before relying on the service.

A structural/syntax check is not a replacement for running this full integration checklist on the deployed service and target mobile browsers.
