import { useEffect, useState } from 'react';
import { useWriteContract, useAccount, useWaitForTransactionReceipt, useBalance, useReadContract, useConfig, useSimulateContract } from 'wagmi';
import { MINER_GAME_MANAGER_ADDRESS, MINER_GAME_MANAGER_ABI } from '@/config/contracts';
import { MinerData, ERC20_ABI } from '@/hooks/useGames';
import { formatHashrate, formatPowerConsumption, formatTokenAmount, formatContractError } from '@/utils/formatters';
import { getMinerName } from '@/components/Game/Config';
import Modal from '@/components/Modal';
import Button from '@/components/Button';
import TransactionModal from '@/components/TransactionModal';

import styles from './BuyMinerModal.module.scss';

interface Facility {
    totalPowerOutput: number;
    maxMiners: number;
    currMiners: number;
    currPowerOutput: number;
}

interface BuyMinerModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    tokenAddress: `0x${string}`;
    selectedTile: { x: number; y: number } | null;
    availableMiners: MinerData[];
    isFirstMiner: boolean;
    tokenSymbol: string;
    facility: Facility;
    affiliatedToken: `0x${string}` | null;
    isGameActive: boolean | undefined;
}

export default function BuyMinerModal({
    isOpen,
    onClose,
    onSuccess,
    tokenAddress,
    selectedTile,
    availableMiners,
    isFirstMiner,
    tokenSymbol,
    facility,
    affiliatedToken,
    isGameActive
}: BuyMinerModalProps) {
    const [error, setError] = useState<string | null>(null);
    const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
    const [txStatus, setTxStatus] = useState<'idle' | 'pending' | 'confirming' | 'success' | 'error'>('idle');
    const [selectedMiner, setSelectedMiner] = useState<MinerData | null>(null);
    const [isApproving, setIsApproving] = useState(false);
    const [isApprovingAffiliated, setIsApprovingAffiliated] = useState(false);
    const [activeTab, setActiveTab] = useState<'miners' | 'artifacts'>('miners');
    const { address } = useAccount();
    const config = useConfig();
    const { data: tokenBalance } = useBalance({
        address,
        token: tokenAddress,
    });

    // Check affiliated token balance
    const { data: affiliatedTokenBalance } = useBalance({
        address,
        token: affiliatedToken as `0x${string}`,
        query: {
            enabled: !!affiliatedToken,
        },
    });

    // Check current allowance for main token
    const { data: allowance, refetch: refetchAllowance } = useReadContract({
        address: tokenAddress,
        abi: ERC20_ABI,
        functionName: 'allowance',
        args: [address as `0x${string}`, MINER_GAME_MANAGER_ADDRESS as `0x${string}`],
        query: {
            enabled: !!address && isOpen,
        },
    });

    // Check current allowance for affiliated token
    const { data: affiliatedAllowance, refetch: refetchAffiliatedAllowance } = useReadContract({
        address: affiliatedToken as `0x${string}`,
        abi: ERC20_ABI,
        functionName: 'allowance',
        args: [address as `0x${string}`, MINER_GAME_MANAGER_ADDRESS as `0x${string}`],
        query: {
            enabled: !!address && !!affiliatedToken && isOpen,
        },
    });

    // Check if user has already acquired their free starter miner
    const { data: hasAcquiredStarterMiner } = useReadContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'acquiredStarterMiner',
        args: [tokenAddress, address as `0x${string}`],
        query: {
            enabled: !!address && isOpen,
        },
    });

    // Check if miner has an affiliated cost
    const { data: affiliatedMinerCost } = useReadContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'affiliatedMinerCost',
        args: [tokenAddress, selectedMiner?.minerIndex || BigInt(1)],
        query: {
            enabled: !!address && !!selectedMiner && isOpen && !!affiliatedToken,
        },
    });

    // Check if miner has an affiliated cost
    const { data: affiliatedTokenSymbol } = useReadContract({
        address: affiliatedToken as `0x${string}`,
        abi: ERC20_ABI,
        functionName: 'symbol',
        query: {
            enabled: !!affiliatedToken,
        },
    });

    // Determine if this is truly the first miner (no miners AND hasn't acquired starter miner)
    const isTrulyFirstMiner = isFirstMiner && !hasAcquiredStarterMiner;
    const minerCost = selectedMiner?.cost || BigInt(0);
    const formattedMinerCost = formatTokenAmount(minerCost);
    const formattedAffiliatedMinerCost = formatTokenAmount(affiliatedMinerCost || BigInt(0));
    const hasEnoughAllowance = allowance ? allowance >= minerCost : false;
    const hasEnoughBalance = tokenBalance ? tokenBalance.value >= minerCost : false;
    const hasEnoughAffiliatedBalance = affiliatedToken ? (affiliatedTokenBalance ? affiliatedTokenBalance.value >= (affiliatedMinerCost || BigInt(0)) : false) : true;
    const hasEnoughAffiliatedAllowance = affiliatedAllowance ? affiliatedAllowance >= (affiliatedMinerCost || BigInt(0)) : false;
    const needsApproval = selectedMiner && selectedMiner.minerIndex !== BigInt(1) && !isTrulyFirstMiner && !hasEnoughAllowance;
    const needsAffiliatedApproval = affiliatedToken && affiliatedMinerCost && affiliatedMinerCost > 0 && !hasEnoughAffiliatedAllowance;
    const isMaxedOut = facility.currMiners >= facility.maxMiners;
    const isMaxedOutPower = facility.currPowerOutput + Number(selectedMiner?.powerConsumption) > facility.totalPowerOutput;

    // Separate miners from artifacts
    const miners = availableMiners.filter(miner => Number(miner.hashrate) >= 100);
    const artifacts = availableMiners.filter(miner => Number(miner.hashrate) < 100);
    
    // Filter out free miner if already claimed (for both miners and artifacts)
    const filteredMiners = miners.filter(miner => {
        // If user hasn't acquired starter miner, show all miners
        if (isTrulyFirstMiner) return true;
        // If user has acquired starter miner, don't show the free miner (index 1)
        return miner.minerIndex !== BigInt(1);
    });
    
    const filteredArtifacts = artifacts.filter(miner => {
        // If user hasn't acquired starter miner, show all artifacts
        if (isTrulyFirstMiner) return true;
        // If user has acquired starter miner, don't show the free miner (index 1)
        return miner.minerIndex !== BigInt(1);
    });
    
    // Get the current list based on active tab
    const currentList = activeTab === 'miners' ? filteredMiners : filteredArtifacts;

    // Simulate the approve transaction for main token
    const { data: simulateApprove, error: simulateApproveError } = useSimulateContract({
        address: tokenAddress,
        abi: ERC20_ABI,
        functionName: 'approve',
        args: [MINER_GAME_MANAGER_ADDRESS as `0x${string}`, minerCost],
        query: {
            enabled: !!address && !!selectedMiner && !!needsApproval && hasEnoughBalance && isOpen,
        },
    });

    // Simulate the approve transaction for affiliated token
    const { data: simulateAffiliatedApprove, error: simulateAffiliatedApproveError } = useSimulateContract({
        address: affiliatedToken as `0x${string}`,
        abi: ERC20_ABI,
        functionName: 'approve',
        args: [MINER_GAME_MANAGER_ADDRESS as `0x${string}`, affiliatedMinerCost || BigInt(0)],
        query: {
            enabled: !!address && !!selectedMiner && !!needsAffiliatedApproval && hasEnoughAffiliatedBalance && isOpen,
        },
    });

    // Simulate the buyMiner transaction
    const { data: simulateBuyMiner, error: simulateBuyError } = useSimulateContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'buyMiner',
        args: [tokenAddress, selectedMiner?.minerIndex || BigInt(1), BigInt(selectedTile?.x || 0), BigInt(selectedTile?.y || 0)],
        query: {
            enabled: !!address && !!selectedMiner && !!selectedTile && !needsApproval && !needsAffiliatedApproval && selectedMiner.minerIndex !== BigInt(1) && hasEnoughBalance && hasEnoughAffiliatedBalance && isOpen,
        },
    });

    // Simulate the getFreeStarterMiner transaction
    const { data: simulateFreeMiner, error: simulateFreeError } = useSimulateContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'getFreeStarterMiner',
        args: [tokenAddress, BigInt(selectedTile?.x || 0), BigInt(selectedTile?.y || 0)],
        query: {
            enabled: !!address && !!selectedTile && selectedMiner?.minerIndex === BigInt(1) && isTrulyFirstMiner && isOpen,
        },
    });

    // Contract write hooks
    const { 
        writeContract: writeApprove, 
        isPending: isApprovePending,
        data: approveHash,
        error: approveError 
    } = useWriteContract();
    
    const { 
        writeContract: writeAffiliatedApprove, 
        isPending: isAffiliatedApprovePending,
        data: affiliatedApproveHash,
        error: affiliatedApproveError 
    } = useWriteContract();
    
    const { 
        writeContract: writeBuyMiner, 
        isPending: isBuyMinerPending,
        data: buyMinerHash,
        error: buyMinerError 
    } = useWriteContract();

    const { 
        writeContract: writeFreeMiner, 
        isPending: isFreeMinerPending,
        data: freeMinerHash,
        error: freeMinerError 
    } = useWriteContract();

    // Watch for transaction confirmation
    const { isSuccess, isError, error: receiptError } = useWaitForTransactionReceipt({
        hash: txHash,
    });

    // Handle approve transaction hash
    useEffect(() => {
        if (approveHash && isApproving) {
            console.log('Approve transaction hash received:', approveHash);
            setTxHash(approveHash);
            setTxStatus('confirming');
        }
    }, [approveHash, isApproving]);

    // Handle affiliated approve transaction hash
    useEffect(() => {
        if (affiliatedApproveHash && isApprovingAffiliated) {
            console.log('Affiliated approve transaction hash received:', affiliatedApproveHash);
            setTxHash(affiliatedApproveHash);
            setTxStatus('confirming');
        }
    }, [affiliatedApproveHash, isApprovingAffiliated]);

    // Handle buy miner transaction hash
    useEffect(() => {
        if (buyMinerHash && txStatus === 'pending') {
            console.log('Buy miner transaction hash received:', buyMinerHash);
            setTxHash(buyMinerHash);
            setTxStatus('confirming');
        }
    }, [buyMinerHash, txStatus]);

    // Handle free miner transaction hash
    useEffect(() => {
        if (freeMinerHash && txStatus === 'pending') {
            console.log('Free miner transaction hash received:', freeMinerHash);
            setTxHash(freeMinerHash);
            setTxStatus('confirming');
        }
    }, [freeMinerHash, txStatus]);

    // Handle approve transaction errors
    useEffect(() => {
        if (approveError && isApproving) {
            console.error('Approve transaction error:', approveError);
            setError(approveError.message || 'Failed to approve tokens. Please try again.');
            setIsApproving(false);
            setTxStatus('error');
        }
    }, [approveError, isApproving]);

    // Handle affiliated approve transaction errors
    useEffect(() => {
        if (affiliatedApproveError && isApprovingAffiliated) {
            console.error('Affiliated approve transaction error:', affiliatedApproveError);
            setError(affiliatedApproveError.message || 'Failed to approve affiliated tokens. Please try again.');
            setIsApprovingAffiliated(false);
            setTxStatus('error');
        }
    }, [affiliatedApproveError, isApprovingAffiliated]);

    // Handle buy miner transaction errors
    useEffect(() => {
        if (buyMinerError && txStatus === 'pending') {
            console.error('Buy miner transaction error:', buyMinerError);
            setError(buyMinerError.message || 'Failed to purchase miner. Please try again.');
            setTxStatus('error');
        }
    }, [buyMinerError, txStatus]);

    // Handle free miner transaction errors
    useEffect(() => {
        if (freeMinerError && txStatus === 'pending') {
            console.error('Free miner transaction error:', freeMinerError);
            setError(freeMinerError.message || 'Failed to get free miner. Please try again.');
            setTxStatus('error');
        }
    }, [freeMinerError, txStatus]);

    // Handle transaction success/failure
    if (isSuccess && txStatus === 'confirming') {
        console.log('Transaction successful!');
        
        // If this was an approval transaction, refetch allowance
        if (isApproving) {
            refetchAllowance().then(() => {
                setIsApproving(false);
                setTxStatus('idle'); // Go back to idle to show the main modal
                setTxHash(undefined);
            }).catch((error) => {
                console.error('Error refetching allowance:', error);
                setIsApproving(false);
                setTxStatus('idle'); // Go back to idle even if refetch fails
                setTxHash(undefined);
            });
        } else if (isApprovingAffiliated) {
            refetchAffiliatedAllowance().then(() => {
                setIsApprovingAffiliated(false);
                setTxStatus('idle'); // Go back to idle to show the main modal
                setTxHash(undefined);
            }).catch((error) => {
                console.error('Error refetching affiliated allowance:', error);
                setIsApprovingAffiliated(false);
                setTxStatus('idle'); // Go back to idle even if refetch fails
                setTxHash(undefined);
            });
        } else {
            setTxStatus('success');
        }
    } else if (isError && txStatus === 'confirming') {
        console.log('Transaction failed! Error:', receiptError);
        setError(receiptError?.message || 'Transaction failed. Please try again.');
        if (isApproving) {
            setIsApproving(false);
        }
        if (isApprovingAffiliated) {
            setIsApprovingAffiliated(false);
        }
        setTxStatus('error');
    }

    const handleApprove = async () => {
        if (!address) {
            setError('Please connect your wallet first');
            return;
        }
        
        if (!simulateApprove?.request) {
            setError('Transaction cannot be prepared. Please try again.');
            return;
        }
        
        try {
            setIsApproving(true);
            setError(null);
            
            writeApprove(simulateApprove.request);
        } catch (error) {
            console.error('Failed to approve:', error);
            setError(error instanceof Error ? error.message : 'Failed to approve tokens. Please try again.');
            setIsApproving(false);
        }
    };

    const handleAffiliatedApprove = async () => {
        if (!address) {
            setError('Please connect your wallet first');
            return;
        }
        
        if (!simulateAffiliatedApprove?.request) {
            setError('Transaction cannot be prepared. Please try again.');
            return;
        }
        
        try {
            setIsApprovingAffiliated(true);
            setError(null);
            
            writeAffiliatedApprove(simulateAffiliatedApprove.request);
        } catch (error) {
            console.error('Failed to approve affiliated token:', error);
            setError(error instanceof Error ? error.message : 'Failed to approve affiliated tokens. Please try again.');
            setIsApprovingAffiliated(false);
        }
    };

    // Auto-select the first available miner when modal opens
    useEffect(() => {
        if (isOpen && currentList.length > 0 && !selectedMiner) {
            if (currentList.length > 0) {
                setSelectedMiner(currentList[0]);
            }
        }
    }, [isOpen, currentList.length, activeTab]);

    // Auto-select first item when switching tabs
    useEffect(() => {
        if (isOpen && currentList.length > 0) {
            setSelectedMiner(currentList[0]);
        } else {
            setSelectedMiner(null);
        }
    }, [activeTab]);

    // Reset selected miner when modal closes
    useEffect(() => {
        if (!isOpen) {
            setSelectedMiner(null);
            setActiveTab('miners');
        }
    }, [isOpen]);

    const handleBuyMiner = async (minerIndex: number) => {
        if (!selectedTile || !address) {
            setError('Please select a tile and connect your wallet');
            return;
        }

        // Find the selected miner's cost from the available miners
        const selectedMiner = availableMiners.find(m => Number(m.minerIndex) === minerIndex);
        if (!selectedMiner) {
            setError('Miner type not found');
            setTxStatus('error');
            return;
        }

        try {
            setTxStatus('pending');
            setError(null);

            // Use free miner only if it's the free miner (index 1) AND user hasn't claimed it yet
            if (minerIndex === 1 && isTrulyFirstMiner) {
                if (!simulateFreeMiner?.request) {
                    setError('Transaction cannot be prepared. Please try again.');
                    return;
                }
                writeFreeMiner(simulateFreeMiner.request);
            } else {
                // Use paid miner function for all other cases
                if (!simulateBuyMiner?.request) {
                    setError('Transaction cannot be prepared. Please try again.');
                    return;
                }

                writeBuyMiner(simulateBuyMiner.request);
            }
        } catch (error) {
            console.error('Failed to buy miner:', error);
            setError(error instanceof Error ? error.message : 'Failed to purchase miner. Please try again.');
            setTxStatus('error');
        }
    };

    const handleTransactionClose = () => {
        setTxStatus('idle');
        setTxHash(undefined);
        setError(null);
    };

    const handleTransactionSuccess = () => {
        onSuccess();
        onClose();
        handleTransactionClose();
    };

    // Determine which approval button to show
    const showMainTokenApproval = needsApproval && !needsAffiliatedApproval;
    const showAffiliatedTokenApproval = needsAffiliatedApproval;

    return (
        <>
            <Modal isOpen={isOpen && txStatus === 'idle'} onClose={onClose}>
                <div className={styles.content}>
                    <h2>Buy Miner</h2>
                    {selectedTile && (
                        <p>Position: ({selectedTile.x}, {selectedTile.y})</p>
                    )}

                    {/* Tab Selection */}
                    <div className={styles.tabContainer}>
                        <button
                            className={`${styles.tab} ${activeTab === 'miners' ? styles.active : ''}`}
                            onClick={() => setActiveTab('miners')}
                        >
                            Miners ({miners.length})
                        </button>
                        <button
                            className={`${styles.tab} ${activeTab === 'artifacts' ? styles.active : ''}`}
                            onClick={() => setActiveTab('artifacts')}
                        >
                            Artifacts ({artifacts.length})
                        </button>
                    </div>

                    <div className={styles.container}>
                        <div className={styles.minersList}>
                            {currentList.map((miner) => {
                                const isFreeMiner = miner.minerIndex === BigInt(1);
                                const canAfford = (isFreeMiner && isTrulyFirstMiner) || (tokenBalance && tokenBalance.value >= miner.cost);

                                return (
                                    <button
                                        key={Number(miner.minerIndex)}
                                        className={`${styles.minerButton} ${selectedMiner?.minerIndex === miner.minerIndex ? styles.selected : ''}`}
                                        onClick={() => setSelectedMiner(miner)}
                                    >
                                        <div className={styles.minerImage}>
                                            <img
                                                src={`/game/miners/${Number(miner.minerIndex)}.png`}
                                                alt={getMinerName(Number(miner.minerIndex))}
                                            />
                                        </div>
                                        <div className={styles.minerInfo}>
                                            {/* <span className={styles.hashrate}>
                                                {(() => {
                                                  const formatted = formatHashrate(miner.hashrate);
                                                  return `${formatted.value} ${formatted.unit}`;
                                                })()}
                                            </span>
                                            <span> | </span>
                                            <span className={styles.power}>
                                                {(() => {
                                                  const formatted = formatPowerConsumption(miner.powerConsumption);
                                                  return `${formatted.value} ${formatted.unit}`;
                                                })()}
                                            </span> */}
                                            {getMinerName(Number(miner.minerIndex))}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                        <div className={styles.minerDetails}>
                            {selectedMiner && (
                                <>
                                    <div className={styles.selectedMinerTitle}>
                                        <div className={styles.minerInfo}>
                                            {/* <span className={styles.hashrate}>
                                                {(() => {
                                                  const formatted = formatHashrate(selectedMiner.hashrate);
                                                  return `${formatted.value} ${formatted.unit}`;
                                                })()}
                                            </span>
                                            <span> | </span>
                                            <span className={styles.power}>
                                                {(() => {
                                                  const formatted = formatPowerConsumption(selectedMiner.powerConsumption);
                                                  return `${formatted.value} ${formatted.unit}`;
                                                })()}
                                            </span> */}
                                            {getMinerName(Number(selectedMiner.minerIndex))}
                                        </div>
                                    </div>
                                    <div className={styles.selectedMinerImage}>
                                        <img
                                            src={`/game/miners/${Number(selectedMiner.minerIndex)}.png`}
                                            alt={getMinerName(Number(selectedMiner.minerIndex))}
                                        />
                                    </div>
                                    <ul className={styles.selectedMinerInfoInner}>
                                        <li>
                                            <span className={styles.hashrate}>
                                                Hashrate: {(() => {
                                                  const formatted = formatHashrate(selectedMiner.hashrate);
                                                  return `${formatted.value} ${formatted.unit}`;
                                                })()}
                                            </span>
                                        </li>
                                        <li className={styles.power}>
                                            Power: {(() => {
                                              const formatted = formatPowerConsumption(selectedMiner.powerConsumption);
                                              return `${formatted.value} ${formatted.unit}`;
                                            })()}
                                        </li>
                                        {
                                            selectedMiner.minerIndex === BigInt(1) && isTrulyFirstMiner ? (
                                                <li className={styles.free}>Cost: FREE</li>
                                            ) : (
                                                <li className={styles.cost}>
                                                    Cost: {(() => {
                                                      return `${formattedMinerCost.value}${formattedMinerCost.unit} $${tokenSymbol}`;
                                                    })()}
                                                </li>
                                            )
                                        }
                                        {
                                            affiliatedToken && affiliatedMinerCost && affiliatedMinerCost > 0 && (
                                                <li className={styles.cost}>
                                                    Additional: {(() => {
                                                      return `${formattedAffiliatedMinerCost.value}${formattedAffiliatedMinerCost.unit} $${affiliatedTokenSymbol}`;
                                                    })()}
                                                </li>
                                            )
                                        }
                                    </ul>
                                </>
                            )}
                        </div>
                    </div>
                    {
                        (error && txStatus === 'idle')
                        || !isGameActive
                        || (needsApproval && simulateApproveError)
                        || (needsAffiliatedApproval && simulateAffiliatedApproveError)
                        || (!needsApproval && !needsAffiliatedApproval && selectedMiner?.minerIndex !== BigInt(1) && simulateBuyError)
                        || (selectedMiner?.minerIndex === BigInt(1) && isTrulyFirstMiner && simulateFreeError)
                        || (selectedMiner && !hasEnoughBalance && selectedMiner.minerIndex !== BigInt(1) && minerCost > 0)
                        || (selectedMiner && !hasEnoughAffiliatedBalance && affiliatedMinerCost && affiliatedMinerCost > 0)
                        || isMaxedOut || (selectedMiner && isMaxedOutPower)
                        ? (
                        <p className={styles.error}>
                            {error ||
                             (!isGameActive ? `Game is not active.` : null) ||
                             formatContractError(simulateApproveError) ||
                             formatContractError(simulateAffiliatedApproveError) ||
                             formatContractError(simulateBuyError) ||
                             formatContractError(simulateFreeError) ||
                             (selectedMiner && !hasEnoughBalance && selectedMiner.minerIndex !== BigInt(1) && minerCost > 0 ? `Insufficient token balance. You need ${formattedMinerCost.value}${formattedMinerCost.unit} $${tokenSymbol}.` : null) ||
                             (selectedMiner && !hasEnoughAffiliatedBalance && affiliatedMinerCost && affiliatedMinerCost > 0 ? `Insufficient affiliated token balance. You need ${formattedAffiliatedMinerCost.value}${formattedAffiliatedMinerCost.unit} $${affiliatedTokenSymbol}.` : null) ||
                             (isMaxedOut ? 'There is no place in the room for any more miners. Sell your miners first.' : null) ||
                             (selectedMiner && isMaxedOutPower ? 'Power consumption is too high. This miner would exceed the room\'s power capacity.' : null)}
                        </p>
                    ) : null}

                    <div className={styles.buttonGroup}>
                        {selectedMiner && showMainTokenApproval ? (
                            <Button
                                onClick={handleApprove}
                                fullWidth
                                disabled={
                                    !isGameActive ||
                                    !hasEnoughBalance ||
                                    isApproving ||
                                    txStatus === 'pending' ||
                                    !simulateApprove?.request ||
                                    isMaxedOut ||
                                    (selectedMiner && isMaxedOutPower)
                                }
                            >
                                {isApproving ? 'Approving...' : `Approve ${formattedMinerCost.value}${formattedMinerCost.unit} $${tokenSymbol}`}
                            </Button>
                        ) : selectedMiner && showAffiliatedTokenApproval ? (
                            <Button
                                onClick={handleAffiliatedApprove}
                                fullWidth
                                disabled={
                                    !isGameActive ||
                                    !hasEnoughAffiliatedBalance ||
                                    isApprovingAffiliated ||
                                    txStatus === 'pending' ||
                                    !simulateAffiliatedApprove?.request ||
                                    isMaxedOut ||
                                    (selectedMiner && isMaxedOutPower)
                                }
                            >
                                {isApprovingAffiliated ? 'Approving...' : `Approve ${formattedAffiliatedMinerCost.value}${formattedAffiliatedMinerCost.unit} $${affiliatedTokenSymbol}`}
                            </Button>
                        ) : (
                            <Button
                                onClick={() => handleBuyMiner(Number(selectedMiner?.minerIndex))}
                                fullWidth
                                disabled={
                                    !isGameActive ||
                                    !selectedMiner ||
                                    (selectedMiner.minerIndex !== BigInt(1) && !hasEnoughBalance) ||
                                    (selectedMiner.minerIndex !== BigInt(1) && !!affiliatedToken && !hasEnoughAffiliatedBalance && affiliatedMinerCost && affiliatedMinerCost > 0) ||
                                    txStatus === 'pending' ||
                                    (selectedMiner.minerIndex === BigInt(1) && isTrulyFirstMiner && !simulateFreeMiner?.request) ||
                                    (selectedMiner.minerIndex !== BigInt(1) && !simulateBuyMiner?.request) ||
                                    isMaxedOut ||
                                    (selectedMiner && isMaxedOutPower)
                                }
                            >
                                {txStatus === 'pending'
                                    ? 'Purchasing...'
                                    : (selectedMiner?.minerIndex === BigInt(1) && isTrulyFirstMiner)
                                    ? 'Get Free Miner'
                                    : 'Buy Miner'}
                            </Button>
                        )}
                    </div>
                </div>
            </Modal>

            <TransactionModal
                isOpen={txStatus !== 'idle'}
                onClose={handleTransactionClose}
                status={txStatus === 'idle' ? 'pending' : txStatus}
                txHash={txHash}
                title="Purchase Miner"
                description="Your miner has been purchased successfully! It will now start mining and earning rewards."
                error={error || undefined}
                onSuccess={handleTransactionSuccess}
            />
        </>
    );
} 