require("@nomicfoundation/hardhat-toolbox");
// require("dotenv").config();

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 50
      },
      viaIR: true
    }
  },
  networks: {
    hardhat: {
      /* chainId: 31337,
      mining: {
        auto: false,
        interval: 1000,
      }, */
    },
    localhost: {
      mining: {
        auto: false,
        interval: 1000,
      },
    },
    bnbmainnet: {
      url: "https://bsc-dataseed.bnbchain.org",
      accounts: ['88b1edea8cbbbd1e40b77ea7b20f80ad5c4f12867b91a8db5b6184c03aa306c0'],
    },
    bnbtestnet: {
      url: "https://data-seed-prebsc-1-s1.binance.org:8545",
      accounts: ['88b1edea8cbbbd1e40b77ea7b20f80ad5c4f12867b91a8db5b6184c03aa306c0'],
    },
    testnet: {
      url: "https://bepolia.rpc.berachain.com/",
      accounts: ['88b1edea8cbbbd1e40b77ea7b20f80ad5c4f12867b91a8db5b6184c03aa306c0'], //0xC153ccBc0f1404f38dfb8655BDc95E4D6CF24211
    },
    bera_net: {
      url: "https://rpc.berachain.com/",
      accounts: ['88b1edea8cbbbd1e40b77ea7b20f80ad5c4f12867b91a8db5b6184c03aa306c0'], //0xC153ccBc0f1404f38dfb8655BDc95E4D6CF24211
    }
    /* base: {
      url: "https://base-mainnet.public.blastapi.io",
      accounts: ['---'],
    }, */
    // Add other networks as needed
  },
  mocha: {
    timeout: 40000
  },
  etherscan: {
    apiKey: {
      /* base: "---",
      bscTestnet: "---", */
      // Add other networks as needed
    }
  }
};