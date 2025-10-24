// PhaserGameScene.js
import * as Phaser from 'phaser';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import { 
  TILE_POSITIONS, 
  CAMERA_CONFIGS, 
  getSizeConfig,
  ANIMATION_CONFIGS,
  MINER_CONFIGS,
  FACILITY_SIZES,
  FACILITY_GRIDS,
  getFacilityGridConfig
} from './Config';
import { 
  Tile, 
  CameraConfig,
  SceneConfig,
  SizeConfig
} from './types';
import BackgroundManager from './BackgroundManager';
import FacilityRoom from './FacilityRoom';
import TileManager from './TileManager';
import GlowEffect from './GlowEffect';

interface Pointer {
  x: number;
  y: number;
}

class IsometricScene extends Phaser.Scene {
  private selectedTile: Tile | null;
  private setSelectedTile: (tile: Tile | null) => void;
  private occupiedTiles: Tile[];
  private currentFacility: number;
  private isGridVisible: boolean;
  private setSceneIsReady: (ready: boolean) => void;
  private sizeConfig: SizeConfig;
  private prevSelectedTile: Tile | null;
  private room: any;
  private tileManager: any;
  private glowEffect: any;
  private background: any;
  private isDragging: boolean;
  private lastPointerPosition: { x: number; y: number } | null;
  private isModalOpen: boolean;
  
  // Video recording properties
  private mediaRecorder: MediaRecorder | null;
  private recordedChunks: Blob[];
  private isRecording: boolean;
  private canvas: HTMLCanvasElement | null;
  private logoImage: HTMLImageElement | null;
  private overlayCanvas: HTMLCanvasElement | null;
  private overlayContext: CanvasRenderingContext2D | null;
  private ffmpeg: FFmpeg | null;
  private ffmpegLoaded: boolean;

  constructor(config: SceneConfig) {
    super('IsometricScene');
    
    // Initialize properties from config
    this.selectedTile = config.selectedTile;
    this.setSelectedTile = config.setSelectedTile;
    this.occupiedTiles = config.occupiedTiles;
    this.currentFacility = config.currentFacility;
    this.isGridVisible = config.isGridVisible;
    this.setSceneIsReady = config.setSceneIsReady;
    this.sizeConfig = getSizeConfig(this.currentFacility, 1);
    
    // Initialize internal properties
    this.prevSelectedTile = null;
    this.room = null;
    this.tileManager = null;
    this.glowEffect = null;
    this.background = null;
    this.isDragging = false;
    this.lastPointerPosition = null;
    this.isModalOpen = false;
    
    // Initialize video recording properties
    this.mediaRecorder = null;
    this.recordedChunks = [];
    this.isRecording = false;
    this.canvas = null;
    this.logoImage = null;
    this.overlayCanvas = null;
    this.overlayContext = null;
    this.ffmpeg = null;
    this.ffmpegLoaded = false;
  }

  preload() {
    // Load all assets
    this.loadAssets();
  }

  create() {
    // Create background
    this.createBackground();
    
    // Create facility room
    this.createRoom();
    
    // Create tile manager
    this.createTileManager();
    
    // Create glow effect
    this.createGlowEffect();
    
    // Create animations
    this.createAnimations();
    
    // Create tiles based on facility level
    this.createTiles(this.currentFacility);
    
    // Update occupied tiles
    this.updateOccupiedTiles(this.occupiedTiles);
    
    // Setup camera
    this.setupCamera();
    
    // Initialize video recording overlay
    this.initializeVideoOverlay();
    
    // Scene is ready
    this.setSceneIsReady(true);
    
    // Setup interaction for the highest facility level
    this.setupAdvancedInteraction();
  }

