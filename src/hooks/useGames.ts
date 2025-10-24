import { useState } from 'react';
import { useAccount, useReadContract, useReadContracts, useWriteContract, useConfig } from 'wagmi';
import { decodeEventLog } from 'viem';
import { MINER_GAME_MANAGER_ADDRESS, MINER_GAME_MANAGER_ABI, MINER_GAME_AUTHORITY_ABI, MINER_GAME_AUTHORITY_ADDRESS } from '@/config/contracts';
import { Tile } from '@/components/Game/types';
import { useMemo } from 'react';

// ERC20 ABI for name and symbol
export const ERC20_ABI = [
    {
        "inputs": [],
        "name": "name",
        "outputs": [{"type": "string"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "symbol",
        "outputs": [{"type": "string"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [],
        "name": "decimals",
        "outputs": [{"type": "uint8"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            {"name": "owner", "type": "address"},
            {"name": "spender", "type": "address"}
        ],
        "name": "allowance",
        "outputs": [{"type": "uint256"}],
        "stateMutability": "view",
        "type": "function"
    },
    {
        "inputs": [
            {"name": "spender", "type": "address"},
            {"name": "amount", "type": "uint256"}
        ],
        "name": "approve",
        "outputs": [{"type": "bool"}],
        "stateMutability": "nonpayable",
        "type": "function"
    }
] as const;

export interface Game {
    token: `0x${string}`;
    creator: `0x${string}`;
    tokenName: string;
    tokenSymbol: string;
    isActive: boolean;
    totalHashrate: bigint;
    totalFacilities: bigint;
    affiliatedToken: `0x${string}`;
    affiliatedTokenClaimMaxAmount: bigint;
    createdAt: bigint;
}

export interface FacilityData {
    facilityIndex: number;
    maxMiners: number;
    totalPowerOutput: number;
    currMiners: number;
    currPowerOutput: number;
    x: number;
    y: number;
}

export interface NewFacility {
    facilityIndex: bigint;
    maxMiners: bigint;
    totalPowerOutput: bigint;
    cost: bigint;
    inProduction: boolean;
    x: bigint;
    y: bigint;
}

export interface MinerData {
    minerIndex: bigint;
    id: bigint;
    x: bigint;
    y: bigint;
    hashrate: bigint;
    powerConsumption: bigint;
    cost: bigint;
    inProduction: boolean;
}

export interface PlayerStats {
    hashrate: bigint;
    pendingRewards: bigint;
    dailyMining: bigint;
    timeUntilUpgrade: bigint;
    playerGameClaimTimestamp: bigint;
    miners: MinerData[];
    minerLayout: Tile[];
}

// Hook for managing game creation
export function useGameCreation() {
    const { writeContractAsync: createGame } = useWriteContract();
    const config = useConfig();
    const [isCreating, setIsCreating] = useState(false);
    const [isCreated, setIsCreated] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleCreateGame = async (tokenName: string, tokenSymbol: string, deployFee: bigint | undefined, gameData?: any) => {
        try {
            setIsCreating(true);
            setError(null);
            setIsCreated(false);

            // 1. Deploy to blockchain
            const hash = await createGame({
                address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
                abi: MINER_GAME_MANAGER_ABI,
                functionName: 'createGame',
                args: [tokenName, tokenSymbol, BigInt(300000) * BigInt(10 ** 18)],
                value: deployFee ?? BigInt('100000000000000000'), // 0.1 BNB deployment fee
            });

            console.log('Game creation transaction submitted:', hash); 
            // 2. Wait for transaction receipt
            const { waitForTransactionReceipt } = await import('wagmi/actions');
            
            const receipt = await waitForTransactionReceipt(config, {
                hash: hash as `0x${string}`,
            });

            console.log('Transaction receipt received:', receipt);
            
            // 3. Parse logs to find GameCreated event
            for (const log of receipt.logs) {
                try {
                    const decodedLog = decodeEventLog({
                        abi: MINER_GAME_MANAGER_ABI,
                        data: log.data,
                        topics: log.topics,
                    });

                    if (decodedLog.eventName === 'GameCreated') {
                        console.log('✅ Found GameCreated event in transaction logs');
                        
                        const { token, creator, tokenName: eventTokenName, tokenSymbol: eventTokenSymbol } = decodedLog.args as {
                            token: string;
                            creator: string;
                            tokenName: string;
                            tokenSymbol: string;
                        };

                        console.log('Game created on blockchain:', {
                            token,
                            creator,
                            tokenName: eventTokenName,
                            tokenSymbol: eventTokenSymbol,
                            transactionHash: receipt.transactionHash
                        });

                        // 4. Save to database if gameData provided
                        if (gameData) {
                            const authToken = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
                            if (authToken) {
                                const response = await fetch('/api/games', {
                                    method: 'POST',
                                    headers: {
                                        'Content-Type': 'application/json',
                                        'Authorization': `Bearer ${authToken}`,
                                    },
                                    body: JSON.stringify({
                                        contractAddress: token,
                                        projectName: eventTokenName,
                                        tokenSymbol: eventTokenSymbol,
                                        ...gameData,
                                    }),
                                });

                                if (response.ok) {
                                    console.log('✅ Game saved to database');
                                } else {
                                    const error = await response.json();
                                    console.warn('Failed to save game to database:', error.error);
                                }
                            }
                        }

                        setIsCreated(true);
                        return { 
                            hash, 
                            contractAddress: token,
                            tokenName: eventTokenName,
                            tokenSymbol: eventTokenSymbol,
                            creator
                        };
                    }
                } catch (decodeError) {
                    // Log might not be from our contract, skip it
                    continue;
                }
            }

            // If we get here, no GameCreated event was found
            throw new Error('GameCreated event not found in transaction logs');

        } catch (err) {
            console.error('Game creation failed:', err);
            setError(err instanceof Error ? err.message : 'Failed to create game');
            throw err;
        } finally {
            setIsCreating(false);
        }
    };

    return {
        createGame: handleCreateGame,
        isCreating,
        isCreated,
        error
    };
}

// Hook for fetching game lists
export function useGameLists() {
    const { address } = useAccount();

    const { data: allGames } = useReadContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'getAllGames',
    });

    const { data: creatorGames } = useReadContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'getCreatorGames',
        args: [address as `0x${string}`],
        query: {
            enabled: !!address,
        },
    });

    return {
        allGames: allGames as `0x${string}`[] | undefined,
        creatorGames: creatorGames as `0x${string}`[] | undefined,
    };
}

export function useDeployFee() {
    const { data: deploymentFee } = useReadContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'deploymentFee',
        args: [],
    });
    return deploymentFee
}

