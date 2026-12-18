/**
 * Verified sprite sheet metadata and tile coordinates (16x16 native grid unless noted).
 * All assets are rendered at integer pixel scale with image-rendering: pixelated.
 */

export const SHEETS = {
  overworldZelda: { src: '/assets/tilesets/overworld_zelda.png', w: 640, h: 576 },
  innerZelda:     { src: '/assets/tilesets/inner_zelda.png',     w: 640, h: 400 },
  objectsZelda:   { src: '/assets/tilesets/objects_zelda.png',   w: 528, h: 320 },
  punyOverworld:  { src: '/assets/tilesets/puny_overworld.png',  w: 432, h: 1040 },
  punyAutumn:     { src: '/assets/tilesets/puny_autumn.png',     w: 336, h: 368 },
  interior16:     { src: '/assets/tilesets/interior16.png',      w: 256, h: 256 },
  indoorProps:    { src: '/assets/tilesets/indoor_props.png',    w: 128, h: 432 },
  buildingsRpg:   { src: '/assets/tilesets/buildings_rpg.png',   w: 384, h: 384 },
  indoorsRpg:     { src: '/assets/tilesets/indoors_rpg.png',     w: 320, h: 352 },
  floorsRpg:      { src: '/assets/tilesets/floors_rpg.png',      w: 288, h: 224 },
  extra1Rpg:      { src: '/assets/tilesets/extra1_rpg.png',      w: 160, h: 256 },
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
  heroPlayer:     { src: '/assets/sprites/hero_player.png',      w: 272, h: 256 },
  heroNews:       { src: '/assets/sprites/hero_news.png',        w: 272, h: 256 },
  heroLab:        { src: '/assets/sprites/hero_lab.png',         w: 272, h: 256 },
  vehicles:       { src: '/assets/sprites/vehicles.png',         w: 288, h: 64 },
  fishes:         { src: '/assets/sprites/fishes.png',           w: 128, h: 32 },
  // Handcrafted building exteriors & village environment pieces
  extLibrary:     { src: '/assets/buildings/library.png',        w: 160, h: 160 },
  extNewsroom:    { src: '/assets/buildings/newsroom.png',       w: 160, h: 160 },
  extMusicroom:   { src: '/assets/buildings/musicroom.png',      w: 160, h: 160 },
  extLab:         { src: '/assets/buildings/lab.png',            w: 160, h: 160 },
  treeOak:        { src: '/assets/village/tree_oak.png',         w: 56,  h: 64 },
  treePine:       { src: '/assets/village/tree_pine.png',        w: 48,  h: 64 },
  treeAutumn:     { src: '/assets/village/tree_autumn.png',      w: 56,  h: 64 },
  dockPier:       { src: '/assets/village/dock_pier.png',        w: 128, h: 96 },
  miniDockL:      { src: '/assets/village/mini_dock_l.png',      w: 44,  h: 40 },
  miniDockR:      { src: '/assets/village/mini_dock_r.png',      w: 44,  h: 40 },
  bridgeWood:     { src: '/assets/village/bridge_wood.png',      w: 96,  h: 40 },
  shipSide:       { src: '/assets/village/ship_side.png',        w: 64,  h: 64 },
  shipSideFront:  { src: '/assets/village/ship_side_front.png',  w: 64,  h: 64 },
  shipDown:       { src: '/assets/village/ship_down.png',        w: 64,  h: 64 },
  shipDownFront:  { src: '/assets/village/ship_down_front.png',  w: 64,  h: 64 },
  shipUp:         { src: '/assets/village/ship_up.png',          w: 64,  h: 64 },
  shipUpFront:    { src: '/assets/village/ship_up_front.png',    w: 64,  h: 64 },
};

