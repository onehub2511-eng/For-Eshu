# Deployment guide

## Recommended topology

- Netlify serves the static `frontend/` directory.
- Render runs one Express API service.
- Render mounts a persistent disk at `/var/data`.
- SQLite is stored at `/var/data/eshu_space.db`.
- Uploaded photographs are stored at `/var/data/uploads`, including the gallery collection.
- Netlify proxies `/api/*` to the Render host so browser requests remain same-origin.

## Netlify

Set repository root as the base directory, no build command, and `frontend` as publish directory. `netlify.toml` already sets `publish = "frontend"`.

After Render has created the service, edit the API proxy in `netlify.toml`:

```toml
[[redirects]]
  from = "/api/*"
  to = "https://YOUR-REAL-SERVICE.onrender.com/api/:splat"
  status = 200
  force = true
```

Commit and redeploy. Direct HTML page files are published as independent screens, so no SPA catch-all is needed.

## Render

Use the included Blueprint configuration or create a web service manually. Set the root directory to the repository root, use `npm install` and `npm start`, and mount the persistent disk at `/var/data`.

Set these environment variables in Render's dashboard:

```text
NODE_ENV=production
DATABASE_PATH=/var/data/eshu_space.db
UPLOADS_DIR=/var/data/uploads
SESSION_SECRET=<random value of at least 32 characters>
FRONTEND_ORIGIN=https://your-site.netlify.app
```

Do not commit the session secret to Git. The backend will refuse to start in production if `SESSION_SECRET` is too short or missing.

After deployment, use the Render Shell to provision a login account:

```bash
npm run create-user -- eshu
```

No public registration API is present.

The 11 supplied, optimized WebP photographs are included in `data/supplied-photos/` in the private repository. They are available automatically after deployment and are returned only through the authenticated `/api/collection-photos/:photoId` route. Keep the GitHub repository set to **Private** and restrict collaborator access. The Gallery uploader is still available for any additional photographs; those uploads are written to the Render persistent disk.

## Restore a backup

1. Stop the Render service before restoring, so the SQLite file is not being written.
2. Copy the selected `eshu_space.db` backup to `/var/data/eshu_space.db`.
3. Restore the matching `uploads/` directory to `/var/data/uploads/`.
4. Start the service and verify `/api/health` and private sign-in.
5. Keep the pre-restore files until the restored data is verified.

Use a single API service instance. A local SQLite file is not suitable for multiple independently running API instances.