  loadAssets() {
    // Load basic images
    this.load.image('background', '/game/grid.png');
    this.load.image('square', '/game/square.png');
    
    // Load facility images
    for (let i = 1; i <= Object.keys(FACILITY_SIZES).length; i++) {
      this.load.image(`facility_${i}`, `/game/rooms/room${i}.png`);
    }
    
    // Load miner images
    for (let i = 1; i <= Object.keys(MINER_CONFIGS).length; i++) {
      this.load.image(`miner_${i}`, `/game/miners/${i}.png`);
      this.load.spritesheet(`miner_${i}_spritesheet`, `/game/miners/${i}_spritesheet.png`, {
        frameWidth: MINER_CONFIGS[i].width,
        frameHeight: MINER_CONFIGS[i].height
      });
    }
    
    // Load other spritesheets
    this.load.spritesheet('background_spritesheet', '/game/grid_spritesheet.png', {
      frameWidth: 360,
      frameHeight: 300,
      spacing: 4
    });
    
    /* this.load.spritesheet('jukebox_spritesheet', 'https://www.bigcoin.tech/game/jukebox_spritesheet.png', {
      frameWidth: 28,
      frameHeight: 56
    }); */
    
    /* this.load.spritesheet('generator_spritesheet', 'https://www.bigcoin.tech/game/generator_spritesheet.png', {
      frameWidth: 66,
      frameHeight: 56
    }); */
  }

  createBackground() {
    this.background = new BackgroundManager(this);
    this.background.create();
  }

  createRoom() {
    this.room = new FacilityRoom(this, this.currentFacility, this.sizeConfig);
    this.room.create();
  }

  createTileManager() {
    this.tileManager = new TileManager(
      this,
      this.sizeConfig,
      this.handleTileSelection.bind(this),
      this.currentFacility
    );
  }

  createGlowEffect() {
    this.glowEffect = new GlowEffect(this, this.sizeConfig);
  }

  createAnimations() {
    // Create animations for all miners
    for (let i = 1; i <= 29; i++) {
      try {
        // Check if spritesheet exists in cache
        const key = `miner_${i}_spritesheet`;
        const texture = this.textures.get(key);
        
        if (!texture || texture.key === '__MISSING') {
          console.warn(`Spritesheet not loaded for miner ${i}, skipping animation`);
          continue;
        }
        
        // Get frame data to check if we have enough frames
        const frameData = texture.getFrameNames();
        if (!frameData || frameData.length === 0) {
          console.warn(`No frame data for miner ${i}, skipping animation`);
          continue;
        }
        
        // Set appropriate frame rate for each miner type
        const frameRate = ANIMATION_CONFIGS[`miner_${i}`]?.frameRate || 11;
        
        // Find the number of frames available
        const numFrames = this.textures.get(key).frameTotal;
        const endFrame = Math.min(15, numFrames - 1); // Use up to 16 frames or as many as are available
        
        this.anims.create({
          key: `miner_${i}_anim`,
          frames: this.anims.generateFrameNumbers(key, {
            start: 0,
            end: endFrame
          }),
          frameRate,
          repeat: -1,
          hideOnComplete: false,
          yoyo: false
        });
      } catch (e) {
        console.warn(`Failed to create animation for miner ${i}:`, e);
      }
    }
    
    // Create jukebox animation
    /* try {
      if (this.textures.exists('jukebox_spritesheet')) {
        this.anims.create({
          key: 'jukebox_animation',
          frames: this.anims.generateFrameNumbers('jukebox_spritesheet', {
            start: 0,
            end: Math.min(15, this.textures.get('jukebox_spritesheet').frameTotal - 1)
          }),
          frameRate: 8,
          repeat: -1,
          hideOnComplete: false,
          yoyo: false
        });
      }
    } catch (e) {
      console.warn('Failed to create jukebox animation:', e);
    } */
    
    // Create generator animation
    try {
      if (this.textures.exists('generator_spritesheet')) {
        this.anims.create({
          key: 'generator_animation',
          frames: this.anims.generateFrameNumbers('generator_spritesheet', {
            start: 0,
            end: Math.min(15, this.textures.get('generator_spritesheet').frameTotal - 1)
          }),
          frameRate: 13,
          repeat: -1,
          hideOnComplete: false,
          yoyo: false
        });
      }
    } catch (e) {
      console.warn('Failed to create generator animation:', e);
    }
  }

