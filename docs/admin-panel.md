# Admin panel (admin.suqly.com)

The admin panel is part of the frontend app but only answers on its own host.

| Host | `/admin…` | Everything else |
|---|---|---|
| `admin.suqly.com` | served | every path is mapped into the admin app (`/users` → `/admin/users`) |
| `suqly.com`, `www.suqly.com` | **404** | the public site |
| `localhost` (development) | served at `/admin` | the public site |

Routing lives in `frontend/src/proxy.ts` and `frontend/src/lib/admin/host.ts`. The host name can be overridden with `ADMIN_HOST` (frontend) and the extra CORS origin with `ADMIN_ORIGIN` (backend); both default to `admin.suqly.com`.

## Sign-in

- Page: `https://admin.suqly.com/login` (calls `POST /api/auth/login-admin`).
- Only accounts with role **admin** or **moderator** can sign in. Five attempts a minute per IP.
- The admin token is stored separately from the shopper token (session only unless "Keep me signed in" is ticked).
- Moderators: reports, listings, reviews, users (read), audit log, system. Admins: all of that plus changing roles.
- Every change made in the panel is written to `audit_logs` and shown on the Audit log page.

## Giving someone admin access

There are no built-in admin accounts. The old seeder and SQL migration that created `admin@suqly.com` / `moderator@suqly.com` with a published password have been retired.

1. The person registers a normal account on suqly.com.
2. On the server, in `/opt/suqly`, run the account tool inside the **backend** container (working directory `/app`; it changes one row and records it in the audit log):

   ```
   docker compose -f docker-compose.prod.yml exec -T backend node backend/dist/scripts/make-admin.js --list
   ```

   Other forms:

   ```
   node backend/dist/scripts/make-admin.js <their-email> admin        # or: moderator, buyer
   node backend/dist/scripts/make-admin.js --list                     # who has admin or moderator now
   node backend/dist/scripts/make-admin.js --set-password <email>     # new random password, printed once (for accounts made by phone code)
   node backend/dist/scripts/make-admin.js --lock admin@suqly.com     # buyer + random password, if that seeded account exists
   ```

After that, admins can change roles from the panel (Users → open a user → Role).

## One-time server setup for admin.suqly.com (do this through Claude Code on the VPS)

The VPS is shared with other sites, so follow the usual safety rules: read the live config first, change only the new file, test the config before reloading, and never restart other services.

1. **DNS:** add an `A` record `admin.suqly.com` → the same IP as `suqly.com`.
2. **nginx:** copy the live `suqly.com` server block into a new site file for `server_name admin.suqly.com;` with the same `location /` (frontend, currently `127.0.0.1:3022`) and `location /api/` (backend, currently `127.0.0.1:3023`) blocks. Keep `proxy_set_header Host $host;` so the app sees the admin host. Do not copy `www` redirects. The `nginx-suqly.conf` file in this repo is out of date (old ports); use the live config as the source.
3. **TLS:** issue a certificate for `admin.suqly.com` (certbot `--nginx -d admin.suqly.com`), then `nginx -t` and a reload (not a restart).
4. **Check:** `https://admin.suqly.com/login` shows the sign-in page, and `https://suqly.com/admin` returns 404.
5. **Admin account:** run `make-admin.js` as above, and `--list` to confirm there is no unexpected admin or moderator account.

Optional hardening once it works: restrict `admin.suqly.com` to office/VPN IPs in nginx (`allow …; deny all;`).
