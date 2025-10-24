import { useState, useEffect, useMemo } from 'react';
import { useWriteContract, useAccount, useWaitForTransactionReceipt, useReadContract, useSimulateContract, useBalance } from 'wagmi';
import { MINER_GAME_MANAGER_ADDRESS, MINER_GAME_MANAGER_ABI } from '@/config/contracts';
import { useGameDetails, ERC20_ABI } from '@/hooks/useGames';
import Modal from '@/components/Modal';
import Button from '@/components/Button';
import TransactionModal from '@/components/TransactionModal';

import styles from './ClaimRewardsModal.module.scss';
import { formatTokenAmount, formatSeconds, formatContractError } from '@/utils/formatters';

interface ClaimRewardsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tokenAddress: `0x${string}`;
  tokenSymbol: string;
  isActive: boolean;
}

export default function ClaimRewardsModal({ isOpen, onClose, onSuccess, tokenAddress, tokenSymbol, isActive }: ClaimRewardsModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const [txStatus, setTxStatus] = useState<'idle' | 'pending' | 'confirming' | 'success' | 'error'>('idle');
  const [isReducingLockTime, setIsReducingLockTime] = useState(false);
  const [isApprovingAffiliated, setIsApprovingAffiliated] = useState(false);
  const [sliderValue, setSliderValue] = useState<number>(100);
  const { writeContractAsync } = useWriteContract();
  const { address } = useAccount();

  // Fetch game details to get affiliated token info
  const gameDetails = useGameDetails(tokenAddress);
  const affiliatedToken = gameDetails?.affiliatedToken;
  const affiliatedTokenClaimMaxAmount = gameDetails?.affiliatedTokenClaimMaxAmount || BigInt(0);

  // Fetch claim lock time from contract
  const { data: claimLockTime } = useReadContract({
    address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
    abi: MINER_GAME_MANAGER_ABI,
    functionName: 'claimLockTime',
    query: {
      enabled: !!tokenAddress && isOpen,
    },
  });

  // Fetch pending rewards and power bill
  const { data: pendingRewards } = useReadContract({
    address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
    abi: MINER_GAME_MANAGER_ABI,
    functionName: 'pendingRewards',
    args: [tokenAddress, address as `0x${string}`],
    query: {
      enabled: !!address && isOpen,
      refetchInterval: 2000,
    },
  });

  const { data: pendingPowerBill } = useReadContract({
    address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
    abi: MINER_GAME_MANAGER_ABI,
    functionName: 'pendingPowerBill',
    args: [tokenAddress, address as `0x${string}`],
    query: {
      enabled: !!address && isOpen,
      refetchInterval: 2000,
    },
  });

  // Fetch claim timestamp
  const { data: playerGameClaimTimestamp } = useReadContract({
    address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
    abi: MINER_GAME_MANAGER_ABI,
    functionName: 'playerGameClaimTimestamp',
    args: [tokenAddress, address as `0x${string}`],
    query: {
      enabled: !!address && isOpen,
      refetchInterval: 1000, // Refetch every second for real-time countdown
    },
  });

  // Fetch claim cost
  const { data: claimCost } = useReadContract({
    address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
    abi: MINER_GAME_MANAGER_ABI,
    functionName: 'claimCostPerGame',
    args: [tokenAddress],
    query: {
      enabled: !!tokenAddress && isOpen,
    },
  });

  // Fetch player's existing lock time reduction
  const { data: playerLockTimeReduction } = useReadContract({
    address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
    abi: MINER_GAME_MANAGER_ABI,
    functionName: 'playerLockTimeReduction',
    args: [tokenAddress, address as `0x${string}`],
    query: {
      enabled: !!address && !!tokenAddress && !!affiliatedToken && affiliatedTokenClaimMaxAmount > 0 && isOpen,
    },
  });

  // Fetch ETH balance
  const { data: ethBalance } = useBalance({
    address,
    query: {
      enabled: !!address && isOpen,
    },
  });

  // Fetch affiliated token balance
  const { data: affiliatedTokenBalance } = useBalance({
    address,
    token: affiliatedToken as `0x${string}`,
    query: {
      enabled: !!address && !!affiliatedToken && isOpen,
    },
  });

  // Fetch affiliated token allowance
  const { data: affiliatedTokenAllowance, refetch: refetchAffiliatedAllowance } = useReadContract({
    address: affiliatedToken as `0x${string}`,
    abi: ERC20_ABI,
    functionName: 'allowance',
    args: [address as `0x${string}`, MINER_GAME_MANAGER_ADDRESS as `0x${string}`],
    query: {
      enabled: !!address && !!affiliatedToken && isOpen,
    },
  });

  // Fetch affiliated token symbol
  const { data: affiliatedTokenSymbol } = useReadContract({
    address: affiliatedToken as `0x${string}`,
    abi: ERC20_ABI,
    functionName: 'symbol',
    query: {
      enabled: !!affiliatedToken,
    },
  });

  // Calculate time until claim is available
  const [timeUntilClaim, setTimeUntilClaim] = useState<bigint>(BigInt(0));
  
  useEffect(() => {
    const updateTimeUntilClaim = () => {
      if (playerGameClaimTimestamp) {
        const now = BigInt(Math.floor(Date.now() / 1000));
        const timeRemaining = playerGameClaimTimestamp > now ? playerGameClaimTimestamp - now : BigInt(0);
        setTimeUntilClaim(timeRemaining);
      }
    };

    updateTimeUntilClaim();
    const interval = setInterval(updateTimeUntilClaim, 1000);
    return () => clearInterval(interval);
  }, [playerGameClaimTimestamp]);

  const rewardsAmount = pendingRewards || BigInt(0);
  const powerBillAmount = pendingPowerBill || BigInt(0);
  const netRewards = rewardsAmount > powerBillAmount ? rewardsAmount - powerBillAmount : BigInt(0);
  const isClaimLocked = Boolean(timeUntilClaim && timeUntilClaim > BigInt(0));
  const claimCostAmount = claimCost || BigInt(0);
  const hasEnoughEth = ethBalance ? ethBalance.value >= claimCostAmount : false;

  // Lock time reduction logic
  const maxLockTimeReduction = claimLockTime ? claimLockTime / BigInt(2) : BigInt(0); // 50% max reduction
  const existingReduction = playerLockTimeReduction ?? BigInt(0);
  const remainingReduction = maxLockTimeReduction > existingReduction ? maxLockTimeReduction - existingReduction : BigInt(0);
  
  const actualMaxReduction = useMemo(() => {
    if (timeUntilClaim > remainingReduction) {
      return remainingReduction;
    } else {
      // Round down to the nearest minute to prevent constant changes
      const roundedTime = (timeUntilClaim / BigInt(60)) * BigInt(60);
      return roundedTime > BigInt(0) ? roundedTime : BigInt(0);
    }
  }, [timeUntilClaim, remainingReduction]);
  
  // Calculate the maximum amount of tokens that can still be used for reduction
  const maxAmountForActualReduction = useMemo(() => {
    return affiliatedTokenClaimMaxAmount > 0 && actualMaxReduction > 0 ? 
      (affiliatedTokenClaimMaxAmount * actualMaxReduction) / maxLockTimeReduction : BigInt(0);
  }, [affiliatedTokenClaimMaxAmount, actualMaxReduction, maxLockTimeReduction]);
  
  const reductionAmountBigInt = sliderValue > 0 ? 
    (BigInt(sliderValue) * maxAmountForActualReduction) / BigInt(100) : BigInt(0);
  const hasEnoughAffiliatedBalance = affiliatedTokenBalance ? affiliatedTokenBalance.value >= maxAmountForActualReduction : false;
  const hasEnoughAffiliatedAllowance = affiliatedTokenAllowance ? affiliatedTokenAllowance >= maxAmountForActualReduction : false;
  const needsAffiliatedApproval = useMemo(() => {
    return maxAmountForActualReduction > 0 && !hasEnoughAffiliatedAllowance;
  }, [maxAmountForActualReduction, hasEnoughAffiliatedAllowance]);
  const canReduceLockTime = affiliatedToken && affiliatedTokenClaimMaxAmount > 0 && isClaimLocked;

  // Calculate lock time reduction based on original lock time, but capped by actual max reduction
  const lockTimeReduction = reductionAmountBigInt > 0 && affiliatedTokenClaimMaxAmount > 0 ? 
    (reductionAmountBigInt * maxLockTimeReduction) / affiliatedTokenClaimMaxAmount : BigInt(0);
  const actualLockTimeReduction = lockTimeReduction > actualMaxReduction ? actualMaxReduction : lockTimeReduction;

  // Simulate the claimRewards transaction
  const { data: simulateClaimRewards, error: simulateClaimError } = useSimulateContract({
    address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
    abi: MINER_GAME_MANAGER_ABI,
    functionName: 'claimRewards',
    args: [tokenAddress],
    value: claimCostAmount,
    query: {
      enabled: !!address && netRewards > 0 && !isClaimLocked && hasEnoughEth && isOpen,
    },
  });

  // Simulate the reduceLockTime transaction
  const { data: simulateReduceLockTime, error: simulateReduceError } = useSimulateContract({
    address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
    abi: MINER_GAME_MANAGER_ABI,
    functionName: 'reduceLockTime',
    args: [tokenAddress, reductionAmountBigInt],
    query: {
      enabled: !!address && canReduceLockTime && reductionAmountBigInt > 0 && hasEnoughAffiliatedBalance && hasEnoughAffiliatedAllowance && isOpen,
    },
  });

  // Simulate the approve transaction for affiliated token
  const { data: simulateAffiliatedApprove, error: simulateAffiliatedApproveError } = useSimulateContract({
    address: affiliatedToken as `0x${string}`,
    abi: ERC20_ABI,
    functionName: 'approve',
    args: [MINER_GAME_MANAGER_ADDRESS as `0x${string}`, maxAmountForActualReduction],
    query: {
      enabled: !!address && !!needsAffiliatedApproval && hasEnoughAffiliatedBalance && isOpen,
    },
  });

  // Watch for transaction confirmation
  const { isSuccess, isError } = useWaitForTransactionReceipt({
    hash: txHash,
  });

  // Handle transaction success/failure
  if (isSuccess && txStatus === 'confirming') {
    if (isReducingLockTime) {
      setTxStatus('success');
    } else if (isApprovingAffiliated) {
      refetchAffiliatedAllowance().then(() => {
        setIsApprovingAffiliated(false);
        setTxStatus('idle');
        setTxHash(undefined);
      }).catch((error) => {
        console.error('Error refetching affiliated allowance:', error);
        setIsApprovingAffiliated(false);
        setTxStatus('idle');
        setTxHash(undefined);
      });
    } else {
      setTxStatus('success');
    }
  } else if (isError && txStatus === 'confirming') {
    setTxStatus('error');
    setError('Transaction failed. Please try again.');
    if (isReducingLockTime) {
      setIsReducingLockTime(false);
    }
    if (isApprovingAffiliated) {
      setIsApprovingAffiliated(false);
    }
  }

  const handleClaimRewards = async () => {
    if (!address) {
      setError('Please connect your wallet first');
      return;
    }

    if (netRewards <= 0) {
      setError('No rewards available to claim');
      return;
    }

    if (isClaimLocked) {
      setError('Claim is still locked');
      return;
    }

    if (!hasEnoughEth) {
      setError('Insufficient BERA balance for claim cost');
      return;
    }

    if (!simulateClaimRewards?.request) {
      setError('Transaction cannot be prepared. Please try again.');
      return;
    }
    
    try {
      setTxStatus('pending');
      setError(null);
      
      const hash = await writeContractAsync(simulateClaimRewards.request);
      setTxHash(hash);
      setTxStatus('confirming');
    } catch (error) {
      console.error('Failed to claim rewards:', error);
      setError(error instanceof Error ? error.message : 'Failed to claim rewards. Please try again.');
      setTxStatus('error');
    }
  };

  const handleReduceLockTime = async () => {
    if (!address) {
      setError('Please connect your wallet first');
      return;
    }

    if (sliderValue <= 0) {
      setError('Please select an amount using the slider');
      return;
    }

    if (!hasEnoughAffiliatedBalance) {
      setError('Insufficient affiliated token balance');
      return;
    }

    if (!simulateReduceLockTime?.request) {
      setError('Transaction cannot be prepared. Please try again.');
      return;
    }
    
    try {
      setIsReducingLockTime(true);
      setTxStatus('pending');
      setError(null);
      
      const hash = await writeContractAsync(simulateReduceLockTime.request);
      setTxHash(hash);
      setTxStatus('confirming');
    } catch (error) {
      console.error('Failed to reduce lock time:', error);
      setError(error instanceof Error ? error.message : 'Failed to reduce lock time. Please try again.');
      setTxStatus('error');
      setIsReducingLockTime(false);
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
      
      const hash = await writeContractAsync(simulateAffiliatedApprove.request);
      setTxHash(hash);
      setTxStatus('confirming');
    } catch (error) {
      console.error('Failed to approve affiliated token:', error);
      setError(error instanceof Error ? error.message : 'Failed to approve affiliated tokens. Please try again.');
      setIsApprovingAffiliated(false);
    }
  };

  const handleTransactionClose = () => {
    setTxStatus('idle');
    setTxHash(undefined);
    setError(null);
    setIsReducingLockTime(false);
    setIsApprovingAffiliated(false);
  };

  const handleTransactionSuccess = () => {
    onSuccess();
    onClose();
    handleTransactionClose();
  };

  return (
    <>
      <Modal isOpen={isOpen && txStatus === 'idle'} onClose={onClose}>
        <div className={styles.content}>
          <h2>Claim Rewards</h2>
          <p>Review your mining rewards and power costs below.</p>

          {claimCostAmount > 0 && (
            <>
              <div>
                <p>
                  To claim your rewards, you need to pay a fee of{' '}
                  <span className={`${styles.value} ${hasEnoughEth ? '' : styles.negative}`}>
                    {(() => {
                      const formatted = formatTokenAmount(claimCostAmount, 18);
                      return `${formatted.value}${formatted.unit} BERA`;
                    })()}
                  </span>
                </p>
              </div>
            </>
          )}

          <div className={styles.rewardsSummary}>
            <div className={styles.summaryRow}>
              <span className={styles.label}>Gross Rewards:</span>
              <span className={styles.value}>
                {(() => {
                  const formatted = formatTokenAmount(pendingRewards || BigInt(0));
                  return `${formatted.value}${formatted.unit} $${tokenSymbol}`;
                })()}
              </span>
            </div>
            
            <div className={styles.summaryRow}>
              <span className={styles.label}>Power Bill:</span>
              <span className={`${styles.value} ${styles.negative}`}>
                {(() => {
                  const formatted = formatTokenAmount(pendingPowerBill || BigInt(0));
                  return `${formatted.value}${formatted.unit} $${tokenSymbol}`;
                })()}
              </span>
            </div>
            
            <div className={styles.divider}></div>
            
            <div className={`${styles.summaryRow} ${styles.total}`}>
              <span className={styles.label}>Net Rewards:</span>
              <span className={`${styles.value} ${netRewards > 0 ? styles.positive : styles.zero}`}>
                {(() => {
                  const formatted = formatTokenAmount(netRewards);
                  return `${formatted.value}${formatted.unit} $${tokenSymbol}`;
                })()}
              </span>
            </div>
          </div>

          {/* Lock Time Reduction Section */}
          {canReduceLockTime && (
            <div className={styles.lockReduction}>
              <h3>Reduce Lock Time</h3>
              <p>Use ${affiliatedTokenSymbol} tokens to reduce your claim lock time. You can reduce up to 50% of the original lock time.</p>
              
              {remainingReduction > 0 ? (
                <>
                  <div className={styles.reductionInput}>
                    <div className={styles.sliderContainer}>
                      <label htmlFor="reduction-slider">
                        {sliderValue}% of max ({(() => {
                          const formatted = formatTokenAmount(reductionAmountBigInt);
                          return `${formatted.value}${formatted.unit} $${affiliatedTokenSymbol}`;
                        })()})
                      </label>
                      <input
                        id="reduction-slider"
                        type="range"
                        min="0"
                        max="100"
                        value={sliderValue}
                        onChange={(e) => setSliderValue(Number(e.target.value))}
                        disabled={txStatus === 'pending'}
                        className={styles.slider}
                      />
                      <div className={styles.sliderLabels}>
                        <span>0%</span>
                        <span>100%</span>
                      </div>
                    </div>
                  </div>

                  {sliderValue > 0 && (
                    <div className={styles.reductionInfo}>
                      <p>Current lock time: {formatSeconds(timeUntilClaim)}</p>
                      <p>Lock time reduction: {formatSeconds(actualLockTimeReduction)}</p>
                      <p>Time remaining after reduction: {formatSeconds(timeUntilClaim - actualLockTimeReduction)}</p>
                      <p>Your balance: {(() => {
                        const formatted = formatTokenAmount(affiliatedTokenBalance?.value || BigInt(0));
                        return `${formatted.value}${formatted.unit} $${affiliatedTokenSymbol}`;
                      })()}</p>
                      <p>Max amount you can use: {(() => {
                        const formatted = formatTokenAmount(maxAmountForActualReduction);
                        return `${formatted.value}${formatted.unit} $${affiliatedTokenSymbol}`;
                      })()}</p>
                      <p>Existing reduction used: {formatSeconds(existingReduction)}</p>
                      <p>Remaining reduction available: {formatSeconds(remainingReduction)}</p>
                    </div>
                  )}

                  {needsAffiliatedApproval ? (
                    <Button
                      onClick={handleAffiliatedApprove}
                      disabled={!hasEnoughAffiliatedBalance || isApprovingAffiliated || txStatus === 'pending' || !simulateAffiliatedApprove?.request}
                      fullWidth
                    >
                      {isApprovingAffiliated ? 'Approving...' : `Approve ${(() => {
                        const formatted = formatTokenAmount(maxAmountForActualReduction);
                        return `${formatted.value}${formatted.unit} $${affiliatedTokenSymbol}`;
                      })()}`}
                    </Button>
                  ) : (
                    <Button
                      onClick={handleReduceLockTime}
                      disabled={sliderValue <= 0 || !hasEnoughAffiliatedBalance || !simulateReduceLockTime?.request || txStatus === 'pending'}
                      fullWidth
                    >
                      {isReducingLockTime ? 'Reducing Lock Time...' : 'Reduce Lock Time'}
                    </Button>
                  )}
                </>
              ) : (
                <div className={styles.reductionInfo}>
                  <p>Current lock time: {formatSeconds(timeUntilClaim)}</p>
                  <p>Existing reduction used: {formatSeconds(existingReduction)}</p>
                  <p>Maximum reduction reached: You have already used the maximum 50% lock time reduction.</p>
                </div>
              )}
            </div>
          )}

          {!isActive || (error && txStatus === 'idle') || (netRewards > 0 && !isClaimLocked && hasEnoughEth && simulateClaimError) || (isClaimLocked && timeUntilClaim > 0) || (!hasEnoughEth && claimCostAmount > 0) || (canReduceLockTime && sliderValue > 0 && simulateReduceError) || (needsAffiliatedApproval && simulateAffiliatedApproveError) ? (
            <p className={styles.error}>
              {
                !isActive ? 'Game is not active' : (
                  error ||
                (isClaimLocked ? `Claim will be available in ${formatSeconds(timeUntilClaim)}` : null) ||
                (!hasEnoughEth && claimCostAmount > 0 ? `Insufficient BERA balance. You need ${(() => {
                  const formatted = formatTokenAmount(claimCostAmount, 18);
                  return `${formatted.value}${formatted.unit} BERA`;
                })()} to claim rewards.` : null) ||
                formatContractError(simulateClaimError) ||
                formatContractError(simulateReduceError) ||
                formatContractError(simulateAffiliatedApproveError)
              )
              }
            </p>
          ) : null}

          <div className={styles.buttonGroup}>
            <Button
              fullWidth
              onClick={handleClaimRewards}
              disabled={!isActive || netRewards <= 0 || isClaimLocked || !hasEnoughEth || !simulateClaimRewards?.request || txStatus === 'pending'}
            >
              {
                !isActive ? 'Game is not active' :
                txStatus === 'pending'
                ? 'Claiming...'
                : isClaimLocked
                ? `Claim Locked (${formatSeconds(timeUntilClaim)})`
                : !hasEnoughEth && claimCostAmount > 0
                ? 'Insufficient BERA'
                : netRewards > 0
                ? `Claim Rewards${claimCostAmount > 0 ? ` (${(() => {
                    const formatted = formatTokenAmount(claimCostAmount, 18);
                    return `${formatted.value}${formatted.unit} BERA`;
                  })()})` : ''}`
                : 'No Rewards Available'}
            </Button>
          </div>
        </div>
      </Modal>

      <TransactionModal
        isOpen={txStatus !== 'idle'}
        onClose={handleTransactionClose}
        status={txStatus === 'idle' ? 'pending' : txStatus}
        txHash={txHash}
        title={isReducingLockTime ? "Reduce Lock Time" : "Claim Mining Rewards"}
        description={isReducingLockTime ? 
          `Successfully reduced lock time by ${formatSeconds(actualLockTimeReduction)}!` : 
          `Successfully claimed $${tokenSymbol} mining rewards!`}
        error={error || undefined}
        onSuccess={handleTransactionSuccess}
      />
    </>
  );
}