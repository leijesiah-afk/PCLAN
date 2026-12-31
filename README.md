# Pareja Clan Photobooth

little moments, big memories ♡

## Put it online

You need a free Cloudflare account and [Node.js](https://nodejs.org) 22 or newer. In this folder, run:

    npx wrangler deploy

It asks you to sign in the first time, creates the photo storage, and prints your booth's web address. QR codes from that address open on any phone, with no account.

To try it on your own computer first: `npx wrangler dev`, then open http://localhost:8787. A phone can't reach that address, so test scanning after you deploy.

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
| `worker.js` | temporary photo storage |

## Privacy

Every finished strip is uploaded so its QR code can work. Anyone with a strip's link can open it. Links are long and random, and strips are deleted after 7 days (`KEEP_SECONDS` in `worker.js`).
