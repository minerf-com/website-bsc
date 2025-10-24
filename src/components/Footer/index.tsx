import React from 'react';
import styles from './Footer.module.scss';

const socialLinks = [
  { label: 'X', href: 'https://x.com/miner_fun2025', icon: '/x.svg' },
  { label: 'Discord', href: 'https://discord.gg/minerfun', icon: '/discord.svg' },
  { label: 'Telegram', href: 'http://t.me/minerfunbase', icon: '/telegram.svg' },
];

export const Footer: React.FC = () => {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerLinks}>
        <div className={styles.iconGroup}>
          {socialLinks.map(link => (
            <a key={link.label} href={link.href} className={styles.icon} title={link.label} target="_blank" rel="noopener noreferrer">
              <img src={link.icon} alt={link.label} />
            </a>
          ))}
        </div>
      </div>
      <div className={styles.copyright}>
        © {new Date().getFullYear()} All Rights Reserved | MinerFun 
      </div>
      <p>
        MinerFun is a launchpad for play-to-earn mining games designed for entertainment and educational purposes, allowing users to earn tokens through virtual mining activities on the Berachain network. Participation involves financial risks, including the volatility of tokens value and the cryptocurrency market. All in-game purchases and token earnings are subject to market conditions, game updates, and network fees. MinerFun does not guarantee profits, and users are responsible for their own decisions. We recommend researching the game's mechanics and tokenomics before participating. By playing MinerFun, you acknowledge and accept these risks.
      </p>
    </footer>
  );
};

export default Footer; 
