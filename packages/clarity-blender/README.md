# Clarity for Blender

A Blender add-on (Blender 3.6 to 5.x) for [Clarity.js](https://clarity-js.com):

- **File › Export › Clarity scene (.clarity + .glb)** writes the scene as a `.glb` (meshes, materials,
  animations) and a `.clarity` component that draws it with `@clarity-js/gl`: Blender's camera (its field of
  view as the render frames it) and its lamps as tags you can edit, the world's colour as the background.
- **3D Viewport › Sidebar › Clarity › Start live link** opens a server on `http://127.0.0.1:7340`. Open your
  page with `?blender` added to its address: what you move in Blender (objects, the camera, the lamps) moves in
  the page as you move it, and a moment after anything else changes (a mesh, a material) the scene is sent
  again. Only pages of this machine may connect.

## Install

Download [clarity-blender.zip](https://clarity-js.com/clarity-blender.zip), then in Blender: Edit ›
Preferences › Add-ons › Install from Disk, and tick **Clarity**.

## Use

1. Put the exported `.glb` where the page finds it (Vite: `public/`), and the `.clarity` file with your
   components. The component imports `@clarity-js/gl` and `@clarity-js/gl/blender`.
2. Mount it, or use it in a page: `<TeaHouse />`.
3. For the live link, start it in Blender and open `http://localhost:5173/?blender` (or `?blender=7341` for
   another port).

Blender is Z-up and the web is Y-up: positions become `[x, z, -y]`, as Blender's glTF exporter does. A
sun's strength is its intensity; a point or spot lamp's power in watts is divided by a hundred.

## Tests

`python3 -m unittest discover -s packages/clarity-blender/tests` (no Blender needed: what turns the scene
into markup and messages, and the live link's server). The Blender half was run in Blender 5.1.1, headless
(`Blender -b --factory-startup --python …`).

MIT licence.
