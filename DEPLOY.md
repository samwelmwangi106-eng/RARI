# Deploy, host and operate the Rari Events site

## 1. Recommended setup (cheapest, fastest, nothing to maintain)

| Piece | Choice | Cost |
|---|---|---|
| Hosting | GitHub Pages, Netlify or Cloudflare Pages (static hosting) | Free |
| Domain | `rarievents.co.ke` (or `.com`) from a Kenyan registrar | about KSh 1,200 to 1,500/yr for .co.ke, about KSh 1,500 to 2,000/yr for .com |
| Inquiry emails | Formspree or Web3Forms free tier | Free (about 50 to 250 submissions/month depending on provider) |
| Business email | Zoho Mail free tier, or Google Workspace | Free / about KSh 800 per user per month |
| Analytics | Cloudflare Web Analytics or Google Analytics | Free |

Check current prices with each provider before quoting the client.

## 2. Do we need a database?

**Update:** the booking system (private inquiries database, date checking and owner dashboard) is built in and uses Supabase's free tier. Setup: **docs/BACKEND_SETUP.md**. The notes below describe the simple launch without it.

**Not at launch.** The site is static. Inquiries go to:
- the client's email (via the form service), and
- WhatsApp (the form builds a ready message the visitor sends).

That already covers the paper "Client Consultation Form" workflow, with zero servers to maintain.

**Add a database later only if** the client wants a dashboard of leads, quotation tracking, follow-up reminders (the "Rari Events internal follow-up" box on the paper form), or an admin login. Recommended then: **Supabase** (free tier, Postgres, built-in auth).
Suggested table `inquiries`: id, created_at, name, phone, email, event_type, event_date, guests, budget_range, services (text[]), message, status (new / quotation / proposal / won / lost), follow_up_date, proposal_due.
That is a separate phase and is priced as an optional add-on in the budget.

## 3. Push the code to your GitHub repo

```bash
cd rari-events
git init
git add .
git commit -m "Initial Rari Events website"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```

## 4. Host it

### Option A: GitHub Pages (simplest)
1. Repo > **Settings > Pages**.
2. Source: **Deploy from a branch**, branch `main`, folder `/ (root)`. Save.
3. After about a minute the site is live at `https://<your-username>.github.io/<repo-name>/`.
All links in the site are relative, so it works on that sub-path.

### Option B: Netlify (nicer, free HTTPS, form handling built in)
1. netlify.com > **Add new site > Import from Git** > pick the repo.
2. Build command: leave empty. Publish directory: `.`
3. Deploy. Every `git push` redeploys automatically.

### Option C: Cloudflare Pages
Same as Netlify: connect the repo, no build command, output directory `/`.

## 5. Connect the client's domain
1. Buy the domain (e.g. at a registrar that sells .co.ke).
2. In your host (Pages/Netlify/Cloudflare), add the custom domain and follow the DNS records it shows (usually one `A`/`CNAME` record).
3. Turn on **Enforce HTTPS** (free certificate, automatic).
4. For GitHub Pages, a `CNAME` file containing the domain is created for you when you set the domain in Settings > Pages.

## 6. Receive inquiries by email (2 minutes)
1. Create a free account at formspree.io (or web3forms.com).
2. Create a form, set the client's email as the recipient, copy the endpoint URL.
3. Paste it into `formEndpoint` in `js/config.js`, commit and push.
4. Submit a test inquiry from the live site and confirm it arrives.

## 7. Launch checklist
- [ ] Real WhatsApp number, phone and email set in `js/config.js` and the JSON-LD in `index.html`
- [ ] Gallery photos replaced with the client's own work (or written permission for any third-party images)
- [ ] Formspree endpoint set and tested
- [ ] Tested on a phone (iOS and Android) and desktop
- [ ] Custom domain and HTTPS working
- [ ] Add Instagram/Facebook/TikTok links to the footer if the client has them
- [ ] Submit the site to Google Search Console and create a Google Business Profile (important for local searches like "event planner Nairobi")

## 8. Ongoing
- Edit text in `index.html`, then `git add . && git commit -m "Update" && git push`; the site redeploys itself.
- Keep photos compressed (under about 250 KB each).
