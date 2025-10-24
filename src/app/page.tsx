'use client';

import { useState, useEffect } from 'react';
import { useAccount, useReadContracts } from 'wagmi';
import Link from 'next/link';
import ProjectCard from '@/components/ProjectCard';
import { TopNavBar } from '@/components/TopNavBar';
import { Footer } from '@/components/Footer';
import { useGameLists } from '@/hooks/useGames';
import { Game } from '@/hooks/useGames';
import { MINER_GAME_MANAGER_ADDRESS, MINER_GAME_MANAGER_ABI } from '@/config/contracts';
import { MINER_GAME_MANAGER_ADDRESS as MINER_GAME_MANAGER_ADDRESS_V1, MINER_GAME_MANAGER_ABI as MINER_GAME_MANAGER_ABI_V1 } from '@/config/v1/contracts';
import { ERC20_ABI } from '@/hooks/useGames';
import { useGameLists as useGameListsV1, useGameDetails as useGameDetailsV1 } from '@/hooks/v1/useGames';
import HeroBackground from '@/components/Hero/HeroBackground';
import Button from '@/components/Button';
import { ProjectCardSkeleton } from '@/components/ProjectCard/ProjectCardSkeleton';
import apiRoutes from '@/api';

import styles from './page.module.scss';

const COMING_SOON = false;
const CAN_LAUNCH = true;

// Extended Game interface to include database data
interface ExtendedGame extends Game {
  dbData?: {
    name: string;
    description: string;
    website?: string;
    socialTwitter?: string;
    socialDiscord?: string;
    createdAt: string;
    image?: string;
  };
  version: number;
}

