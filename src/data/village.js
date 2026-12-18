/**
 * Village Hub — Island-Style Overworld
 *
 * Map Legend:
 *   . = Grass (walkable)
 *   p = Dirt path (walkable)
 *   f = Flowers (walkable)
 *   T = Broadleaf Oak / Meadow Tree (solid)
 *   P = Pine / Spruce Tree (solid)
 *   O = Autumn / Oak Tree (solid)
 *   H = House / Building structure (solid)
 *   ~ = Water (solid)
 *   C = Cliff face (solid)
 *   S = Stone Stairs (walkable)
 *   B = Wooden Bridge (walkable)
 *   D = Harbor Dock (walkable)
 */

export const MAP_COLS = 38;
export const MAP_ROWS = 34;

const layout = [
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
  "~~~~TTTTTTTTT~~~~~~~~~PPPPPPPPPPP~~~~~",
  "~~~T..f......T~~~~~~~P.....f.....P~~~~",
  "~~~T..HHHHH..T~~~~~~~P...HHHHH...P~~~~",
  "~~D...HHHHH...T~~~~~~P...HHHHH....D~~~",
  "~~~T..HHHHH...T~~~~~~P...HHHHH...P~~~~",
  "~~~T....p.....T~~~~~~P.....p.....P~~~~",
  "~~~T....pppppppBBBBBBppppppp.....P~~~~",
  "~~~T..fTpT....T~~~~~~P........f..P~~~~",
  "~~~~TTTTpTTTT~~~~~~~~~PPPPPPPPPPP~~~~~",
  "~~~~~~TTpTTT~~~~~~~~~~~~~~~~~~~~~~~~~~",
  "~~~~~TTTpTTTT~~~~~~~~~~~~~~~~~~~~~~~~~",
  "~~~TTTT.p..HHHHHT~~~~~~OOOOOOOOOOO~~~~",
  "~~~T....p..HHHHHT~~~~~O...........O~~~",
  "~~~T....p..HHHHHT~~~~~O...HHHHH....D~~",
  "~~~T....pppppp...D~~~~O...HHHHH...O~~~",
  "~~~T....p........~~~~~O...HHHHH...O~~~",
  "~~~T....pppppppppBBBBBBpppppp..f..O~~~",
  "~~~TP.OTpTPTPOT~~~~~~~~O....p....O~~~~",
  "~~~OTTPPpT.OTPT~~~~~~~~O....p....O~~~~",
  "~~~TPT..p.PTO.T~~~~~~~~O...OpO...O~~~~",
  "~~~C..T.pppppO.C~~~~~~~O..O.p.O..O~~~~",
  "~~~CT...f...p.TC~~~~~~~~OOOOpOOOO~~~~~",
  "~~~C.P......pPC~~~~~~~~~~~~~p~~~~~~~~~",
  "~~~C..HHHHH.p.C~~~~~~~~~~~~~p~~~~~~~~~",
  "~~~C..HHHHH.p.C~~~~~~~~~~~~DDDD~~~~~~~",
  "~~~C..HHHHH.p.C~~~~~~~~~~~~DDDD~~~~~~~",
  "~~Dpppppppppp.C~~~~~~~~~~~~DDDD~~~~~~~",
  "~~~C..........C~~~~~~~~~~~~~~~~~~~~~~~",
  "~~~CCCCCCCCCCCC~~~~~~~~~~~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
];

const charToType = {
  '.': 0,  // grass
  'p': 1,  // path
  'T': 2,  // oak tree
  'H': 3,  // house
  '~': 4,  // water
  'P': 5,  // pine tree
  'f': 6,  // flowers
  'O': 7,  // autumn oak tree
  'C': 8,  // cliff
  'S': 9,  // stairs
  'B': 10, // bridge
  'D': 11, // dock
};

export const MAP = layout.map(row => {
  const padded = row.padEnd(MAP_COLS, '~');
  return padded.slice(0, MAP_COLS).split('').map(char => charToType[char] ?? 4);
});

/**
 * Shop Definitions — each door sits at the bottom-center tile of the 5x3 H block
 */
export const SHOPS = [
  { id: "newsroom",   col: 8,  row: 7,  label: "THE PRESS",  scene: "newsroom" },
  { id: "library",    col: 13, row: 16, label: "LIBRARY",    scene: "library" },
  { id: "musicroom",  col: 27, row: 7,  label: "MUSIC ROOM", scene: "musicroom" },
  { id: "lab",        col: 28, row: 18, label: "THE LAB",    scene: "lab" },
  { id: "nomadshome", col: 8,  row: 28, label: "NOMADSHOME", scene: "nomadshome" },
  { id: "dock",       col: 29, row: 28, label: "THE DOCK",   scene: null },
];

export const SHOP_TILES = new Set(SHOPS.filter(s => s.id !== "dock").map(s => `${s.col},${s.row}`));

