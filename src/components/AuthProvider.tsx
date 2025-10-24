'use client';

import React, { useContext, createContext, useEffect, useState } from 'react';
import merge from 'lodash.merge';
import localforage from 'localforage';
import { generateSiweNonce } from 'viem/siwe';
import { createSiweMessage } from 'viem/siwe';
import {
  connectorsForWallets,
  RainbowKitProvider,
  darkTheme,
  Theme,
} from '@rainbow-me/rainbowkit';
import {
  rainbowWallet,
  walletConnectWallet,
  metaMaskWallet,
  coinbaseWallet,
} from '@rainbow-me/rainbowkit/wallets';
import { WagmiProvider, createConfig } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { chains, transports } from '@/config/chains';
import { Avatar } from '@/components/Avatar';
import config from '@/config';
import apiRoutes from '@/api';
import { type Chain } from 'viem';

import '@rainbow-me/rainbowkit/styles.css';
import '@/styles/rainbowkit.css';

const customTheme: Theme = {
  ...darkTheme(),
  colors: {
    ...darkTheme().colors,
    accentColor: 'var(--primary-color)',
    accentColorForeground: 'var(--text-color)',
    connectButtonBackground: 'var(--primary-color)',
    connectButtonInnerBackground: 'var(--modal-bg)',
    connectButtonText: 'var(--text-color)',
    modalBackground: 'var(--modal-bg)',
    modalText: 'var(--text-color)',
    // Add more as needed
  },
  fonts: {
    body: "'Pixellari', monospace, sans-serif"
  },
  radii: {
    connectButton: '0',
    modal: '0',
    actionButton: '0',
    menuButton: '0',
    modalMobile: '0',
    // etc.
  },
};

const connectors = connectorsForWallets(
  [
    {
      groupName: 'Recommended',
      wallets: [rainbowWallet, metaMaskWallet, coinbaseWallet, walletConnectWallet],
    },
  ],
  {
    appName: 'MinerF',
    projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || 'YOUR_PROJECT_ID',
  }
);

const wagmiConfig = createConfig({
  connectors,
  chains: chains as readonly [Chain, ...Chain[]],
  transports,
});

const queryClient = new QueryClient();

export const createMessage = ({ nonce, address, chainId }: {
  nonce: string,
  address: string,
  chainId: number,
}) => {
  // Ensure all required parameters are present
  if (!nonce || !address || !chainId) {
    throw new Error('Missing required parameters for SIWE message');
  }
  
  return createSiweMessage({
    domain: window.location.host,
    address: address as `0x${string}`,
    statement: 'Sign in to MinerF to launch your mining project',
    uri: window.location.origin,
    version: '1',
    chainId,
    nonce,
  });
}

export const verify = async ({ message, signature }: {
  message: string,
  signature: string,
}) => {
  try {
    if (!message || !signature) {
      console.error('Missing message or signature');
      return null;
    }

    // The message from viem/siwe createSiweMessage is already a string
    // We need to pass it as-is to the backend
    const response = await apiRoutes.auth.login(message, signature);
    
    // Check if response has the expected structure
    if (response && response.token) {
      return response.token;
    } else {
      console.error('Invalid response structure:', response);
      return null;
    }
  } catch (error) {
    console.error('Authentication failed:', error);
    return null;
  }
};

const signOut = async () => {
  await localforage.removeItem('token');
  if (typeof window !== 'undefined') {
    localStorage.removeItem('auth_token');
  }
}

type contextOptionsType = {
  token: string | null;
  loggedIn: boolean;
  user: any;
  signIn: (address: string, chainId: number) => Promise<boolean>;
  signOut: () => Promise<void>;
};

const contextOptions: contextOptionsType = {
  token: null,
  loggedIn: false,
  user: {},
  signIn: async () => false,
  signOut: async () => {},
}

const AuthContext = createContext(contextOptions);

function AuthProvider (props: any) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<any>({});

  const signIn = async (address: string, chainId: number): Promise<boolean> => {
    try {
      const nonce = generateSiweNonce();
      const message = createMessage({ nonce, address, chainId });
      
      // Request signature from the user
      const { signMessage } = await import('wagmi/actions');
      const signature = await signMessage(wagmiConfig, { message });
      
      const authToken = await verify({ message, signature });
      
      if (authToken) {
        await localforage.setItem('token', authToken);
        if (typeof window !== 'undefined') {
          localStorage.setItem('auth_token', authToken);
        }
        setToken(authToken);
        return true;
      } else {
        return false;
      }
    } catch (error) {
      console.error('Sign in failed:', error);
      return false;
    }
  };

  const handleSignOut = async () => {
    await signOut();
    setToken(null);
    setUser({});
  };

  useEffect(() => {
    (async () => {
      try {
        const token = await localforage.getItem('token') as string | null;
        if (token) {
          if (typeof window !== 'undefined') {
            localStorage.setItem('auth_token', token);
          }
          setToken(token);
        }
      } catch (error) {
        console.error('Error loading token:', error);
      }
    })();
  }, []);

  useEffect(() => {
    if (token) {
      apiRoutes.users.me().then((userData) => {
        setUser(userData);
      }).catch((error) => {
        console.error('Failed to fetch user data:', error);
        // If user fetch fails, might be invalid token
        handleSignOut();
      });
    } else {
      setUser({});
    }
  }, [token]);

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider theme={customTheme} avatar={Avatar}>
          <AuthContext.Provider
            {...props}
            value={{
              token,
              loggedIn: !!token,
              user,
              signIn,
              signOut: handleSignOut,
            }}
          />
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  )
}

function useAuth () {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error(`useAuth must be used within a AuthProvider`)
  }
  return context
}

export { AuthProvider, useAuth } 