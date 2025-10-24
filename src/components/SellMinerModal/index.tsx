import { useState } from 'react';
import { useWriteContract, useAccount, useWaitForTransactionReceipt, useReadContract, useBalance } from 'wagmi';
import { MINER_GAME_MANAGER_ADDRESS, MINER_GAME_MANAGER_ABI } from '@/config/contracts';
import { MinerData } from '@/hooks/useGames';
import { formatHashrate, formatPowerConsumption, formatTokenAmount } from '@/utils/formatters';
import Modal from '@/components/Modal';
import Button from '@/components/Button';
import TransactionModal from '@/components/TransactionModal';

import styles from './SellMinerModal.module.scss';

interface SellMinerModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    tokenAddress: `0x${string}`;
    miner: MinerData | null;
    tokenSymbol: string;
}

export default function SellMinerModal({ isOpen, onClose, onSuccess, tokenAddress, miner, tokenSymbol }: SellMinerModalProps) {
    const [error, setError] = useState<string | null>(null);
    const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
    const [txStatus, setTxStatus] = useState<'idle' | 'pending' | 'confirming' | 'success' | 'error'>('idle');
    const { writeContractAsync } = useWriteContract();
    const { address } = useAccount();

    // Fetch ETH balance
    const { data: ethBalance } = useBalance({
        address,
        query: {
            enabled: !!address && isOpen,
        },
    });

    // Fetch removal fee for the miner
    const { data: removalFee } = useReadContract({
        address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
        abi: MINER_GAME_MANAGER_ABI,
        functionName: 'minerSecondHandMarket',
        args: [BigInt(miner?.minerIndex || 0)],
        query: {
            enabled: !!miner && isOpen,
        },
    });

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

    const handleSellMiner = async () => {
        if (!address || !miner) {
            setError('Please connect your wallet and select a miner');
            return;
        }

        if (!ethBalance || ethBalance.value < (removalFee || BigInt(0))) {
            setError('Insufficient BERA balance for removal fee');
            return;
        }

        try {
            setTxStatus('pending');
            setError(null);

            console.log('miner.id', miner.id);

            const hash = await writeContractAsync({
                address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
                abi: MINER_GAME_MANAGER_ABI,
                functionName: 'sellMiner',
                args: [tokenAddress, miner.id],
                value: removalFee,
            });

            setTxHash(hash);
            setTxStatus('confirming');
        } catch (error) {
            console.error('Failed to remove miner:', error);
            setError(error instanceof Error ? error.message : 'Failed to remove miner. Please try again.');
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

    const hasEnoughEth = ethBalance ? ethBalance.value >= (removalFee || BigInt(0)) : false;
    const removalFeeAmount = (removalFee && typeof removalFee === 'bigint') ? removalFee : BigInt(0);

    return (
        <>
            <Modal isOpen={isOpen && txStatus === 'idle'} onClose={onClose}>
                <div className={styles.content}>
                    <h2>Remove Miner</h2>
                    <p>
                        Remove your miner from your facility. This will free up space and power capacity.
                    </p>

                    {miner && (
                        <>
                            <div className={styles.minerDetails}>
                                <div className={styles.minerImage}>
                                    {/* <h3>Miner #{Number(miner.id)}</h3> */}
                                    <img
                                        src={`/game/miners/${Number(miner.minerIndex)}.png`}
                                        alt={`Miner Type ${Number(miner.minerIndex)}`}
                                    />
                                </div>
                                <div className={styles.minerInfo}>
                                    <ul className={styles.minerStats}>
                                        <li>
                                            <span className={styles.label}>Type:</span>
                                            <span>Miner {Number(miner.minerIndex)}</span>
                                        </li>
                                        <li>
                                            <span className={styles.label}>Position:</span>
                                            <span>({Number(miner.x)}, {Number(miner.y)})</span>
                                        </li>
                                        <li>
                                            <span className={styles.label}>Hashrate:</span>
                                            <span className={styles.hashrate}>
                                                {(() => {
                                                    const formatted = formatHashrate(miner.hashrate);
                                                    return `${formatted.value} ${formatted.unit}`;
                                                })()}
                                            </span>
                                        </li>
                                        <li>
                                            <span className={styles.label}>Power:</span>
                                            <span className={styles.power}>
                                                {(() => {
                                                    const formatted = formatPowerConsumption(miner.powerConsumption);
                                                    return `${formatted.value} ${formatted.unit}`;
                                                })()}
                                            </span>
                                        </li>
                                    </ul>
                                </div>
                            </div>

                            <div className={styles.priceSection}>
                                <div className={styles.removalFee}>
                                    <span className={styles.label}>Removal Fee:</span>
                                    <span className={`${styles.value} ${hasEnoughEth ? '' : styles.negative}`}>
                                        {(() => {
                                            const formatted = formatTokenAmount(removalFeeAmount, 18);
                                            return `${formatted.value}${formatted.unit} BERA`;
                                        })()}
                                    </span>
                                </div>
                                <p className={styles.priceNote}>
                                    You need to pay this fee to remove the miner from your facility.
                                </p>
                                {!hasEnoughEth && (
                                    <p className={styles.error}>
                                        Insufficient BERA balance. You need {(() => {
                                            const formatted = formatTokenAmount(removalFeeAmount, 18);
                                            return `${formatted.value}${formatted.unit} BERA`;
                                        })()} to remove this miner.
                                    </p>
                                )}
                            </div>
                        </>
                    )}

                    {error && txStatus === 'idle' && (
                        <p className={styles.error}>
                            {error}
                        </p>
                    )}

                    <div className={styles.buttonGroup}>
                        <Button
                            fullWidth
                            onClick={handleSellMiner}
                            disabled={!miner || !hasEnoughEth}
                        >
                            {!hasEnoughEth ? 'Insufficient BERA' : 'Remove Miner'}
                        </Button>
                    </div>
                </div>
            </Modal>

            <TransactionModal
                isOpen={txStatus !== 'idle'}
                onClose={handleTransactionClose}
                status={txStatus === 'idle' ? 'pending' : txStatus}
                txHash={txHash}
                title="Remove Miner"
                description={`Your miner has been successfully removed from your facility!`}
                error={error || undefined}
                onSuccess={handleTransactionSuccess}
            />
        </>
    );
} 