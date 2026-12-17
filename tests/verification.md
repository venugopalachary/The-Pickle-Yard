# Conversion verification
- JavaScript syntax checked; 21 booking rules assertions passed, including India time, date limits, normalized phone and validation.
- All local HTML references resolve. All seven supplied source media files match the original manifest sizes. The website video is H.264, 1280×720, six seconds.
- Rendered the source HTML/CSS and exact five photos/logo in headless Chromium at 1440px and 390px; no horizontal document overflow. Mobile menu, free trial selection, date/time choices, player choices, validation, static contact mode and its request-prepared notice passed.
- AJAX success tested with a mocked jQuery response and verified normalized payload.
- Browser's local media/font/canvas rendering was unstable, so the checked rendering used inline photo assets and omitted the external map, video, webfont and canvas loads (the project contains those files and uses local paths). Full video playback, actual font rendering and Canvas animation require final on-device smoke testing.
- PHP, outgoing email, live Supabase and backend authentication have not been tested on a production server. The endpoint is optional and disabled by default.
