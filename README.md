# Portfolio of Muhammad Iftikhar

Live: https://muhammad-iftikhar.vercel.app

One page, built like a cinema. The first screen opens along the cut of the logo, then three of my own projects run on the big screen while you scroll. After that: client sites, services, and a contact form.

## How it is made

- Plain HTML, CSS and JavaScript with Vite. No framework.
- The 3D logo is a small WebGL file (`src/lens.js`). It turns the flat logo into a solid one, only `earcut` helps with the triangles.
- The film (`src/film.js`) uses the normal page scroll. One stage stays on screen and the pictures change with the scroll position.
- All texts about projects, shops and services are in `content.js`. `render.js` writes them into the HTML during the build, so search engines and visitors without JavaScript get everything.
- With "reduce motion" switched on, or without JavaScript, the same content stands still.
- Security headers with a strict content policy are in `vercel.json`. The local preview uses the same ones.

I built it with vibe coding (Claude Code) and tested it on phone and desktop sizes.

## Run it

```
npm install
npm run dev
```
