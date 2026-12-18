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
  "~~~T..HHHHH...T~~~~~~P...HHHHH...P~~~~",
  "~~~T..HHHHH...T~~~~~~P...HHHHH...P~~~~",
  "~~~T....p.....T~~~~~~P.....p.....P~~~~",
  "~~~T....pppppppBBBBBBppppppp.....P~~~~",
  "~~~T..f.p.....T~~~~~~P........f..P~~~~",
  "~~~~TTT.p..TTT~~~~~~~~PPPPPPPPPPP~~~~~",
  "~~~~~~T.p..TT~~~~~~~~~~~~~~~~~~~~~~~~~",
  "~~~~~TT.p..TTT~~~~~~~~~~~~~~~~~~~~~~~~",
  "~~~TTT..p..HHHHHT~~~~~~OOOOOOOOOOO~~~~",
  "~~~T....p..HHHHHT~~~~~O...........O~~~",
  "~~~T....p..HHHHHT~~~~~O...HHHHH...O~~~",
  "~~~T....pppppp..T~~~~~O...HHHHH...O~~~",
  "~~~T....p.......T~~~~~O...HHHHH...O~~~",
  "~~~T....pppppppppBBBBBBpppppp..f..O~~~",
  "~~~T....p.....TT~~~~~~~O....p....O~~~~",
  "~~~~TTTTpTTTTT~~~~~~~~~O....p....O~~~~",
  "~~~CCCCCSCCCCCC~~~~~~~~O....p....O~~~~",
  "~~~C...pppp...C~~~~~~~~O....p....O~~~~",
  "~~~C.f..p.....C~~~~~~~~~OOOOpOOOO~~~~~",
  "~~~C....p.....C~~~~~~~~~~~~~p~~~~~~~~~",
  "~~~C..HHHHH...C~~~~~~~~~~~~~p~~~~~~~~~",
  "~~~C..HHHHH...C~~~~~~~~~~~~DDDD~~~~~~~",
  "~~~C..HHHHH...C~~~~~~~~~~~~DDDD~~~~~~~",
  "~~~C..........C~~~~~~~~~~~~DDDD~~~~~~~",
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
  { col: 5,  row: 28, sprite: "flowerPotYel",  solid: true },
  { col: 5,  row: 30, sprite: "treeStump",     solid: true },
];

export const PROP_TILES = new Set(VILLAGE_PROPS.filter(p => p.solid).map(p => `${p.col},${p.row}`));

// Player spawns just below Nomadshome door
export const START_POS = { col: 8, row: 29 };
