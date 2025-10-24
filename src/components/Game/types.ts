// Common interfaces for the game components

export interface Size {
  width: number;
  height: number;
}

export interface Position {
  x: number;
  y: number;
}

export interface FacilityGrid {
  width: number;  // Number of tiles horizontally
  height: number; // Number of tiles vertically
}

export interface FacilityGridConfig extends FacilityGrid {
  totalTiles: number;   // Total number of tiles in the grid
  aspectRatio: number;  // Width/height ratio
}

export interface CameraConfig {
  zoomXMultiplier: number;
  zoomYMultiplier: number;
  xOffsetMultiplier: number;
  yOffsetMultiplier: number;
}

export interface MinerConfig {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AnimationConfig {
  frameRate: number;
}

export interface SizeConfig extends Size {
  roomWidth: number;
  roomHeight: number;
  tileWidth: number;
  tileHeight: number;
  resizeFactor: number;
}

export interface Tile {
  tileX: number;
  tileY: number;
  x: number;
  y: number;
  minerType?: number;
  hashrate?: bigint;
  powerConsumption?: bigint;
  id?: number;
}

export interface SceneConfig {
  selectedTile: Tile | null;
  setSelectedTile: (tile: Tile | null) => void;
  occupiedTiles: Tile[];
  currentFacility: number;
  isGridVisible: boolean;
  setSceneIsReady: (ready: boolean) => void;
}

export interface Assets {
  facilities: (id: number) => string;
  miners: {
    static: (id: number) => string;
    spritesheet: (id: number) => string;
  };
  jukebox: string;
  generator: string;
  background: {
    static: string;
    spritesheet: string;
  };
  square: string;
  console: string;
  buttons: {
    grid: string;
    upgrade: string;
  };
} 