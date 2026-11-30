# SLI HomeKey

**Your Smart Home Solution.** SLI HomeKey lets Nigerians living abroad build a home in Nigeria without being on site. A client picks a package, SLI HomeKey matches verified craftsmen for every stage of the build, the client pays in stages and sees photo and video updates, and at the end receives the house key.

This repository holds the public website, the craftsmen pages and the admin panel. It is a static site (plain HTML, CSS and JavaScript) backed by Supabase, so it deploys on GitHub Pages with no build step.

## Features

**Public site**
* Home page with a designed card for every craft, grouped by build stage (pre build, structure, services, finishing, furniture, fence and outside, handover)
* Three packages: Shell, Finished and Turnkey
* "Start my build" request form with spam protection (hidden honeypot field, a one minute browser throttle, and server side length and status checks)
* Floating banner, top bar and bottom bar, all managed from the admin
* Floating WhatsApp button, back to top button and a scroll progress bar
* Animations: staggered hero entrance, shimmering gold text, bouncing craft messages, card shine and 3D tilt, tap ripples, pulsing buttons, count up numbers and scroll reveals (all switched off for visitors who ask their device for reduced motion)
* Built for phones first: single column layout, swipeable stage filters, 44 pixel touch targets, 16 pixel form text so phones do not zoom, safe area support for notched screens, and compact floating banners that hide while a visitor types in the form
* Every section, banner and button is present on mobile, nothing is hidden

**Craft pages (`craft.html?c=<slug>`)**
* Searchable, sortable, paginated list of craftsmen for one craft (built for 100+ per craft)
* Verified only filter, ratings, years of experience
* "Use this craftsman" pre fills the request form

**Admin panel (`admin.html`)**
* Crafts: add, edit, reorder, hide or delete, with photo upload
* Craftsmen: add, edit, hide, delete, bulk add up to 500 at once, private phone and notes
* Packages: edit name, tagline and what is included
* Banners: choose position, schedule start and end dates
* Requests: view every client request, change status, add private notes

## Project structure

```
index.html          Home page
craft.html          Craftsmen list for one craft
admin.html          Admin panel (not indexed by search engines)
css/style.css       Public site styles
css/admin.css       Admin styles
js/config.js        Supabase URL, publishable key, WhatsApp number, build stages
js/common.js        Shared helpers, safe DOM builder, banners, animations
js/home.js          Home page logic
js/craft.js         Craft page logic
js/admin.js         Admin panel logic
assets/             Logo and icons
supabase/schema.sql Reference copy of the database, security rules and storage
```

## Configuration

Edit `js/config.js`:

| Setting | Purpose |
| --- | --- |
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_KEY` | The publishable (anon) key. It is safe in the browser because Row Level Security controls access |
| `WHATSAPP` | Business WhatsApp number with country code and no plus sign. Leave empty to hide the button |

Never put a Supabase `service_role` key in this repository.

## Security model

* Row Level Security is on for every table. The public can read only active crafts, craftsmen, packages and live banners.
* The public can only insert into `hk_requests`, limited to the form columns with status fixed to `new`. Requests can never be read back by visitors.
* Craftsmen phone numbers and private notes are stored in a separate table (`hk_craftsmen_private`) that only admins can read.
* Admin access requires a Supabase login plus a row in `hk_admins`. Signing up alone grants nothing.
* All database text is written into the page with `textContent`, and links from the database are checked to allow only http, https, mailto, tel and in page anchors, so stored text cannot inject scripts.

## Deploy on GitHub Pages

1. Open the repository on GitHub, then **Settings**, then **Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Choose branch `main` and folder `/ (root)`, then **Save**.
4. After about a minute the site is live at `https://rexphenom.github.io/sli-homekey/`.
5. In Supabase, open **Authentication**, then **URL Configuration**, and add the site address to the allowed redirect URLs.

## Make yourself an admin

1. Open `admin.html` and sign in with your Supabase account.
2. If the page says you have no admin access yet, it shows a one line SQL statement containing your user id.
3. Run that statement once in the Supabase SQL editor, then refresh.

## Roadmap

* PalmPay payments per build stage
* Client accounts with a progress dashboard and photo or video updates per stage
* Craftsman self registration with admin approval
* Email or WhatsApp alerts for new requests

## License

All rights reserved, SLI HomeKey.
