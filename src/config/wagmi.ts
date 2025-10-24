import { http } from 'viem';
import { createConfig } from 'wagmi';
import { injected } from 'wagmi/connectors';
import { chains, transports } from './chains';

export const config = createConfig({
  chains,
  connectors: [injected()],
  transports,
}); 