export default function Launchpad() {
  const { isConnected } = useAccount();
  const { allGames } = useGameLists();
  const { allGames: oldContractGames } = useGameListsV1();
  const [games, setGames] = useState<ExtendedGame[]>([]);

  // Fetch all game details in a single multicall
  const gameContracts = (allGames || []).flatMap((token) => [
    {
      address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
      abi: MINER_GAME_MANAGER_ABI,
      functionName: 'games',
      args: [token],
    } as const,
    {
      address: token,
      abi: ERC20_ABI,
      functionName: 'name',
    } as const,
    {
      address: token,
      abi: ERC20_ABI,
      functionName: 'symbol',
    } as const,
  ]);

  // Fetch v1 contract data
  const v1GameContracts = (oldContractGames || []).flatMap((token) => [
    {
      address: MINER_GAME_MANAGER_ADDRESS_V1 as `0x${string}`,
      abi: MINER_GAME_MANAGER_ABI_V1,
      functionName: 'games',
      args: [token],
    } as const,
    {
      address: token,
      abi: ERC20_ABI,
      functionName: 'name',
    } as const,
    {
      address: token,
      abi: ERC20_ABI,
      functionName: 'symbol',
    } as const,
  ]);

  const { data: gameDetails } = useReadContracts({
    contracts: gameContracts,
    query: {
      enabled: !!allGames,
    },
  });

  const { data: v1GameDetails } = useReadContracts({
    contracts: v1GameContracts,
    query: {
      enabled: !!oldContractGames,
    },
  });

  useEffect(() => {
    const fetchGamesWithDbData = async () => {
      const newGames: ExtendedGame[] = [];
      
      // Process v2 blockchain data
      if (gameDetails && allGames) {
        for (let index = 0; index < allGames.length; index++) {
          const token = allGames[index];
          const gameResult = gameDetails[index * 3];
          const nameResult = gameDetails[index * 3 + 1];
          const symbolResult = gameDetails[index * 3 + 2];

          if (!gameResult || !nameResult || !symbolResult || 
              gameResult.status !== 'success' || nameResult.status !== 'success' || symbolResult.status !== 'success' ||
              !gameResult.result || !nameResult.result || !symbolResult.result) {
            continue;
          }

          const gameData = gameResult.result as unknown;
          console.log(gameData);
          const [creator, isActive, , , , totalHashrate, , totalFacilities, affiliatedToken, affiliatedTokenClaimMaxAmount, createdAt] = gameData as readonly [
            `0x${string}`, boolean, bigint, boolean, bigint, bigint, bigint, bigint, `0x${string}`, bigint, bigint
          ];

          const game: ExtendedGame = {
            token,
            creator: creator as `0x${string}`,
            isActive: Boolean(isActive),
            totalHashrate: BigInt(totalHashrate),
            totalFacilities: BigInt(totalFacilities),
            tokenName: nameResult.result as string,
            tokenSymbol: symbolResult.result as string,
            affiliatedToken: affiliatedToken as `0x${string}`,
            affiliatedTokenClaimMaxAmount: BigInt(affiliatedTokenClaimMaxAmount),
            version: 2,
            createdAt: BigInt(createdAt),
          };

          newGames.push(game);
        }
      }

      // Process v1 blockchain data
      if (v1GameDetails && oldContractGames) {
        for (let index = 0; index < oldContractGames.length; index++) {
          const token = oldContractGames[index];
          const gameResult = v1GameDetails[index * 3];
          const nameResult = v1GameDetails[index * 3 + 1];
          const symbolResult = v1GameDetails[index * 3 + 2];

          if (!gameResult || !nameResult || !symbolResult || 
              gameResult.status !== 'success' || nameResult.status !== 'success' || symbolResult.status !== 'success' ||
              !gameResult.result || !nameResult.result || !symbolResult.result) {
            continue;
          }

          const gameData = gameResult.result as unknown;
          const [creator, isActive, , , , totalHashrate, , totalFacilities] = gameData as readonly [
            `0x${string}`, boolean, bigint, boolean, bigint, bigint, bigint, bigint
          ];

          const game: ExtendedGame = {
            token,
            creator: creator as `0x${string}`,
            isActive: Boolean(isActive),
            totalHashrate: BigInt(totalHashrate),
            totalFacilities: BigInt(totalFacilities),
            tokenName: nameResult.result as string,
            tokenSymbol: symbolResult.result as string,
            affiliatedToken: '0x0000000000000000000000000000000000000000' as `0x${string}`,
            affiliatedTokenClaimMaxAmount: BigInt(0),
            version: 1,
            createdAt: BigInt(0),
          };

          newGames.push(game);
        }
      }

      if (newGames.length === 0) return;

      try {
        // Then, fetch database data for each game
        const gamesWithDbData = await Promise.all(
          newGames.map(async (game) => {
            try {
              const dbData = await apiRoutes.games.getByAddress(game.token);
              return {
                ...game,
                dbData: {
                  name: dbData.name,
                  description: dbData.description,
                  website: dbData.website,
                  socialTwitter: dbData.socialTwitter,
                  socialDiscord: dbData.socialDiscord,
                  createdAt: dbData.createdAt,
                  image: dbData.image,
                }
              };
            } catch (err) {
              console.warn(`Failed to fetch DB data for ${game.token}:`, err);
              // Return game without DB data if fetch fails
              return game;
            }
          })
        );

        setGames(gamesWithDbData);
      } catch (err) {
        console.error('Failed to load games:', err);
      }
    };

    fetchGamesWithDbData();
  }, [gameDetails, allGames, v1GameDetails, oldContractGames]);

  // FAQ data
  const faqData = [
    {
      question: 'What is a mining game?',
      answer:
        'Mining games are play-to-earn blockchain games where players can earn crypto rewards by setting up and managing virtual mining operations. Players collect NFT miners and rooms to optimize their earnings.',
    },
    {
      question: 'How do I start playing?',
      answer:
        'To get started, connect your Web3 wallet, choose a mining project that interests you, purchase a mining room NFT, and begin earning rewards. Each project has its own unique mechanics and tokenomics.',
    },
    {
      question: 'What blockchain network is used?',
      answer:
        'All MinerFun projects run on Berachain, an EVM-identical Layer 1 (L1) network. This provides fast transactions and low fees while maintaining security and decentralization.', 
    },
    {
      question: 'How do I earn rewards?',
      answer:
        'Each mining project has its own token that players can earn through active gameplay. The more efficiently you manage your mining operation, the more rewards you can potentially earn.',
    },
  ];

  // Accordion state
  const [openFaq, setOpenFaq] = useState<number | null>(0); // First open by default

  const handleFaqClick = (idx: number) => {
    setOpenFaq(openFaq === idx ? null : idx);
  };

  return (
    <div className={styles.container}>
      <TopNavBar />
      
      <main className={styles.main}>
        <div className={styles.hero}>
          <HeroBackground />
          <div className={styles.heroOverlay} />
          <div className={styles.heroContent}>
            <h1>Play Fair, Build your mining Empire.</h1>
            <p>Launch your mining adventure with our collection of retro-style mining games.</p>
            <div className={styles.launchProjectButton}>
              {CAN_LAUNCH && <Button href="/launch">Launch Your Coin</Button>}
            </div>
          </div>
        </div>

        {
          COMING_SOON ? (
            <div className={styles.projectsGrid}>
              <ProjectCard 
                project={{
                  id: 'coming-soon',
                  name: 'Coming Soon',
                  description: 'We\'re working on something new. Stay tuned!',
                  status: 'Live Sell',
                  hashrate: '0 GH/S',
                  path: '/coming-soon',
                  totalFacilities: '0',
                }}
                isConnected={isConnected}
              />
            </div>
          ) : (
            <div className={styles.projectsGrid}>
          {games && games.length > 0 ? (
            games.map(game => (
              <ProjectCard
                key={game.token}
                project={{
                  id: game.token,
                  name: game.dbData?.name || game.tokenName || 'Unnamed Project',
                  description: game.dbData?.description || 'A mining game on the blockchain',
                  status: game.isActive ? 'LIVE' : 'Live Sell',
                  hashrate: `${game.totalHashrate.toString()} GH/S`,
                  path: game.version === 1 ? `/v1/${game.token}` : `/${game.token}`,
                  image: game.dbData?.image,
                  totalFacilities: game.totalFacilities.toString(),
                }}
                isConnected={isConnected}
              />
            ))
          ) : (
            <>
              {[...Array(3)].map((_, index) => (
                <ProjectCardSkeleton key={index} />
              ))}
            </>
            )}
          </div>
        )}
        
        <div className={styles.gradientBgContainer}>
          <img src="/gradient-bg-top.svg" alt="Gradient Background" className={styles.gradientBgTop} />
          <div className={styles.launchpadInfo}>
            <div className={styles.infoCard}>
              <h2>WHAT IS <span className={styles.minerfun}>MINER<span className={styles.fun}>FUN</span></span></h2>
              <p>
                MinerFun is a launchpad for play-to-earn mining games on the Berachain network. Each game lets players collect digital miners and rooms to earn tokens daily. Set up your mining operation, expand your facilities, and earn rewards while having fun.
              </p>
            </div>
            {CAN_LAUNCH && <Button href="/launch">Launch Your Coin</Button>}
          </div>
          <img src="/gradient-bg-bottom.svg" alt="Gradient Background" className={styles.gradientBgBottom} />
        </div>

        <div className={styles.gradientBgContainer}>
          <img src="/clouds-bg.svg" alt="Gradient Background" className={styles.gradientBgTop} />
          <div className={styles.launchpadInfo}>
            <div className={styles.infoCard}>
              <h2>HOW TO GET STARTED</h2>
              <div className={styles.steps}>
                <div className={styles.step}>
                  <img src="/step-1.png" alt="Step 1" />
                  <div className={styles.stepNumber}>Step 1</div>
                  <h3>Connect your wallet</h3>
                </div>
                <div className={styles.step}>
                  <img src="/step-2.png" alt="Step 2" />
                  <div className={styles.stepNumber}>Step 2</div>
                  <h3>Choose a mining project</h3>
                </div>
                <div className={styles.step}>
                  <img src="/step-3.png" alt="Step 3" />
                  <div className={styles.stepNumber}>Step 3</div>
                  <h3>Buy a mining room</h3>
                </div>
                <div className={styles.step}>
                  <img src="/step-4.png" alt="Step 4" />
                  <div className={styles.stepNumber}>Step 4</div>
                  <h3>Start mining and earn rewards</h3>
                </div>
                
              </div>
            </div>
            {CAN_LAUNCH && <Button href="/launch">Launch Your Coin</Button>}
          </div>
          <img src="/gradient-bg-bottom.svg" alt="Gradient Background" className={styles.gradientBgBottom} />
        </div>

        <div className={styles.gradientBgContainer} id="faq">
          <div className={styles.faq}>
            <div className={styles.infoCard}>
              <h2>FREQUENTLY ASKED QUESTIONS</h2>
              <div className={styles.faqGrid}>
                {faqData.map((item, idx) => (
                  <div
                    key={idx}
                    className={styles.faqAccordionItem + ' ' + (openFaq === idx ? styles.open : '')}
                    onClick={() => handleFaqClick(idx)}
                    tabIndex={0}
                    role="button"
                    aria-expanded={openFaq === idx}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className={styles.faqAccordionHeader}>
                      <h3>{item.question}</h3>
                      <span className={styles.faqAccordionIcon}>
                        {openFaq === idx ? '–' : '+'}
                      </span>
                    </div>
                    {openFaq === idx && (
                      <div className={styles.faqAccordionBody}>
                        <p>{item.answer}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <img src="/gradient-bg-bottom-dark.svg" alt="Gradient Background" className={styles.gradientBgBottom} />
        </div>


      </main>
      
      <Footer />
    </div>
  );
} 
