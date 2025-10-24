'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { TopNavBar } from '@/components/TopNavBar';
import { useAccount } from 'wagmi';
import { useGameDetails, useGameStats, useFacilityCountToActive } from '@/hooks/useGames';
import { useReferral } from '@/hooks/useReferral';
import apiRoutes from '@/api';
import config from '@/config';
import { GameData } from './types';
import Button from '@/components/Button';
import { Loader } from '@/components/Loader';
import GameInfo from '@/components/GameInfo';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import styles from './page.module.scss';

export default function GamePage() {
  const { tokenAddress } = useParams();
  const { address } = useAccount();
  const [gameData, setGameData] = useState<GameData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [poolExists, setPoolExists] = useState<boolean | null>(null);
  const [checkingPool, setCheckingPool] = useState(true);
  const [isGameTBA, setIsGameTBA] = useState(false);
  const [selectedPoolAddress, setSelectedPoolAddress] = useState<string | null>(null);

  // Handle referral link detection
  useReferral(tokenAddress as string);

  // Fetch blockchain data
  const blockchainData = useGameDetails(tokenAddress as `0x${string}`);
  const gameStats = useGameStats(tokenAddress as `0x${string}`);
  const facilityCountToActive = useFacilityCountToActive();

  useEffect(() => {
    const fetchGameData = async () => {
      try {
        setLoading(true);
        // Fetch game data from MongoDB using the contract address
        const response = await apiRoutes.games.getByAddress(tokenAddress as string);
        setGameData(response);
        setIsGameTBA(false);
      } catch (err) {
        console.error('Failed to fetch game data:', err);
        // Instead of setting error, create TBA game data
        setGameData({
          name: 'TBA',
          description: 'This project is coming soon! Stay tuned for an exciting new mining game launching on chain.',
          tokenSymbol: 'TBA',
          creator: tokenAddress as string, // Use token address as fallback
          createdAt: new Date().toISOString(),
          socialTwitter: '',
          socialDiscord: '',
          status: 'active'
        } as GameData);
        setIsGameTBA(true);
      } finally {
        setLoading(false);
      }
    };

    if (tokenAddress) {
      fetchGameData();
    }
  }, [tokenAddress]);

  // Check if DEXScreener pool exists and find the one with most liquidity
  useEffect(() => {
    const checkPoolExists = async () => {
      if (!tokenAddress) return;
      
      try {
        setCheckingPool(true);
        // Check DEXScreener API for token data using the correct endpoint
        const response = await fetch(`https://api.dexscreener.com/token-pairs/v1/${config.chain}/${tokenAddress}`);
        const data = await response.json();
        
        // Check if we have valid pairs data
        if (data && Array.isArray(data) && data.length > 0) {
          // Find the pair with the highest liquidity
          const pairWithHighestLiquidity = data.reduce((highest, current) => {
            const currentLiquidity = current.liquidity?.usd || 0;
            const highestLiquidity = highest.liquidity?.usd || 0;
            return currentLiquidity > highestLiquidity ? current : highest;
          });
          
          // Set pool exists and store the selected pool address
          setPoolExists(true);
          setSelectedPoolAddress(pairWithHighestLiquidity.pairAddress);
        } else {
          setPoolExists(false);
          setSelectedPoolAddress(null);
        }
      } catch (error) {
        console.error('Failed to check pool existence:', error);
        setPoolExists(false);
        setSelectedPoolAddress(null);
      } finally {
        setCheckingPool(false);
      }
    };

    checkPoolExists();
  }, [tokenAddress]);

  const Loading = () => (
    <div className={styles.loadingContainer}>
      <div className={styles.loadingCard}>
        <Loader text="Loading Game Data..." />
      </div>
    </div>
  );

  return (
    <div className={styles.container}>
      <TopNavBar />
      {
        loading ? (
          <Loading />
        ) : (
          <div className={styles.gameContainer}>
            <div className={styles.leftPanel}>
              <GameInfo
                gameData={gameData}
                blockchainData={blockchainData}
                tokenAddress={tokenAddress as string}
                gameStats={gameStats}
                logoSrc={gameData?.image}
              />
            </div>
            
            <div className={styles.rightPanel}>
              <div className={styles.chartContainer}>
              {checkingPool ? (
                  <div className={styles.chartPlaceholder}>
                    <div className={styles.loadingIcon}>📊</div>
                    <p>Checking trading data...</p>
                  </div>
                ) : poolExists ? (
                  <div className={styles.chartIframe} id="dexscreener-embed">
                    <iframe src={`https://dexscreener.com/${config.chain}/${selectedPoolAddress || tokenAddress}?embed=1&loadChartSettings=0&trades=0&tabs=0&info=0&chartLeftToolbar=0&chartTheme=dark&theme=dark&chartStyle=1&chartType=usd&interval=15`}></iframe>
                  </div>
                ) : (
                  <div className={styles.chartPlaceholder}>
                    <div className={styles.dexNopool} />
                    <div className={styles.noPoolContent}>
                      <h3>No Trading Pool Available</h3>
                      <p>This token hasn't been added to any DEX yet. Trading data will appear once liquidity is provided.</p>
                      <div className={styles.poolInfo}>
                        <p><strong>Token Address:</strong></p>
                        <code>{tokenAddress}</code>
                      </div>
                    </div>
                  </div>
                )}
                <div className={styles.actionButtons}>
                  {!blockchainData?.isActive ? <div>
                    Game won't start before <span className={styles.facilityCountToActive}>{Number(blockchainData?.totalFacilities??0)}/{facilityCountToActive ?? 0}</span> facilities will be sold
                  </div>
                  : <div></div>
                  }

                  {isGameTBA ? (
                    <Button href="/">
                      Return Home
                    </Button>
                  ) : !address ? (
                    <ConnectButton />
                  ) : (
                    <Button
                      href={`/${tokenAddress}/facility/${address}`}
                    >
                      Play Game
                    </Button>
                  )}
                </div>
              </div>
              
            </div>
          </div>
        )
      }
      
    </div>
  );
} 