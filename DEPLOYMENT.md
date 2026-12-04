# Deployment and Environment

## Backend environment variables
Create a `.env` file inside `backend/` with the following values:

- `PORT=5000`
- `DATABASE_URL=postgresql://user:password@host:port/saludclick`
- `JWT_SECRET=your_jwt_secret`
- `JWT_EXPIRE=7d`
- `FRONTEND_URL=http://localhost:3000`
- `CORS_ALLOWED_ORIGINS=https://your-frontend.vercel.app` (optional; comma-separated exact origins for additional frontends/previews)
- `PUBLIC_APP_URL=https://your-production-domain.example`
- `UPLOAD_DIR=/var/data/uploads` when using a Render Persistent Disk mounted at `/var/data`.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` when using Cloudinary on Render's free plan.
- `SMTP_HOST=smtp.example.com`
- `SMTP_PORT=587`
- `SMTP_USER=your-email-user`
- `SMTP_PASS=your-email-password`
- `SMTP_FROM="SaludClick <no-reply@saludclick.com>"`
- `VAPID_SUBJECT=mailto:admin@saludclick.com` (Web Push contact URI; keep separate from `SMTP_FROM`)
- `TELEGRAM_BOT_TOKEN=` optional; rotate any token that was ever committed or exposed in frontend code before setting it here.
- `TELEGRAM_DOCTOR_REQUESTS_CHAT_ID=` optional; destination chat for doctor request notifications.

## Required before publishing

- Rotate the old Telegram bot token in BotFather. The previously exposed token must not be reused.
- Set `NODE_ENV=production`.
- Use strong non-placeholder values for `JWT_SECRET`, `DATABASE_URL`, `FRONTEND_URL`, and `PUBLIC_APP_URL`.
- Confirm `FRONTEND_URL` exactly matches the deployed frontend origin; production CORS no longer allows local network origins.
- If accessing a Vercel preview URL, add its exact origin (scheme and hostname, no path) to `CORS_ALLOWED_ORIGINS`; separate multiple origins with commas. Keep `FRONTEND_URL` set to the canonical frontend URL for OAuth and email links.
- Keep `backend/dist`, `frontend/.next`, uploads, and local `.env` files out of Git.

## Frontend environment variables
Create a `.env.local` file inside `frontend/` with the following values:

- `NEXT_PUBLIC_API_URL=http://localhost:5000/api`
- `NEXT_PUBLIC_APP_URL=http://localhost:3000`
- `NEXTAUTH_URL=http://localhost:3000`

In Vercel, use the public production values:

- `NEXT_PUBLIC_API_URL=/api`
- `API_PROXY_TARGET=https://YOUR-RENDER-SERVICE` (backend origin, without `/api`)
- `NEXT_PUBLIC_APP_URL=https://YOUR-PUBLIC-DOMAIN`
- `SEO_API_URL=https://YOUR-RENDER-SERVICE/api` (optional, for server-rendered doctor listings)
- `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=YOUR-GOOGLE-VERIFICATION-CODE` (optional)

The frontend calls the API through the Vercel rewrite so session and CSRF cookies
remain on the frontend origin. For Google sign-in, the OAuth start and callback
must use that same origin. Configure the Render backend with:

```env
FRONTEND_URL=https://saludclick.vercel.app
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REDIRECT_URI=https://saludclick.vercel.app/api/auth/google/callback
```

Register this exact URI in Google Cloud Console as an authorized redirect URI:
`https://saludclick.vercel.app/api/auth/google/callback`.
The frontend origin is `https://saludclick.vercel.app` and should be added as an
authorized JavaScript origin if Google requests one.

`NEXT_PUBLIC_APP_URL` is the single source for canonical links, Open Graph,
structured data, `robots.txt`, and the sitemap. After deploying, register the
public domain in Google Search Console and submit:
`https://YOUR-PUBLIC-DOMAIN/sitemap.xml`.

Render deployments use an ephemeral filesystem by default. Add a Persistent Disk
to the backend service, mount it at `/var/data`, and set `UPLOAD_DIR=/var/data/uploads`.
This preserves avatars, prescription logos, and seals across deploys.

As an alternative on Render's free plan, create a Cloudinary account and set the
three `CLOUDINARY_*` variables above. Doctor avatars are then stored externally
and continue working after every deploy.

When adding or changing `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, create a new
Vercel deployment because the verification metadata is generated during the
frontend build. Google also supports an HTML verification file placed in
`frontend/public/`, which becomes available at the root of the public domain.
The Bing Webmaster Tools verification value is emitted globally as the
`msvalidate.01` metadata entry.

## Run locally

### Backend
```bash
cd backend
npm install
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Database
```bash
psql -U postgres -f database/init.sql
```

## Build for production

### Backend build
```bash
cd backend
npm run build
npm start
```

### Frontend build
```bash
cd frontend
npm install
npm run build
npm run start
```

## Docker deployment

If you use `docker-compose.yml`, the services should start and wire the backend, frontend, and database automatically. Confirm the API URL and `FRONTEND_URL` values in your environment files or `docker-compose` configuration.
