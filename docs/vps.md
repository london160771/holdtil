# Move the Holdtil API to a VPS

Only the API moves. The website stays on Vercel (holdtil.xyz) and the database stays on MongoDB Atlas.
You run every step; Claude never deploys. Never paste passwords, keys or the VPS login in chat.

**Why:** Render's free plan sleeps after 15 minutes without traffic and stops all free services once the workspace uses 750 hours in a month. Since mid-December the timers only reach it every 3 hours and mostly time out while it wakes up, so refills are not being checked every 5 minutes. A VPS is always on.

**Is it safe to have both?** Yes. The API never runs refills by itself; only the cron-job.org `tick` call does. Keep exactly one tick job, pointed at one server. Even if both were called, the database allows one refill per agent at a time (INV-4).

**You need:** a VPS with Ubuntu 22.04+ or Debian 12+, about 1 GB of free memory, a login only you control, and free ports 80 and 443.

## 1. Check the VPS

```bash
grep PRETTY_NAME /etc/os-release; free -h; df -h /
sudo ss -tlnp | grep -E ':(80|443|3001) '
```

If the last command prints nothing, the ports are free. If something already uses 80 or 443, follow "Already have a web server?" below. If something uses 3001, add `HOLDTIL_PORT=3101` in front of every `docker compose` command here and use 3101 in the health check.

## 2. Install Docker and get the code

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo git clone https://github.com/london160771/holdtil.git /opt/holdtil
cd /opt/holdtil/deploy/vps
sudo docker compose version   # needs 2.30 or newer
```

## 3. Add the settings

```bash
sudo cp .env.example .env.prod
sudo chmod 600 .env.prod
sudo nano .env.prod
```

Open Render → holdtil → Environment and copy each value across by hand. No quotes around values. Keep `EXECUTOR_MODE` **empty** for now, so nothing is sold. Save with Ctrl+O, Enter, Ctrl+X.

In Atlas → Network Access, the VPS must be allowed (it already is if the list has `0.0.0.0/0`).

## 4. Start it and check

```bash
sudo docker compose up -d --build api
curl localhost:3001/health
sudo docker compose exec api node scripts/tick.js
```

- `/health` must say `"status":"ok"` and `"db":"ok"`.
- The tick must say `executor mode: dry`, have no `"error"` or `"alert"`, and send nothing.

If it doesn't start: `sudo docker compose logs api --tail 50`. It names any missing setting, never its value.

## 5. Give it an address with HTTPS

1. Vercel → Domains → holdtil.xyz → DNS records: add type `A`, name `api`, value = the VPS IP.
2. If your VPS provider has a firewall page, allow ports 80 and 443.
3. Start the HTTPS part:

```bash
sudo docker compose --profile https up -d
```

Check: open `https://api.holdtil.xyz/health`. The padlock can take a minute or two.

## 6. Switch the refills over

Do this in order, so only one server ever runs live refills.

1. cron-job.org: turn the **tick** job **off**.
2. On the VPS set `EXECUTOR_MODE=live` in `.env.prod`, then `sudo docker compose --profile https up -d`. Check `sudo docker compose logs api --tail 5` says `executor mode: live`.
3. cron-job.org: change the tick job's URL to `https://api.holdtil.xyz/internal/tick`, every 5 minutes. Same POST method and `x-tick-secret` header. Turn it on.
4. Change the health job's URL to `https://api.holdtil.xyz/health`, every 10 minutes.
5. Check both show 200 in the cron-job.org history.

Keep cron-job.org rather than a timer on the VPS: it emails you when the VPS is down or a refill needs a look.

## 7. Switch the website over

Tell Claude step 6 works. Claude opens a one-line pull request that points `client/vercel.json` at `https://api.holdtil.xyz`. Merge it, then check sign-in and `/proof` on holdtil.xyz.

## 8. Tidy up

- Bankr (on your PC, in `bankr/`): `bankr x402 env set HOLDTIL_CHECKS_URL=https://api.holdtil.xyz/internal/checks`. Until then, paid checks are still recorded through Render.
- After about a week with no problems: Render → holdtil → Settings → **Suspend**. Don't suspend before the Bankr change.

## Going back to Render

1. Turn the cron-job.org tick job off, and on the VPS run `sudo docker compose --profile https stop`.
2. Point both cron-job.org URLs back to `https://holdtil.onrender.com/...` and turn the tick on.
3. Revert the `client/vercel.json` pull request if it was merged.

The database is the same, so nothing is lost.

## Updating later

```bash
cd /opt/holdtil && sudo git pull && cd deploy/vps && sudo docker compose --profile https up -d --build
```

The API is offline for about 75 seconds at each restart, so that a refill in progress can finish. Keep the VPS itself updated too: `sudo apt update && sudo apt upgrade`.

## Already have a web server?

Skip `--profile https` everywhere (use `sudo docker compose up -d --build api`) and send `api.holdtil.xyz` to `127.0.0.1:3001` from your own server, with HTTPS (for nginx, `certbot --nginx`). For nginx, inside the `server` block:

```nginx
location / {
    proxy_pass http://127.0.0.1:3001;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_read_timeout 120s;
}
```

The `X-Forwarded-For` line matters: without it every visitor shares one rate limit.
