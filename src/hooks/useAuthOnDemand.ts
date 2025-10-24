import { useState } from 'react';
import { useAccount } from 'wagmi';
import { useAuth } from '@/components/AuthProvider';

export function useAuthOnDemand() {
  const { address, isConnected, chainId } = useAccount();
  const { loggedIn, signIn } = useAuth();
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const requireAuth = async (): Promise<boolean> => {
    // Check if wallet is connected
    if (!isConnected || !address || !chainId) {
      alert('Please connect your wallet first');
      return false;
    }

    // Check if already authenticated
    if (loggedIn) {
      return true;
    }

    // If not authenticated, prompt user to sign in
    setIsAuthenticating(true);
    
    try {
      const success = await signIn(address, chainId);
      if (success) {
        return true;
      } else {
        alert('Authentication failed. Please try again.');
        return false;
      }
    } catch (error) {
      console.error('Authentication error:', error);
      alert('Authentication failed. Please try again.');
      return false;
    } finally {
      setIsAuthenticating(false);
    }
  };

  const getAuthStatus = () => {
    if (!isConnected || !address) {
      return {
        status: 'disconnected',
        message: 'Please connect your wallet',
        canProceed: false,
      };
    }

    if (!loggedIn) {
      return {
        status: 'connected_not_authenticated',
        message: 'Please sign in with your wallet',
        canProceed: false,
      };
    }

    return {
      status: 'authenticated',
      message: 'Ready to proceed',
      canProceed: true,
    };
  };

  return {
    requireAuth,
    getAuthStatus,
    isAuthenticating,
    isConnected,
    isAuthenticated: loggedIn,
    address,
  };
} 