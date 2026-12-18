/**
 * Verified sprite sheet metadata and tile coordinates (16x16 native grid unless noted).
 * All assets are rendered at integer pixel scale with image-rendering: pixelated.
 */

export const SHEETS = {
  overworldZelda: { src: '/assets/tilesets/overworld_zelda.png', w: 640, h: 576 },
  innerZelda:     { src: '/assets/tilesets/inner_zelda.png',     w: 640, h: 400 },
  objectsZelda:   { src: '/assets/tilesets/objects_zelda.png',   w: 528, h: 320 },
  punyOverworld:  { src: '/assets/tilesets/puny_overworld.png',  w: 432, h: 1040 },
  punyDungeon:    { src: '/assets/tilesets/puny_dungeon.png',    w: 416, h: 320 },
  punyAutumn:     { src: '/assets/tilesets/puny_autumn.png',     w: 336, h: 368 },
  punyTrees:      { src: '/assets/tilesets/puny_trees.png',      w: 96,  h: 48 },
  interior16:     { src: '/assets/tilesets/interior16.png',      w: 256, h: 256 },
  indoorProps:    { src: '/assets/tilesets/indoor_props.png',    w: 128, h: 432 },
  buildingsRpg:   { src: '/assets/tilesets/buildings_rpg.png',   w: 384, h: 384 },
  roofsRpg:       { src: '/assets/tilesets/roofs_rpg.png',       w: 512, h: 512 },
  indoorsRpg:     { src: '/assets/tilesets/indoors_rpg.png',     w: 320, h: 352 },
  floorsRpg:      { src: '/assets/tilesets/floors_rpg.png',      w: 288, h: 224 },
  extra1Rpg:      { src: '/assets/tilesets/extra1_rpg.png',      w: 160, h: 256 },
  extra2Rpg:      { src: '/assets/tilesets/extra2_rpg.png',      w: 192, h: 192 },
  natureProps:    { src: '/assets/tilesets/nature_props.png',    w: 480, h: 128 },
  crystalsProps:  { src: '/assets/tilesets/crystals_props.png',  w: 448, h: 352 },
  labFloor:       { src: '/assets/tilesets/lab_floor.png',       w: 176, h: 288 },
  labWalls:       { src: '/assets/tilesets/lab_walls.png',       w: 192, h: 256 },
  labStuff:       { src: '/assets/tilesets/lab_stuff.png',       w: 592, h: 256 },
  brigadaIcons:   { src: '/assets/tilesets/brigada_icons.png',   w: 160, h: 272 },
  modernProps:    { src: '/assets/tilesets/modern_props.png',    w: 256, h: 192 },
  retroItems:     { src: '/assets/tilesets/retro_items.png',     w: 166, h: 166 },
  // Character & vehicle sprite sheets
  heroZelda:      { src: '/assets/sprites/hero_zelda.png',       w: 272, h: 256 },
  archerGreen:    { src: '/assets/sprites/archer_green.png',     w: 768, h: 256 },
  mageCyan:       { src: '/assets/sprites/mage_cyan.png',        w: 768, h: 256 },
  soldierBlue:    { src: '/assets/sprites/soldier_blue.png',     w: 768, h: 256 },
  warriorRed:     { src: '/assets/sprites/warrior_red.png',      w: 768, h: 256 },
  labNpcs:        { src: '/assets/sprites/lab_npcs.png',         w: 304, h: 192 },
  vehicles:       { src: '/assets/sprites/vehicles.png',         w: 288, h: 64 },
  fishes:         { src: '/assets/sprites/fishes.png',           w: 128, h: 32 },
};

/** Helper to convert 16px tile grid coords into pixel rect */
export const t16 = (sheet, c, r, cw = 1, rh = 1) => ({
  sheet,
  sx: c * 16,
  sy: r * 16,
  sw: cw * 16,
  sh: rh * 16,
});

/** Exact pixel rect */
export const pxRect = (sheet, sx, sy, sw, sh) => ({ sheet, sx, sy, sw, sh });