export function useInitialFacilityPrice(token: `0x${string}`) {
    const { data: price} = useReadContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'getInitialFacilityPrice',
        args: [token]
    })
    return price
}

// Hook for fetching individual game details
export function useGameDetails(tokenAddress: `0x${string}`) {
    const { data: gameDetails } = useReadContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'games',
        args: [tokenAddress],
    });

    const { data: tokenDetails } = useReadContracts({
        contracts: [
            {
                address: tokenAddress,
                abi: ERC20_ABI,
                functionName: 'name',
            },
            {
                address: tokenAddress,
                abi: ERC20_ABI,
                functionName: 'symbol',
            },
        ],
    });

    if (!gameDetails || !tokenDetails) return null;

    const [
        creator,
        isActive,
        ,
        ,
        ,
        totalHashrate,
        ,
        totalFacilities,
        affiliatedToken,
        affiliatedTokenClaimMaxAmount,
        createdAt
    ] = gameDetails as unknown as [
        `0x${string}`,
        boolean,
        bigint,
        boolean,
        bigint,
        bigint,
        bigint,
        bigint,
        `0x${string}`,
        bigint,
        bigint
    ];
    const [nameResult, symbolResult] = tokenDetails;

    if (!nameResult || !symbolResult || 
        nameResult.status !== 'success' || symbolResult.status !== 'success' ||
        !nameResult.result || !symbolResult.result) return null;

    return {
        token: tokenAddress,
        creator,
        isActive: isActive,
        totalHashrate: BigInt(totalHashrate),
        totalFacilities: BigInt(totalFacilities),
        tokenName: nameResult.result,
        tokenSymbol: symbolResult.result,
        affiliatedToken: affiliatedToken !== '0x0000000000000000000000000000000000000000' ? affiliatedToken : null,
        affiliatedTokenClaimMaxAmount: affiliatedTokenClaimMaxAmount,
        createdAt: BigInt(createdAt),
    } as Game;
}

// Hook for fetching facility data
export function useFacilityData(tokenAddress: `0x${string}`, walletAddress: `0x${string}`) {
    const { data } = useReadContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'ownerToFacility',
        args: [tokenAddress, walletAddress],
        query: {
            refetchInterval: 5000, // Refetch every 5 seconds
        },
    });

    if (!data) return null;

    const [facilityIndex, maxMiners, currMiners, totalPowerOutput, currPowerOutput, x, y] = data as unknown as [bigint, bigint, bigint, bigint, bigint, bigint, bigint];

    return {
        facilityIndex: Number(facilityIndex),
        maxMiners: Number(maxMiners),
        currMiners: Number(currMiners),
        totalPowerOutput: Number(totalPowerOutput),
        currPowerOutput: Number(currPowerOutput),
        x: Number(x),
        y: Number(y)
    } as FacilityData;
}

export function useFacility(facilityIndex: number) {
    const { data } = useReadContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'facilities',
        args: [BigInt(facilityIndex)],
    });

    if (!data) return null;

    const [maxMiners, totalPowerOutput, cost, inProduction, x, y] = data as readonly [bigint, bigint, bigint, boolean, bigint, bigint];

    return {
        facilityIndex: BigInt(facilityIndex),
        maxMiners,
        totalPowerOutput,
        cost,
        inProduction,
        x,
        y
    } as NewFacility;
}

