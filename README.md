# GDG On Campus VIT-AP — Workshop Certificate Portal

Full-stack certificate download & verification platform for **Hands On Design Workshop** (`Google Developer Groups On Campus - VIT-AP`).

## Security Architecture
- **No exposed Firebase keys in the browser:** The React frontend communicates only with the Express backend (`/api/*`).
- **`HttpOnly` Cookie Sessions:** Google OAuth 2.0 runs server-side and sets an HMAC-SHA256 signed `HttpOnly`, `SameSite=Lax` cookie (`gdg_session`, with `Secure` enabled automatically over HTTPS).
- **Server-side Firestore (`firebase-admin`):** Attendee records and admin emails never ship in the client JS bundle, and direct browser Firestore access is disabled in `firestore.rules`.

---

## Deploying from GitHub onto a Personal Server

### Step 1: Clone the repository
```bash
git clone https://github.com/Devang0124/gdg-vitap-certificates.git
cd gdg-vitap-certificates
```

### Step 2: Add credentials (provided privately by the project owner — never commit to GitHub)
1. **Service account file:** Save the Firebase private key JSON as `serviceAccountKey.json` in the project root.
   - *(Owner gets this from Firebase Console → Project Settings → Service accounts → Generate new private key.)*
2. **Environment file:**
   ```bash
   cp .env.example .env
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   Edit `.env` and set:
   - `APP_BASE_URL=https://YOUR-DOMAIN.com` (no trailing slash)
   - `SESSION_SECRET=<64-char hex generated above>`
   - `GOOGLE_CLIENT_ID=<from Google Cloud Credentials Web Client>`
   - `GOOGLE_CLIENT_SECRET=<from Google Cloud Credentials Web Client>`
   - `ADMIN_EMAILS=devang.gupta02@gmail.com`

3. **Google OAuth Redirect URI:**
   In Google Cloud Console → **Credentials** → **OAuth 2.0 Client IDs**, make sure **Authorized redirect URIs** includes:
   ```
   https://YOUR-DOMAIN.com/api/auth/google/callback
   ```

### Step 3: Build & Start

#### Option A: Node.js + PM2 (Recommended for VPS)
```bash
npm ci
npm run build
npm install -g pm2
pm2 start server/index.js --name gdg-certs
pm2 save
```
Then point **Caddy** or **Nginx + Certbot** to `http://127.0.0.1:3000`.
Example Caddyfile (`/etc/caddy/Caddyfile`):
```caddy
YOUR-DOMAIN.com {
    reverse_proxy 127.0.0.1:3000
}
```

#### Option B: Docker
```bash
docker build -t gdg-certs .
docker run -d --name gdg-certs -p 3000:3000 --env-file .env -v $(pwd)/serviceAccountKey.json:/app/serviceAccountKey.json --restart unless-stopped gdg-certs
```

---

## Organizer Usage
1. Open `https://YOUR-DOMAIN.com/admin` and sign in with `devang.gupta02@gmail.com`.
2. Upload your workshop `.csv` file (`Name` and `Email` columns — see `sample-attendees.csv`).
3. Share `https://YOUR-DOMAIN.com` with workshop attendees.
