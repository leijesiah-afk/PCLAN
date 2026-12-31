# Pareja Clan Photobooth

little moments, big memories ♡

## Put it online with Vercel

1. In Vercel, import this repository as a new project. Keep the settings it suggests.
2. In the project, open **Storage** and create a **Blob** store with **private** access, connected to this project.
3. Redeploy once so the app can see the new storage.

Cloudflare also works: run `npx wrangler deploy` in this folder (it uses `worker.js` and `wrangler.jsonc`).

## Change the strip design

The current design is `public/strip-new-year-2027.jpg`. To swap it, add your picture to `public/` and update `public/js/strip-template.js`: the picture's name and size, the position of the three photos, and where the date goes. The notes at the top of that file explain each setting.

## Where things are

| File | What it does |
| --- | --- |
| `public/index.html`, `styles.css` | the four screens and their look |
| `public/art/` | the logo and fireworks, cut from the strip design |
| `public/js/config.js` | countdown length and file name |
| `public/js/camera.js` | webcam, flipping, capture |
| `public/js/strip-template.js` | the strip design |
| `public/js/strip.js` | draws photos into the design |
| `public/js/share.js` | uploads, QR code, downloads |
| `public/js/app.js` | moves between screens |
| `api/`, `lib/` | temporary photo storage on Vercel |
| `worker.js`, `wrangler.jsonc` | the same storage for Cloudflare |

## Privacy

Every finished strip is uploaded so its QR code can work. Anyone with a strip's link can open it. Links are long and random. They stop working after 7 days (`KEEP_MS` in `lib/strips.js`), and a daily clean-up deletes the photos.
