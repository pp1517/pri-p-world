# Priyanshu's World

A walk-around 3D portfolio in the spirit of bruno-simon.com, built with three.js.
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

Put four pictures in `public/photos/` with exactly these names:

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
