'use client';

import { TopNavBar } from '@/components/TopNavBar';
import { Footer } from '@/components/Footer';
import Button from '@/components/Button';
import styles from './page.module.scss';

export default function About() {
  return (
    <div className={styles.container}>
      <TopNavBar />
      
      <main className={styles.main}>
        <h1>Disclaimer</h1>
        <p>
          MinerFun is a launchpad for play-to-earn mining games designed for entertainment and educational purposes, allowing users to earn tokens through virtual mining activities on-chain. While we strive to create an engaging and rewarding gaming experience, users should be aware of several important considerations.
<br />
          Participation in MinerFun games involves inherent financial risks. The value of in-game tokens and rewards can be highly volatile and may be affected by various factors including, but not limited to, market conditions, player activity, game updates, and overall cryptocurrency market trends. Transaction fees and gas costs required for gameplay are subject to change and beyond our control.
<br />
          All in-game purchases represent digital assets whose value may fluctuate significantly. The earning potential through virtual mining activities depends on multiple variables such as market dynamics, token supply and demand, and game mechanics. MinerFun does not guarantee any specific returns or profits from participation in our games.
<br />
          Users are solely responsible for their investment decisions and should carefully evaluate their risk tolerance before participating. We strongly recommend thoroughly researching each game's specific mechanics, tokenomics, and reward systems before making any financial commitments. Users should never invest more than they can afford to lose.
<br />
          By participating in MinerFun games, you explicitly acknowledge and accept all associated risks, including potential loss of invested funds. You also confirm your understanding that past performance does not guarantee future results, and that cryptocurrency investments can result in partial or total loss of capital.
<br />
          MinerFun reserves the right to modify game mechanics, token distribution, and other aspects of the platform to maintain game balance and sustainability. While we strive to communicate such changes in advance, users should stay informed about platform updates and adjustments that may affect their gameplay and earnings.
        </p>

      </main>
      
      <Footer />
    </div>
  );
} 