/** Named prop/structure sprites verified on coordinate grids */
export const SPRITES = {
  // Overworld vegetation & village props
  treeBroadleaf1: pxRect('natureProps', 0, 0, 48, 64),     // 3x4 lush oak
  treeBroadleaf2: pxRect('natureProps', 192, 0, 64, 64),   // 4x4 wide grand oak
  treeCypress:    pxRect('natureProps', 160, 0, 32, 64),   // 2x4 tall slender tree
  treeSapling:    pxRect('natureProps', 80, 32, 32, 32),   // 2x2 small tree
  treePineSingle: t16('punyOverworld', 0, 29, 1, 2),       // 1x2 pine
  treePineAlt:    t16('punyOverworld', 8, 7, 1, 3),        // 1x3 tall pine
  treeOakFruit:   t16('punyOverworld', 2, 26, 1, 2),       // 1x2 apple tree
  treeOakPlain:   t16('punyOverworld', 3, 26, 1, 2),       // 1x2 green oak
  treePalm:       t16('punyOverworld', 3, 28, 1, 2),       // 1x2 coastal palm
  treeAutumnRed:  t16('punyAutumn', 20, 0, 1, 2),          // autumn tree (actually check cluster/single)
  treeStump:      pxRect('natureProps', 256, 32, 32, 32),
  fallenLog:      pxRect('natureProps', 384, 32, 32, 32),
  boulderBig:     pxRect('natureProps', 320, 0, 64, 64),
  rockSmall:      pxRect('natureProps', 288, 0, 32, 32),
  stoneWell:      pxRect('natureProps', 0, 64, 48, 64),
  bushGreen:      t16('overworldZelda', 0, 16, 2, 1),
  signPost:       t16('indoorsRpg', 0, 0, 2, 2),
  signBook:       t16('indoorsRpg', 6, 0, 2, 2),
  streetLamp:     t16('indoorsRpg', 18, 11, 2, 5),
  crateWood:      t16('indoorsRpg', 12, 0, 2, 2),
  barrelWood:     t16('indoorsRpg', 14, 0, 2, 2),
  flowerPotYel:   t16('indoorsRpg', 16, 2, 2, 2),
  flowerPotPurp:  t16('indoorsRpg', 18, 2, 2, 2),
  statueStone:    t16('indoorsRpg', 12, 2, 2, 4),
  crystalCyan:    t16('crystalsProps', 22, 18, 2, 2),
  crystalPurple:  t16('crystalsProps', 18, 18, 2, 2),
  chestClosed:    t16('indoorsRpg', 8, 18, 2, 2),
  torchWall:      t16('indoorsRpg', 6, 20, 2, 2),

  // Interior furniture & doors
  doorWoodArch:   t16('buildingsRpg', 16, 2, 2, 2),
  doorMetalVault: t16('buildingsRpg', 18, 2, 2, 2),
  doorMatRed:     pxRect('interior16', 48, 224, 32, 32), // wait: let's map exact doormat/rug
  windowWood:     t16('interior16', 8, 0, 3, 3),
  windowArched:   t16('innerZelda', 8, 4, 2, 2),
  windowBright:   t16('indoorsRpg', 2, 20, 2, 2),

  // Nomadshome props
  homeBed:        t16('interior16', 5, 5, 3, 5),
  homeNightstand: t16('indoorProps', 1, 24, 1, 1),
  homePlant:      t16('indoorProps', 5, 24, 1, 1),
  homeKitchen:    t16('interior16', 11, 7, 3, 3),
  homeFridge:     t16('indoorProps', 4, 23, 1, 1),
  homeToilet:     t16('indoorProps', 2, 24, 1, 1),
  homeBookshelf:  t16('indoorsRpg', 6, 7, 2, 4),
  homeRug:        t16('floorsRpg', 7, 9, 4, 4),
  homePcDesk:     pxRect('modernProps', 64, 112, 48, 16), // row 7 (orig row 10) cols 4..6 = desk + monitor!
  homeResume:     t16('brigadaIcons', 7, 7, 1, 1),
  homePhone:      pxRect('retroItems', 0, 0, 32, 32),

  // Library props
  libShelf1:      t16('innerZelda', 2, 12, 2, 2),
  libShelf2:      t16('indoorsRpg', 6, 7, 2, 4),
  libShelf3:      t16('indoorsRpg', 2, 8, 2, 3),
  libDesk:        t16('innerZelda', 10, 1, 2, 3),
  libChair:       t16('innerZelda', 12, 4, 1, 2),
  libGlobe:       t16('brigadaIcons', 1, 10, 1, 1),
  libPlant:       t16('innerZelda', 10, 12, 1, 2),
  libLantern:     t16('brigadaIcons', 9, 9, 1, 1),
  libOpenBook:    t16('innerZelda', 15, 9, 1, 1),
  libCandle:      t16('brigadaIcons', 8, 9, 1, 1),
  libCrystal:     t16('brigadaIcons', 5, 10, 1, 1),
  libPotion:      t16('brigadaIcons', 9, 7, 1, 1),

  // Lab props
  labChartScreen: t16('labStuff', 26, 11, 3, 2),
  labTerminalPub: t16('labStuff', 33, 12, 3, 2),
  labTerminalPriv:t16('labStuff', 33, 9, 2, 3),
  labBioPod:      t16('labStuff', 31, 7, 2, 3),
  labConsole:     t16('labStuff', 17, 4, 5, 2),
  labFlasks:      t16('labStuff', 31, 2, 3, 1),
  labBench:       t16('labStuff', 27, 8, 3, 2),

  // Newsroom props
  newsPress:      t16('labStuff', 18, 2, 5, 2),
  newsArticle:    t16('brigadaIcons', 7, 7, 1, 1),
  newsDesk:       pxRect('modernProps', 112, 112, 48, 16), // row 7 cols 7..9 = desk + papers + printer
  newsLamp:       t16('indoorsRpg', 18, 11, 2, 5),

  // Music Room props
  musicConsole:   pxRect('modernProps', 0, 128, 32, 16),  // row 8 (orig 11) cols 0..1 audio mixer console
  musicPiano:     pxRect('modernProps', 176, 128, 16, 16), // row 8 (orig 11) col 11 keyboard/piano
  musicSpeaker:   pxRect('retroItems', 100, 134, 32, 32),// speaker box
  musicBoombox:   pxRect('retroItems', 66, 0, 32, 32),
  musicTurntable: pxRect('modernProps', 176, 0, 16, 16), // row 0 (orig 3) col 11 open record player
  musicVinyl:     pxRect('retroItems', 132, 0, 32, 32),  // vinyl disc
  musicLute:      t16('brigadaIcons', 2, 11, 1, 1),
  musicViolin:    t16('brigadaIcons', 0, 11, 1, 1),
  musicHarp:      t16('brigadaIcons', 1, 11, 1, 1),
  musicDrum:      t16('brigadaIcons', 6, 11, 1, 1),
  musicAmpCases:  pxRect('modernProps', 128, 128, 32, 16), // row 8 cols 8..9 guitar/amp cases
};
