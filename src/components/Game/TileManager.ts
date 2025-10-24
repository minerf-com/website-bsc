// TileManager.js
import { Scene, GameObjects, Geom } from 'phaser';
import { TILE_POSITIONS, MINER_CONFIGS } from './Config';
import { SizeConfig } from './types';

interface TileContainer extends GameObjects.Container {
  tileSquare?: GameObjects.Image;
  tileX: number;
  tileY: number;
}

interface MinerConfig {
  x: number;
  y: number;
  width: number;
  height: number;
}

class TileManager {
  private scene: Scene;
  private sizeConfig: SizeConfig;
  private onTileSelected: (container: TileContainer) => void;
  private facilityIndex: number;
  private tileContainers: Map<string, TileContainer>;

  constructor(
    scene: Scene, 
    sizeConfig: SizeConfig, 
    onTileSelected: (container: TileContainer) => void, 
    facilityIndex: number
  ) {
    this.scene = scene;
    this.sizeConfig = sizeConfig;
    this.onTileSelected = onTileSelected;
    this.facilityIndex = facilityIndex;
    this.tileContainers = new Map();
  }

  createTile(x: number, y: number): TileContainer {
    const { tileWidth, tileHeight, resizeFactor } = this.sizeConfig;
    const { x: baseX, y: baseY } = TILE_POSITIONS[this.facilityIndex] || { x: 0, y: 0 };
    
    // Create tile square sprite
    const tileSquare = this.scene.add.image(0, 0, 'square');
    
    // Create container for the tile and position it using isometric coordinates
    const container = this.scene.add.container(
      (tileWidth / 2) * (y - x) + baseX * resizeFactor,
      (tileHeight / 2) * (y + x) + baseY * resizeFactor,
      [tileSquare]
    ) as TileContainer;
    
    // Set tile properties
    container.tileSquare = tileSquare;
    tileSquare.setTint(0xF7FFFF7);
    tileSquare.setOrigin(0, 0);
    tileSquare.setDisplaySize(tileWidth, tileHeight);
    
    // Create an isometric polygon for interaction
    const polygon = new Geom.Polygon([
      { x: 28, y: 0 },
      { x: 32, y: 0 },
      { x: 60, y: 14 },
      { x: 60, y: 16 },
      { x: 32, y: 30 },
      { x: 28, y: 30 },
      { x: 0, y: 16 },
      { x: 0, y: 14 }
    ]);
    
    // Make tile interactive
    tileSquare.setInteractive(polygon, Geom.Polygon.Contains);
    
    // Set tile coordinates
    container.tileX = x;
    container.tileY = y;
    
    // Setup interaction
    this.setupInteraction(container, tileSquare, x, y);
    
    // Store tile in map
    const key = `${x},${y}`;
    this.tileContainers.set(key, container);
    
    return container;
  }

  private setupInteraction(
    container: TileContainer, 
    tileSquare: GameObjects.Image, 
    x: number, 
    y: number
  ): void {
    // Hover effects
    tileSquare.on('pointerover', () => {
      tileSquare.setTint(0xFFFFFF);
      container.setAlpha(0.825);
    });
    
    tileSquare.on('pointerout', () => {
      tileSquare.setTint(0xF7FFFF7);
      container.setAlpha(1);
    });
    
    // Click handler
    tileSquare.on('pointerdown', () => {
      this.onTileSelected(container);
    });
  }

  addMinerToTile(x: number, y: number, minerType: number): void {
    const key = `${x},${y}`;
    const container = this.tileContainers.get(key);
    
    if (!container) {
      console.warn(`Tile at position ${x},${y} not found, creating it first`);
      try {
        // Try to create the tile if it doesn't exist
        const newContainer = this.createTile(x, y);
        if (!newContainer) {
          console.error(`Failed to create tile at ${x},${y}`);
          return;
        }
        // Continue with the newly created container
        this.addMinerToTileContainer(newContainer, minerType);
      } catch (e) {
        console.error(`Error creating tile at ${x},${y}:`, e);
        return;
      }
    } else {
      // Use existing container
      this.addMinerToTileContainer(container, minerType);
    }
  }