  createTiles(facilityLevel: number) {
    if (!this.tileManager) return;
    
    // Get the grid configuration for this facility level
    const gridConfig = getFacilityGridConfig(facilityLevel);
    
    console.log(`Creating ${gridConfig.totalTiles} tiles for facility level ${facilityLevel} (${gridConfig.width}x${gridConfig.height})`);
    
    // Create tiles based on the grid configuration
    for (let x = 0; x < gridConfig.width; x++) {
      for (let y = 0; y < gridConfig.height; y++) {
        this.tileManager.createTile(x, y);
      }
    }
  }

  setupCamera() {
    const camera = this.cameras.main;
    const { roomWidth, roomHeight } = this.sizeConfig;
    const cameraConfig = (CAMERA_CONFIGS as Record<number, CameraConfig>)[this.currentFacility] || CAMERA_CONFIGS[1];
    
    // Calculate zoom level
    const zoomX = camera.width / roomWidth * cameraConfig.zoomXMultiplier;
    const zoomY = camera.height / roomHeight * cameraConfig.zoomYMultiplier;
    camera.setZoom(Math.min(zoomX, zoomY));
    
    // Center camera
    camera.centerOn(roomWidth / 2, roomHeight / 2);
    
    // Set bounds
    camera.setBounds(
      -roomWidth * cameraConfig.xOffsetMultiplier,
      -roomHeight * cameraConfig.yOffsetMultiplier,
      roomWidth * 1.1,
      roomHeight * 1.1
    );
  }

