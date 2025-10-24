// FacilityRoom.js
import { Scene } from 'phaser';
import { JUKEBOX_POSITIONS, JUKEBOX_HITBOX_POSITIONS, GENERATOR_POSITIONS } from './Config';
import { SizeConfig } from './types';

interface MusicState {
  music: {
    isPlaying: boolean;
  };
}

class FacilityRoom {
  private scene: Scene;
  private facilityId: number;
  private sizeConfig: SizeConfig;
  private jukeboxSprite: Phaser.GameObjects.Sprite | null;

  constructor(scene: Scene, facilityId: number, sizeConfig: SizeConfig) {
    this.scene = scene;
    this.facilityId = facilityId;
    this.sizeConfig = sizeConfig;
    this.jukeboxSprite = null;
    
    // Subscribe to music state changes
    // this.subscribeToMusicChanges();
  }

  create(): void {
    // Create facility background
    const facilityImage = this.scene.add.image(0, 0, `facility_${this.facilityId}`);
    facilityImage.setOrigin(0, 0);
    facilityImage.setDisplaySize(this.sizeConfig.roomWidth, this.sizeConfig.roomHeight);
    
    // Draw jukebox and hitbox
    // this.drawJukebox();
    // this.drawJukeboxHitbox();
    
    // Draw generator for facility 6
    /* if (this.facilityId === 6 || this.facilityId === 7) {
      this.drawGenerator();
    } */
  }

  private drawJukebox(): void {
    const { x, y } = JUKEBOX_POSITIONS[this.facilityId] || JUKEBOX_POSITIONS[1];
    this.jukeboxSprite = this.scene.add.sprite(1 * x, 1 * y, 'jukebox_spritesheet');
    this.jukeboxSprite.setOrigin(0, 0);
  }

  private drawGenerator(): void {
    // Get generator position for facility 6
    const { x, y } = this.facilityId !== 6 
      ? GENERATOR_POSITIONS[6] 
      : GENERATOR_POSITIONS[this.facilityId];
    
    // Create generator sprite
    const generatorSprite = this.scene.add.sprite(1 * x, 1 * y, 'generator_spritesheet');
    generatorSprite.setOrigin(0, 0);
    
    // Start animation after a delay
    setTimeout(() => {
      generatorSprite.play('generator_animation');

      this.jukeboxSprite?.play('jukebox_animation');
    }, 1000);
  }

  private drawJukeboxHitbox(): void {
    const { x, y } = JUKEBOX_HITBOX_POSITIONS[this.facilityId] || JUKEBOX_HITBOX_POSITIONS[1];
    
    // Create interactive hitbox for jukebox
    const hitbox = this.scene.add.rectangle(1 * x, 1 * y, 36, 54);
    hitbox.setOrigin(0, 0);
    hitbox.setInteractive();
    
    // Add interactivity
    hitbox.on('pointerover', () => {
      this.scene.input.setDefaultCursor('pointer');
    });
    
    hitbox.on('pointerout', () => {
      this.scene.input.setDefaultCursor('default');
    });
    
    // hitbox.on('pointerdown', this.handleJukeboxClickPrivate.bind(this));
  }

  private handleJukeboxClickPrivate(): void {
    // Open the MP3 player modal
    try {
      /* const store = require('../store').default; // Adjust the path as needed
      store.getState().setModalState({
        type: 'mp3_player'
      }); */
    } catch (error) {
      console.error('Failed to open MP3 player:', error);
    }
  }

  private subscribeToMusicChanges(): void {
    try {
      /* const musicStore = require('../store/music').default; // Adjust the path as needed
      
      musicStore.subscribe((state: MusicState) => {
        if (state.music.isPlaying) {
          // Play jukebox animation when music is playing
          this.jukeboxSprite?.play('jukebox_animation');
        } else {
          // Stop animation and reset to first frame when music stops
          this.jukeboxSprite?.stop();
          this.jukeboxSprite?.setFrame(0);
        }
      }); */
    } catch (error) {
      console.error('Failed to subscribe to music changes:', error);
    }
  }
}

export default FacilityRoom; 