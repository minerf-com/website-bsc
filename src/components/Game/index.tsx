import { useRef, useState, useEffect, useMemo } from 'react';
import styled from 'styled-components';
import * as Phaser from 'phaser';
import Button from '@/components/Button';
import IsometricScene from './Scene';
import { SCREEN_SIZES, getScreenSizeByBreakpoint } from './Config';
import { Tile } from './types';

// Constants for game state
const MAX_FACILITY_LEVEL = 7;

interface NoFacilityViewProps {
  onBuyFacility: () => void;
}

interface GridToggleButtonProps {
  onClick: () => void;
  isVisible: boolean;
}

interface UpgradeButtonProps {
  onClick: () => void;
  showUpgradeButton: boolean;
  timeInSeconds: number;
  timeInMinutes: number;
  showToast: (message: string, type: string) => void;
}

interface GameProps {
  hasFacility: boolean;
  minerLayout?: Tile[];
  facilityLevel: number;
  onTileSelect: (x: number, y: number) => void;
  isModalOpen?: boolean;
}

interface ModalState {
  type: string;
}

interface StoreState {
  selectedTile: Tile | null;
}

interface Store {
  subscribe: (callback: (state: StoreState, prevState: StoreState) => void) => () => void;
}

// Empty Facility View component
const NoFacilityView: React.FC<NoFacilityViewProps> = ({ onBuyFacility }) => {
  return (
    <NoFacilityContainer>
      <NoFacilityContent>
        <NoFacilityHeader>YOU DONT HAVE A SPACE TO MINE!</NoFacilityHeader>
        <BuyFacilityButton onClick={onBuyFacility}>Buy Facility</BuyFacilityButton>
      </NoFacilityContent>
    </NoFacilityContainer>
  );
};

// Button to toggle grid visibility
const GridToggleButton: React.FC<GridToggleButtonProps> = ({ onClick, isVisible }) => (
  <Button 
    onClick={onClick}
    secondary
    style={{
      padding: 0,
      minWidth: '50px',
      fontSize: '12px',
    }}
  >
    Grid
  </Button>
);

// Share button component
interface ShareButtonProps {
  onClick: () => void;
  isLoading?: boolean;
}

const XShareButton: React.FC<ShareButtonProps> = ({ onClick, isLoading = false }) => (
  <Button 
    onClick={onClick}
    secondary
    small
    disabled={isLoading}
  >
    {isLoading ? 'Recording...' : 'Download Video'}
  </Button>
);