  setupAdvancedInteraction() {
    // Setup mouse wheel zoom
    this.input.on('wheel', (event: Phaser.Input.Pointer, gameObjects: Phaser.GameObjects.GameObject[], deltaX: number, deltaY: number, deltaZ: number) => {
      const camera = this.cameras.main;
      const zoom = camera.zoom;
      
      if (deltaY > 0) {
        camera.setZoom(Math.max(zoom - 0.1, 2));
      } else {
        camera.setZoom(Math.min(zoom + 0.1, 3.25));
      }
    });
    
    // Setup drag to pan
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
      if (this.isModalOpen) {
        return;
      }
      
      if (currentlyOver.length === 0) {
        // Clear tile selection when clicking outside tiles
        this.setSelectedTile(null);
        
        this.isDragging = true;
        this.lastPointerPosition = {
          x: pointer.x,
          y: pointer.y
        };
      }
    });
    
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.isModalOpen) {
        return;
      }
      
      if (this.isDragging && this.lastPointerPosition) {
        const camera = this.cameras.main;
        const deltaX = pointer.x - this.lastPointerPosition.x;
        const deltaY = pointer.y - this.lastPointerPosition.y;
        
        camera.scrollX -= deltaX / camera.zoom;
        camera.scrollY -= 1.5 * deltaY / camera.zoom;
        
        this.lastPointerPosition = {
          x: pointer.x,
          y: pointer.y
        };
      }
    });
    
    this.input.on('pointerup', () => {
      this.isDragging = false;
    });
    
    // Extend camera bounds
    const bounds = this.cameras.main.getBounds();
    this.cameras.main.setBounds(bounds.x, bounds.y, bounds.width, bounds.height * 1.25);
  }

  handleTileSelection(tile: Tile) {
    console.log('handleTileSelection called with tile:', tile);
    
    // Always call setSelectedTile with the new tile
    // The React component will handle the logic of whether to select or deselect
    this.setSelectedTile(tile);
  }

  updateOccupiedTiles(newOccupiedTiles: Tile[]) {
    if (!this.tileManager) {
      console.warn('TileManager not initialized yet, skipping updateOccupiedTiles');
      return;
    }
    
    try {
      console.log('Updating occupied tiles in scene:', newOccupiedTiles);
      
      // Create maps of current and new occupied tiles for efficient lookup
      const currentTilesMap = new Map(
        this.occupiedTiles.map(tile => [`${tile.x},${tile.y}`, tile])
      );
      
      const newTilesMap = new Map(
        newOccupiedTiles.map(tile => [`${tile.x},${tile.y}`, tile])
      );
      
      // Remove miners that are no longer present or have changed
      this.occupiedTiles.forEach(tile => {
        const key = `${tile.x},${tile.y}`;
        const newTile = newTilesMap.get(key);
        
        if (!newTile || newTile.minerType !== tile.minerType) {
          this.tileManager.removeMinerFromTile(tile.x, tile.y);
        }
      });
      
      // Add or update miners
      newOccupiedTiles.forEach(tile => {
        const key = `${tile.x},${tile.y}`;
        const currentTile = currentTilesMap.get(key);
        
        if (!currentTile || currentTile.minerType !== tile.minerType) {
          this.tileManager.addMinerToTile(tile.x, tile.y, tile.minerType);
        }
      });
      
      // Update reference
      this.occupiedTiles = [...newOccupiedTiles]; // Create a copy to avoid reference issues
    } catch (error) {
      console.error('Error updating occupied tiles in scene:', error);
    }
  }

  updateSelectedTile(newTile: Tile | null, prevTile: Tile | null) {
    this.prevSelectedTile = prevTile;
    this.selectedTile = newTile;
    
    // Clear existing glow effect
    this.glowEffect?.clear();
    
    // Apply glow to new tile if selected
    if (this.selectedTile) {
      this.glowEffect?.apply(this.selectedTile);
    }
  }

  updateGridVisibility(isVisible: boolean) {
    // Short-circuit if the state hasn't changed
    if (this.isGridVisible === isVisible) {
      return;
    }
    
    console.log('Updating grid visibility:', isVisible);
    this.isGridVisible = isVisible;
    
    // Update tile visibility with a smooth transition
    if (this.tileManager) {
      try {
        const tiles = this.tileManager.getAllTiles();
        
        // If there are tiles, animate their visibility change
        if (tiles.length > 0) {
          // First set them all to the target visibility immediately
          // to prevent flicker if scene needs to redraw
          this.tileManager.setTilesVisibility(isVisible);
          
          // Then animate them with a smooth transition if needed
          // Commented out for now as it might cause issues
          /*
          tiles.forEach((container, index) => {
            if (container.tileSquare) {
              // Stagger the animations slightly for a nicer effect
              this.tweens.add({
                targets: container.tileSquare,
                alpha: isVisible ? 1 : 0,
                duration: 100,
                ease: 'Linear',
                delay: index * 10
              });
            }
          });
          */
        }
      } catch (error) {
        console.error('Error updating tile visibility:', error);
        // Fallback to direct update if animation fails
        this.tileManager.setTilesVisibility(isVisible);
      }
    }
    
    // Update glow effect
    if (isVisible) {
      if (this.selectedTile) {
        try {
          this.glowEffect?.apply(this.selectedTile);
        } catch (error) {
          console.error('Error applying glow effect:', error);
        }
      }
    } else {
      try {
        this.glowEffect?.clear();
      } catch (error) {
        console.error('Error clearing glow effect:', error);
      }
    }
  }

  // Video Recording Methods
  
  initializeVideoOverlay() {
    // Create logo image
    this.logoImage = new Image();
    this.logoImage.crossOrigin = 'anonymous';
    this.logoImage.src = '/logo.svg';
    
    // Create overlay canvas that matches the game canvas size
    this.overlayCanvas = document.createElement('canvas');
    this.overlayContext = this.overlayCanvas.getContext('2d');
    
    // Set canvas size to match game canvas
    const gameCanvas = this.game.canvas;
    if (gameCanvas) {
      this.overlayCanvas.width = gameCanvas.width;
      this.overlayCanvas.height = gameCanvas.height;
    }
    
    // Initialize FFmpeg for video conversion
    this.initializeFFmpeg();
  }

  private async initializeFFmpeg() {
    try {
      this.ffmpeg = new FFmpeg();
      
      // Load FFmpeg with CDN URLs
      const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';
      await this.ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
      });
      
      this.ffmpegLoaded = true;
      console.log('FFmpeg loaded successfully');
    } catch (error) {
      console.error('Failed to load FFmpeg:', error);
      this.ffmpegLoaded = false;
    }
  }

  private async convertWebMToMP4(webmBlob: Blob): Promise<Blob> {
    if (!this.ffmpeg || !this.ffmpegLoaded) {
      console.warn('FFmpeg not loaded, creating MP4 blob with WebM data');
      // Return a blob with MP4 type even though it's WebM data
      // This ensures the file gets downloaded with .mp4 extension
      return new Blob([webmBlob], { type: 'video/mp4' });
    }

    try {
      console.log('Converting WebM to MP4...');
      
      // Write the WebM file to FFmpeg's virtual file system
      await this.ffmpeg.writeFile('input.webm', await fetchFile(webmBlob));
      
      // Convert WebM to MP4
      await this.ffmpeg.exec([
        '-i', 'input.webm',
        '-c:v', 'libx264',
        '-preset', 'fast',
        '-crf', '23',
        '-c:a', 'aac',
        '-b:a', '128k',
        'output.mp4'
      ]);
      
      // Read the converted MP4 file
      const mp4Data = await this.ffmpeg.readFile('output.mp4');
      
      // Clean up temporary files
      await this.ffmpeg.deleteFile('input.webm');
      await this.ffmpeg.deleteFile('output.mp4');
      
      // Create blob from the MP4 data
      const mp4Blob = new Blob([mp4Data], { type: 'video/mp4' });
      console.log('Successfully converted WebM to MP4');
      
      return mp4Blob;
    } catch (error) {
      console.error('Error converting WebM to MP4:', error);
      // Return a blob with MP4 type even though it's WebM data
      return new Blob([webmBlob], { type: 'video/mp4' });
    }
  }

  private createVideoWithLogo(gameCanvas: HTMLCanvasElement): HTMLCanvasElement {
    if (!this.overlayCanvas || !this.overlayContext || !this.logoImage) {
      return gameCanvas;
    }

    // Clear the overlay canvas
    this.overlayContext.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
    
    // Draw the game canvas onto the overlay canvas
    this.overlayContext.drawImage(gameCanvas, 0, 0);
    
    // Calculate logo size and position (bottom-right corner)
    const logoX = this.overlayCanvas.width - 257 - 20; // 20px margin from right
    const logoY = this.overlayCanvas.height - 40 - 20; // 20px margin from bottom
    
    // Add semi-transparent background behind logo for better visibility
    this.overlayContext.fillStyle = 'rgba(0, 0, 0, 0.3)';
    this.overlayContext.fillRect(logoX - 10, logoY - 10, 257, 40);
    
    // Draw the logo
    this.overlayContext.drawImage(this.logoImage, logoX, logoY, 257, 40);
    
    return this.overlayCanvas;
  }

  startVideoRecording(duration: number = 5000): Promise<Blob> {
    return new Promise((resolve, reject) => {
      try {
        // Get the canvas element from Phaser
        this.canvas = this.game.canvas;
        
        if (!this.canvas) {
          reject(new Error('Canvas not found'));
          return;
        }

        // Wait for logo to load if it hasn't loaded yet
        if (this.logoImage && !this.logoImage.complete) {
          this.logoImage.onload = () => {
            this.startRecordingWithLogo(duration, resolve, reject);
          };
          this.logoImage.onerror = () => {
            console.warn('Logo failed to load, recording without logo');
            this.startRecordingWithoutLogo(duration, resolve, reject);
          };
        } else {
          this.startRecordingWithLogo(duration, resolve, reject);
        }
        
      } catch (error) {
        console.error('Error starting video recording:', error);
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
  }

  private startRecordingWithLogo(duration: number, resolve: (blob: Blob) => void, reject: (error: Error) => void) {
    try {
      // Create a stream with logo overlay
      const stream = this.createStreamWithLogo();
      
      // Reset recorded chunks
      this.recordedChunks = [];
      
      // Try MP4 first, fallback to WebM
      let mimeType = 'video/mp4;codecs=h264';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'video/webm;codecs=vp9';
        console.warn('MP4 not supported, falling back to WebM');
      }
      
      // Create MediaRecorder
      this.mediaRecorder = new MediaRecorder(stream, { mimeType });
      
      // Handle data available event
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.recordedChunks.push(event.data);
        }
      };
      
      // Handle recording stop
      this.mediaRecorder.onstop = async () => {
        const webmBlob = new Blob(this.recordedChunks, { type: mimeType });
        console.log('Recording stopped. Blob type:', webmBlob.type, 'MIME type used:', mimeType);
        
        // Convert to MP4 if possible
        const finalBlob = await this.convertWebMToMP4(webmBlob);
        this.isRecording = false;
        resolve(finalBlob);
      };
      
      // Start recording
      this.mediaRecorder.start();
      this.isRecording = true;
      
      console.log(`Started recording for ${duration}ms with logo overlay`);
      
      // Stop recording after specified duration
      setTimeout(() => {
        this.stopVideoRecording();
      }, duration);
      
    } catch (error) {
      console.error('Error starting video recording with logo:', error);
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  }

  private startRecordingWithoutLogo(duration: number, resolve: (blob: Blob) => void, reject: (error: Error) => void) {
    try {
      // Create a stream from the canvas without logo
      const stream = this.canvas!.captureStream(30); // 30 FPS
      
      // Reset recorded chunks
      this.recordedChunks = [];
      
      // Try MP4 first, fallback to WebM
      let mimeType = 'video/mp4;codecs=h264';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'video/webm;codecs=vp9';
        console.warn('MP4 not supported, falling back to WebM');
      }
      
      // Create MediaRecorder
      this.mediaRecorder = new MediaRecorder(stream, { mimeType });
      
      // Handle data available event
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.recordedChunks.push(event.data);
        }
      };
      
      // Handle recording stop
      this.mediaRecorder.onstop = async () => {
        const webmBlob = new Blob(this.recordedChunks, { type: mimeType });
        console.log('Recording stopped. Blob type:', webmBlob.type, 'MIME type used:', mimeType);
        
        // Convert to MP4 if possible
        const finalBlob = await this.convertWebMToMP4(webmBlob);
        this.isRecording = false;
        resolve(finalBlob);
      };
      
      // Start recording
      this.mediaRecorder.start();
      this.isRecording = true;
      
      console.log(`Started recording for ${duration}ms without logo`);
      
      // Stop recording after specified duration
      setTimeout(() => {
        this.stopVideoRecording();
      }, duration);
      
    } catch (error) {
      console.error('Error starting video recording:', error);
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  }

  private createStreamWithLogo(): MediaStream {
    if (!this.canvas || !this.overlayCanvas) {
      throw new Error('Canvas not available for recording');
    }

    // Create a stream that continuously updates with logo overlay
    const stream = this.overlayCanvas.captureStream(30); // 30 FPS
    
    // Set up continuous rendering with logo
    const renderWithLogo = () => {
      if (this.isRecording && this.canvas && this.overlayCanvas) {
        this.createVideoWithLogo(this.canvas);
        requestAnimationFrame(renderWithLogo);
      }
    };
    
    // Start the rendering loop
    requestAnimationFrame(renderWithLogo);
    
    return stream;
  }
  
  /**
   * Stop the current video recording
   */
  stopVideoRecording(): void {
    if (this.mediaRecorder && this.isRecording) {
      this.mediaRecorder.stop();
      console.log('Stopped video recording');
    }
  }
  
  /**
   * Record and share a short video of the scene
   * @param duration - Duration in milliseconds (default: 3000ms = 3 seconds)
   */
  async recordAndShare(duration: number = 3000): Promise<void> {
    try {
      console.log('Starting scene recording...');
      
      // Record the video
      const videoBlob = await this.startVideoRecording(duration);
      
      // Create a shareable URL
      const videoUrl = URL.createObjectURL(videoBlob);
      
      // Check if Web Share API is supported
      if (navigator.share && navigator.canShare) {
        // Create a file from the blob - determine extension based on type
        const extension = videoBlob.type.includes('mp4') ? 'mp4' : 'webm';
        const videoFile = new File([videoBlob], `mining-scene.${extension}`, { type: videoBlob.type });
        
        if (navigator.canShare({ files: [videoFile] })) {
          await navigator.share({
            title: 'My Mining Facility',
            text: 'Check out my mining setup!',
            files: [videoFile]
          });
          return;
        }
      }
      
      // Fallback: Show sharing options
      this.showSharingOptions(videoBlob);
      
    } catch (error) {
      console.error('Error recording and sharing video:', error);
      throw error;
    }
  }
  
  /**
   * Show sharing options modal/menu
   */
  private showSharingOptions(videoBlob: Blob): void {
    // Create sharing options overlay
    const overlay = document.createElement('div');
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.8);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 10000;
      font-family: Arial, sans-serif;
    `;
    
    const modal = document.createElement('div');
    modal.style.cssText = `
      background: white;
      padding: 30px;
      border-radius: 12px;
      text-align: center;
      max-width: 400px;
      width: 90%;
    `;
    
    modal.innerHTML = `
      <h3 style="margin-top: 0; color: #333;">Share Your Mining Facility</h3>
      <p style="color: #666; margin-bottom: 25px;">Choose how you'd like to share your video:</p>
      <div style="display: flex; flex-direction: column; gap: 12px;">
        <button id="shareX" style="
          background: #1DA1F2;
          color: white;
          border: none;
          padding: 12px 20px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 16px;
          font-weight: bold;
        ">🐦 Share on X (Twitter)</button>
        <button id="downloadVideo" style="
          background: #4CAF50;
          color: white;
          border: none;
          padding: 12px 20px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 16px;
        ">📥 Download Video</button>
        <button id="copyLink" style="
          background: #FF9800;
          color: white;
          border: none;
          padding: 12px 20px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 16px;
        ">🔗 Copy Link</button>
        <button id="closeModal" style="
          background: #f44336;
          color: white;
          border: none;
          padding: 8px 16px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 14px;
          margin-top: 10px;
        ">✕ Close</button>
      </div>
    `;
    
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    
    // Create a temporary URL for the video
    const videoUrl = URL.createObjectURL(videoBlob);
    
    // Handle X (Twitter) sharing
    document.getElementById('shareX')?.addEventListener('click', () => {
      this.shareOnX(videoBlob);
      document.body.removeChild(overlay);
      URL.revokeObjectURL(videoUrl);
    });
    
    // Handle download
    document.getElementById('downloadVideo')?.addEventListener('click', () => {
      this.downloadVideo(videoBlob, 'mining-facility');
      document.body.removeChild(overlay);
      URL.revokeObjectURL(videoUrl);
    });
    
    // Handle copy link
    document.getElementById('copyLink')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(videoUrl);
        alert('Video link copied to clipboard!');
      } catch (err) {
        console.error('Failed to copy link:', err);
        alert('Failed to copy link');
      }
      document.body.removeChild(overlay);
    });
    
    // Handle close
    document.getElementById('closeModal')?.addEventListener('click', () => {
      document.body.removeChild(overlay);
      URL.revokeObjectURL(videoUrl);
    });
    
    // Close on overlay click
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        document.body.removeChild(overlay);
        URL.revokeObjectURL(videoUrl);
      }
    });
  }
  
  /**
   * Share on X (Twitter)
   */
  private async shareOnX(videoBlob: Blob): Promise<void> {
    try {
      // For X.com, we need to upload the video first or share a link
      // Since X requires authentication for video uploads, we'll share text with a call-to-action
      
      const text = encodeURIComponent(
        "🚀 Check out my epic mining facility! ⛏️💎\n\n" +
        "Building the future of crypto mining, one block at a time! 🔥\n\n" +
        "#CryptoMining #Blockchain #Web3 #Mining #Crypto"
      );
      
      // Option 1: Share text only (immediate)
      const twitterUrl = `https://twitter.com/intent/tweet?text=${text}`;
      window.open(twitterUrl, '_blank', 'width=550,height=420');
      
      // Option 2: Also try to upload video if possible (requires more complex implementation)
      // For now, we'll download the video and prompt user to upload manually
      this.downloadVideo(videoBlob, 'mining-facility-for-twitter');
      
      // Show instructions
      setTimeout(() => {
        alert(
          '📱 Video downloaded! \n\n' +
          'To share the video on X:\n' +
          '1. The tweet composer is now open\n' +
          '2. Click the media button (📷) in the tweet\n' +
          '3. Upload the downloaded video file\n' +
          '4. Add your personal message and tweet!'
        );
      }, 1000);
      
    } catch (error) {
      console.error('Error sharing on X:', error);
      throw error;
    }
  }
  
  /**
   * Download the video file
   */
  private downloadVideo(blob: Blob, filename: string): void {
    console.log('Download video called with:', { filename, blobType: blob.type });
    
    // Determine the correct file extension based on the blob type
    let finalFilename = filename;
    if (blob.type.includes('mp4')) {
      finalFilename = filename.includes('.') ? filename.replace(/\.[^.]+$/, '.mp4') : `${filename}.mp4`;
    } else if (blob.type.includes('webm')) {
      finalFilename = filename.includes('.') ? filename.replace(/\.[^.]+$/, '.webm') : `${filename}.webm`;
    } else {
      // Default to mp4 if type is unclear
      finalFilename = filename.includes('.') ? filename : `${filename}.mp4`;
    }
    
    console.log('Final filename:', finalFilename);
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = finalFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    console.log('Video downloaded:', finalFilename);
  }
  
  /**
   * Take a screenshot of the current scene
   */
  takeScreenshot(): string {
    if (!this.canvas) {
      this.canvas = this.game.canvas;
    }
    
    if (this.canvas) {
      return this.canvas.toDataURL('image/png');
    }
    
    throw new Error('Canvas not available for screenshot');
  }
  
  /**
   * Share screenshot on X (Twitter)
   */
  async shareScreenshotOnX(): Promise<void> {
    try {
      const dataUrl = this.takeScreenshot();
      
      // Convert to blob
      const response = await fetch(dataUrl);
      const blob = await response.blob();
      
      // Download the image for manual upload
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mining-facility-screenshot.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      // Open Twitter with pre-filled text
      const text = encodeURIComponent(
        "⛏️ My mining facility is looking incredible! 🚀\n\n" +
        "The future of crypto mining is here! 💎⚡\n\n" +
        "#CryptoMining #Blockchain #Web3 #Mining"
      );
      
      const twitterUrl = `https://twitter.com/intent/tweet?text=${text}`;
      window.open(twitterUrl, '_blank', 'width=550,height=420');
      
      // Show instructions
      setTimeout(() => {
        alert(
          '📸 Screenshot downloaded!\n\n' +
          'To share on X:\n' +
          '1. The tweet composer is now open\n' +
          '2. Click the media button (📷)\n' +
          '3. Upload the downloaded screenshot\n' +
          '4. Tweet away! 🚀'
        );
      }, 1000);
      
    } catch (error) {
      console.error('Error sharing screenshot on X:', error);
      throw error;
    }
  }
  
  /**
   * Share a screenshot of the scene (general sharing)
   */
  async shareScreenshot(): Promise<void> {
    try {
      const dataUrl = this.takeScreenshot();
      
      // Convert data URL to blob
      const response = await fetch(dataUrl);
      const blob = await response.blob();
      
      // Check if Web Share API is supported
      if (navigator.share && navigator.canShare) {
        const imageFile = new File([blob], 'mining-facility.png', { type: 'image/png' });
        
        if (navigator.canShare({ files: [imageFile] })) {
          await navigator.share({
            title: 'My Mining Facility',
            text: 'Check out my mining setup!',
            files: [imageFile]
          });
          return;
        }
      }
      
      // Fallback: Download the image
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mining-facility.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
    } catch (error) {
      console.error('Error sharing screenshot:', error);
      throw error;
    }
  }

  setModalOpen(isOpen: boolean) {
    this.isModalOpen = isOpen;
    // Also stop dragging if modal opens while dragging
    if (isOpen) {
      this.isDragging = false;
    }
  }
}

export default IsometricScene; 