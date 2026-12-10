# Rari Events Website

> **We plan, you celebrate.** A fast, mobile-first marketing site for Rari Events, an event planning and coordination business in Kenya.

![Rari Events home page](docs/home-desktop.jpg)

## About

Rari Events plans weddings, Ruracio and introduction ceremonies, birthdays, graduations, baby showers and corporate events. This site presents the brand and its work, and turns visitors into consultations with an online version of the printed **Client Consultation Form**.

## Features

- **Brand-matched design** in maroon and gold, with arch-shaped photo framing and a scrolling event-type strip
- **Services** section: full planning, partial planning, event-day coordination, decor and venue sourcing
- **Filterable photo gallery** (Weddings, Ruracio, Decor, Parties, Corporate) with a full-screen viewer, keyboard arrows and Escape to close
- **3-step consultation form** covering every field on the paper form: contact, event details, vision, budget, services and suppliers
- **WhatsApp hand-off**: the form builds a ready-to-send message; optional email delivery of each inquiry through a form service
- **Booking system (optional, free)**: inquiries are saved to a private database; customers get an instant "is this date free?" check with friendly alternatives; the owner signs in to a private dashboard to approve deals, which reserves a place on the date automatically (the owner sets how many events can run per day) (see [docs/BACKEND_SETUP.md](docs/BACKEND_SETUP.md))
- **Floating WhatsApp button**, mobile menu, scroll reveal animations (disabled for visitors who prefer reduced motion)
- **SEO basics**: page title and description, Open Graph tags, structured data for an event planner, `robots.txt`
- **Accessible**: skip link, keyboard-friendly controls, visible focus states, labelled form fields
- **No build step, no framework, no database**: plain HTML, CSS and JavaScript that any static host can serve

| Gallery | Mobile |
|---|---|
| ![Gallery](docs/gallery-desktop.jpg) | ![Mobile home](docs/home-mobile.jpg) |

*(Screenshots were captured without the web fonts loaded, so the live site's headings use the Fraunces and Pinyon Script typefaces.)*

## Project structure

```
index.html        Page content
css/styles.css    All styling (colours and fonts are variables at the top)
js/config.js      Settings: phone, email, social links, form endpoint, booking backend
js/main.js        Public site behaviour (form, gallery, date check)
js/db.js          Talks to the booking backend
admin.html        Owner dashboard (private, sign-in required)
js/admin.js       Dashboard logic
css/admin.css     Dashboard styles
supabase/schema.sql   Database tables, security rules and functions
supabase/upgrade_events_per_day.sql   One-time upgrade for older installs
images/           Gallery photos and favicon
docs/             README screenshots
DEPLOY.md         Hosting, domain, email and database guide
robots.txt        Search engine rules
```

## Quick start

```bash
git clone https://github.com/samwelmwangi106-eng/rari.git
cd rari
python3 -m http.server 8000
# open http://localhost:8000
```

Or just open `index.html` in a browser.

## Configuration (do this before launch)

Edit `js/config.js`:

| Setting | What to put |
|---|---|
| `whatsapp` | Client's number, international format, digits only (e.g. `2547XXXXXXXX`) |
| `phoneDisplay` | Number shown on the page |
| `email` | Email shown on the page |
| `supabase.url`, `supabase.anonKey` | Turns on the booking system. Leave empty to run without it. See docs/BACKEND_SETUP.md |
| `formEndpoint` | Formspree / Web3Forms URL to receive inquiries by email (optional) |
| `social.instagram`, `social.tiktok`, `social.facebook` | Full profile URLs. Set a value to `""` to hide that button. Buttons appear in the contact block and footer. |

Also update the phone and email in the JSON-LD block near the top of `index.html`.

## Updating content

- **Text:** edit `index.html`.
- **Colours and fonts:** change the variables at the top of `css/styles.css`.
- **Gallery photos:** add the image to `images/`, then copy one `<li>` in the gallery section of `index.html` and change `data-cat` (`wedding`, `ruracio`, `decor`, `party`, `corporate`), the image path, the `alt` text and the label. Keep each image under about 250 KB.

## Deployment

The site is static, so it can be hosted for free on GitHub Pages, Netlify or Cloudflare Pages. Step-by-step instructions, custom domain setup, email delivery and when a database becomes useful are in **[DEPLOY.md](DEPLOY.md)**.

**GitHub Pages in short:** repository **Settings > Pages**, source **Deploy from a branch**, branch `main`, folder `/ (root)`.

## Image credits

The gallery currently contains placeholder decor photos gathered for design purposes. Replace them with Rari Events' own event photos, or confirm permission from the original photographers, before the site goes live.

## Tech

HTML5, CSS3 (custom properties, grid, flexbox), vanilla JavaScript. Fonts: Fraunces, Inter and Pinyon Script from Google Fonts.

## Contact

Rari Events: see the contact details on the site once `js/config.js` is filled in.

&copy; Rari Events. All rights reserved.