// Main Phaser Game Component
const Game: React.FC<GameProps> = ({ hasFacility, minerLayout = [], facilityLevel, onTileSelect, isModalOpen = false }) => {
  // Game related refs and state
  const gameRef = useRef<Phaser.Game | null>(null);
  const [sceneIsReady, setSceneIsReady] = useState(false);
  const [gridVisible, setGridVisible] = useState(true);
  const [selectedTile, setSelectedTile] = useState<Tile | null>(null);
  const [screenSizeIndex, setScreenSizeIndex] = useState(2);
  const [isRecording, setIsRecording] = useState(false);
  
  // Use a ref to store the latest onTileSelect callback to avoid stale closures
  const onTileSelectRef = useRef(onTileSelect);
  
  // Update the ref whenever onTileSelect changes
  useEffect(() => {
    onTileSelectRef.current = onTileSelect;
  }, [onTileSelect]);
  
  // Use useMemo to stabilize the occupiedTiles reference
  const occupiedTiles = useMemo(() => {
    return minerLayout || [];
  }, [minerLayout]);
  
  // Store reference to scene for updates
  const sceneRef = useRef<IsometricScene | null>(null);
  
  // Mock values for state from store - in a real app these would come from actual stores
  const breakpoint = 1000; // From responsive store
  const timeInSeconds = 0; // From timer store
  const timeInMinutes = 0; // From timer store
  
  // Mock functions
  const setModalState = (state: ModalState) => console.log('Opening modal:', state);
  const showToast = (message: string, type: string) => console.log(`Toast ${type}:`, message);
  const canUpgradeFacility = facilityLevel < MAX_FACILITY_LEVEL - 1;
  
  // Handle share functionality
  const handleShare = async () => {
    if (!gameRef.current || !sceneIsReady || isRecording) {
      if (isRecording) {
        showToast('Recording already in progress', 'warning');
      } else {
        showToast('Game not ready for sharing', 'error');
      }
      return;
    }
    
    try {
      setIsRecording(true);
      const scene = gameRef.current.scene.getScene('IsometricScene') as IsometricScene;
      if (scene && 'recordAndShare' in scene) {
        showToast('Recording video...', 'info');
        
        // Record the video
        const videoBlob = await (scene as any).startVideoRecording(3000); // 3 second video
        
        showToast('Converting to MP4...', 'info');
        
        // Share directly on X
        await (scene as any).downloadVideo(videoBlob, 'mining-room');
        
        showToast('Video downloaded successfully!', 'success');
      } else {
        throw new Error('Scene not found or sharing not supported');
      }
    } catch (error) {
      console.error('Error sharing video:', error);
      showToast('Failed to create video', 'error');
    } finally {
      setIsRecording(false);
    }
  };
  
  // Update screen size based on breakpoint
  useEffect(() => {
    if (breakpoint < 800) setScreenSizeIndex(0);
    else if (breakpoint < 1200) setScreenSizeIndex(1);
    else if (breakpoint < 1600) setScreenSizeIndex(2);
    else setScreenSizeIndex(3);
  }, [breakpoint]);

  // Initialize Phaser game
  useEffect(() => {
    if (!hasFacility) return;
    
    console.log('Initializing game with facility level:', facilityLevel);
    
    // Reset scene readiness
    setSceneIsReady(false);
    
    let cleanupDone = false;
    
    // Create scene configuration - Don't pass gridVisible as a prop to avoid re-renders
    const sceneConfig = {
      selectedTile,
      setSelectedTile: (tile: Tile | null) => {
        // Handle selection/deselection logic
        if (tile && selectedTile && tile.tileX === selectedTile.tileX && tile.tileY === selectedTile.tileY) {
          // Deselect if clicking on the same tile
          setSelectedTile(null);
          onTileSelectRef.current(-1, -1); // Signal to clear selection
        } else {
          // Select new tile
          setSelectedTile(tile);
          if (tile) {
            onTileSelectRef.current(tile.tileX, tile.tileY);
          } else {
            onTileSelectRef.current(-1, -1); // Signal to clear selection
          }
        }
      },
      setSceneIsReady: (ready: boolean) => {
        console.log('Scene is ready:', ready);
        if (!cleanupDone) {
          setSceneIsReady(ready);
        }
      },
      occupiedTiles: [], // Start with empty, we'll update in a separate effect
      currentFacility: facilityLevel,
      isGridVisible: true // Always start with grid visible, we'll update it separately
    };

    // Create Phaser scene with configuration
    const scene = new IsometricScene(sceneConfig);
    
    // Store scene reference for later updates
    sceneRef.current = scene;

    // Configure game options
    const config = {
      type: Phaser.AUTO,
      width: SCREEN_SIZES[screenSizeIndex].width,
      height: SCREEN_SIZES[screenSizeIndex].height,
      backgroundColor: '#171742',
      parent: 'game-container',
      pixelArt: true,
      scene: scene,
      banner: false, // Turn off the startup banner
      disableContextMenu: true, // Prevent right-click menu
      render: {
        antialias: false,
        pixelArt: true,
        roundPixels: true
      }
    };

    // Create subscription for selected tile changes
    const unsubscribe = store.subscribe((state: StoreState, prevState: StoreState) => {
      if (cleanupDone) return;
      try {
        if (scene && scene.updateSelectedTile) {
          scene.updateSelectedTile(state.selectedTile, prevState.selectedTile);
        }
      } catch (e) {
        console.warn('Error in subscription:', e);
      }
    });

    // Initialize the game
    const game = new Phaser.Game(config);
    gameRef.current = game;

    // Cleanup on unmount
    return () => {
      console.log('Cleaning up game');
      cleanupDone = true;
      setSceneIsReady(false);
      
      if (game) {
        try {
          game.destroy(true);
        } catch (e) {
          console.warn('Error destroying game:', e);
        }
      }
      
      gameRef.current = null;
      sceneRef.current = null;
      unsubscribe();
    };
  }, [hasFacility, screenSizeIndex, facilityLevel]);

  // Update occupied tiles when they change or scene is ready
  useEffect(() => {
    if (!gameRef.current || !sceneIsReady) return;
    
    setTimeout(() => {
      try {
        if (!gameRef.current) return;
        
        const scene = gameRef.current.scene.getScene('IsometricScene') as IsometricScene;
        if (scene && 'updateOccupiedTiles' in scene) {
          console.log('Updating occupied tiles:', occupiedTiles);
          (scene as IsometricScene).updateOccupiedTiles(occupiedTiles);
        } else {
          console.warn('Scene not found yet, but sceneIsReady is true');
        }
      } catch (error) {
        console.error('Error updating occupied tiles:', error);
      }
    }, 100);
  }, [occupiedTiles, sceneIsReady]);

  // Update input enabled state based on modal state
  useEffect(() => {
    if (!gameRef.current || !sceneIsReady) return;
    
    try {
      const scene = gameRef.current.scene.getScene('IsometricScene') as IsometricScene;
      if (scene) {
        scene.input.enabled = !isModalOpen;
        // Also update the scene's modal state if the method exists
        if ('setModalOpen' in scene) {
          (scene as any).setModalOpen(isModalOpen);
        }
      }
    } catch (error) {
      console.error('Error updating input enabled state:', error);
    }
  }, [isModalOpen, sceneIsReady]);

  // Render facility or no facility view
  if (!hasFacility) {
    return <NoFacilityView onBuyFacility={() => setModalState({ type: 'buy_first_facility' })} />;
  }

  return (
    <GameContainer>
      <GameViewport id="game-container" $isModalOpen={isModalOpen} />
      <HintContainer>
        <HintText>
          *Click on a tile to see details or buy a miner.
        </HintText>
      </HintContainer>
      <ButtonContainer>
        <XShareButton onClick={handleShare} isLoading={isRecording} />
        {/* <GridToggleButton 
          onClick={() => {
            // Only update and call scene method if the scene is ready
            setGridVisible(prev => {
              const newValue = !prev;
              
              // Directly call the scene method instead of relying on the effect
              if (gameRef.current && sceneIsReady) {
                try {
                  const scene = gameRef.current.scene.getScene('IsometricScene') as IsometricScene;
                  if (scene && 'updateGridVisibility' in scene) {
                    (scene as IsometricScene).updateGridVisibility(newValue);
                  }
                } catch (error) {
                  console.error('Error toggling grid visibility:', error);
                }
              }
              
              return newValue;
            });
          }} 
          isVisible={gridVisible}
        /> */}
      </ButtonContainer>
    </GameContainer>
  );
};

