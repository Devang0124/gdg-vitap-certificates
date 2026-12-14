# GDG On Campus VIT-AP — Workshop Certificate Portal

Full-stack certificate download & verification platform for **Hands On Design Workshop** (`Google Developer Groups On Campus - VIT-AP`).

## Security Architecture
- **No exposed Firebase keys in the browser:** The React frontend communicates only with the Express backend (`/api/*`).
- **`HttpOnly` Cookie Sessions:** Google OAuth 2.0 runs server-side and sets an HMAC-SHA256 signed `HttpOnly`, `SameSite=Lax` cookie (`gdg_session`).
- **Server-side Firestore (`firebase-admin`):** Attendee records and admin emails never ship in the client JS bundle, and direct browser Firestore access is disabled in `firestore.rules`.

---

## Setup Instructions

### 1. Get Google OAuth Credentials
1. Open [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials) for your Firebase project (`gdg-certificates-ac964`).
2. Under **OAuth 2.0 Client IDs**, open **Web client (auto created by Google Service)** (or create a new Web application OAuth client).
3. Under **Authorized redirect URIs**, add:
   - Local testing: `http://localhost:3000/api/auth/google/callback`
   - Production server: `https://your-domain.com/api/auth/google/callback`
4. Copy the **Client ID** and **Client Secret**.

### 2. Get Firebase Service Account Key
1. Open Firebase Console → **Project Settings** → **Service accounts**.
2. Click **Generate new private key** and save the file as `serviceAccountKey.json` in the project root (it is listed in `.gitignore` and will NOT be committed to GitHub).

### 3. Configure `.env`
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Fill in `SESSION_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_EMAILS`, and `APP_BASE_URL`.

Generate a strong `SESSION_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 4. Build & Run
```bash
npm install
npm run build
npm start
```
Open `http://localhost:3000` (and `http://localhost:3000/admin` to upload your attendee CSV).

---

## Deploying to Your Personal Server
1. Push this repo to GitHub (verify `git status` does NOT show `.env` or `serviceAccountKey.json`).
2. On your personal server:
   - Clone the repo, create `.env` (with `APP_BASE_URL=https://your-domain.com`), and place `serviceAccountKey.json`.
   - Run `npm ci && npm run build`.
   - Start with PM2 (`pm2 start server/index.js --name gdg-certs`) or Docker (`docker build -t gdg-certs . && docker run -d -p 3000:3000 --env-file .env -v $(pwd)/serviceAccountKey.json:/app/serviceAccountKey.json gdg-certs`).
   - Put Nginx or Caddy in front with HTTPS so cookies automatically get the `Secure` flag.
3. *(Recommended)* Lock direct Firestore client access by running `firebase deploy --only firestore:rules`.
