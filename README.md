# Animal Sprite Maker

Turn animated 3D models into pixel art sprites in your browser. You don't need a server or an account. Your files stay on your computer.

![Picking an animal, changing its coat, size and palette, and saving an Aseprite file](docs/window.gif)

The version on itch.io comes with 54 animals.

https://istep94.itch.io/animal-sprite-maker

## What it does

- Open .glb, .gltf, .vrm, .fbx and .obj files, or a .zip with all the parts. You can drop in a Mixamo character and its separate animation files together.
- Render sprites in 1, 4 or 8 directions at 32 to 256 pixels. Choose a side, 3/4 or top-down view.
- Use one small palette for all frames. Choose the model's own colors, PICO-8, Endesga 32, DawnBringer 16, Sweetie 16, Game Boy or your own palette.
- Save an .aseprite file with layers, tags and footstep notes. You can also save PNG + JSON in Aseprite's format, a Godot 4 scene or a GIF.
- See the frames before you save them. Undo and redo cover the animal, its look and the animations you check.

## Use the animals inside Aseprite

![In Aseprite, one click on Insert adds a howling wolf to a night meadow](docs/aseprite.gif)

There's also a free, unofficial extension for Aseprite 1.3 or newer (sold separately). It inserts any of the 54 animals into your open drawing on new layers with tags and frame timing. Your artwork stays intact.

Download the extension from https://istep94.itch.io/animal-sprite-maker

This repository doesn't include the extension code or its animals. I've only tested the extension on Windows. To open your own 3D models, use the browser tool.

## Run it

You'll need [Node.js](https://nodejs.org) 20 or newer. There's nothing to build.

```
npm start
```

Then open http://127.0.0.1:8770/. You can also serve the `app` folder as a static site with any web server.

## How a frame is made

1. `app/stage.js` poses the model and uses three.js to render it at several times the sprite's size. Separate passes capture color, surface normals, the shadow and tags for the legs, eyes and gear.
2. `app/palette.js` picks a few base colors from the model and gives each one four shades.
3. In `app/pixels.js`, the samples in each block vote on the color of one pixel. The script then reduces flicker in isolated pixels and draws the outline.
4. `app/eyes.js` draws tiny eyes in place of the model's own. On a grid this coarse, the originals jump around.
5. `app/export.js` puts the frames together, and `app/files` writes them out in each format.

For models you import, `app/own` finds the ground, figures out which way the model faces and how fast it walks, and detects animation loops.

## Checks

```
npm install
npx playwright install chromium
npm test
```

The tests check for clipped frames, missing footsteps and blinking eyes. They also check that the layers combine to match the full frame. Then they save a file in each format in a real browser.

## Add your own animal

Put `name.glb` and `name.json` in `app/models`. Add a line to `app/animals/forest.js`. You'll find the field descriptions in `app/animals/kind.js`.

Then run `node src/faces.mjs` to draw the animal's portrait.

## License

The code is under the [GNU Affero General Public License version 3 or later](LICENSE) (AGPL-3.0-or-later). Copyright (C) 2026 iStep.

You can use, change and share the code, even commercially. If you share a modified version, you must publish its source code under the same license and keep my copyright notice. The same goes if people use your version over a network.

The code license doesn't cover the sprites you make with the tool. The wolf model, title font and logo have their own terms in [ASSETS.md](ASSETS.md). I've listed third-party code in [THIRD-PARTY.md](THIRD-PARTY.md).

I used AI to write the code and text. I guided the work and reviewed the results.