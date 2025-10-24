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
        <div className={styles.hero}>
          <div className={styles.heroContent}>
            <h1>About MinerFun</h1>
            <p>The future of play-to-earn mining games on blockchain</p>
          </div>
        </div>

        <div className={styles.content}>
          <section className={styles.section}>
            <div className={styles.sectionContent}>
              <h2>Our Mission</h2>
              <p>
                MinerFun is revolutionizing the gaming industry by creating a decentralized platform where players can truly own their gaming assets and earn real rewards. We believe in fair play, transparent mechanics, and giving power back to the players.
              </p>
            </div>
          </section>
        </div>

        <div className={styles.gradientBgContainer}>
          <img src="/gradient-bg-top.svg" alt="Gradient Background" className={styles.gradientBgTop} />
          <div className={styles.backgroundSection}>
            <section className={styles.section}>
              <div className={styles.sectionContent}>
                <h2>What We Do</h2>
                <div className={styles.features}>
                  <div className={styles.feature}>
                    <div className={styles.featureIcon}>🎮</div>
                    <h3>Gaming Platform</h3>
                    <p>We provide a launchpad for innovative play-to-earn mining games built on blockchain technology.</p>
                  </div>
                  <div className={styles.feature}>
                    <div className={styles.featureIcon}>⛏️</div>
                    <h3>Mining Mechanics</h3>
                    <p>Our games feature engaging mining mechanics where players collect NFT miners and rooms to optimize earnings.</p>
                  </div>
                  <div className={styles.feature}>
                    <div className={styles.featureIcon}>💰</div>
                    <h3>Real Rewards</h3>
                    <p>Players earn actual cryptocurrency tokens through gameplay, creating real economic value.</p>
                  </div>
                </div>
              </div>
            </section>
          </div>
          <img src="/gradient-bg-bottom.svg" alt="Gradient Background" className={styles.gradientBgBottom} />
        </div>

        <div className={styles.content}>
          <section className={styles.section}>
            <div className={styles.sectionContent}>
              <h2>Why Choose MinerFun</h2>
              <div className={styles.benefits}>
                <div className={styles.benefit}>
                  <h3>Fair & Transparent</h3>
                  <p>All game mechanics are on-chain and verifiable. No hidden algorithms or unfair advantages.</p>
                </div>
                <div className={styles.benefit}>
                  <h3>True Ownership</h3>
                  <p>Your miners, rooms, and tokens are truly yours. Trade, sell, or hold as you see fit.</p>
                </div>
                <div className={styles.benefit}>
                  <h3>Community Driven</h3>
                  <p>Our platform grows with community feedback and participation in governance decisions.</p>
                </div>
                <div className={styles.benefit}>
                  <h3>Low Fees</h3>
                  <p>Built on Berachain network to ensure minimal transaction costs for all players.</p>
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className={styles.gradientBgContainer}>
          <img src="/clouds-bg.svg" alt="Clouds Background" className={styles.gradientBgTop} />
          <div className={styles.backgroundSection}>
            <section className={styles.section}>
              <div className={styles.sectionContent}>
                <h2>Our Vision</h2>
                <p>
                  We envision a future where gaming is not just entertainment, but a legitimate way to earn income and build wealth. 
                  MinerFun is building the infrastructure for this future, one game at a time.
                </p>
                <p>
                  Our platform empowers developers to create innovative gaming experiences while giving players the tools they need 
                  to succeed in the play-to-earn economy.
                </p>
              </div>
            </section>
          </div>
          <img src="/gradient-bg-bottom-dark.svg" alt="Gradient Background" className={styles.gradientBgBottom} style={{backgroundColor: 'var(--panel-bg)'}} />
        </div>

      </main>
      
      <Footer />
    </div>
  );
} 