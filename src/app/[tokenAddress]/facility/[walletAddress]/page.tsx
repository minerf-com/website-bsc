'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { useAccount, useWriteContract, useBalance, useReadContract, useWaitForTransactionReceipt } from 'wagmi';
// libs
import apiRoutes from '@/api';
import { GameData } from '@/app/[tokenAddress]/types';
import { useFacilityData, usePlayerStats, useGameStats, useAllMiners, ERC20_ABI, useGameDetails, MinerData, useAuthorityOwner } from '@/hooks/useGames';
import { useReferral } from '@/hooks/useReferral';
import { Tile } from '@/components/Game/types';
import { formatHashrate, formatPowerConsumption, formatBlocksUntilHalving, formatTokenAmount, formatSeconds } from '@/utils/formatters';
import { getReferrer } from '@/utils/referral';
// components
import { TopNavBar } from '@/components/TopNavBar';
import Button from '@/components/Button';
import GameInfo from '@/components/GameInfo';
import Loader from '@/components/Loader';
import { GameSkeleton } from '@/components/Game/GameSkeleton';
import { BackIcon } from '@/components/Icons';
// modals
import PurchaseFacilityModal from '@/components/PurchaseFacilityModal';
import BuyMinerModal from '@/components/BuyMinerModal';
import UpgradeFacilityModal from '@/components/UpgradeFacilityModal';
import ClaimRewardsModal from '@/components/ClaimRewardsModal';
import ClaimRefundModal from '@/components/ClaimRefundModal';
import WithdrawEthModal from '@/components/WithdrawEthModal';
import WithdrawEthModalByCreator from '@/components/WithdrawEthModalByCreator';
import SellMinerModal from '@/components/SellMinerModal';
import styles from '../../page.module.scss';
import Link from 'next/link';

// Dynamically import Game component to prevent SSR issues with Phaser
const Game = dynamic(() => import('@/components/Game'), {
  ssr: false,
  loading: () => (
    <div className={styles.gameLoading}>
      <GameSkeleton />
    </div>
  )
});

interface SelectedTile {
  id?: number;
  x: number;
  y: number;
  minerType?: number;
  hashrate?: bigint;
  powerConsumption?: bigint;
}

