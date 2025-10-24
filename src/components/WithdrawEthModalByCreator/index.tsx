import { useState } from 'react';
import { useWriteContract, useAccount, useWaitForTransactionReceipt, useReadContract, useSimulateContract } from 'wagmi';
import { MINER_GAME_MANAGER_ADDRESS, MINER_GAME_MANAGER_ABI, MINER_GAME_AUTHORITY_ADDRESS, MINER_GAME_AUTHORITY_ABI } from '@/config/contracts';
import { formatEther } from 'viem';
import Modal from '@/components/Modal';
import Button from '@/components/Button';
import TransactionModal from '@/components/TransactionModal';

import styles from './WithdrawEthModalByCreator.module.scss';

interface WithdrawEthModalByCreatorProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tokenAddress: `0x${string}`;
}

export default function WithdrawEthModalByCreator({ isOpen, onClose, onSuccess, tokenAddress }: WithdrawEthModalByCreatorProps) {
  const [error, setError] = useState<string | null>(null);
  const [txStatus, setTxStatus] = useState<'idle' | 'pending' | 'confirming' | 'success' | 'error'>('idle');
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContractAsync } = useWriteContract();
  const { address } = useAccount();


  // Fetch claim lock time from contract
  const { data: gameEthBalance } = useReadContract({
    address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
    abi: MINER_GAME_MANAGER_ABI,
    functionName: 'gameCreatorProfit',
    args: [tokenAddress],
    query: {
      enabled: !!tokenAddress && isOpen && !!address,
    },
  });

  // Simulate the claimRewards transaction
  const { data: simulateWithdrawEth, error: simulateWithdrawEthError } = useSimulateContract({
    address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
    abi: MINER_GAME_MANAGER_ABI,
    functionName: 'withdrawFromGameCreator',
    args: [tokenAddress],
    query: {
      enabled: !!address && isOpen,
    },
  });

  const handleTransactionClose = () => {
    setTxStatus('idle');
    setTxHash(undefined);
    setError(null);
  };

  // Watch for transaction confirmation
  const { isSuccess, isError } = useWaitForTransactionReceipt({
    hash: txHash,
  });

  // Handle transaction success/failure
  if (isSuccess && txStatus === 'confirming') {
      setTxStatus('success');
  } else if (isError && txStatus === 'confirming') {
    setTxStatus('error');
    setError('Transaction failed. Please try again.');
  }


  const handleWithdrawEth = async () => {
    if (!address) {
      setError('Please connect your wallet first');
      return;
    }

    if (!simulateWithdrawEth?.request) {
      setError('Transaction cannot be prepared. Please try again.');
      return;
    }

    try {
      setTxStatus('pending');
      setError(null);

      const hash = await writeContractAsync(simulateWithdrawEth.request);
      setTxHash(hash);
      setTxStatus('confirming');
    } catch (error) {
      console.error('Failed to withdraw profit for game creator:', error);
      setError(error instanceof Error ? error.message : 'Failed to withdraw profit for game creator. Please try again.');
      setTxStatus('error');
    }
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
          <h2>Withdraw BERA</h2>
          <p>Review your withdraw below.</p>

          <div className={styles.rewardsSummary}>
            <div className={styles.summaryRow}>
              <span className={styles.label}>Withdraw Amount:</span>
              <span className={styles.value}>{formatEther(gameEthBalance ?? BigInt(0))} BERA</span>
            </div>
            <div className={styles.divider}></div>
          </div>

          <div className={styles.buttonGroup}>
            <Button
              fullWidth
              onClick={handleWithdrawEth}
              disabled={gameEthBalance === BigInt(0) || !simulateWithdrawEth?.request || txStatus === 'pending'}
            >
              {txStatus === 'pending'
              ? 'Withdrawing...'
              : 'Withdraw BERA'}
            </Button>
          </div>
        </div>
      </Modal>
      <TransactionModal
        isOpen={txStatus !== 'idle'}
        onClose={handleTransactionClose}
        status={txStatus === 'idle' ? 'pending' : txStatus}
        txHash={txHash}
        title={"Withdraw BERA"}
        description={`Successfully withdraw!`}
        error={error || undefined}
        onSuccess={handleTransactionSuccess}
      />
    </>
  )
}