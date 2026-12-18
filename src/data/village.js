/**
 * Village Hub — Island-Style Overworld
 *
 * Map Legend:
 *   . = Grass (walkable)
 *   p = Dirt path (walkable)
 *   f = Flowers (walkable)
 *   T = Standard Forest Tree (solid)
 *   P = Pine Tree (solid)
 *   O = Oak Tree (solid)
 *   H = House / Building structure (solid)
 *   ~ = Water (solid)
 *   C = Cliff face (solid)
 *   S = Stone Stairs (walkable)
 *   B = Wooden Bridge / Dock (walkable)
 */

export const MAP_COLS = 38;
export const MAP_ROWS = 34;

const layout = [
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
  "~~TTTTTTTTTTTTT~~~~~PPPPPPPPPPPPPPP~~~",
  "~~T...f.......T~~~~~P.......f.....P~~~",
  "~~T...HHHHH...T~~~~~P....HHHHH....P~~~",
  "~D....HHHHH...T~~~~~P....HHHHH.....D~~",
  "~~T...HHHHH...T~~~~~P....HHHHH....P~~~",
  "~~T.....p.....T~~~~~P......p......P~~~",
  "~~T.....p.....T~~~~~P......p......P~~~",
  "~~T.....pppppppBBBBBpppppppp......P~~~",
  "~~T...f.p.....T~~~~~P..........f..P~~~",
  "~~TTTT..p...TTT~~~~~PPPPPPPPPPPPPPP~~~",
  "~~~~~T..p.....TTTT~~~~~~~~~~~~~~~~~~~~",
  "~~~~~T..p...HHHHHT~~~~~OOOOOOOOOOOOO~~",
  "~~TTTT..p...HHHHHT~~~~~O...........O~~",
  "~~T.....p...HHHHHT~~~~~O...HHHHH...O~~",
  "~~T.....ppppppp...D~~~~O...HHHHH....D~",
  "~~T.....p........T~~~~~O...HHHHH...O~~",
  "~~T.....ppppppppppBBBBBppppppp...f.O~~",
  "~~T.....p.....T..T~~~~~O.....p.....O~~",
  "~~TTTTTTpTTTTTT..T~~~~~O.....p.....O~~",
  "~~CCCCCCSCCCCCC..T~~~~~O.....p.....O~~",
  "~~C.....p.....C..T~~~~~O.....p.....O~~",
  "~~C..f..p.....CTTT~~~~~OOOOOOpOOOOOO~~",
  "~~C...HHHHH...C~~~~~~~~~~~~~~p~~~~~~~~~",
  "~D....HHHHH...C~~~~~~~~~~~~~~p~~~~~~~~~",
  "~~C...HHHHH...C~~~~~~~~~~~~~~DDDD~~~~~~",
  "~~C...........C~~~~~~~~~~~~~~DDDD~~~~~~",
  "~~C...........C~~~~~~~~~~~~~~DDDD~~~~~~",
  "~~CCCCCCCCCCCCC~~~~~~~~~~~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
];

const charToType = {
  '.': 0,  // grass
  'p': 1,  // path
  'T': 2,  // tree
  'H': 3,  // house
  '~': 4,  // water
  'P': 5,  // pine tree
  'f': 6,  // flowers
  'O': 7,  // oak tree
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
  { id: "newsroom",   col: 8,  row: 6,  label: "THE PRESS",  scene: "newsroom" },
  { id: "library",    col: 14, row: 15, label: "LIBRARY",    scene: "library" },
  { id: "musicroom",  col: 27, row: 6,  label: "MUSIC ROOM", scene: "musicroom" },
  { id: "lab",        col: 29, row: 17, label: "THE LAB",    scene: "lab" },
  { id: "nomadshome", col: 8,  row: 26, label: "NOMADSHOME", scene: "nomadshome" },
  { id: "dock",       col: 30, row: 28, label: "THE DOCK",   scene: null },
];

export const SHOP_TILES = new Set(SHOPS.filter(s => s.id !== "dock").map(s => `${s.col},${s.row}`));

/**
 * Handcrafted Village Environmental Props (non-blocking or out-of-the-way yard accents)
 * Placed thoughtfully along junctions, yards, and islands for visual richness and variety.
 */
export const VILLAGE_PROPS = [
  // Newsroom Island
  { col: 5,  row: 6,  sprite: "barrelWood",    solid: true },
  { col: 11, row: 6,  sprite: "signPost",      solid: true },
  { col: 10, row: 8,  sprite: "streetLamp",    solid: true, tall: true },
  { col: 4,  row: 9,  sprite: "fallenLog",     solid: true },
  // Music Room Island
  { col: 23, row: 6,  sprite: "crateWood",     solid: true },
  { col: 30, row: 6,  sprite: "barrelWood",    solid: true },
  { col: 25, row: 8,  sprite: "streetLamp",    solid: true, tall: true },
  { col: 31, row: 8,  sprite: "flowerPotPurp", solid: true },
  // Library Island
  { col: 5,  row: 15, sprite: "stoneWell",     solid: true, tall: true },
  { col: 11, row: 15, sprite: "signBook",      solid: true },
  { col: 10, row: 17, sprite: "streetLamp",    solid: true, tall: true },
  { col: 4,  row: 18, sprite: "treeStump",     solid: true },
  // Lab Island
  { col: 25, row: 16, sprite: "rockSmall",     solid: true },
  { col: 32, row: 16, sprite: "crystalCyan",   solid: true },
  { col: 26, row: 17, sprite: "crystalPurple", solid: true },
  { col: 25, row: 21, sprite: "boulderBig",    solid: true },
  { col: 32, row: 22, sprite: "treeStump",     solid: true },
  // Nomadshome Plateau
  { col: 5,  row: 26, sprite: "flowerPotYel",  solid: true },
  { col: 11, row: 26, sprite: "signPost",      solid: true },
  { col: 4,  row: 28, sprite: "treeStump",     solid: true },
  { col: 12, row: 28, sprite: "streetLamp",    solid: true, tall: true },
];

export const PROP_TILES = new Set(VILLAGE_PROPS.filter(p => p.solid).map(p => `${p.col},${p.row}`));

// Player spawns just below Nomadshome door
export const START_POS = { col: 8, row: 27 };
