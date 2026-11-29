# Per-PR staging

Every same-repo PR builds a `:pr-<number>` site image and asks the NAS to run it
at **https://&lt;branch-slug&gt;.gabrielciolac.com** (for example
`app-host.gabrielciolac.com`). Merging/closing the PR removes the container.
Fork PRs are skipped because they cannot read the deploy secret.

```
GitHub PR ──build/push :pr-<n>──► GHCR
     │  signed POST /__stage (pr, slug, image)
     ▼
NAS deploy-hook ──► /root/bin/site-stage
     │  docker run site-pr-<n> (label: caddy=http://<slug>.gabrielciolac.com)
     ▼
stage-router (Caddy + docker labels, :30023)
     ▲
NPM *.gabrielciolac.com ──► 192.168.68.58:30023
     ▲
Cloudflare * CNAME (proxied) ──► gabrielciolac.com
```

The staging container uses the production PocketBase (`pocketbase:30090` via
the Docker host gateway) and the production weather file mount. It carries
`X-Robots-Tag: noindex`.

## One-time setup

### 1. Cloudflare DNS

Add a **proxied** record:

| Type | Name | Content | Proxy |
| --- | --- | --- | --- |
| CNAME | `*` | `gabrielciolac.com` | Proxied (orange) |

The apex record is already proxied and updated by `cloudflare-ddns`; the
wildcard CNAME follows it. Cloudflare's edge certificate already covers
`*.gabrielciolac.com`.

### 2. A wildcard certificate in NPM

The Cloudflare edge certificate is **not** the origin certificate. NPM's
existing certificate (#16) only covers `gabrielciolac.com` and
`www.gabrielciolac.com`. Add a wildcard origin certificate:

- **Let's Encrypt via NPM (DNS challenge):**
  NPM → SSL Certificates → Add Certificate → Let's Encrypt.
  Domain Names: `*.gabrielciolac.com`.
  DNS Challenge: Cloudflare; paste a Cloudflare API token with
  `Zone:DNS:Edit` for `gabrielciolac.com`. The NPM image includes the
  `dns-cloudflare` plugin.
- **Or** upload a Cloudflare Origin Certificate for `*.gabrielciolac.com` as a
  Custom Certificate in NPM.

### 3. NPM proxy hosts

The existing `gabrielciolac.com, www.gabrielciolac.com` host (#9) currently
also lists `*.gabrielciolac.com` and points at **30080 (production)**. Split it:

1. Edit that host: remove `*.gabrielciolac.com`; keep the apex + www → `30080`
   with certificate #16.
2. Add a new Proxy Host:
   - Domain: `*.gabrielciolac.com`
   - Scheme: `http`
   - Forward Hostname: `192.168.68.58`
   - Forward Port: `30023`
   - Enable Websockets, Block Common Exploits
   - SSL: the wildcard certificate; Force SSL; HTTP/2

Exact `server_name` matches win, so the apex/www keep going to production.

### 4. NAS scripts

```sh
scp ops/deploy-hook.py ops/site-stage ops/stage-router-run root@192.168.68.58:/root/bin/
ssh root@192.168.68.58 '
  chmod 700 /root/bin/site-stage /root/bin/stage-router-run &&
  /root/bin/stage-router-run &&
  pkill -f /root/bin/deploy-hook.py || true'
```

`stage-router-run` creates the `gabe-staging` network and starts the Caddy
router on host port `30023` (image `lucaslorentz/caddy-docker-proxy:2.13.1`).
The `deploy-hook-run` loop restarts the hook with the new `/stage` and
`/stage-cleanup` routes.

The site image must also be deployed once so nginx has the `/__stage` routes;
merging the PR that adds this file does that.

### 5. Verify

```sh
ssh root@192.168.68.58 'docker ps | grep stage-router'
ssh root@192.168.68.58 'curl -s -o /dev/null -w "%{http_code}\n" -H "Host: test.gabrielciolac.com" http://127.0.0.1:30023/'
```

The second command returns 404 until a PR is staged (no Caddy route yet).
Open a PR; the `pr-staging` workflow writes the URL to the job summary. Visit
`https://<branch-slug>.gabrielciolac.com`. On close/merge the cleanup job calls
`/__stage-cleanup` and removes `site-pr-<n>`.

## Notes

- Container name: `site-pr-<number>`; hostname: `<branch-slug>.gabrielciolac.com`.
  Branch names are lowercased and non-alphanumerics become `-`.
- Images are tagged `ghcr.io/gabrielciolac/gabrielciolac.com:pr-<number>` and
  can be rebuilt/pushed repeatedly; `site-stage` recreates the container.
- The hook validates the HMAC, `pr`, slug and image prefix before running
  anything. Only same-repo PRs get the secret.
- Staging shares production PocketBase. Guestbook entries are real and go
  through the normal moderation; use the staging book with that in mind.
- Stale containers can be removed with `docker rm -f site-pr-<number>`; the
  Caddy route disappears automatically.
- `caddy.reverse_proxy` points at the container name instead of the
  `{{upstreams 80}}` template: the docker-proxy's upstream discovery fails on
  the NAS's IPv6 gateways (`ParseAddr("fdd0:…/64")`). The name resolves through
  Docker DNS because the router and the PR containers share `gabe-staging`.