// Styled Components
const GameContainer = styled.div`
  position: relative;
  width: 100%;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

interface StyledProps {
  $isModalOpen: boolean;
}

const GameViewport = styled.div<StyledProps>`
  overflow: hidden;
  pointer-events: ${({ $isModalOpen }) => $isModalOpen ? 'none' : 'auto'};
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #171742;
  border-radius: 32px;
  
  @media (max-width: 1200px) {
    padding: 0;
  }

  canvas {
    max-width: 100%;
  }
`;

const ButtonContainer = styled.div`
  display: flex;
  gap: 24px;
  justify-content: flex-end;
  bottom: 24px;
  right: 24px;
`;

const HintContainer = styled.div`
  position: absolute;
  bottom: 48px;
  left: 24px;
`;

const HintText = styled.p`
  font-size: 12px;
  color: #fff;
`;

const NoFacilityContainer = styled.div`
  position: relative;
  background-color: #102c39;
  width: 770px;
  height: 640px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  
  @media (max-width: 1600px) {
    width: 672px;
    height: 560px;
  }
  
  @media (max-width: 1200px) {
    width: 600px;
    height: 500px;
  }
  
  @media (max-width: 800px) {
    width: 360px;
    height: 274px;
  }
`;

const NoFacilityContent = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
  gap: 24px;
  flex: 1;
`;

const NoFacilityHeader = styled.h1`
  font-size: 22px;
  text-align: center;
  max-width: 90%;
  line-height: 1.4;
  
  @media (max-width: 1200px) {
    font-size: 16px;
  }
  
  @media (max-width: 800px) {
    font-size: 12px;
  }
`;

const BuyFacilityButton = styled.button`
  padding: 12px 24px;
  background-color: #1e6091;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
  font-weight: bold;
  
  &:hover {
    background-color: #2580c2;
  }
  
  @media (max-width: 800px) {
    padding: 8px 16px;
    font-size: 12px;
  }
`;

// Mock store for demo purposes
const store: Store = {
  subscribe: (callback: (state: StoreState, prevState: StoreState) => void) => {
    return () => {};
  }
};

export default Game; 