// GlowEffect.js
import { Scene, GameObjects, Tweens } from 'phaser';
import { SizeConfig } from './types';
import { Tile } from './types';

class GlowEffect {
  private scene: Scene;
  private sizeConfig: SizeConfig;
  private graphics: GameObjects.Graphics | null;
  private tween: Tweens.Tween | null;

  constructor(scene: Scene, sizeConfig: SizeConfig) {
    this.scene = scene;
    this.sizeConfig = sizeConfig;
    this.graphics = null;
    this.tween = null;
  }

  apply(tile: Tile): void {
    // Clear any existing effect
    this.clear();
    
    // Create new graphics object
    this.graphics = this.scene.add.graphics();
    
    // Get tile position
    const x = tile.x;
    const y = tile.y;
    const { tileWidth, tileHeight, resizeFactor } = this.sizeConfig;
    
    // Create tween for pulsing effect
    this.tween = this.scene.tweens.add({
      targets: { alpha: 0.725 },
      alpha: 0.3625,
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
      onUpdate: (tween: Tweens.Tween) => {
        const alpha = tween.getValue();
        this.drawGlow(x, y, tileWidth, tileHeight, resizeFactor, alpha);
      }
    });
  }

  private drawGlow(
    x: number, 
    y: number, 
    tileWidth: number, 
    tileHeight: number, 
    resizeFactor: number, 
    alpha: number
  ): void {
    if (!this.graphics) return;
    
    // Clear existing graphics
    this.graphics.clear();
    
    // Draw outer glow line (less opacity)
    this.graphics.lineStyle(6, 0xFFBE10, 0.3 * alpha);
    this.graphics.beginPath();
    this.graphics.moveTo(x + 30 * resizeFactor, y - 5);
    this.graphics.lineTo(x + tileWidth + 5, y + tileHeight / 2);
    this.graphics.lineTo(x + 30 * resizeFactor, y + tileHeight + 5);
    this.graphics.lineTo(x - 5, y + tileHeight / 2);
    this.graphics.closePath();
    this.graphics.strokePath();
    
    // Draw inner glow line (more opacity)
    this.graphics.lineStyle(3, 0xFFBE10, 0.7 * alpha);
    this.graphics.beginPath();
    this.graphics.moveTo(x + 30 * resizeFactor, y - 2);
    this.graphics.lineTo(x + tileWidth + 2, y + tileHeight / 2);
    this.graphics.lineTo(x + 30 * resizeFactor, y + tileHeight + 2);
    this.graphics.lineTo(x - 2, y + tileHeight / 2);
    this.graphics.closePath();
    this.graphics.strokePath();
  }

  clear(): void {
    // Stop tween if active
    if (this.tween) {
      this.tween.stop();
      this.tween = null;
    }
    
    // Clear and destroy graphics if exists
    if (this.graphics) {
      this.graphics.clear();
      this.graphics.destroy();
      this.graphics = null;
    }
  }
}

export default GlowEffect; 