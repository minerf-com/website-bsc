import { useState, useEffect } from 'react';
import { useWriteContract, useAccount, useWaitForTransactionReceipt, useBalance, useReadContract, useConfig, usePublicClient, useSimulateContract } from 'wagmi';
import { MINER_GAME_MANAGER_ADDRESS, MINER_GAME_MANAGER_ABI } from '@/config/contracts';
import { useFacility, ERC20_ABI } from '@/hooks/useGames';
import { formatPowerConsumption, formatTokenAmount, formatContractError, formatSeconds } from '@/utils/formatters';
import Modal from '@/components/Modal';
import Button from '@/components/Button';
import TransactionModal from '@/components/TransactionModal';

import styles from './UpgradeFacilityModal.module.scss';

interface UpgradeFacilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tokenAddress: `0x${string}`;
  facilityLevel: number;
  tokenSymbol: string;
  tokenDecimals: number;
  timeUntilUpgrade: bigint;
  affiliatedToken: `0x${string}` | null;
  isGameActive: boolean | undefined;
}

export default function UpgradeFacilityModal({ isOpen, onClose, onSuccess, tokenAddress, facilityLevel, tokenSymbol, tokenDecimals, timeUntilUpgrade, affiliatedToken, isGameActive }: UpgradeFacilityModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const [txStatus, setTxStatus] = useState<'idle' | 'pending' | 'confirming' | 'success' | 'error'>('idle');
  const [isApproving, setIsApproving] = useState(false);
  const [isApprovingAffiliated, setIsApprovingAffiliated] = useState(false);
  const { address } = useAccount();
  const config = useConfig();
  const publicClient = usePublicClient();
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

  // Check current allowance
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

  // Check if facility has an affiliated cost
  const { data: affiliatedFacilityCost } = useReadContract({
    address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
    abi: MINER_GAME_MANAGER_ABI,
    functionName: 'affiliatedFacilityCost',
    args: [tokenAddress, BigInt(facilityLevel + 1)],
    query: {
      enabled: !!address && isOpen && !!affiliatedToken,
    },
  });

  // Check affiliated token symbol
  const { data: affiliatedTokenSymbol } = useReadContract({
    address: affiliatedToken as `0x${string}`,
    abi: ERC20_ABI,
    functionName: 'symbol',
    query: {
      enabled: !!affiliatedToken,
    },
  });

  const currentFacility = useFacility(facilityLevel);
  const nextFacility = useFacility(facilityLevel + 1);

  console.log('nextFacility', nextFacility);

  const isNextFacilityAvailable = nextFacility?.maxMiners !== BigInt(0);
  const facilityCost = nextFacility?.cost || BigInt(0);

  const formattedFacilityCost = formatTokenAmount(facilityCost);
  const formattedAffiliatedFacilityCost = formatTokenAmount(affiliatedFacilityCost || BigInt(0));

  console.log('affiliatedAllowance', affiliatedAllowance);

  const hasEnoughAllowance = allowance ? allowance >= facilityCost : false;
  const hasEnoughBalance = tokenBalance ? tokenBalance.value >= facilityCost : false;
  const hasEnoughAffiliatedBalance = affiliatedToken ? (affiliatedTokenBalance ? affiliatedTokenBalance.value >= (affiliatedFacilityCost || BigInt(0)) : false) : true;
  const hasEnoughAffiliatedAllowance = affiliatedAllowance ? affiliatedAllowance >= (affiliatedFacilityCost || BigInt(0)) : false;
  const needsApproval = !hasEnoughAllowance;
  const needsAffiliatedApproval = affiliatedToken && affiliatedFacilityCost && affiliatedFacilityCost > 0 && !hasEnoughAffiliatedAllowance;
  const isLocked = Boolean(timeUntilUpgrade && timeUntilUpgrade > BigInt(0));

  // Simulate the buyNewFacility transaction
  const { data: simulateBuyFacility, error: simulateBuyError } = useSimulateContract({
    address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
    abi: MINER_GAME_MANAGER_ABI,
    functionName: 'buyNewFacility',
    args: [tokenAddress],
    query: {
      enabled: !!address && hasEnoughAllowance && hasEnoughBalance && hasEnoughAffiliatedBalance && isNextFacilityAvailable && isOpen && !isLocked,
    },
  });

  // Simulate the approve transaction
  const { data: simulateApprove, error: simulateApproveError } = useSimulateContract({
    address: tokenAddress,
    abi: ERC20_ABI,
    functionName: 'approve',
    args: [MINER_GAME_MANAGER_ADDRESS as `0x${string}`, facilityCost],
    query: {
      enabled: !!address && !hasEnoughAllowance && hasEnoughBalance && isNextFacilityAvailable && isOpen,
    },
  });

  // Simulate the approve transaction for affiliated token
  const { data: simulateAffiliatedApprove, error: simulateAffiliatedApproveError } = useSimulateContract({
    address: affiliatedToken as `0x${string}`,
    abi: ERC20_ABI,
    functionName: 'approve',
    args: [MINER_GAME_MANAGER_ADDRESS as `0x${string}`, affiliatedFacilityCost || BigInt(0)],
    query: {
      enabled: !!address && !!needsAffiliatedApproval && hasEnoughAffiliatedBalance && isOpen,
    },
  });

  // Contract write hooks
  const { 
    writeContract: writeBuyFacility, 
    isPending: isBuyFacilityPending,
    data: buyFacilityHash,
    error: buyFacilityError 
  } = useWriteContract();
  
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

  // Watch for transaction confirmation
  const { isSuccess, isError, error: receiptError, data: receipt } = useWaitForTransactionReceipt({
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

  // Handle buy facility transaction hash
  useEffect(() => {
    if (buyFacilityHash && txStatus === 'pending') {
      console.log('Buy facility transaction hash received:', buyFacilityHash);
      setTxHash(buyFacilityHash);
      setTxStatus('confirming');
    }
  }, [buyFacilityHash, txStatus]);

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

  // Handle buy facility transaction errors
  useEffect(() => {
    if (buyFacilityError && txStatus === 'pending') {
      console.error('Buy facility transaction error:', buyFacilityError);
      setError(buyFacilityError.message || 'Failed to upgrade facility. Please try again.');
      setTxStatus('error');
    }
  }, [buyFacilityError, txStatus]);

  // Helper function to get transaction failure reason
  const getTransactionFailureReason = async (hash: `0x${string}`) => {
    try {
      if (!publicClient) return null;
      
      const transaction = await publicClient.getTransaction({ hash });
      const receipt = await publicClient.getTransactionReceipt({ hash });
      
      if (receipt.status === 'success') return null;
      
      // Try to simulate the transaction to get the revert reason
      try {
        await publicClient.call({
          to: transaction.to,
          data: transaction.input,
          value: transaction.value,
          blockNumber: receipt.blockNumber - BigInt(1),
        });
      } catch (simulationError: any) {
        console.log('Simulation error:', simulationError);
        
        // Extract revert reason from simulation error
        if (simulationError.data) {
          return simulationError.data;
        }
        if (simulationError.message) {
          return simulationError.message;
        }
      }
      
      return null;
    } catch (error) {
      console.error('Error getting transaction failure reason:', error);
      return null;
    }
  };

  // Handle transaction success/failure
  if (isSuccess && txStatus === 'confirming') {
    console.log('Transaction successful! Receipt:', receipt);
    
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
    console.log('Receipt data:', receipt);
    
    // Get detailed failure reason
    if (txHash) {
      getTransactionFailureReason(txHash).then((reason) => {
        console.log('Transaction failure reason:', reason);
        
        let errorMessage = 'Transaction failed. Please try again.';
        if (reason) {
          errorMessage = `Transaction failed: ${reason}`;
        } else if (receiptError?.message) {
          errorMessage = receiptError.message;
        }
        
        setError(errorMessage);
      }).catch((err) => {
        console.error('Error getting failure reason:', err);
        setError(receiptError?.message || 'Transaction failed. Please try again.');
      });
    } else {
      setError(receiptError?.message || 'Transaction failed. Please try again.');
    }
    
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

  const handleBuyFacility = async () => {
    console.log('handleBuyFacility called');
    console.log('address:', address);
    console.log('hasEnoughAllowance:', hasEnoughAllowance);
    console.log('facilityCost:', facilityCost);
    console.log('tokenAddress:', tokenAddress);
    
    if (!address) {
      console.log('No address, setting error');
      setError('Please connect your wallet first');
      return;
    }

    if (!hasEnoughAllowance) {
      console.log('Not enough allowance, setting error');
      setError('Please approve tokens first');
      return;
    }

    if (needsAffiliatedApproval) {
      console.log('Not enough affiliated allowance, setting error');
      setError('Please approve affiliated tokens first');
      return;
    }

    if (!simulateBuyFacility?.request) {
      setError('Transaction cannot be prepared. Please try again.');
      return;
    }
    
    console.log('About to start transaction...');
    
    try {
      console.log('Setting status to pending');
      setTxStatus('pending');
      setError(null);
      
      console.log('Calling writeBuyFacility');
      
      writeBuyFacility(simulateBuyFacility.request);
    } catch (error) {
      console.error('Failed to buy facility:', error);
      console.log('Error details:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        error
      });
      setError(error instanceof Error ? error.message : 'Failed to Upgrade facility. Please try again.');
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
          <h2>{isNextFacilityAvailable ? 'Upgrade Room' : 'Maximum Room Level'}</h2>
          <p>{isNextFacilityAvailable ? 'Upgrade your room to increase capacity and power output.' : 'You have reached the maximum room level. No further upgrades are available.'}</p>

          <div className={styles.facilities}>
            <div className={styles.facility}>
              <h3>Room {facilityLevel}</h3>
              <div className={styles.facilityImage}>
                <img src={`/game/rooms/room${facilityLevel}.png`} alt="Mining Facility" />
              </div>
              <ul className={styles.facilityInfo}>
                <li>Max Miners: {currentFacility?.maxMiners.toString()}</li>
                <li>Power Output: {(() => {
                  const formatted = formatPowerConsumption(currentFacility?.totalPowerOutput || BigInt(0));
                  return `${formatted.value} ${formatted.unit}`;
                })()}</li>
              </ul>
            </div>
            {isNextFacilityAvailable && (
              <>
                <div className={styles.upgradeIcon}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M17 10.8572L16.2778 10.8572L16.2778 11.7142L15.5557 11.7142L15.5557 12.5716L14.1111 12.5716L14.1111 14.2856L12.6668 14.2856L12.6668 16L10.5 16L10.5 14.2856L11.2222 14.2856L11.2222 12.5716L12.6668 12.5716L12.6668 10.8572L4 10.8572L4 9.14281L12.6668 9.14281L12.6668 7.42843L11.2222 7.42842L11.2222 5.71438L10.5 5.71438L10.5 4L12.6668 4L12.6668 5.71439L14.1111 5.71439L14.1111 7.42843L15.5557 7.42843L15.5557 8.28579L16.2778 8.28579L16.2778 9.14281L17 9.14281L17 10.8572Z" fill="#FCF8FF"/>
                  </svg>
                </div>
                <div className={styles.facility}>
                  <h3>Room {facilityLevel + 1}</h3>
                  <div className={styles.facilityImage}>
                    <img src={`/game/rooms/room${facilityLevel + 1}.png`} alt="Mining Facility" />
                  </div>
                  <ul className={styles.facilityInfo}>
                    <li>Max Miners: {nextFacility?.maxMiners.toString()}</li>
                    <li>Power Output: {(() => {
                      const formatted = formatPowerConsumption(nextFacility?.totalPowerOutput || BigInt(0));
                      return `${formatted.value} ${formatted.unit}`;
                    })()}</li>
                    <li>Cost: {(() => {
                      return `${formattedFacilityCost.value}${formattedFacilityCost.unit} $${tokenSymbol}`;
                    })()}</li>
                    {affiliatedToken && affiliatedFacilityCost && affiliatedFacilityCost > 0 && (
                      <li>Additional: {(() => {
                        return `${formattedAffiliatedFacilityCost.value}${formattedAffiliatedFacilityCost.unit} $${affiliatedTokenSymbol}`;
                      })()}</li>
                    )}
                  </ul>
                </div>
              </>
            )}
          </div>

          {((error && txStatus === 'idle') || (needsApproval && simulateApproveError) || (needsAffiliatedApproval && simulateAffiliatedApproveError) || (!needsApproval && !needsAffiliatedApproval && simulateBuyError) || (!hasEnoughBalance && facilityCost > 0) || (!hasEnoughAffiliatedBalance && affiliatedFacilityCost && affiliatedFacilityCost > 0) || isLocked || !isGameActive) && isNextFacilityAvailable ? (
            <p className={styles.error}>
              {error ||
               formatContractError(simulateApproveError) ||
               formatContractError(simulateAffiliatedApproveError) ||
               formatContractError(simulateBuyError) ||
               (!isGameActive ? `Game is not active.` : null) ||
               (!hasEnoughBalance && facilityCost > 0 ? `Insufficient ${tokenSymbol} balance. You need ${formattedFacilityCost.value}${formattedFacilityCost.unit} $${tokenSymbol}.` : null) ||
               (!hasEnoughAffiliatedBalance && affiliatedFacilityCost && affiliatedFacilityCost > 0 ? `Insufficient affiliated token balance. You need ${formattedAffiliatedFacilityCost.value}${formattedAffiliatedFacilityCost.unit} $${affiliatedTokenSymbol}.` : null) ||
               (isLocked ? `Upgrade will be available in ${formatSeconds(timeUntilUpgrade)}` : null)}
            </p>
          ) : null}
          {isNextFacilityAvailable && (
            <div className={styles.buttonGroup}>
              {showMainTokenApproval ? (
                <Button
                  onClick={handleApprove}
                  disabled={
                    !address ||
                    !hasEnoughBalance ||
                    isApproving ||
                    txStatus === 'pending' ||
                    !simulateApprove?.request ||
                    isLocked ||
                    !isGameActive
                  }
                  fullWidth
                >
                  {isApproving ? 'Approving...' : `Approve ${formattedFacilityCost.value}${formattedFacilityCost.unit} $${tokenSymbol}`}
                </Button>
              ) : showAffiliatedTokenApproval ? (
                <Button
                  onClick={handleAffiliatedApprove}
                  disabled={
                    !address ||
                    !hasEnoughAffiliatedBalance ||
                    isApprovingAffiliated ||
                    txStatus === 'pending' ||
                    !simulateAffiliatedApprove?.request ||
                    isLocked ||
                    !isGameActive
                  }
                  fullWidth
                >
                  {isApprovingAffiliated ? 'Approving...' : `Approve ${formattedAffiliatedFacilityCost.value}${formattedAffiliatedFacilityCost.unit} $${affiliatedTokenSymbol}`}
                </Button>
              ) : (
                <Button
                  onClick={handleBuyFacility}
                  disabled={
                    !address ||
                    !hasEnoughBalance ||
                    !hasEnoughAffiliatedBalance ||
                    txStatus === 'pending' ||
                    !simulateBuyFacility?.request ||
                    isLocked ||
                    !isGameActive
                  }
                  fullWidth
                >
                  {txStatus === 'pending' ? 'Upgrading...' : 'Upgrade Room'}
                </Button>
              )}
            </div>
          )}
        </div>
      </Modal>

      <TransactionModal
        isOpen={txStatus !== 'idle'}
        onClose={handleTransactionClose}
        status={txStatus === 'idle' ? 'pending' : txStatus}
        txHash={txHash}
        title="Upgrade Mining Room"
        description="Your mining room has been Upgraded successfully! You can now start placing miners and earning rewards."
        error={error || undefined}
        onSuccess={handleTransactionSuccess}
      />
    </>
  );
} 