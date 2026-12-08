# Priyanshu's World

A walk-around 3D portfolio in the spirit of bruno-simon.com, built with three.js.

There are two versions in this repo, both published by the same GitHub Pages workflow:

| Version | Live at | Source |
| --- | --- | --- |
| Chooser (the main link) | https://pp1517.github.io/pri-p-world/ | `index.html`, `choose/` |
| 1 (3D house) | https://pp1517.github.io/pri-p-world/house/ | `house/index.html`, `src/` |
| 2 ("Pri P.") | https://pp1517.github.io/pri-p-world/v2/ | `v2/index.html`, `v2/src/` |
| Physics night journey | https://pp1517.github.io/pri-p-world/physics/ | `physics/` |
| Temple walk | https://pp1517.github.io/pri-p-world/temple/ | `temple/` |
| Deep space | https://pp1517.github.io/pri-p-world/space/ | `space/` |

Version 2 adds a **particle physics lab** (Belle II detector model with live simulated collisions, your thesis, CP violation and why it matters, experimental HEP), a **cyberpunk game room** (your favourite games), "Pri P." letters, and a dark, sleek night look: physically based materials, neon glow (bloom), a dark glass interface, four guide drones instead of the cartoon companions, and a properly proportioned avatar. Its words live in `v2/src/content.js`.

## Your CV

Both versions link to **https://pp1517.github.io/pri-p-world/cv.pdf**, which is the file `public/cv.pdf` in this repo.
To update it: on GitHub open the `public` folder → **Add file → Upload files** → drop in your new PDF named exactly `cv.pdf` → **Commit changes**. The site republishes itself in a minute or two and the link never changes.
You arrive in a baby-pink front yard, walk into a purple house and explore:

| Room | What's inside |
| --- | --- |
| **Front yard** | Big 3D name letters (bump into them), a signpost with controls, a mailbox with contact links |
| **Hall** | About-me board, research board, degree certificate, sofa, clock, photo frame, front-door note, **Ember** |
| **Childhood room** | Bed, lamp, desk + chair, laptop (anime list), mirror, ochre carpet, toys, photo frame, **Sparky** |
| **School days (cricket ground)** | Grass pitch with stumps, a ball you can nudge into the stumps, big bat on the wall, hanging cricket ball, honours board, movie shelf, laptop (YouTube channels), bed, lamp, desk, mirror, carpet, photo frame, **Pitch** |
| **College (reactor room)** | Glowing pool-type reactor with control rods (try SCRAM on the console), cooling tower, "read" and "to read" bookshelves, book piles, TV (series), laptop (CV), bed, lamp, desk, mirror, carpet, photo frame, **Ripple** |
| **The future** | A secret black room behind a hollow wall in the college room: "still in progress" |

Mirrors show real reflections, lamps switch on and off, and a counter tracks how many of the 27 things you've found.
A **text version** button gives the same content as a plain list for anyone who'd rather read.

## Run it on your computer

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
npm run dev        # opens a local preview, usually http://localhost:5173
npm run build      # makes the deployable site in dist/
```

## Add your photos

Put four pictures in `public/photos/` with exactly these names (both versions use them):

```
public/photos/hall.jpg
public/photos/childhood.jpg
public/photos/school.jpg
public/photos/college.jpg
```

Landscape, roughly 4:3, works best (they're cropped to fit the frame). To add a caption that shows when someone clicks the frame, edit `PHOTOS` in `src/content.js`.

## Change any text, list or link

Everything visitors read lives in **`src/content.js`**:

- `NPCS`: what Ember, Sparky, Pitch and Ripple say (each string is one page of dialogue)
- `PANELS`: every board, laptop, shelf, TV and console. Lists are plain arrays, so adding a book is one new line
- `SITE`: name, email and the CV link

The writing *on* 3D objects (for example the board titles) is drawn in `src/rooms.js`; search for the text you want to change.

## Put it online

**Netlify (replaces your current pp1517 site):**

- *Drag and drop:* run `npm run build`, open your site in Netlify → **Deploys**, and drag the `dist` folder onto the page.
- *From GitHub:* push this folder to a repository and link it in Netlify. `netlify.toml` already tells Netlify to run `npm run build` and publish `dist`.

**GitHub Pages:** push to a repository's `main` branch, then in the repo go to **Settings → Pages → Source → GitHub Actions**. The workflow in `.github/workflows/deploy.yml` builds and publishes on every push.

## Controls

| | Keyboard / mouse | Phone / tablet |
| --- | --- | --- |
| Walk | WASD or arrow keys (Shift to run), or click the floor | Tap the floor |
| Interact | E, Enter or Space, or click the object | Tap the object or the prompt bubble |
| Zoom | Mouse wheel | Pinch |
| Map | M | Map button |

## Project layout

```
index.html            page shell, loader, HUD markup
src/content.js        ← all the words, lists and links
src/main.js           renderer, camera, input, game loop
src/house.js          floor plan, walls (they drop when you walk behind them), doors
src/rooms.js          everything inside each room + the yard
src/furniture.js      bed, lamp, desk, mirror, photo frame, shelves…
src/npc.js            the four companion creatures
src/player.js         your character and collisions
src/nav.js            click-to-walk pathfinding
src/ui.js, style.css  panels, dialogues, map, HUD
tools/                screenshot/test scripts and the single-file builder
```

Built with [three.js](https://threejs.org) (MIT). Fonts: Fredoka and Nunito (SIL Open Font License), bundled via Fontsource.

## The three cinematic sites (physics, temple, space)

The main link opens a chooser that asks visitors which version they want; its preview images
live in `public/previews/` (regenerate with `tools/previews.py`). These are scroll-driven portfolios: scrolling moves the camera through a 3D scene while the
chapters (about, Belle II, thesis, why CP violation matters, experience, toolkit, off the clock,
contact) scroll over it. All three share one set of words:

* **Edit `pro/content.js`** to change any text, list or link; all three sites update on the next build.
* `pro/themes.js` holds each site's chapter names, headline and small decorations.
* `pro/render.js` turns the content into HTML at build time; `pro/engine.js` and `pro/ui.js` are the
  shared renderer and page behaviour; each folder's `scene.js` is its 3D world.

### Music and full screen

Each cinematic site has its own original soundtrack, composed in code with the browser's Web Audio API
(nothing is downloaded and there is no licence to worry about): driving electronic for the physics
journey, a shakuhachi-style flute with koto, drone, wind and temple bells for the temple walk, and serene
pads, bells and shimmer for deep space. The mix changes with every chapter and keeps evolving over time.

* The scores live in `physics/music.js`, `temple/music.js` and `space/music.js`; the shared engine
  (mixer, reverb, delay, scheduler) is `pro/audio.js`. Per-chapter levels are the `MIX` tables at the top of each score.
* Browsers only allow sound and full screen after a click, so each site opens with an **Enter** button
  (sound + full screen) or **Enter without sound**. The top bar has sound and full-screen toggles.
* `tools/audio-test.html` renders the scores offline to check levels (run it through `npx vite`).