/**
 * Grounded Village Environmental Props whose visual sprites align 1:1 with their collision tile.
 * (Posts/lamps/signposts and the lab purple crystal have been removed.)
 */
export const VILLAGE_PROPS = [
  // Newsroom Island
  { col: 5,  row: 7,  sprite: "barrelWood",    solid: true },
  { col: 6,  row: 10, sprite: "fallenLog",     solid: true },
  // Music Room Island
  { col: 23, row: 7,  sprite: "crateWood",     solid: true },
  { col: 31, row: 7,  sprite: "barrelWood",    solid: true },
  { col: 30, row: 9,  sprite: "flowerPotPurp", solid: true },
  // Library Island
  { col: 6,  row: 18, sprite: "stoneWell",     solid: true, w: 64, h: 64 },
  { col: 5,  row: 20, sprite: "treeStump",     solid: true },
  // Lab Island
  { col: 25, row: 17, sprite: "rockSmall",     solid: true },
  { col: 32, row: 17, sprite: "crystalCyan",   solid: true },
  { col: 26, row: 21, sprite: "boulderBig",    solid: true, w: 64, h: 64 },
  { col: 31, row: 21, sprite: "treeStump",     solid: true },
  // Nomadshome Plateau (building occupies cols 6..10, rows 26..28)
  { col: 5,  row: 30, sprite: "treeStump",     solid: true },
];

export const PROP_TILES = new Set(VILLAGE_PROPS.filter(p => p.solid).map(p => `${p.col},${p.row}`));

// Player spawns just below Nomadshome door
export const START_POS = { col: 8, row: 29 };

/**
 * Deterministic organic sub-tile pixel jitter for trees so woodland clusters
 * (especially near Home) feel naturally scattered instead of grid-aligned.
 * Clamps away from adjacent paths/doors/cliffs so walkways remain clear.
 */
export function getTreeOffset(r, c) {
  const h1 = (((r * 73856093) ^ (c * 19349663) ^ 0x9e3779b9) >>> 0);
  const h2 = (((r * 83492791) ^ (c * 2971215073)) >>> 0);
  const isHomeZone = r >= 19 && c <= 16;
  const maxX = isHomeZone ? 6 : 3;
  const maxY = isHomeZone ? 4 : 2;
  let ox = (h1 % (maxX * 2 + 1)) - maxX;
  let oy = (h2 % (maxY * 2 + 1)) - maxY;
  // Pull back away from immediately adjacent paths, houses, water, or bridges
  const isSensitive = (t) => t === 1 || t === 3 || t === 4 || t === 10 || t === 11;
  if (ox < 0 && isSensitive(MAP[r]?.[c - 1])) ox = 0;
  if (ox > 0 && isSensitive(MAP[r]?.[c + 1])) ox = 0;
  if (oy < 0 && isSensitive(MAP[r - 1]?.[c])) oy = 0;
  if (oy > 0 && isSensitive(MAP[r + 1]?.[c])) oy = 0;
  return { ox, oy };
}

/**
 * Shared pixel-space distance to the spreading Chemistry Lab disease perimeter,
 * returning { dist, severity } so terrain ground tendrils and tree blight stay 1:1 aligned.
 */
export function getLabBlightAtPixel(wx, wy) {
  const cx = 28.5 * 32;
  const cy = 17.5 * 32;
  const dx = wx - cx;
  const dy = (wy - cy) * 1.04;
  const ang = Math.atan2(dy, dx);
  const tendril =
    Math.sin(ang * 4 + 0.5) * 34 +
    Math.cos(ang * 7 - 1.1) * 22 +
    Math.sin(wx * 0.042 + wy * 0.025) * 14 +
    Math.cos(wy * 0.048 - wx * 0.022) * 12;
  const dist = Math.hypot(dx, dy) - tendril;
  const severity = dist < 96 ? 2 : dist <= 168 ? 1 : 0;
  return { dist, severity };
}

/**
 * Computes organic Lab blight/disease severity (0 = healthy, 1 = creeping edge, 2 = core blight)
 * spreading irregularly out from the Chemistry Lab (cols 26..30, rows 15..18) toward surrounding trees.
 */
export function getLabBlightSeverity(r, c) {
  if (r < 12 || r > 25 || c < 20 || c > 35) return 0;
  const tile = MAP[r]?.[c];
  if (tile === undefined || tile === 4 || tile === 10 || tile === 11) return 0;
  return getLabBlightAtPixel(c * 32 + 16, r * 32 + 16).severity;
}

/**
 * Trees on Lab island contract the spreading Lab disease if rooted in or adjacent to blighted earth.
 */
export function getLabTreeBlight(r, c) {
  if (r < 12 || r > 25 || c < 20 || c > 36) return 0;
  let maxSev = getLabBlightSeverity(r, c);
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const adj = getLabBlightSeverity(r + dr, c + dc);
      if (adj > maxSev) maxSev = adj;
    }
  }
  return maxSev;
}
