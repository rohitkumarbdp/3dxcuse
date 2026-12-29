# 3dxcuse

Portfolio website of Akshat Patel, 3D artist. Built with Astro and Three.js.

## Run it

Needs Node 22.12 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:4321.

## Change the content

| What | Where |
| --- | --- |
| Films and YouTube links | `src/data/films.js` |
| Projects, titles, text, order | `src/data/projects.js` |
| CV text | `src/data/cv.js` |
| Email, phone, social links | `src/data/site.js` |
| Akshat's picture, drawn in leaves on the home page | save as `src/assets/portrait.jpg` |

**Project images:** put the renders in the project's folder (named in `projects.js`), then run `npm run images`. It trims black or white film bars and writes web-sized copies to `src/assets/work`. The source folders and any PDF stay on your computer and are not uploaded to GitHub.

## Publish

Any static host works. Build command: `npm run build`. Output folder: `dist`. Set the environment variable `SITE_URL` to the final address, for example `https://example.com`, so shared links show the right preview.

## Versions

- Version 1: git tag `tree-v1`
- Version 2: version 1 with a Films section that scrolls down the page, branch `version-2`

To go back to version 1, run `git checkout tree-v1`. To see both next to each other, run `npm run compare` and open http://localhost:4320. It needs a built copy of version 1 in `.compare/v1` and a current build in `dist`.
