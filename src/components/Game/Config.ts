// PhaserGameConfig.js - Configuration for the Phaser Game component
import { 
  Size, 
  Position, 
  CameraConfig, 
  MinerConfig, 
  AnimationConfig, 
  SizeConfig,
  Assets,
  FacilityGrid
} from './types';

// Facility size configurations
export const FACILITY_SIZES: Record<number, Size> = {
  1: { width: 196, height: 164 },
  2: { width: 228, height: 180 },
  3: { width: 258, height: 195 },
  4: { width: 288, height: 210 },
  5: { width: 348, height: 240 },
  6: { width: 318, height: 225 },
  7: { width: 348, height: 240 }
};

// Facility grid configurations - defines the tile grid dimensions for each facility level
export const FACILITY_GRIDS: Record<number, FacilityGrid> = {
  1: { width: 2, height: 2 }, // 2x2 grid (4 tiles)
  2: { width: 2, height: 4 }, // 2x4 grid (8 tiles)
  3: { width: 3, height: 4 }, // 3x4 grid (12 tiles)
  4: { width: 4, height: 4 }, // 4x4 grid (16 tiles)
  5: { width: 4, height: 5 }, // 4x5 grid (20 tiles)
  6: { width: 4, height: 5 }, // 4x5 grid (20 tiles) - same as level 5
  7: { width: 4, height: 6 }  // 4x6 grid (24 tiles)
};

// Tile positions for different facilities
export const TILE_POSITIONS: Record<number, Position> = {
  1: { x: 67, y: 95 },
  2: { x: 38, y: 80 },
  3: { x: 72, y: 80 },
  4: { x: 100, y: 82 },
  5: { x: 114, y: 96 },
  6: { x: 100, y: 80 },
  7: { x: 100, y: 82 }
};

// Jukebox positions
export const JUKEBOX_POSITIONS: Record<number, Position> = {
  1: { x: 161, y: 59 },
  2: { x: 193, y: 75 },
  3: { x: 224, y: 75 },
  4: { x: 254, y: 75 },
  5: { x: 310, y: 98 },
  6: { x: 284, y: 89 },
  7: { x: 314, y: 104 }
};

// Jukebox hitbox positions
export const JUKEBOX_HITBOX_POSITIONS: Record<number, Position> = {
  1: { x: 158, y: 66 },
  2: { x: 190, y: 82 },
  3: { x: 220, y: 84 },
  4: { x: 250, y: 82 },
  5: { x: 308, y: 105 },
  6: { x: 284, y: 89 },
  7: { x: 314, y: 104 }
};

// Generator positions
export const GENERATOR_POSITIONS: Record<number, Position> = {
  6: { x: 136, y: 43 }
};

// Camera zoom configurations
export const CAMERA_CONFIGS: Record<number, CameraConfig> = {
  1: {
    zoomXMultiplier: 0.825,
    zoomYMultiplier: 0.85,
    xOffsetMultiplier: 0.0925,
    yOffsetMultiplier: 0.09
  },
  2: {
    zoomXMultiplier: 0.85,
    zoomYMultiplier: 0.85,
    xOffsetMultiplier: 0.075,
    yOffsetMultiplier: 0.125
  },
  3: {
    zoomXMultiplier: 0.875,
    zoomYMultiplier: 0.85,
    xOffsetMultiplier: 0.06,
    yOffsetMultiplier: 0.125
  },
  4: {
    zoomXMultiplier: 0.9,
    zoomYMultiplier: 0.85,
    xOffsetMultiplier: 0.045,
    yOffsetMultiplier: 0.135
  },
  5: {
    zoomXMultiplier: 0.9,
    zoomYMultiplier: 0.85,
    xOffsetMultiplier: 0.0575,
    yOffsetMultiplier: 0.145
  },
  6: {
    zoomXMultiplier: 0.9,
    zoomYMultiplier: 0.85,
    xOffsetMultiplier: 0.0575,
    yOffsetMultiplier: 0.175
  },
  7: {
    zoomXMultiplier: 0.9,
    zoomYMultiplier: 0.85,
    xOffsetMultiplier: 0.06,
    yOffsetMultiplier: 0.2
  }
};

// Miner sprite configurations
export const MINER_CONFIGS: Record<number, MinerConfig> = {
  1: { x: 8, y: -20, width: 44, height: 45 },
  2: { x: 10, y: -26, width: 39, height: 51 },
  3: { x: 8, y: -50, width: 44, height: 75 },
  4: { x: 8, y: -28, width: 44, height: 54 },
  5: { x: 10, y: -26, width: 39, height: 51 },
  6: { x: 8, y: -50, width: 45, height: 75 },
  7: { x: 14, y: -24, width: 32, height: 45 },
  8: { x: 16, y: -28, width: 29, height: 49 },
  9: { x: 12, y: -26, width: 42, height: 48 },
  10: { x: 15, y: -26, width: 32, height: 48 },
  /* 11: { x: 18, y: -16, width: 22, height: 34 },
  12: { x: 10, y: -20, width: 40, height: 42 },
  13: { x: 12, y: -14, width: 36, height: 35 },
  14: { x: 16, y: -18, width: 26, height: 39 },
  15: { x: 6, y: -15, width: 44, height: 44 },
  16: { x: 10, y: -28, width: 44, height: 54 },
  17: { x: 9, y: -28, width: 39, height: 51 },
  18: { x: 8, y: -23, width: 44, height: 49 },
  19: { x: 8, y: -47, width: 44, height: 75 },
  20: { x: 10, y: -28, width: 44, height: 54 },
  21: { x: 9, y: -28, width: 39, height: 51 },
  22: { x: 8, y: -23, width: 44, height: 49 },
  23: { x: 8, y: -47, width: 45, height: 75 },
  24: { x: 16, y: -18, width: 24, height: 38 },
  25: { x: 16, y: -26, width: 29, height: 49 },
  26: { x: 11, y: -29, width: 39, height: 54 },
  27: { x: 2, y: -32, width: 56, height: 59 },
  28: { x: 2, y: -30, width: 60, height: 60 },
  29: { x: 1, y: -30, width: 60, height: 60 } */
};

