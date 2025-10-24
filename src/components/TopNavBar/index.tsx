import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import styles from './TopNavBar.module.scss';
import LogoAnimation from '../LogoAnimation';

interface TopNavBarProps {
  projectName?: string;
}

const navLinks = [
  { label: 'About', href: '/about' },
  { label: 'Disclaimer', href: '/disclaimer' },
  { label: 'FAQ', href: '/#faq' },
];

const socialLinks = [
  { label: 'X', href: 'https://x.com/miner_fun2025', icon: '/x.svg' },
  { label: 'Discord', href: 'https://discord.gg/minerfun', icon: '/discord.svg' },
  { label: 'Telegram', href: 'http://t.me/minerfunbase', icon: '/telegram.svg' },
];

export const TopNavBar: React.FC<TopNavBarProps> = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrollOpacity, setScrollOpacity] = useState(0);
  const drawerRef = useRef<HTMLDivElement>(null);

  // Handle scroll effect with gradual opacity
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const maxScroll = 200; // Distance to reach full opacity
      const opacity = Math.min(scrollTop / maxScroll, 1); // Cap at 1
      setScrollOpacity(opacity);
    };

    handleScroll();

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close drawer on outside click
  useEffect(() => {
    if (!drawerOpen) return;
    function handleClick(e: MouseEvent) {
      if (drawerRef.current && !drawerRef.current.contains(e.target as Node)) {
        setDrawerOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [drawerOpen]);

  // Prevent scroll when drawer is open
  useEffect(() => {
    if (drawerOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [drawerOpen]);

  return (
    <>
      {/* Testnet warning stripe */}
      <div className={styles.testnetWarning}>
        The product is live on Bsc Mainnet
      </div>
      
      <nav 
        className={styles.topNavBar}
        style={{
          backgroundColor: `rgba(66, 59, 128, ${scrollOpacity * 0.8})`,
          backdropFilter: `blur(${scrollOpacity * 10}px)`
        }}
      >
        {/* Mobile logo in center */}
        <div className={styles.mobileLogo}>
          <Link href="/" className={styles.logo}>
            <LogoAnimation />
          </Link>
        </div>

        {/* Hamburger for mobile */}
        <button
          className={styles.hamburger}
          aria-label="Open menu"
          aria-expanded={drawerOpen}
          onClick={() => setDrawerOpen(true)}
        >
          <span />
          <span />
          <span />
        </button>

        {/* Drawer overlay */}
        {drawerOpen && <div className={styles.drawerOverlay} onClick={() => setDrawerOpen(false)} />}

        {/* Drawer menu */}
        <div
          ref={drawerRef}
          className={styles.drawer + ' ' + (drawerOpen ? styles.drawerOpen : '')}
          role="menu"
          aria-hidden={!drawerOpen}
        >
          <img src="/logo.svg" alt="Logo" className={styles.drawerLogo} />
          <div className={styles.drawerNav}>
            {navLinks.map(link => (
              <a
                key={link.label}
                href={link.href}
                className={styles.link}
                onClick={() => setDrawerOpen(false)}
              >
                {link.label}
              </a>
            ))}
          </div>
          <div className={styles.drawerIcons}>
            {socialLinks.map(link => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                className={styles.icon}
                title={link.label}
                onClick={() => setDrawerOpen(false)}
              >
                <img src={link.icon} alt={link.label} />
              </a>
            ))}
          </div>
          <div className={styles.drawerConnect}><ConnectButton /></div>
        </div>

        {/* Desktop nav */}
        <div className={styles.leftNav}>
          {navLinks.map(link => (
            <a key={link.label} href={link.href} className={styles.link}>
              {link.label}
            </a>
          ))}
        </div>
        <div className={styles.centerLogo}>
          <Link href="/" className={styles.logo}>
            <LogoAnimation />
          </Link>
        </div>
        <div className={styles.rightNav}>
          <div className={styles.iconGroup}>
            {socialLinks.map(link => (
              <a key={link.label} href={link.href} className={styles.icon} title={link.label} target="_blank" rel="noopener noreferrer">
                <img src={link.icon} alt={link.label} />
              </a>
            ))}
          </div>
          <div className={styles.desktopConnect}>
            <ConnectButton />
          </div>
        </div>
      </nav>
    </>
  );
};

export default TopNavBar; 
