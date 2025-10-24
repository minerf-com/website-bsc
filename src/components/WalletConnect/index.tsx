import { useState, useEffect } from 'react';
import { useAccount, useConnect, useDisconnect } from 'wagmi';
import { injected } from 'wagmi/connectors';
import styles from './WalletConnect.module.scss';

export const WalletConnect = () => {
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  const { disconnect } = useDisconnect();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className={styles.walletContainer}>
      {!isConnected ? (
        <button
          className="retro-button"
          onClick={() => connect({ connector: injected() })}
        >
          Connect Wallet
        </button>
      ) : (
        <div className={styles.connectedWallet}>
          <span className={styles.address}>
            {address?.slice(0, 6)}...{address?.slice(-4)}
          </span>
          <button
            className="retro-button"
            onClick={() => disconnect()}
          >
            Disconnect
          </button>
        </div>
      )}
    </div>
  );
}; 