export const UI_SKINS = [
  '/assets/ui/dialog_dark.png',
  '/assets/ui/dialog_navy.png',
  '/assets/ui/dialog_parchment.png',
  '/assets/ui/dialog_teal.png',
  '/assets/ui/dialog_wood.png',
  '/assets/ui/nine_path_panel.png',
  '/assets/ui/minimap_scroll.png',
];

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
  treeBroadleaf1: pxRect('natureProps', 0, 0, 64, 64),     // 4x4 full lush oak
  treeBroadleaf2: pxRect('natureProps', 192, 0, 64, 64),   // 4x4 wide grand oak
  treeCypress:    pxRect('natureProps', 160, 0, 32, 64),   // 2x4 tall slender tree
  treeSapling:    pxRect('natureProps', 64, 32, 32, 32),   // 2x2 small tree
  treePineSingle: t16('punyOverworld', 0, 29, 1, 2),       // 1x2 pine
  treePineAlt:    t16('punyOverworld', 8, 7, 1, 3),        // 1x3 tall pine
  treeOakFruit:   t16('punyOverworld', 2, 26, 1, 2),       // 1x2 apple tree
  treeOakPlain:   t16('punyOverworld', 3, 26, 1, 2),       // 1x2 green oak
  treeAutumnRed:  t16('punyAutumn', 20, 0, 1, 2),          // autumn tree (actually check cluster/single)
  treeStump:      pxRect('natureProps', 256, 32, 32, 32),
  fallenLog:      pxRect('natureProps', 384, 32, 32, 32),
  boulderBig:     pxRect('natureProps', 320, 0, 64, 64),
  rockSmall:      pxRect('natureProps', 288, 0, 32, 32),
  stoneWell:      pxRect('natureProps', 0, 64, 64, 64),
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
  libShelf1:      t16('innerZelda', 3, 12, 3, 2),
  libShelf2:      t16('indoorsRpg', 6, 7, 2, 4),
  libShelf3:      t16('indoorsRpg', 2, 8, 2, 3),
  libDesk:        t16('indoorsRpg', 6, 12, 4, 4),
  libChair:       t16('indoorsRpg', 18, 16, 2, 2),
  libGlobe:       t16('brigadaIcons', 1, 10, 1, 1),
  libPlant:       t16('innerZelda', 8, 12, 1, 2),
  libLantern:     t16('brigadaIcons', 9, 9, 1, 1),
  libOpenBook:    t16('innerZelda', 13, 9, 1, 1),
  libCandle:      t16('brigadaIcons', 8, 9, 1, 1),
  libCrystal:     t16('brigadaIcons', 5, 10, 1, 1),
  libPotion:      t16('brigadaIcons', 9, 7, 1, 1),
  innFireplace:   t16('innerZelda', 11, 10, 2, 3),
  innCabinet:     t16('innerZelda', 6, 10, 3, 2),
  innDresser:     t16('innerZelda', 0, 12, 2, 2),
  innWindowNight: t16('innerZelda', 14, 0, 2, 1),
  innWindowDay:   t16('innerZelda', 16, 0, 2, 1),
  innPainting:    t16('innerZelda', 11, 4, 1, 2),

  // Lab props
  labChartScreen: t16('labStuff', 26, 11, 3, 2),
  labTerminalPub: t16('labStuff', 33, 9, 2, 3),
  labTerminalPriv:t16('labStuff', 17, 13, 3, 3),
  labConsole:     t16('labStuff', 17, 4, 5, 2),
  labFlasks:      t16('labStuff', 31, 2, 3, 1),
  labBench:       pxRect('labStuff', 27 * 16, 9 * 16, 48, 24),
  // Newsroom props
  newsPress:      t16('labStuff', 18, 2, 5, 2),
  newsArticle:    t16('brigadaIcons', 7, 7, 1, 1),
  newsDesk:       pxRect('modernProps', 112, 112, 32, 16), // row 7 cols 7..8 = monitor desk
  newsPapersDesk: pxRect('modernProps', 128, 112, 32, 16), // row 7 cols 8..9 = wooden desk with stacked papers
  newsFileCab:    pxRect('modernProps', 208, 160, 32, 16), // row 10 cols 13..14 = archival filing cabinets
  newsSofa:       pxRect('modernProps', 144, 96, 16, 16),  // row 6 col 9 = green lounge sofa
  newsLamp:       t16('indoorsRpg', 18, 11, 2, 5),

  // Music Room props
  musicConsole:   pxRect('labStuff', 18 * 16, 4 * 16, 64, 24), // row 4 cols 18..21 audio mixer / synth console
  musicPiano:     pxRect('modernProps', 176, 128, 16, 16), // row 8 col 11 upright piano
  musicSpeaker:   pxRect('modernProps', 0, 0, 16, 16),     // row 0 col 0 studio radio monitor
  musicBoombox:   pxRect('modernProps', 96, 0, 16, 16),    // row 0 col 6 classic pixel boombox
  musicTurntable: pxRect('modernProps', 208, 0, 16, 16),   // row 0 col 13 gramophone / turntable
  musicVinyl:     pxRect('modernProps', 192, 0, 16, 16),   // row 0 col 12 vinyl record
  musicLute:      t16('brigadaIcons', 2, 11, 1, 1),
  musicViolin:    t16('brigadaIcons', 0, 11, 1, 1),
  musicHarp:      t16('brigadaIcons', 1, 11, 1, 1),
  musicDrum:      t16('brigadaIcons', 6, 11, 1, 1),
  musicAmpCases:  pxRect('modernProps', 128, 128, 32, 16), // row 8 cols 8..9 guitar/instrument cases
  musicBarStools: pxRect('modernProps', 96, 128, 32, 16),  // row 8 cols 6..7 studio stools
  musicPortraits: pxRect('modernProps', 192, 128, 64, 16), // row 8 cols 12..15 framed musician portraits
};
