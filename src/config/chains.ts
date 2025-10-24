import { Chain, http } from 'viem';
import { mainnet, sepolia, base, bsc, bscTestnet, berachain } from 'viem/chains';
import config from './index';

// Define localhost chain
// const localhost = {
//   id: 31337,
//   name: 'localhost',
//   nativeCurrency: {
//     decimals: 18,
//     name: "Ether",
//     symbol: "ETH"
//   },
//   rpcUrls: {
//     default: {http: ['http://localhost:8545']},
//     public: {http: ['http://localhost:8545']}
//   },
// } as const satisfies Chain;

// const berachainTestnet = {
//   id: 80069,
//   name: 'berachainTestnet',
//   nativeCurrency: {
//     decimals: 18,
//     name: "BERA",
//     symbol: "BERA"
//   },
//   rpcUrls: {
//     default: { http: ['https://bepolia.rpc.berachain.com/'] },
//   },
// }

// Chain configuration mapping
const chainConfigs = {
  // localhost,
  // mainnet,
  // sepolia,
  // base,
  bsc,
  // bscTestnet,
  // berachainTestnet
} as const;

// Get the current chain based on environment configuration
const getCurrentChain = (): Chain => {
  const chainName = config.chain as keyof typeof chainConfigs;
  
  if (chainName in chainConfigs) {
    console.log(`🔗 Using blockchain network: ${chainName}`);
    return chainConfigs[chainName];
  }
  return bsc
  // const supportedChains = Object.keys(chainConfigs).join(', ');
  // console.warn(`❌ Unknown chain configuration: "${chainName}". Supported chains: ${supportedChains}. Defaulting to localhost.`);
  // return localhost;
};

// Current active chain
const currentChain = getCurrentChain();

// Export chains array with current chain
export const chains = [currentChain] as readonly [Chain, ...Chain[]];

// Transport configuration for each supported chain
export const transports = {
  // [localhost.id]: http('http://127.0.0.1:8545'),
  // [mainnet.id]: http(),
  // [sepolia.id]: http(),
  // [base.id]: http('https://base-mainnet.public.blastapi.io'),
  [bsc.id]: http(),
  // [bscTestnet.id]: http(),
  // [berachain.id]: http('https://rpc.berachain.com'),
  // [berachainTestnet.id]: http('https://bepolia.rpc.berachain.com/'),
};

// Export individual chains for convenience
export { bsc };

// Export current chain
export const activeChain = currentChain;

// Helper function to get chain by name
export const getChainByName = (name: string): Chain | undefined => {
  return chainConfigs[name as keyof typeof chainConfigs];
}; 

