import { useState } from 'react';
import { useWriteContract, useAccount, useWaitForTransactionReceipt, useReadContract } from 'wagmi';
import { MINER_GAME_MANAGER_ADDRESS, MINER_GAME_MANAGER_ABI } from '@/config/v1/contracts';
import { MinerData } from '@/hooks/v1/useGames';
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

    // Fetch secondary market price for the miner
    const { data: secondaryMarketPrice } = useReadContract({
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

        try {
            setTxStatus('pending');
            setError(null);

            console.log('miner.id', miner.id);

            const hash = await writeContractAsync({
                address: MINER_GAME_MANAGER_ADDRESS as `0x${string}`,
                abi: MINER_GAME_MANAGER_ABI,
                functionName: 'sellMiner',
                args: [tokenAddress, miner.id],
            });

            setTxHash(hash);
            setTxStatus('confirming');
        } catch (error) {
            console.error('Failed to sell miner:', error);
            setError(error instanceof Error ? error.message : 'Failed to sell miner. Please try again.');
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

    const isSellable = secondaryMarketPrice && typeof secondaryMarketPrice === 'bigint' && secondaryMarketPrice > BigInt(0);
    const sellPrice = (secondaryMarketPrice && typeof secondaryMarketPrice === 'bigint') ? secondaryMarketPrice : BigInt(0);

    return (
        <>
            <Modal isOpen={isOpen && txStatus === 'idle'} onClose={onClose}>
                <div className={styles.content}>
                    <h2>Sell Miner</h2>
                    <p>
                        Sell your miner to free up space in your room.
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
                                <div className={styles.sellPrice}>
                                    {(() => {
                                        const formatted = formatTokenAmount(sellPrice);
                                        return `${formatted.value}${formatted.unit} ${tokenSymbol}`;
                                    })()}
                                </div>
                                <p className={styles.priceNote}>
                                    You will receive this amount when you sell your miner.
                                </p>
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
                            disabled={!miner}
                        >
                            Sell Miner
                        </Button>
                    </div>
                </div>
            </Modal>

            <TransactionModal
                isOpen={txStatus !== 'idle'}
                onClose={handleTransactionClose}
                status={txStatus === 'idle' ? 'pending' : txStatus}
                txHash={txHash}
                title="Sell Miner"
                description={`Your miner has been sold successfully! You received ${formatTokenAmount(sellPrice).value}${formatTokenAmount(sellPrice).unit} ${tokenSymbol}.`}
                error={error || undefined}
                onSuccess={handleTransactionSuccess}
            />
        </>
    );
} 