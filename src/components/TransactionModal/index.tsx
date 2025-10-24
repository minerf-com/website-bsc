import React from 'react';
import Modal from '@/components/Modal';
import { Loader } from '@/components/Loader';
import Button from '@/components/Button';
import styles from './TransactionModal.module.scss';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  status: 'pending' | 'confirming' | 'success' | 'error';
  txHash?: string;
  title: string;
  description?: string;
  error?: string;
  onSuccess?: () => void;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  status,
  txHash,
  title,
  description,
  error,
  onSuccess
}) => {
  const handleClose = () => {
    if (status === 'success' && onSuccess) {
      onSuccess();
    }
    onClose();
  };

  const getStatusContent = () => {
    switch (status) {
      case 'pending':
        return (
          <div className={styles.statusContent}>
            <Loader text="Waiting for wallet confirmation..." />
            <p className={styles.description}>
              Please confirm the transaction in your wallet
            </p>
          </div>
        );
      
      case 'confirming':
        return (
          <div className={styles.statusContent}>
            <Loader text="Transaction confirming..." />
            <p className={styles.description}>
              Your transaction is being processed on the blockchain
            </p>
            {txHash && (
              <a 
                href={`https://bscscan.com/tx/${txHash}`}
                target="_blank" 
                rel="noopener noreferrer"
                className={styles.txLink}
              >
                View on Berascan
              </a>
            )}
          </div>
        );
      
      case 'success':
        return (
          <div className={styles.statusContent}>
            <div className={styles.successIcon}>
                <img src="/success.svg" alt="Success" />
            </div>
            <h3>Transaction Successful!</h3>
            <p className={styles.description}>
              {description || 'Your transaction has been confirmed'}
            </p>
            {txHash && (
              <a 
                href={`https://bscscan.com/tx/${txHash}`} 
                target="_blank" 
                rel="noopener noreferrer"
                className={styles.txLink}
              >
                View on Berascan
              </a>
            )}
            <Button className={styles.closeButton} onClick={handleClose}>
              Continue
            </Button>
          </div>
        );
      
      case 'error':
        return (
          <div className={styles.statusContent}>
            <div className={styles.errorIcon}>❌</div>
            <h3>Transaction Failed</h3>
            <p className={styles.error}>
              {error || 'Something went wrong with your transaction'}
            </p>
            <Button className={styles.closeButton} onClick={onClose} cancel>
              Close
            </Button>
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={status === 'success' ? handleClose : onClose}>
      <div className={styles.content}>
        <h2>{title}</h2>
        {getStatusContent()}
      </div>
    </Modal>
  );
};

export default TransactionModal; 