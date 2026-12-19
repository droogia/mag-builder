# MAG BUILDER

A Geomag-like magnetic construction toy in the browser: build with coloured magnetic rods and
steel spheres, then switch gravity on and see whether your structure stands, sags or falls apart.
A single HTML file with realistic 3D graphics (three.js: chrome spheres, glossy rods, an oak
tabletop, soft shadows and ambient occlusion) and a small physics engine written for it.

Play live at  https://droogia.github.io/mag-builder/

Everything runs locally in the browser: open `mag-builder.html` and play. three.js is loaded
from the jsDelivr CDN, so the first load needs an internet connection.

## How to play

1. **Build mode.** Drag out of a sphere to add a rod and a new sphere. While you drag, cyan dots
   show smart spots (triangles, tetrahedra, the axes), and the cursor snaps to them. A big dot on
   an existing sphere joins the two with a rod.
2. **Test mode** (Space). Gravity comes on. Triangulated shapes stay rigid; squares only hold by
   friction at the joints; a joint pulls apart when the force on it is greater than the magnet
   can hold.
3. A structure counts as **standing** once it has survived 3 seconds, stopped moving and lost no
   joint in the last 2 seconds. Its height is your score; the best one is kept.

Press Space again to go back to build mode: the structure comes back as you built it.

## Controls

| Input | Action |
|---|---|
| 1 – 5 | Add / Rod / Sphere / Hand / Delete tool |
| **Add**: drag out of a sphere | a rod and a new sphere (Shift: rod only) |
| **Add**: click a sphere | a rod and sphere pointing out of the spot you clicked |
| **Add**: click the table · a free rod end | a new sphere there · a sphere on the end |
| **Rod**: drag out of a sphere | a single rod with a free end; onto a big cyan dot: a rod joining two spheres |
| **Rod**: drag on the table | a loose rod lying on the table, pointing where you drag |
| **Sphere**: click the table · a free rod end | a loose sphere · a sphere on the end |
| **Delete**: click a rod or a sphere | removes only that piece: the rods of a deleted sphere stay, with free ends |
| **Delete**: Shift+click a sphere | removes the sphere with its rods |
| Space | build / test |
| Hand tool | drag pieces (in test mode you can lift, pull and rip the structure apart) |
| Add tool in test mode | click to drop a sphere-and-rod piece from above; free rod ends snap on |
| R · T · hold K | restart the test · slow motion · shake the table |
| C | next rod colour (the rainbow swatch mixes colours) |
| Del · Shift+Del | delete the piece under the cursor · a sphere with its rods |
| Ctrl+Z / Ctrl+Y | undo / redo |
| F | frame the structure |
| Right drag · Shift+right drag · wheel | orbit · pan · zoom |
| Q · M · Tab · H | quality · sound · hide the panels · help |

A new sphere grabs every free rod end that touches it and points at it, so you can delete a
sphere and put a new one in its place, or cap several free ends at once.

**Auto-bridge** (on by default, Add tool only): a new sphere that lands one rod away from other spheres gets
rods to them too, so tetrahedra and octet trusses build themselves.

**Presets:** tetrahedron, octahedron, icosahedron, a wobbly cube, a square wall that falls over,
an octet-truss tower and an octet-truss bridge.

**Save / Load** write and read a `.json` file. The current structure is also kept in the
browser and comes back when the page is reopened.

**Quality:** High adds ambient occlusion, 4096 px shadows and full-resolution rendering; Low is
for weaker machines.

## Physics

No magnetic field is simulated; the joints behave the way the toy does.

- Spheres and rod ends are particles, solved with XPBD (extended position-based dynamics),
  16 substeps per frame.
- A rod end sits on the sphere surface and can pivot freely about the sphere centre, so a
  structure is a pin-jointed truss: triangles are rigid, squares are not.
- **Magnet strength** is the pull-off force of one joint. When the tension in a joint stays
  above it, the rod end comes off.
- **Joint friction** holds the angle between two rods on the same sphere until the force
  limit, then lets it slide. That is why a small cube stands and a tall wall of squares folds.
- Free rod ends are attracted to nearby spheres and snap on when they line up.
- Spheres and rods collide with each other and with the table (with friction).

Units are centimetres and grams: spheres 12.7 mm, rods 27 mm, like the classic pieces.

## Tests

Requires Node 22 or newer. No dependencies.

```
npm test
```

The tests read the physics code straight from `mag-builder.html` and check that the presets
are built correctly, that rigid shapes stand and a wall of squares falls, that joints tear off
and snap on, that spheres and rods can be removed on their own, and that saving round-trips.

## License

MIT, see [LICENSE](LICENSE).