// Hook for fetching player stats
export function usePlayerStats(tokenAddress: `0x${string}`, walletAddress: `0x${string}`) {
    const { data: playerHashrate } = useReadContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'playerHashrate',
        args: [tokenAddress, walletAddress],
        query: {
            refetchInterval: 5000, // Refetch every 5 seconds
        },
    });

    const { data: pendingRewards } = useReadContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'pendingRewards',
        args: [tokenAddress, walletAddress],
        query: {
            refetchInterval: 5000, // Refetch every 5 seconds
        },
    });

    const { data: timeUntilUpgrade } = useReadContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'timeUntilNextFacilityUpgrade',
        args: [tokenAddress, walletAddress],
        query: {
            refetchInterval: 5000, // Refetch every 5 seconds
        },
    });

    const { data: playerGameClaimTimestamp } = useReadContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'playerGameClaimTimestamp',
        args: [tokenAddress, walletAddress],
        query: {
            refetchInterval: 5000, // Refetch every 5 seconds
        },
    });

    const { data: playerMiners } = useReadContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'getPlayerMinersPaginated',
        args: [tokenAddress, walletAddress, BigInt(0), BigInt(100)],
        query: {
            refetchInterval: 5000, // Refetch every 5 seconds
        },
    });

    const minerLayout: Tile[] = useMemo(() => {
        const minerLayout: Tile[] = [];
        if (playerMiners && playerMiners.length > 0) {
            playerMiners.forEach((miner: MinerData) => {
                minerLayout.push({
                    tileX: Number(miner.x),
                    tileY: Number(miner.y),
                    x: Number(miner.x),
                    y: Number(miner.y),
                    minerType: Number(miner.minerIndex),
                    id: Number(miner.id)
                });
            });
        }
        return minerLayout;
    }, [playerMiners]);

    return {
        hashrate: playerHashrate || BigInt(0),
        pendingRewards: pendingRewards || BigInt(0),
        timeUntilUpgrade: timeUntilUpgrade || BigInt(0),
        playerGameClaimTimestamp: playerGameClaimTimestamp || BigInt(0),
        miners: (playerMiners as MinerData[]) || [],
        minerLayout
    } as PlayerStats;
}

// Hook for fetching game stats
export function useGameStats(tokenAddress: `0x${string}`) {
    const { data: blocksUntilHalving } = useReadContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'blocksUntilNextHalving',
        args: [tokenAddress],
        query: {
            enabled: !!tokenAddress,
            refetchInterval: 5000, // Refetch every 5 seconds
        },
    });

    const { data: gameDetails } = useReadContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'games',
        args: [tokenAddress],
        query: {
            refetchInterval: 5000, // Refetch every 5 seconds
        },
    });

    if (!gameDetails) {
        return {
            blocksUntilHalving: BigInt(0),
            totalHashrate: BigInt(0)
        };
    }

    const [, , , , , totalHashrate] = gameDetails as unknown as [`0x${string}`, boolean, bigint, boolean, bigint, bigint, bigint, bigint, `0x${string}`, bigint, boolean];

    return {
        blocksUntilHalving: blocksUntilHalving || BigInt(0),
        totalHashrate: BigInt(totalHashrate)
    };
}

export function useFacilityCountToActive() {
    const { data: facilityCountToActive } = useReadContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'facilityCountToActive',
    });

    return Number(facilityCountToActive);
}

// Hook for fetching all miners
export function useAllMiners() {
    const { data: totalMiners } = useReadContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'uniqueMinerCount',
    });

    const minerCalls = totalMiners ? Array.from({ length: Number(totalMiners) }, (_, i) => ({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'miners' as const,
        args: [BigInt(i + 1)] as const,
    } as const)) : [];

    const { data: minerDetails } = useReadContracts({
        contracts: minerCalls,
        query: {
            enabled: !!totalMiners,
        },
    });

    if (!minerDetails) return [];

    const results: MinerData[] = [];
    
    for (let index = 0; index < minerDetails.length; index++) {
        const result = minerDetails[index];
        if (!result || result.status !== 'success' || !result.result) continue;

        const minerData = result.result as unknown;
        const [minerIndex, id, x, y, hashrate, powerConsumption, cost, inProduction] = minerData as readonly [bigint, bigint, bigint, bigint, bigint, bigint, bigint, boolean];

        // if the miner is the first miner or the miner is in production, add it to the results
        if (minerIndex === BigInt(1) || inProduction) {
            results.push({
                minerIndex: BigInt(minerIndex),
                id: BigInt(id),
                x: BigInt(x),
                y: BigInt(y),
                hashrate: BigInt(hashrate),
                powerConsumption: BigInt(powerConsumption),
                cost: BigInt(cost),
                inProduction: inProduction
            });
        }
    }

    return results;
}

export function useAuthorityOwner() {
    //get authority owner from authority
    const authorityAddress = MINER_GAME_AUTHORITY_ADDRESS;
    const { data: authorityOwner } = useReadContract({
        address: authorityAddress as `0x${string}`,
        abi: MINER_GAME_AUTHORITY_ABI,
        functionName: 'owner',
    });
    return authorityOwner as `0x${string}` | null;
}