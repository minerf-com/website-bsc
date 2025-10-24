# MinerFun

**A decentralized mining game platform** built on **BNB Smart Chain (BSC)** and compatible with EVM networks.

## Technology Stack

- **Blockchain**: BNB Smart Chain + EVM-compatible chains  
- **Smart Contracts**: Solidity ^0.8.20  
- **Frontend**: Next.js + wagmi
- **Development**: Hardhat, OpenZeppelin libraries  

## Supported Networks

- **BNB Smart Chain Mainnet** (Chain ID: 56)  
- **BNB Smart Chain Testnet** (Chain ID: 97)  

## Contract Addresses

| Network         | Core Contract                             | Authority Contract                        |
|-----------------|-------------------------------------------|-------------------------------------------|
| BNB Mainnet     | `0xe670fEB39Ef70bE4Baf83bfbe1C0a8678CD42FC1` | `0xFc0B0A882836B2D8CdF218a37055e6AC269564AF` |
| BNB Testnet     | `0x757733833b3e5bD75Cc8D4636Ca10a5eF9ECb75c` | `0x2FA7524351a76B2ad59E2d2d0D807Ca773fB8Bed` |

> *All addresses are verified and deployed via Hardhat.*

## Features

- **Game Token Creation**: Deploy custom BEP-20 tokens for in-game economies.  
- **Dynamic Miner Types**: Create multiple miner roles with unique reward mechanics per game.  
- **Automated Reward Distribution**: Seamlessly mint and distribute game tokens to active miners.  
- **Uniswap V2 Integration**: One-click pool creation (BNB + Game Token) for instant liquidity.