# The Pickle Yard — HTML / CSS / Bootstrap / JavaScript / jQuery

A standalone conversion of the supplied Lovable / React / TanStack Start project. This version contains the original uploaded logo, photographs, and optimized MP4 (all seven match the asset manifest sizes). The original website source and database are unchanged.

## Run locally
- Extract the ZIP and open `index.html` in a browser (static contact mode).
- Or run `python -m http.server 8000` in the extracted project folder, then open `http://localhost:8000`.
- No Node.js, npm install, Vite, React, Tailwind, TanStack or build command is required.
- Bootstrap 5.3.3 and jQuery 3.7.1 are included locally. So are the fonts and all site media. The embedded Google Map and external social links require an internet connection.

## Files
- `index.html` — semantic single-page website; all layout and content.
- `assets/css/style.css` — branded styles, mobile responsiveness, transitions and CSS animations.
- `assets/js/config.js` — public configuration, booking endpoint, contact and media directory.
- `assets/js/booking.js` — India-time dates, hourly slots, phone normalization and validation.
- `assets/js/main.js` — jQuery UI behavior, media, Bootstrap modal, Canvas 3D-style ball, AJAX, scroll animations.
- `assets/media/` — original logo, photos, website-optimized video, favicon and media manifest.
- `assets/vendor/` — Bootstrap/jQuery and their licenses.
- `api/booking.php` — **optional** server-side connector for the original Supabase booking table and owner notifications.
- `tests/booking.test.js` — optional standalone JavaScript rule tests (run with Node.js).

## Booking modes

### Static hosting (default)
Visitors can select the date (next seven days in the UI, original server limit 14 days), hourly time (06:00–22:00 IST), player count (2–4), free trial and contact details. Past hourly starts are disabled. The form validates and prepares the request; visitors may copy the details and call the court. Nothing is silently stored or sent, and the UI explicitly says the request has not been sent. The booking requires confirmation by the court. Availability is not fetched from a reservation system.

### Live online booking (optional)
The old Lovable server function uses a private Supabase service-role connection and an owner-notification service. Do not expose any backend credentials in JavaScript. The optional PHP endpoint provides the same data insertion and optional email notification using the existing database table; it does not change Lovable's schema.

1. Host the website on HTTPS with PHP 8.1+, cURL, and preferably mbstring. (For example, a PHP-enabled hosting plan.)
2. Set the following **server-side environment variables** through your hosting control panel or protected server configuration. Do not put credentials into this ZIP, index.html, or config.js:
   - `PICKLE_SUPABASE_URL`: the existing HTTPS Supabase project URL.
   - `PICKLE_SUPABASE_SERVICE_ROLE_KEY`: the existing server-only service-role JWT/key.
   - `PICKLE_ALLOWED_ORIGIN`: exact public origin, e.g. `https://yourdomain.example` (no trailing slash).
   - `PICKLE_OWNER_EMAIL`: private destination email (optional).
   - `PICKLE_MAIL_FROM`: verified sender configured for your mail transport (optional).
3. Confirm the existing `public.booking_requests` table has columns name, phone, play_date, time_slot, players, free_trial, with a database default UUID and timestamp. The original private RLS policy remains enabled. Do not create a public insert policy.
4. Configure PHP's outgoing mail transport or replace its `mail()` call with your authenticated SMTP/mail-provider integration. Mail acceptance is not a delivery guarantee.
5. Apply rate limiting/bot protection at the web server/CDN, monitor database records and mail failures, and define your privacy notice/data retention policy before production use.
6. In `assets/js/config.js`, set `bookingEndpoint: 'api/booking.php'`. The form will POST JSON using jQuery AJAX and display successful receipt only after the server saves it.
7. Test a controlled real request and confirm database insertion and notification delivery. No production secret was copied, no live database write was made, and PHP execution/notification delivery need to be verified on the destination hosting.

For an existing API instead of PHP, point bookingEndpoint to a same-origin endpoint that accepts the same JSON fields and returns `{"ok":true}` only after saving the request.

## Deployment
For static hosting, upload the project contents to your web root (e.g., public_html) and keep bookingEndpoint empty. If using PHP, deploy the api folder as well, set the required environment variables, and enable online booking after testing. If you do not need PHP, delete api/ without affecting the static site.

## Conversion notes
- The original seven media files are fully bundled, including the exact website-sized video.
- Logo intro, floating trial CTA, hero video control, scrolling marquee, scroll reveals, parallax, mobile menu and sticky CTA, booking flow and celebratory animation are retained.
- Replaced GSAP, Three.js and canvas-confetti dependencies with CSS, native Canvas, JavaScript and jQuery animation logic. The ball uses a lightweight projected 3D sphere on Canvas rather than WebGL.
- Original Google-hosted Anton and Outfit fonts were not included in the export. Locally bundled Oswald and DM Sans are used as similar offline alternatives. Font metrics and animation details are not pixel-identical.
- Original slot times were provisional in the source roadmap. Prices, exact street address, opening hours, analytics IDs, chat and CRM integration remain unconfirmed. No such details were invented.
