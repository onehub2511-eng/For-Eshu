# Quality assurance report

Last checked: 28 November 2026

## Checks completed for the current archive update

- Ran `npm run check` three consecutive times after the final copy, logo, letter-control and gallery-alignment refinements. All three runs passed.
- Checked JavaScript syntax for 18 backend/server/script files and 23 browser modules.
- Checked all 15 HTML documents (13 screens, login and index) for viewport metadata, duplicate IDs, broken local references, missing module imports, image alt attributes and responsive stylesheet order.
- Checked balanced CSS blocks across 14 stylesheets.
- Verified the 11 bundled WebP assets by RIFF/WebP signatures and confirmed they are included in the authenticated photo-route manifest.
- Confirmed the Earlier gifts screen appears in shared desktop/mobile navigation, is linked from the home screen, and contains the four exact URLs supplied by the user.
- Confirmed all four external links use `target="_blank"` with `rel="noopener noreferrer"`.
- Re-ran calendar validation checks: valid dates are accepted and impossible dates are rejected.
- Confirmed bundled photograph assets are not excluded by `.gitignore` and can be committed to the intended private repository.

## Visual and external-site verification limits

- The current thirteen screens plus the sign-in page were rendered as offline Chromium snapshots at 360, 390, 430, 768, 1024, 1366 and 1920 CSS-pixel widths. All 98 viewport checks passed with zero horizontal overflow. The snapshots use the project styles and locally bundled photos; they do not exercise the live API or user sessions.
- The four hosted pages could not be fetched from this environment (host lookup/fetch failures). The archive therefore uses custom CSS artwork rather than copied screenshots and preserves the exact URLs supplied by the user. Their current availability and actual page content are not verified here.
- The npm dependency installation has not been completed in this environment. Consequently, Express, SQLite, sessions and authenticated upload behavior still require end-to-end testing after `npm install` and account provisioning.

## Before publishing

- Confirm the GitHub repository visibility is still **Private** before committing the 11 supplied photographs.
- Replace the Render hostname placeholder in `netlify.toml` after creating the Render service.
- Set the exact Netlify origin and a generated `SESSION_SECRET` in Render.
- Provision the first account using `npm run create-user -- <username>`; do not commit the password or `.env` file.

## Windows dependency-install correction (28 November 2026)

The project uses `better-sqlite3` `^12.10.1`, whose 12.10.0 release line added Node.js 26 prebuilt binaries, and Multer `^2.5.0`. The supported Node.js engine range is 22, 24 or 26 LTS. The user's previous Windows run with Node.js 26.7.0 failed on the older `better-sqlite3` line because npm fell back to `node-gyp` and the installed Visual Studio instances lacked the VC++ toolset. A corrected Windows ZIP was supplied; fresh dependency installation and a live Express/SQLite integration run still need to be confirmed on the user's Windows machine. Run `FIX-INSTALL-WINDOWS.cmd` from the project root, then create the account and start the server.


## Visual refinement — 28 November 2026

- Added a custom D&E SVG monogram and applied it consistently to the welcome screen, desktop/mobile navigation, sign-in page and letter seal.
- Refined the main copy across all thirteen screens into a consistent, warm editorial voice while preserving all functional labels and private-content safeguards.
- Standardised layout rhythm, typography, card edges and responsive spacing in `frontend/css/polish.css`.
- Set the eleven bundled photographs to chronological display by their recorded photo date, earliest first.
- All gallery image tiles now share a balanced 4:5 display frame and use `object-fit: contain`; original photographs are not cropped.
- Earlier gift website links and their safe new-tab behavior remain unchanged.
- Static checks must be run locally with `npm run check`; full account/database/upload integration still requires an installed runtime and credentials.


## Full visual alignment review — 28 November 2026

- The D&E monogram is used as the single visual identity on the entrance, home navigation, sign-in, letter and envelope seal. Wordmark spacing and mark sizes are shared across desktop and mobile headers.
- The gallery uses a three-column desktop rhythm with the final two photographs centered as a pair; tablet and phone layouts use two columns, with the final photograph centered alone. The fixed slide dock is hidden on mobile so it cannot obscure photographs or form controls; the menu remains available from the mobile header.
- Re-ran offline Chromium layout checks on all 13 screens plus sign-in at seven viewport widths (360, 390, 430, 768, 1024, 1366 and 1920 px): 98/98 passed, zero horizontal overflow.
- Visually inspected the welcome, home, gallery and earlier-gifts screens on phone and laptop snapshots. All eleven photographs remain date-ordered and uncropped.
- Three consecutive `node scripts/check-project.js` runs passed after the final responsive and gallery adjustments.
- This is a static visual review. Live authentication, SQLite persistence, session handling and upload behavior still require the local integration checklist after dependencies are installed.
