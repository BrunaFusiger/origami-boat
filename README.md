# origami-boat

A paper boat sails onto the screen, unfolds back into a flat sheet, and lands as the background of your page. The creases it leaves behind stay on the paper.

I built this for the intro of my portfolio, [fusiger.ch](https://fusiger.ch). This repo has the animation itself and the lab I used to tune it, so you can make it look the way you want and drop it into your own site.

![The intro playing: the boat sails in, unfolds and lands as the page](docs/screenshots/intro.gif)

| Sailing in | Unfolding | Opening up |
| --- | --- | --- |
| ![The folded boat floating on a light shadow](docs/screenshots/sailing.png) | ![The boat turned back into a paper hat](docs/screenshots/unfolding.png) | ![The sheet folded in half, about to open flat](docs/screenshots/opening.png) |

## What is in here

- **The animation** (`src/origami`). Two pieces that work together:
  - `OrigamiIntroScene` is the boat. It uses three.js to fold and unfold a real sheet mesh, with light, a soft shadow and a bit of rocking on the water.
  - `PaperRenderer` is the paper the page sits on. It is a single fragment shader in plain WebGL, no three.js, so it stays light enough to leave running as a background. It draws grain, fibres and the boat's crease pattern.
- **The lab** (`lab.html`). A small control panel on top of the same code. Drag the timeline, change the boat's shape, the light and the paper, then copy the settings out.
- **A demo page** (`index.html`). A plain HTML page that plays the intro and then shows its content on the paper. It is the smallest example of how to wire everything up.

## Quick start

You need [Bun](https://bun.sh) or Node 20.19 or newer.

```bash
git clone https://github.com/BrunaFusiger/origami-boat.git
cd origami-boat
bun install
bun run dev
```

Then open:

- `http://localhost:5180/` for the demo page
- `http://localhost:5180/lab.html` for the lab

With npm it is `npm install` and `npm run dev`.

`bun run build` type checks everything and writes a static build to `dist/`.

## Using the lab

![The lab: the boat on the left, the control panel on the right](docs/screenshots/lab.png)

The panel on the right is grouped by what you are changing:

| Folder | What it does |
| --- | --- |
| **Intro** | Play the whole thing, scrub the timeline, jump to the end or back to the start. Also how long each part takes: sailing, unfolding and landing. |
| **Sailing** | How much the boat rocks (`waves`), how high it floats, how far off screen it starts, and how much it is turned towards you. |
| **Camera** | How big the boat is on screen, and the angle and height the camera starts from. The camera always ends straight above the sheet. |
| **Light** | The main light, the soft fill, a warm bounce light and how dark the shadow under the boat is. |
| **Boat shape** | The shape of the folded boat: how far the tips reach, how much they lift, the length and width of the hull, the size of the sail and the depth of the hull. |
| **View** | Switch between a desktop and a phone sized preview. `show crease map` paints the creases in red so you can see where they are. |
| **Paper** | The paper colour and texture: grain, fibres, how warped the sheet is, a few random handling creases, how deep and sharp the fold lines are and where the light comes from. |

At the bottom:

- **copy settings** puts your current settings on the clipboard as JSON, in the same shape the code takes (see below).
- **reset** goes back to the defaults.
- **export paper PNG** saves the finished sheet as an image (2560×1440 or 1170×2532), in case you want the paper look without any WebGL.

![The crease map in red](docs/screenshots/crease-map.png)

If you want to script the lab, it puts both renderers on `window.lab`. For example `lab.intro.setTime(2.5)` jumps to 2.5 seconds and `lab.paper.apply({ seed: 7 })` changes the handling creases.

## Using it on your own site

The demo page in `src/demo` is a complete working example, about 80 lines. Here is how it fits together.

### 1. Two canvases

The paper sits behind your content and the boat sits in front of it. Both are decorative, so hide them from screen readers.

```html
<canvas id="paper" aria-hidden="true"></canvas>
<main id="content">Your page</main>
<canvas id="intro" aria-hidden="true"></canvas>
<button type="button" id="skip">Skip intro</button>
```

Make both canvases `position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none`, with the intro canvas on top (`z-index`).

### 2. Hide the content before the first paint

Put this in the `<head>` so the page does not flash before the boat arrives. It also respects people who turn animations off: if they prefer reduced motion, nothing is hidden and the intro never plays.

```html
<script>
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('origami-intro')
  }
</script>
<style>
  .origami-intro #content { opacity: 0; }
  #content { transition: opacity 700ms ease-out; }
</style>
```

### 3. Start the paper, then play the boat

```ts
import { PaperRenderer } from './origami/PaperRenderer'

const paperCanvas = document.querySelector<HTMLCanvasElement>('#paper')!
const paper = new PaperRenderer(paperCanvas)
paper.resize()
new ResizeObserver(() => paper.resize()).observe(paperCanvas)

if (document.documentElement.classList.contains('origami-intro')) {
  paper.setCreases(0)

  const { OrigamiIntroScene } = await import('./origami/OrigamiIntroScene')
  const scene = new OrigamiIntroScene(document.querySelector<HTMLCanvasElement>('#intro')!, {
    light: window.innerWidth < 768,
    onCreases: (amount) => {
      paper.setCreases(amount)
      if (amount > 0) document.documentElement.classList.remove('origami-intro')
    },
  })

  const finish = () => {
    document.documentElement.classList.remove('origami-intro')
    paper.setCreases(1)
    scene.dispose()
  }
  scene.play({ onDone: finish })
}
```

A few things worth knowing:

- **Load three.js only when you need it.** The dynamic `import()` keeps three.js (about 135 kB gzipped) out of your main bundle. People with reduced motion never download it.
- **`onCreases`** is how the two halves talk. As the sheet lands, the scene counts from 0 to 1 and the paper presses its creases in by that much. That is also a good moment to fade your content in.
- **`light: true`** uses a coarser mesh, a smaller shadow map and a lower pixel ratio. I use it on phones.
- **Clean up.** Call `scene.dispose()` when the intro ends or the page unmounts. It frees the WebGL context. `paper.dispose()` does the same for the background.
- **Let people skip it.** The demo has a Skip button and ends the intro on Escape.

### 4. Use your settings from the lab

Click **copy settings** in the lab and you get something like this:

```json
{
  "paper": { "colour": [1, 1, 1], "seed": 24, "strength": 0.4, "...": "..." },
  "intro": { "sailTime": 1.6, "unfoldTime": 2.6, "landTime": 1.1, "...": "..." },
  "shape": { "tipReach": 0.62, "keel": 0.38, "...": "..." }
}
```

Paste it into a file, for example `origami-settings.ts`, as `export const settings = { ... } as const`, and pass the parts straight in. Anything you leave out falls back to the defaults in `src/origami/settings.ts` and `src/origami/foldModel.ts`.

```ts
import { settings } from './origami-settings'

const paper = new PaperRenderer(paperCanvas, settings.paper)
const scene = new OrigamiIntroScene(introCanvas, {
  intro: settings.intro,
  shape: settings.shape,
  colour: settings.paper.colour,
  onCreases: (amount) => paper.setCreases(amount),
})
```

Use the same `colour` for both so the boat and the paper match when it lands.

### Vue, Nuxt and other frameworks

Nothing here depends on a framework (the lab uses Vue, but only for the control panel). In a component:

- create the renderers in `onMounted` (or `useEffect`), never during server rendering
- watch the canvas with a `ResizeObserver` and call `resize()`
- call `dispose()` in `onBeforeUnmount`
- in Nuxt, add the head script with `useHead` so it runs before the page paints

That is how it runs on my portfolio.

![The demo page after the intro, on desktop](docs/screenshots/demo-page.png)

<img src="docs/screenshots/demo-mobile.png" alt="The demo page on a phone" width="300">

## API

### `new PaperRenderer(canvas, settings?)`

| Method | |
| --- | --- |
| `resize()` | Match the canvas size (pixel ratio is capped at 2, or 1.5 on small screens) and draw. |
| `setCreases(amount)` | How pressed in the creases are, from 0 to 1. Only redraws when the value changes. |
| `apply(settings)` | Change any paper setting and redraw. |
| `exportPng(width, height)` | Draw the finished sheet at that size and return a PNG data URL. |
| `dispose()` | Free the WebGL context. |

The paper only draws when something changes. Nothing runs in a loop.

### `new OrigamiIntroScene(canvas, options?)`

| Option | |
| --- | --- |
| `intro` | Timing, camera, light and sailing settings. |
| `shape` | The boat's shape. |
| `colour` | Paper colour as `[r, g, b]` from 0 to 1. |
| `light` | Lighter rendering for small screens. |
| `onCreases(amount)` | Called every frame with how far the sheet has landed. |

| Method | |
| --- | --- |
| `play({ onFrame, onDone })` | Play from the start. |
| `setTime(seconds)` | Jump to a moment and draw it. |
| `skip()` | Jump to the end. |
| `stop()` | Pause. |
| `duration` | Total length in seconds. |
| `apply({ intro, shape, colour })` | Change settings on the fly. |
| `resize()` | Match the canvas size. |
| `dispose()` | Free everything, including the WebGL context. |

## How it works

The boat is a real sheet of paper, not a model. `foldModel.ts` starts from a flat A4 shaped grid and folds it the way you would by hand: in half, the corners down, the brims up, and then it pulls the hat open into a boat. Every vertex is moved by those folds, so playing them backwards unfolds the same sheet.

The paper shader uses the same fold lines (`creases.ts`). Each crease bends the surface normal a little, so the light catches it like a real fold. Valley and mountain folds bend opposite ways. On top of that there is grain, some fibres, a gentle warp so the sheet is not perfectly flat, and a few random handling creases.

At the end of the intro the camera looks straight down at the sheet and fills the screen with it, so the 3D sheet and the shader paper line up. The boat fades out and the creases fade in, and the page is the paper.

## Files

```
src/origami/
  OrigamiIntroScene.ts   the boat, camera, light and timeline
  FoldingSheet.ts        the folding mesh and its material
  foldModel.ts           the fold maths and the boat shape
  PaperRenderer.ts       the paper background in plain WebGL
  paper.frag.glsl        the paper shader
  creases.ts             where the fold lines are
  settings.ts            defaults and paper tones
src/lab/                 the control panel (Vue and lil-gui)
src/demo/                the example page
```

## Licence

MIT. Use it, change it, ship it. If you put it on something, I would love to see it.
