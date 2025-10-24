// BackgroundManager.js
import { Scene, GameObjects } from 'phaser';

class BackgroundManager {
  private scene: Scene;
  private backgroundSprites: GameObjects.Sprite[];
  private resizeFactor: number;

  constructor(scene: Scene) {
    this.scene = scene;
    this.backgroundSprites = [];
    this.resizeFactor = 1;
  }

  create(): void {
    // Create animation if it doesn't exist
    if (!this.scene.anims.exists('background_anim')) {
      this.scene.anims.create({
        key: 'background_anim',
        frames: this.scene.anims.generateFrameNumbers('background_spritesheet', {
          start: 0,
          end: 23
        }),
        frameRate: 9,
        repeat: -1
      });
    }

    // Create background tiles
    const tileWidth = 360 * this.resizeFactor;
    const tileHeight = 300 * this.resizeFactor;
    
    // Create 2x2 grid of background tiles
    this.createBackgroundTile(-18, -30, tileWidth, tileHeight);
    this.createBackgroundTile(tileWidth + -18, -30, tileWidth, tileHeight);
    this.createBackgroundTile(tileWidth + -18, tileHeight + -30, tileWidth, tileHeight);
    this.createBackgroundTile(-18, tileHeight + -30, tileWidth, tileHeight);
  }

  private createBackgroundTile(x: number, y: number, width: number, height: number): void {
    const sprite = this.scene.add.sprite(x, y, 'background_spritesheet')
      .setDisplaySize(width, height)
      .setOrigin(0, 0)
      .play('background_anim');
      
    this.backgroundSprites.push(sprite);
  }
}

export default BackgroundManager; 