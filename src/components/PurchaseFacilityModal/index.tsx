import { useState, useEffect } from 'react';
import { useWriteContract, useAccount, useWaitForTransactionReceipt } from 'wagmi';
import { MINER_GAME_MANAGER_ADDRESS, MINER_GAME_MANAGER_ABI } from '@/config/contracts';
import Modal from '@/components/Modal';
import Button from '@/components/Button';
import TransactionModal from '@/components/TransactionModal';
import { clearReferrer } from '@/utils/referral';
import styles from './PurchaseFacilityModal.module.scss';
import { useInitialFacilityPrice } from '@/hooks/useGames';
import { formatEther } from 'viem';

interface PurchaseFacilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tokenAddress: `0x${string}`;
  referrer?: `0x${string}`;
}

export default function PurchaseFacilityModal({ isOpen, onClose, onSuccess, tokenAddress, referrer }: PurchaseFacilityModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const [txStatus, setTxStatus] = useState<'idle' | 'pending' | 'confirming' | 'success' | 'error'>('idle');
  const { writeContractAsync } = useWriteContract();
  const { address } = useAccount();
  const initialPurchasePrice = useInitialFacilityPrice(tokenAddress);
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

  const handleBuyFacility = async () => {
    if (!address) {
      setError('Please connect your wallet first');
      return;
    }

    try {
      setTxStatus('pending');
      setError(null);

      const referrerAddress = referrer || '0x0000000000000000000000000000000000000000';

      console.log('referrerAddress', referrerAddress);

      const hash = await writeContractAsync({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'purchaseInitialFacility',
        args: [tokenAddress, referrerAddress],
        value: initialPurchasePrice ?? BigInt('14000000000000000000'), // 14 BERA
      });

      setTxHash(hash);
      setTxStatus('confirming');
    } catch (error) {
      console.error('Failed to buy facility:', error);
      setError(error instanceof Error ? error.message : 'Failed to purchase facility. Please try again.');
      setTxStatus('error');
    }
  };

  const handleTransactionClose = () => {
    setTxStatus('idle');
    setTxHash(undefined);
    setError(null);
  };

  const handleTransactionSuccess = () => {
    // Clear referrer after successful purchase
    if (referrer) {
      clearReferrer(tokenAddress);
    }
    onSuccess();
    onClose();
    handleTransactionClose();
  };

  return (
    <>
      <Modal isOpen={isOpen && txStatus === 'idle'} onClose={onClose}>
        <div className={styles.content}>
          <h2>Purchase Your First Mining Room</h2>
          <p>Start mining by purchasing your first mining room!</p>

          <h3>Set up miners in your bedroom</h3>

          <div className={styles.facilityImage}>
            <img src="/game/rooms/room1.png" alt="Mining Facility" />
          </div>


          <ul>
            <li>4 mining spaces for placing miners</li>
            <li>28 watts power output to support your miners</li>
            <li>Ability to start mining and earning rewards</li>
            <li>Option to upgrade your facility later</li>
            <li>Price: {formatEther(initialPurchasePrice ?? BigInt('150000000000000000'))} BNB</li>
          </ul>
          <p className={styles.note}>This is a one-time purchase to start mining.<br />You can upgrade your facility later to increase capacity and power output.</p>
          {error && txStatus === 'idle' && (
            <p className={styles.error}>
              {error}
            </p>
          )}
          <div className={styles.buttonGroup}>
            <Button fullWidth onClick={handleBuyFacility}>
              Purchase Room
            </Button>
          </div>
        </div>
      </Modal>

      <TransactionModal
        isOpen={txStatus !== 'idle'}
        onClose={handleTransactionClose}
        status={txStatus === 'idle' ? 'pending' : txStatus}
        txHash={txHash}
        title="Purchase Mining Room"
        description="Your mining room has been purchased successfully! Don't forget to buy a miner once the game goes live!"
        error={error || undefined}
        onSuccess={handleTransactionSuccess}
      />
    </>
  );
} 