// Miner names configuration
export const MINER_NAMES: Record<number, string> = {
  1: 'CPU Miner',
  2: 'GPU Miner',
  3: 'ASIC Miner',
  4: 'Quantum Miner',
  5: 'Solar Miner',
  6: 'Fusion Miner',
  7: 'Crypto Beaver',
  8: 'Pizza of Destiny',
  9: 'Diamond Hands',
  10: 'Satoshi Statue',
};

// Screen size configurations
export const SCREEN_SIZES: Record<number, Size> = {
  0: { width: 360, height: 274 },
  1: { width: 600, height: 500 },
  2: { width: 672, height: 560 },
  3: { width: 770, height: 640 }
};

// Responsive breakpoints
export const BREAKPOINTS = {
  SMALL: 'EC',
  MEDIUM: 'TN',
  LARGE: 'oz'
} as const;

// Helper function to get screen size based on breakpoint
export const getScreenSizeByBreakpoint = (breakpoint: string): Size => {
  if (breakpoint < BREAKPOINTS.SMALL) return SCREEN_SIZES[0];
  if (breakpoint < BREAKPOINTS.MEDIUM) return SCREEN_SIZES[1];
  if (breakpoint < BREAKPOINTS.LARGE) return SCREEN_SIZES[2];
  return SCREEN_SIZES[3];
};

// Animation configs
export const ANIMATION_CONFIGS: Record<string, AnimationConfig> = {
  miner_1: { frameRate: 11 },
  miner_2: { frameRate: 7 },
  miner_3: { frameRate: 8 },
  miner_4: { frameRate: 12 },
  miner_5: { frameRate: 8 },
  miner_6: { frameRate: 14 },
  miner_7: { frameRate: 15 },
  miner_8: { frameRate: 8 },
  miner_9: { frameRate: 8 },
  miner_10: { frameRate: 8 },
  miner_11: { frameRate: 16 },
  miner_12: { frameRate: 8 },
  miner_13: { frameRate: 8 },
  miner_14: { frameRate: 10 },
  miner_15: { frameRate: 10 },
  miner_16: { frameRate: 8 },
  miner_17: { frameRate: 8 },
  miner_18: { frameRate: 8 },
  miner_19: { frameRate: 12 },
  miner_20: { frameRate: 8 },
  miner_21: { frameRate: 8 },
  miner_22: { frameRate: 8 },
  miner_23: { frameRate: 12 },
  miner_24: { frameRate: 10 },
  miner_25: { frameRate: 9 },
  miner_26: { frameRate: 13 },
  miner_27: { frameRate: 11 },
  miner_28: { frameRate: 11 },
  miner_29: { frameRate: 13 },
  jukebox: { frameRate: 8 },
  generator: { frameRate: 13 },
  background: { frameRate: 9 }
};

// Asset paths
export const ASSETS: Assets = {
  facilities: (id) => `/game/facilities/facility_${id}.png`,
  miners: {
    static: (id) => `/game/miners/miner_${id}.png`,
    spritesheet: (id) => `/game/miners/miner_${id}_spritesheet.png`,
  },
  jukebox: '/game/jukebox_spritesheet.png',
  generator: '/game/generator_spritesheet.png',
  background: {
    static: '/game/background.png',
    spritesheet: '/game/background_spritesheet.png'
  },
  square: '/game/square.png',
  console: '/images/console.png',
  buttons: {
    grid: '/images/icons/grid_button.png',
    upgrade: '/images/icons/upgrade_button.png'
  }
};

// Calculate size config for a facility
export const getSizeConfig = (facilityId: number, resizeFactor = 1): SizeConfig => {
  const size = FACILITY_SIZES[facilityId] || FACILITY_SIZES[1];
  return {
    roomWidth: size.width * resizeFactor,
    roomHeight: size.height * resizeFactor,
    tileWidth: 60 * resizeFactor,
    tileHeight: 30 * resizeFactor,
    resizeFactor,
    width: size.width,
    height: size.height
  };
};

// Get facility grid configuration with additional computed properties
export const getFacilityGridConfig = (facilityLevel: number) => {
  const grid = FACILITY_GRIDS[facilityLevel] || FACILITY_GRIDS[1];
  return {
    ...grid,
    totalTiles: grid.width * grid.height,
    aspectRatio: grid.width / grid.height
  };
};

// Helper function to get miner name
export const getMinerName = (minerIndex: number): string => {
  return MINER_NAMES[minerIndex] || `Miner ${minerIndex}`;
}; 