  private addMinerToTileContainer(container: TileContainer, minerType: number): void {
    try {
      const minerConfig = this.getMinerConfig(minerType);
      const resizeFactor = this.sizeConfig.resizeFactor;
      
      let minerSprite: GameObjects.Sprite | GameObjects.Image | null = null;
      
      // Try to create animated sprite first
      try {
        minerSprite = this.scene.add.sprite(
          minerConfig.x * resizeFactor,
          minerConfig.y * resizeFactor,
          `miner_${minerType}`
        );
        
        this.playAnimation(minerSprite as GameObjects.Sprite, minerType);
      } catch (e) {
        console.warn(`Failed to create animated miner ${minerType}, falling back to static image:`, e);
        
        // Fallback to static image
        try {
          if (minerSprite) {
            minerSprite.destroy();
          }
          
          minerSprite = this.scene.add.image(
            minerConfig.x * resizeFactor,
            minerConfig.y * resizeFactor,
            `miner_${minerType}`
          );
        } catch (e2) {
          console.error(`Failed to create miner ${minerType} sprite:`, e2);
          return;
        }
      }
      
      if (!minerSprite) {
        console.error(`Failed to create miner sprite for type ${minerType}`);
        return;
      }
      
      minerSprite.setOrigin(0, 0);
      minerSprite.setDisplaySize(
        minerConfig.width * resizeFactor,
        minerConfig.height * resizeFactor
      );
      
      // Add to container
      container.add(minerSprite);
    } catch (error) {
      console.error(`Error adding miner ${minerType} to container:`, error);
    }
  }

  removeMinerFromTile(x: number, y: number): void {
    const key = `${x},${y}`;
    const container = this.tileContainers.get(key);
    
    if (!container) return;
    
    // Find all miner sprites in the container
    const minerSprites = container.list.filter(item => {
      const texture = (item as GameObjects.Sprite | GameObjects.Image).texture;
      return texture?.key?.includes('miner');
    });
    
    // Remove and destroy each miner sprite
    minerSprites.forEach(sprite => {
      container.remove(sprite);
      
      // Stop animation if it's a sprite
      if (sprite instanceof GameObjects.Sprite && sprite.scene) {
        try {
          sprite.anims.stop();
        } catch (e) {
          console.warn('Error stopping animation:', e);
        }
      }
      
      // Destroy the sprite
      sprite.destroy();
    });
  }

  private getMinerConfig(minerType: number): MinerConfig {
    return MINER_CONFIGS[minerType] || MINER_CONFIGS[1];
  }

  private playAnimation(sprite: GameObjects.Sprite, minerType: number): void {
    if (!sprite) return;
    
    try {
      // Check if the animation exists before playing
      const animKey = `miner_${minerType}_anim`;
      if (this.scene.anims.exists(animKey)) {
        sprite.play({
          key: animKey,
          randomFrame: true
        });
      } else {
        console.warn(`Animation ${animKey} does not exist`);
        // Set a static frame instead
        sprite.setFrame(0);
      }
    } catch (error) {
      console.error(`Failed to play animation for miner ${minerType}:`, error);
      // If playing the animation fails, just set a static frame
      try {
        sprite.setFrame(0);
      } catch (e) {
        console.warn('Failed to set frame:', e);
      }
    }
  }

  getTile(x: number, y: number): TileContainer | undefined {
    return this.tileContainers.get(`${x},${y}`);
  }

  getAllTiles(): TileContainer[] {
    return Array.from(this.tileContainers.values());
  }

  setTilesVisibility(visible: boolean): void {
    try {
      const tiles = this.getAllTiles();
      
      if (tiles.length === 0) {
        console.warn('No tiles to update visibility');
        return;
      }
      
      console.log(`Setting ${tiles.length} tiles visibility to:`, visible);
      
      // Update all tiles at once for consistency
      tiles.forEach(container => {
        if (container.tileSquare) {
          container.tileSquare.setAlpha(visible ? 1 : 0);
        }
      });
    } catch (error) {
      console.error('Error setting tiles visibility:', error);
    }
  }
}

export default TileManager; 