'use client';

import { useEffect, useRef, useState } from 'react';
import type { Game } from 'phaser';
import { MINER_CONFIGS, ANIMATION_CONFIGS } from '@/components/Game/Config';
interface Miner {
  sprite: Phaser.GameObjects.Sprite;
}

interface MinerConfig {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface AnimationConfig {
  frameRate: number;
}

type MinerType = 1 | 2 | 3 | 4 | 5 | 6;

export default function HeroBackground() {
  const gameRef = useRef<Game | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (gameRef.current) return;

    import('phaser').then((Phaser) => {
      class HeroScene extends Phaser.Scene {
        private backgroundSprites: Phaser.GameObjects.Sprite[] = [];
        private miners: Miner[] = [];
        private readonly MINER_TYPES: MinerType[] = [1, 2, 3, 4, 5, 6];

        constructor() {
          super('HeroScene');
        }

        preload() {
          // Load background
          this.load.spritesheet('background_spritesheet', '/game/grid_spritesheet.png', {
            frameWidth: 360,
            frameHeight: 300,
            spacing: 4
          });

          // Load miner spritesheets with correct dimensions
          this.MINER_TYPES.forEach(type => {
            const config = MINER_CONFIGS[type];
            this.load.spritesheet(`miner_${type}_spritesheet`, `/game/miners/${type}_spritesheet.png`, {
              frameWidth: config.width,
              frameHeight: config.height
            });
          });
        }

        create() {
          // Create background animation
          this.anims.create({
            key: 'background_anim',
            frames: this.anims.generateFrameNumbers('background_spritesheet', {
              start: 0,
              end: 23
            }),
            frameRate: 9,
            repeat: -1
          });

          // Create miner animations with correct frame rates
          this.MINER_TYPES.forEach(type => {
            this.anims.create({
              key: `miner_${type}_anim`,
              frames: this.anims.generateFrameNumbers(`miner_${type}_spritesheet`, {
                start: 0,
                end: 15
              }),
              frameRate: ANIMATION_CONFIGS[`miner_${type}`].frameRate,
              repeat: -1
            });
          });

          // Create background tiles
          const containerWidth = this.scale.width;
          const containerHeight = this.scale.height;
          const tileWidth = 360;
          const tileHeight = 300;

          const cols = Math.ceil(containerWidth / tileWidth) + 1;
          const rows = Math.ceil(containerHeight / tileHeight) + 1;

          for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
              const x = col * tileWidth - 18;
              const y = row * tileHeight - 30;
              this.createBackgroundTile(x, y, tileWidth, tileHeight);
            }
          }

          // Create miners in fixed positions
          this.createMiners();
        }

        private createMiners() {
          // Define fixed positions for miners - more spread out on sides
          const positions = [
            // Left side
            { x: this.scale.width * 0.1, y: this.scale.height * 0.2 },
            { x: this.scale.width * 0.15, y: this.scale.height * 0.5 },
            { x: this.scale.width * 0.1, y: this.scale.height * 0.8 },
            
            // Right side
            { x: this.scale.width * 0.9, y: this.scale.height * 0.2 },
            { x: this.scale.width * 0.85, y: this.scale.height * 0.5 },
            { x: this.scale.width * 0.9, y: this.scale.height * 0.8 },
            
            // Center (fewer miners)
            { x: this.scale.width * 0.5, y: this.scale.height * 0.3 },
            { x: this.scale.width * 0.5, y: this.scale.height * 0.7 },
            
            // Additional side miners
            { x: this.scale.width * 0.25, y: this.scale.height * 0.3 },
            { x: this.scale.width * 0.25, y: this.scale.height * 0.7 },
            { x: this.scale.width * 0.75, y: this.scale.height * 0.3 },
            { x: this.scale.width * 0.75, y: this.scale.height * 0.7 }
          ];

          positions.forEach((pos, index) => {
            const type = this.MINER_TYPES[index % this.MINER_TYPES.length];
            const config = MINER_CONFIGS[type];
            
            const sprite = this.add.sprite(pos.x, pos.y, `miner_${type}_spritesheet`)
              .setScale(1.5)
              .setOrigin(0.5, 0.5)
              .play(`miner_${type}_anim`);

            this.miners.push({ sprite });
          });
        }

        private createBackgroundTile(x: number, y: number, width: number, height: number): void {
          const sprite = this.add.sprite(x, y, 'background_spritesheet')
            .setDisplaySize(width, height)
            .setOrigin(0, 0)
            .play('background_anim');
            
          this.backgroundSprites.push(sprite);
        }
      }

      const config = {
        type: Phaser.AUTO,
        parent: 'hero-background',
        width: window.innerWidth,
        height: window.innerHeight,
        transparent: true,
        scene: HeroScene,
        scale: {
          mode: Phaser.Scale.RESIZE,
          autoCenter: Phaser.Scale.CENTER_BOTH,
          width: window.innerWidth,
          height: window.innerHeight
        },
        render: {
          pixelArt: true,
          antialias: false,
          powerPreference: 'high-performance'
        },
        backgroundColor: '#00000000'
      };

      gameRef.current = new Phaser.Game(config);
      setIsLoading(false);
    });

    return () => {
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, []);

  if (isLoading) {
    return (
      <div 
        id="hero-background" 
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          zIndex: 0,
          pointerEvents: 'none',
          background: 'url(/game/grid.png)',
          backgroundSize: '350px 300px',
          backgroundRepeat: 'repeat',
          opacity: 0.8
        }}
      />
    );
  }

  return (
    <div 
      id="hero-background" 
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
        pointerEvents: 'none'
      }}
    />
  );
} 