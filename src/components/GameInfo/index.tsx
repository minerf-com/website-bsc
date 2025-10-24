import React, { useState } from 'react';
import styles from './GameInfo.module.scss';
import Link from 'next/link';
import { formatBlocksUntilHalving, formatHashrate } from '@/utils/formatters';
import { useAccount } from 'wagmi';
import ReferralModal from '@/components/ReferralModal';
import Button from '@/components/Button';

interface GameData {
  name?: string;
  creator?: string;
  createdAt?: string;
  tokenSymbol?: string;
  description?: string;
  socialTwitter?: string;
  socialDiscord?: string;
}

interface BlockchainData {
  tokenName?: string;
  creator?: string;
  tokenSymbol?: string;
  totalHashrate?: bigint;
  totalFacilities?: bigint;
  isActive?: boolean;
}

interface GameStats {
  blocksUntilHalving?: bigint;
}

interface GameInfoProps {
  gameData?: GameData | null;
  blockchainData?: BlockchainData | null;
  gameStats?: GameStats | null;
  tokenAddress?: string;
  logoSrc?: string;
  className?: string;
}

export const GameInfo: React.FC<GameInfoProps> = ({
  gameData,
  blockchainData,
  gameStats,
  tokenAddress,
  logoSrc = "/logo-banner.jpg",
  className = ""
}) => {
  const { address } = useAccount();
  const [isReferralModalOpen, setIsReferralModalOpen] = useState(false);

  const handleCopyAddress = (addressToCopy: string  ) => {
    navigator.clipboard.writeText(addressToCopy);
  };

  const getCreatorAddress = (sliced: boolean = true) => {
    const address = blockchainData?.creator || gameData?.creator || tokenAddress || '';
    return sliced ? `${address.slice(0, 6)}...${address.slice(-4)}` : address;
  };

  const getTokenAddress = (sliced: boolean = true) => {
    const address = tokenAddress || '';
    return sliced ? `${address.slice(0, 6)}...${address.slice(-4)}` : address;
  };

  const getFormattedDate = () => {
    if (!gameData?.createdAt) return 'TBA';
    return new Date(gameData.createdAt).toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <>
      <div className={`${styles.gameInfo} ${className}`}>
        <div className={styles.gameHeader}>
          <img src={logoSrc} alt={gameData?.name || 'Game'} />
          <h1 className={styles.gameName}>
            <Link href={`/${tokenAddress}`}>
              {blockchainData?.tokenName || gameData?.name || 'TBA'}
            </Link>
          </h1>
        </div>

        <div className={styles.gameDetail}>
          <span className={styles.label}>Creator:</span>
          <span className={styles.value}>
            {getCreatorAddress()}
            <button className={styles.copyButton} title="Copy address" onClick={() => handleCopyAddress(getCreatorAddress(false))}>
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
                <g clipPath="url(#clip0_0_4443)">
                  <path d="M14.1906 3.31368V4.1715H15.0094V4.99025H15.8281V5.809H16.6859V6.66681H17.5047V7.48556H18.3234V17.466H17.5047V18.2848H7.52422V17.466H6.70547V4.1715H7.52422V3.31368H14.1906ZM11.6957 4.99025H9.20039V5.809H8.40117L8.34258 5.86759V15.7895H9.20039V16.6473H15.8281V15.7895H16.6859V9.98048H11.6957V4.99025ZM14.1906 6.66681H13.3328V8.30431H15.0094V7.48556H14.1906V6.66681Z" fill="#FCF8FF" />
                  <path d="M5.84766 1.67657V3.31368H4.21016V4.1715H3.35234V14.0938L3.41094 14.152H4.21016V14.9707H5.02891V16.6473H2.53359V15.7895H1.71484V2.49532H2.53359V1.67657H5.84766Z" fill="#FCF8FF" />
                </g>
                <defs>
                  <clipPath id="clip0_0_4443">
                    <rect width="20" height="20" fill="white" />
                  </clipPath>
                </defs>
              </svg>
            </button>
          </span>
        </div>

        <div className={styles.gameDetail}>
          <span className={styles.label}>Token Address:</span>
          <span className={styles.value}>
            {getTokenAddress()}
            <button className={styles.copyButton} title="Copy address" onClick={() => handleCopyAddress(getTokenAddress(false))}>
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none">
                <g clipPath="url(#clip0_0_4443)">
                  <path d="M14.1906 3.31368V4.1715H15.0094V4.99025H15.8281V5.809H16.6859V6.66681H17.5047V7.48556H18.3234V17.466H17.5047V18.2848H7.52422V17.466H6.70547V4.1715H7.52422V3.31368H14.1906ZM11.6957 4.99025H9.20039V5.809H8.40117L8.34258 5.86759V15.7895H9.20039V16.6473H15.8281V15.7895H16.6859V9.98048H11.6957V4.99025ZM14.1906 6.66681H13.3328V8.30431H15.0094V7.48556H14.1906V6.66681Z" fill="#FCF8FF" />
                  <path d="M5.84766 1.67657V3.31368H4.21016V4.1715H3.35234V14.0938L3.41094 14.152H4.21016V14.9707H5.02891V16.6473H2.53359V15.7895H1.71484V2.49532H2.53359V1.67657H5.84766Z" fill="#FCF8FF" />
                </g>
                <defs>
                  <clipPath id="clip0_0_4443">
                    <rect width="20" height="20" fill="white" />
                  </clipPath>
                </defs>
              </svg>
            </button>
          </span>
        </div>

        <div className={styles.gameDetail}>
          <span className={styles.label}>Launched:</span>
          <span className={styles.value}>
            {getFormattedDate()}
          </span>
        </div>

        <div className={styles.gameDetail}>
          <span className={styles.label}>Token Symbol:</span>
          <span className={styles.value}>
            {blockchainData?.tokenSymbol || gameData?.tokenSymbol || 'TBA'}
          </span>
        </div>

        <div className={styles.gameDetail} style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
          <span className={styles.label}>Description:</span>
          <p className={styles.description}>{gameData?.description || 'Game details to be announced.'}</p>
        </div>

        <div className={styles.socialLinks}>
          {gameData?.socialTwitter && (
            <a href={`https://twitter.com/${gameData.socialTwitter}`} target="_blank" rel="noopener noreferrer">
              <img src="/x_p.svg" alt="Twitter" />
            </a>
          )}
          {gameData?.socialDiscord && (
            <a href={gameData.socialDiscord} target="_blank" rel="noopener noreferrer">
              <img src="/telegram_p.svg" alt="Telegram" />
            </a>
          )}
        </div>

        <div className={styles.divider} />

        {
          blockchainData && (
            <>
              <div className={`${styles.gameDetail} ${styles.stats}`}>
                <span className={styles.label}>Total Hashrate:</span>
                <span className={`${styles.value} ${styles.hashrate}`}>
                {blockchainData.totalHashrate ? (() => {
                  const formatted = formatHashrate(blockchainData.totalHashrate);
                  return `${formatted.value} ${formatted.unit}`;
                })() : 'N/A'}
                </span>
              </div>
              <div className={`${styles.gameDetail} ${styles.stats}`}>
                <span className={styles.label}>Total Rooms:</span>
                <span className={`${styles.value} ${styles.rooms}`}>
                  {blockchainData?.totalFacilities?.toString() || '0'}
                </span>
              </div>
              <div className={`${styles.gameDetail} ${styles.stats}`}>
                <span className={styles.label}>Status:</span>
                <span className={`${styles.value} ${blockchainData?.isActive && styles.isActive}`}>
                  {blockchainData?.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            </>
          )
        }

        {
          gameStats && (
            <div className={`${styles.gameDetail} ${styles.stats}`}>
              <span className={styles.label}>Blocks Until Next Halving:</span>
              <span className={`${styles.value} ${styles.blocksUntilHalving}`}>
                {gameStats ? formatBlocksUntilHalving(gameStats?.blocksUntilHalving || BigInt(0)) : 'Loading...'}
              </span>
            </div>
          )
        }

        {/* Refer a Friend Button */}
        {address && (
          <div className={styles.referralSection}>
            <Button
              onClick={() => setIsReferralModalOpen(true)}
              secondary
              small
              fullWidth
            >
              Refer a Friend
            </Button>
          </div>
        )}

      </div>

      <ReferralModal
        isOpen={isReferralModalOpen}
        onClose={() => setIsReferralModalOpen(false)}
        tokenAddress={tokenAddress || ''}
        tokenSymbol={blockchainData?.tokenSymbol || gameData?.tokenSymbol}
      />
    </>
  );
};

export default GameInfo; 