export default function FacilityPage() {
  const params = useParams();
  const { address: connectedAddress } = useAccount();
  const { data: tokenBalance, refetch: refetchTokenBalance } = useBalance({
    address: connectedAddress,
    token: params.tokenAddress as `0x${string}`,
  });
  const tokenAddress = params.tokenAddress as `0x${string}`;
  const walletAddress = params.walletAddress as `0x${string}`;
  const isOwnFacility = connectedAddress?.toLowerCase() === walletAddress.toLowerCase();

  // Handle referral link detection
  useReferral(tokenAddress);

  // Use hooks directly
  const facility = useFacilityData(tokenAddress, walletAddress);
  const stats = usePlayerStats(tokenAddress, walletAddress);
  const availableMiners = useAllMiners();

  // Fetch blockchain data
  const blockchainData = useGameDetails(tokenAddress as `0x${string}`);
  const gameStats = useGameStats(tokenAddress as `0x${string}`);

  // Read token decimals
  const { data: tokenDecimals } = useReadContract({
    address: tokenAddress,
    abi: ERC20_ABI,
    functionName: 'decimals',
  });

  const authorityOwner = useAuthorityOwner();

  const [gameData, setGameData] = useState<GameData | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasFacility, setHasFacility] = useState(false);
  const [facilityLevel, setFacilityLevel] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isPurchaseRoomModalOpen, setIsPurchaseRoomModalOpen] = useState(false);
  const [selectedTile, setSelectedTile] = useState<SelectedTile | null>(null);
  const [isBuyMinerModalOpen, setIsBuyMinerModalOpen] = useState(false);
  const [isUpgradeFacilityModalOpen, setIsUpgradeFacilityModalOpen] = useState(false);
  const [isClaimRewardsModalOpen, setIsClaimRewardsModalOpen] = useState(false);
  const [isClaimRefundModalOpen, setIsClaimRefundModalOpen] = useState(false);
  const [isWithdrawEthModalOpen, setIsWithdrawEthModalOpen] = useState(false);
  const [isWithdrawEthModalByCreatorOpen, setIsWithdrawEthModalByCreatorOpen] = useState(false);
  const [isSellMinerModalOpen, setIsSellMinerModalOpen] = useState(false);
  const [selectedMinerForSale, setSelectedMinerForSale] = useState<MinerData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [isCreator, setIsCreator] = useState(false);

  useEffect(() => {
    if (authorityOwner && connectedAddress) {
      setIsOwner(authorityOwner.toLowerCase() === connectedAddress?.toLowerCase());
    }
  }, [authorityOwner, connectedAddress]);

  useEffect(() => {
    if (blockchainData) {
      setIsCreator(blockchainData.creator.toLowerCase() === connectedAddress?.toLowerCase());
    }
  }, [blockchainData, connectedAddress]);

  useEffect(() => {
    if (facility) {
      setHasFacility(facility.facilityIndex > 0);
      setFacilityLevel(Number(facility.facilityIndex));
    }
    setIsLoading(false);
  }, [facility]);

  useEffect(() => {
    const fetchGameData = async () => {
      try {
        setLoading(true);
        // Fetch game data from MongoDB using the contract address
        const response = await apiRoutes.games.getByAddress(tokenAddress as string);
        setGameData(response);
      } catch (err) {
        console.error('Failed to fetch game data:', err);
        setError('Failed to load game data');
      } finally {
        setLoading(false);
      }
    };

    if (tokenAddress) {
      fetchGameData();
    }
  }, [tokenAddress]);

  const handleTileSelect = useCallback((x: number, y: number) => {
    console.log('handleTileSelect - coordinates:', x, y);
    console.log('handleTileSelect - stats?.minerLayout:', stats?.minerLayout);
    
    // If x and y are both -1, it means we're clearing the selection
    if (x === -1 && y === -1) {
      setSelectedTile(null);
      return;
    }

    // Find miner in the selected tile
    const miner = stats?.minerLayout.find(m => m.tileX === x && m.tileY === y);
    
    console.log('handleTileSelect - found miner:', miner);

    // Get additional miner data from availableMiners if miner exists
    let minerData = null;
    if (miner?.minerType) {
      minerData = availableMiners.find(am => Number(am.minerIndex) === miner.minerType);
    }
    
    setSelectedTile({
      id: miner?.id ? Number(miner.id) : undefined,
      x,
      y,
      minerType: miner?.minerType,
      hashrate: minerData?.hashrate || miner?.hashrate,
      powerConsumption: minerData?.powerConsumption || miner?.powerConsumption
    });
  }, [stats, stats?.minerLayout, stats?.minerLayout.length, availableMiners]);

  const handleBuyMiner = async (minerIndex: number) => {
    // This function is now handled by the BuyMinerModal component
    // Remove this function as it's no longer needed
  };

  const handleUpgradeFacility = () => {
    if (facilityLevel < 7) {
      setFacilityLevel(prev => prev + 1);
      refetchTokenBalance();
    }
  };

  const handleBuySuccess = () => {
    console.log('handleBuySuccess');
    setHasFacility(true);
    setFacilityLevel(1);
    refetchTokenBalance();
  };

  const handleMinerPurchaseSuccess = () => {
    // Just close the modal - blockchain data will update automatically
    setIsBuyMinerModalOpen(false);
    setSelectedTile(null);
  };

  const handleClaimSuccess = () => {
    // Refresh the page data or trigger a refetch
    console.log('Rewards claimed successfully');
    refetchTokenBalance();
  };

  const handleClaimRefundSuccess = () => {
    // Refresh the page data or trigger a refetch
    console.log('Refund claimed successfully');
    refetchTokenBalance();
  };

  const handleWithdrawEthSuccess = () => {
    // Refresh the page data or trigger a refetch
    console.log('Withdraw BERA successfully');
    refetchTokenBalance();
  }

  const handleWithdrawEthByCreatorSuccess = () => {
    // Refresh the page data or trigger a refetch
    console.log('Withdraw BERA by creator successfully');
    refetchTokenBalance();
  }

  const handleSellMinerSuccess = () => {
    // Clear the selected tile since the miner is now gone
    setSelectedTile(null);
    setIsSellMinerModalOpen(false);
    setSelectedMinerForSale(null);
    console.log('Miner sold successfully');
    refetchTokenBalance();
  };

  const handleSellMinerClick = () => {
    if (selectedTile && selectedTile.minerType) {
      console.log('selectedTile', selectedTile);
      // Find the miner data from availableMiners
      const minerData = availableMiners.find(miner => Number(miner.minerIndex) === selectedTile.minerType);
      if (minerData) {
        // Create a MinerData object with the selected tile position
        const selectedMiner: MinerData = {
          id: BigInt(selectedTile.id || 0),
          x: BigInt(selectedTile.x),
          y: BigInt(selectedTile.y),
          minerIndex: minerData.minerIndex,
          powerConsumption: minerData.powerConsumption,
          hashrate: minerData.hashrate,
          cost: minerData.cost,
          inProduction: minerData.inProduction,
        };
        setSelectedMinerForSale(selectedMiner);
        setIsSellMinerModalOpen(true);
      }
    }
  };

  // Check if any modal is open
  const isAnyModalOpen = isPurchaseRoomModalOpen || isBuyMinerModalOpen || isUpgradeFacilityModalOpen || isClaimRewardsModalOpen || isSellMinerModalOpen;

  if (isLoading || !facility || !stats || !gameStats || !gameData) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingCard}>
          <Loader text="Loading Room Data..." />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <TopNavBar />

      <div className={styles.gameContainer}>
        <div className={styles.leftPanel}>
          <div className={styles.backButton}>
            <Link href={`/${tokenAddress}`}>
              <BackIcon />
            </Link>
          </div>
          <GameInfo
            gameData={gameData}
            blockchainData={blockchainData}
            tokenAddress={tokenAddress as string}
            gameStats={gameStats}
            logoSrc={gameData?.image}
          />
        </div>

        <div className={styles.rightPanel}>
          <div className={styles.claimButtonContainer}>
            {isOwner && blockchainData?.isActive && <div className={styles.claimButton}>
              <Button small onClick={() => setIsWithdrawEthModalOpen(true)}>Withdraw</Button>
            </div>
            }
            {isCreator && blockchainData?.isActive && <div className={styles.claimButton}>
              <Button small onClick={() => setIsWithdrawEthModalByCreatorOpen(true)}>Withdraw(Game Creator)</Button>
            </div>
            }
            {!blockchainData?.isActive && isOwnFacility && hasFacility && <div className={styles.claimButton}>
              <Button small onClick={() => setIsClaimRefundModalOpen(true)}>Refund</Button>
            </div>
            }
            {isOwnFacility && blockchainData?.isActive && hasFacility && <div className={styles.claimButton}>
              <Button small onClick={() => setIsClaimRewardsModalOpen(true)}>Claim</Button>
            </div>
            }
          </div>

          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>My Hashrate</div>
              <div className={`${styles.statValue} ${styles.hashrate}`}>
                {
                  stats.hashrate ? (() => {
                    const formatted = formatHashrate(stats.hashrate);
                    return (
                      <>
                        {formatted.value}
                        <div className={styles.statUnit}>{formatted.unit}</div>
                      </>
                    );
                  })() : 'N/A'
                }
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statLabel}>Current Miners</div>
              <div className={styles.statValue}>
                {facility?.currMiners.toString() || '0'}
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statLabel}>Current Power Output</div>
              <div className={`${styles.statValue} ${styles.statusActive}`}>
                {facility?.currPowerOutput.toString() || '0'}
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statLabel}>Total Mined (${gameData?.tokenSymbol})</div>
              <div className={`${styles.statValue} ${styles.pendingRewards}`}>
                {(() => {
                  const formatted = formatTokenAmount(stats.pendingRewards);
                  return `${formatted.value}${formatted.unit} $${gameData?.tokenSymbol}`;
                })()}
              </div>
              <div className={styles.statUnit}>Balance: {(() => {
                  const formatted = formatTokenAmount(tokenBalance?.value || BigInt(0));
                  return `${formatted.value}${formatted.unit} $${gameData?.tokenSymbol}`;
                })()}</div>
            </div>
          </div>

          <div className={styles.facilityContainer}>
            <div className={styles.roomContainer}>


              {hasFacility ? (
                <>
                  <div className={styles.game}>
                    {
                      stats?.miners.length === 0 && (
                        <div className={styles.purchaseFirstMiner}>
                          Congrats on your new room!
                          <br />
                          Click any floor tile to place your first miner.
                        </div>
                      )
                    }
                    <Game
                      hasFacility={hasFacility}
                      minerLayout={stats?.minerLayout}
                      facilityLevel={facilityLevel}
                      onTileSelect={handleTileSelect}
                      isModalOpen={isAnyModalOpen}
                    />
                  </div>
                </>
              ) : (
                <div className={styles.noFacility}>
                  <img src="/no-room.png" alt="No Room" />
                  <div className={styles.noFacilityText}>
                    <h2>YOU DON'T HAVE A ROOM YET</h2>
                    {isOwnFacility && (
                      <Button
                        onClick={() => setIsPurchaseRoomModalOpen(true)}
                      >
                        BUY ROOM
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {
              hasFacility && (
                <div className={styles.rightInfo}>
                  <div className={styles.tileContainer}>
                    <div className={styles.tileInfoContainer}>
                      <h3>Room Info</h3>
                      <div className={styles.roomInfo}>
                        <p>Level: {facilityLevel}</p>
                        <p>Max Miners: {facility?.maxMiners}</p>
                        <p>Total Power Output: {facility?.totalPowerOutput}</p>
                        {
                          stats?.timeUntilUpgrade && facilityLevel < 7 && (
                            <p>Upgrade Time: {formatSeconds(stats?.timeUntilUpgrade)}</p>
                          )
                        }
                      </div>
                    </div>
                    {
                      isOwnFacility && facilityLevel < 7 && (
                        <Button
                          onClick={() => setIsUpgradeFacilityModalOpen(true)}
                          secondary
                          small
                          fullWidth
                    >
                        Upgrade Room
                      </Button>
                    )
                  }
                  </div>
                  <div className={styles.tileContainer}>
                    <div className={styles.tileInfoContainer}>
                      {
                        selectedTile ? (
                          <div className={styles.tileInfo}>
                            <h3>Tile Details</h3>
                            <p>Position: ({selectedTile.x}, {selectedTile.y})</p>

                            {selectedTile.minerType && (
                              <div className={styles.minerDetails}>
                                <img src={`/game/miners/${selectedTile.minerType}.png`} alt={`Miner ${selectedTile.minerType}`} />
                                <p>Miner Type: {selectedTile.minerType}</p>
                                <p>Hashrate: {selectedTile.hashrate ? (() => {
                                  const formatted = formatHashrate(selectedTile.hashrate);
                                  return `${formatted.value} ${formatted.unit}`;
                                })() : 'N/A'}</p>
                                <p>Power Consumption: {selectedTile.powerConsumption ? (() => {
                                  const formatted = formatPowerConsumption(selectedTile.powerConsumption);
                                  return `${formatted.value} ${formatted.unit}`;
                                })() : 'N/A'}</p>
                              </div>
                            )}
                          </div>
                        ) : ( // If no tile is selected, show the room info
                          <div className={styles.tileInfo}>
                            <h3>No Tile Selected</h3>
                            <p>Click a tile to view its details.</p>
                            {/* <p>If the tile is empty, you can purchase a miner. If it has a miner, you'll be able to see its details and sell it.</p> */}
                          </div>
                        )
                      }
                    </div>
                    {
                      isOwnFacility && selectedTile && (
                        selectedTile?.minerType ? (
                          <Button
                            onClick={handleSellMinerClick}
                            secondary
                            small
                            fullWidth
                          >
                            Remove Miner
                          </Button>
                        ) : (
                          <Button
                            onClick={() => setIsBuyMinerModalOpen(true)}
                            secondary
                            small
                            fullWidth
                          >
                            Buy Miner
                          </Button>
                        )
                      )
                    }
                  </div>
                </div>
              )
            }


          </div>


        </div>
      </div>


      <BuyMinerModal
        isOpen={isBuyMinerModalOpen}
        onClose={() => setIsBuyMinerModalOpen(false)}
        onSuccess={handleMinerPurchaseSuccess}
        tokenAddress={tokenAddress}
        selectedTile={selectedTile}
        availableMiners={availableMiners}
        isFirstMiner={stats.miners.length === 0}
        tokenSymbol={gameData?.tokenSymbol || ''}
        facility={facility}
        affiliatedToken={blockchainData?.affiliatedToken as `0x${string}` | null}
        isGameActive={blockchainData?.isActive}
      />

      <PurchaseFacilityModal
        isOpen={isPurchaseRoomModalOpen}
        onClose={() => setIsPurchaseRoomModalOpen(false)}
        onSuccess={handleBuySuccess}
        tokenAddress={tokenAddress}
        referrer={getReferrer(tokenAddress) as `0x${string}` | undefined}
      />

      <UpgradeFacilityModal
        isOpen={isUpgradeFacilityModalOpen}
        onClose={() => setIsUpgradeFacilityModalOpen(false)}
        onSuccess={handleUpgradeFacility}
        facilityLevel={facilityLevel}
        tokenAddress={tokenAddress}
        tokenSymbol={gameData?.tokenSymbol}
        tokenDecimals={tokenDecimals ? Number(tokenDecimals) : 18}
        timeUntilUpgrade={stats?.timeUntilUpgrade}
        affiliatedToken={blockchainData?.affiliatedToken as `0x${string}` | null}
        isGameActive={blockchainData?.isActive}
      />

      <ClaimRewardsModal
        isOpen={isClaimRewardsModalOpen}
        onClose={() => setIsClaimRewardsModalOpen(false)}
        onSuccess={handleClaimSuccess}
        tokenAddress={tokenAddress}
        tokenSymbol={gameData?.tokenSymbol || ''}
        isActive={blockchainData?.isActive || false}
      />

      <ClaimRefundModal
        isOpen={isClaimRefundModalOpen}
        onClose={() => setIsClaimRefundModalOpen(false)}
        onSuccess={handleClaimRefundSuccess}
        tokenAddress={tokenAddress}
        tokenSymbol={gameData?.tokenSymbol || ''}
      />
      <WithdrawEthModal
        isOpen={isWithdrawEthModalOpen}
        onClose={() => setIsWithdrawEthModalOpen(false)}
        onSuccess={handleWithdrawEthSuccess}
        tokenAddress={tokenAddress}
      />
      <WithdrawEthModalByCreator
        isOpen={isWithdrawEthModalByCreatorOpen}
        onClose={() => setIsWithdrawEthModalByCreatorOpen(false)}
        onSuccess={handleWithdrawEthByCreatorSuccess}
        tokenAddress={tokenAddress}
      />
      <SellMinerModal
        isOpen={isSellMinerModalOpen}
        onClose={() => setIsSellMinerModalOpen(false)}
        onSuccess={handleSellMinerSuccess}
        tokenAddress={tokenAddress}
        tokenSymbol={gameData?.tokenSymbol || 'TOKEN'}
        miner={selectedMinerForSale}
      />

    </div>
  );
} 