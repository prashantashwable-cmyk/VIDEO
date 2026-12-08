# All India Elevator Company — website

A fast, mobile-friendly static website for **All India Elevator Company (AIEC)**.
Its page structure and features follow a modern home-lift company website
(hero, product range, price calculator, safety, process, FAQ, survey form, AMC plans, gallery, careers, contact, enquiry).
All text, the logo and the illustrations here are original, in AIEC's own graphite-and-gold brand colours.

`site/` is the finished website. Upload that folder to any web host (GitHub Pages, Netlify, Hostinger, cPanel…).

## Pages

| File | Page |
|---|---|
| `index.html` | Home: hero, features, stats, external-lift promo, products, **price calculator**, safety, process, who we serve, FAQ, site-survey form |
| `about.html` | Vision & mission, who we are, services, values, optional leadership block |
| `products.html` | MRL, traction (MR), hydraulic, glass capsule, external structure, goods and car lifts with specs; cabin & door options |
| `external-structure.html` | External steel-and-glass lift towers for existing homes |
| `home-lifts.html` | Home lift guide: who it helps, lift types compared, site-survey checks, price factors |
| `home-lift-<city>.html` | One local landing page per city in `config.json` → `cities` (created automatically; none until you add cities) |
| `safety-amc.html` | Safety systems and the Basic / Standard / Comprehensive AMC plans |
| `gallery.html` | Cabin finishes, door systems and lift types, with filters and a zoom view |
| `career.html` | Roles you hire for and an application form |
| `contact.html` | Contact form, phone and emails, office, optional map and service cities |
| `enquiry.html` | 4-step cost estimator plus an enquiry form |

Every form sends its details to your **WhatsApp** number as a ready-to-send message, so no server or database is needed.

## Before going live: fill in `config.json`

All company details live in one file. Edit it, then rebuild:

```bash
cd aiec-website
python3 build.py        # writes site/
```

| Key | What to put | Now (placeholder) |
|---|---|---|
| `contact.phone_display`, `contact.phone_tel` | Office or sales phone number | `+91 00000 00000` |
| `contact.whatsapp` | WhatsApp number, digits only with country code, e.g. `919812345678` | `910000000000` |
| `contact.email_*` | Real email addresses | `…@example.in` |
| `contact.address` | Office address | placeholder |
| `contact.map_query` | Address or business name as typed into Google Maps. Shows a map on the Contact page | empty (no map) |
| `site_url` | Your domain, e.g. `https://www.aiec.in` | `https://www.example.in` |
| `company.established` | Year founded (optional) | empty |
| `stats` | The four numbers under the hero. Replace them with real facts, such as lifts installed, years in business and cities served | service commitments |
| `cities` | Cities you serve, e.g. `["Pune", "Mumbai", "Nashik"]`. Creates a landing page for each city (good for Google searches like "home lift in Pune") and links them from the footer and Contact page | empty |
| `leader` | Director name, title and a short quote, shown on About | empty (hidden) |
| `testimonials` | Real customer reviews: `[{"text": "...", "name": "...", "detail": "G+2 bungalow", "city": "Pune"}]`. The section appears only when this has entries | empty (hidden) |
| `social` | Facebook / Instagram / YouTube / LinkedIn URLs | empty (hidden) |
| `calculator` | Price ranges in lakh. **Set your real prices** before going live. `show_price: false` hides prices and keeps the enquiry flow | sample ranges |

Also check the AMC response times on `safety-amc.html`, the specs on `products.html` and the timelines in the FAQ on `index.html`,
so that every promise on the site matches what you actually offer.

## Images

The illustrations are SVG files in `src/assets/img/`. To use real project photos, put a JPG/WebP in that folder
and change the `src="assets/img/…"` path in the page. Good photos to add: real installations (gallery and home page),
your workshop (About page) and your team (Career page).

## Editing pages

* Page content: `src/pages/*.html`
* City landing page layout: `src/templates/city.html` (`{{city.name}}` is replaced by each city)
* Header / footer / logo: `src/partials/`
* Colours, fonts, layout: `src/assets/css/style.css` (colour variables at the top)
* Behaviour (menu, calculator, forms, gallery): `src/assets/js/main.js`

Always run `python3 build.py` after editing. It only needs Python 3, with no other installs.

## Live site

**https://all-india-elevator-company.netlify.app** (Netlify project `all-india-elevator-company`).
It is separate from the `allindiaelevatorscompany` project, which keeps serving the AIEC Elevator OS app.

To publish changes: run `python3 build.py`, then upload the `site/` folder to that Netlify project
(drag it onto the project's **Deploys** page in the Netlify dashboard, or ask Claude to deploy).
`site/netlify.toml` tells Netlify to publish the files as they are, with no build step.

Netlify's free plan shows a "Powered by Netlify" badge in the bottom-right corner. The site detects it and moves
the WhatsApp button and the phone bottom bar above it. With a custom domain or paid plan the badge goes away
and the layout returns to normal by itself.

## Hosting elsewhere

* **GitHub Pages / Netlify / Cloudflare Pages:** publish the `aiec-website/site` folder.
* **cPanel / Hostinger:** upload the contents of `site/` into `public_html/`.
* Set your host's "not found" page to `404.html` if it asks.
