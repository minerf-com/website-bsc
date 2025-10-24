const { ethers } = require("hardhat");

// Uniswap V3 addresses on Base
const UNISWAP_V3_FACTORY = "0x33128a8fC17869897dcE68Ed026d694621f6FDfD";
const UNISWAP_V3_POSITION_MANAGER = "0x03a520b32C04BF3bEEf7BF5d3000F9F7E9Ae9C1F";
const WETH_ADDRESS = "0x4200000000000000000000000000000000000006";

async function main() {
    const [deployer] = await ethers.getSigners();
    
    // Configuration - Update these
    const MINER_GAME_MANAGER_ADDRESS = "0xYourGameManagerAddress";
    const GAME_CREATION_TX_HASH = "0xYourGameCreationTxHash";
    const INITIAL_ETH_AMOUNT = ethers.parseEther("0.1");
    const INITIAL_TOKEN_AMOUNT = ethers.parseEther("1000");
    const FEE_TIER = 3000; // 0.3%
    
    console.log("🎮 Creating Uniswap V3 Pool from Game Creation Transaction");
    console.log("Transaction Hash:", GAME_CREATION_TX_HASH);
    
    try {
        // Get the game creation transaction receipt
        const receipt = await ethers.provider.getTransactionReceipt(GAME_CREATION_TX_HASH);
        if (!receipt) {
            console.error("❌ Transaction not found");
            return;
        }
        
        // Get contract instance
        const MinerGameManager = await ethers.getContractFactory("MinerGameManager");
        const minerGameManager = MinerGameManager.attach(MINER_GAME_MANAGER_ADDRESS);
        
        // Parse logs to find GameCreated event
        const gameCreatedEvent = receipt.logs.find(log => {
            try {
                const parsed = minerGameManager.interface.parseLog(log);
                return parsed.name === "GameCreated";
            } catch (e) {
                return false;
            }
        });
        
        if (!gameCreatedEvent) {
            console.error("❌ GameCreated event not found");
            return;
        }
        
        const parsedEvent = minerGameManager.interface.parseLog(gameCreatedEvent);
        const { token: tokenAddress, creator, tokenName, tokenSymbol } = parsedEvent.args;
        
        console.log("✅ Found Game Token:");
        console.log("  Address:", tokenAddress);
        console.log("  Name:", tokenName);
        console.log("  Symbol:", tokenSymbol);
        console.log("  Creator:", creator);
        
        // Verify we have enough tokens to create the pool
        const Token = await ethers.getContractFactory("Token");
        const token = Token.attach(tokenAddress);
        
        const balance = await token.balanceOf(deployer.address);
        console.log("Your token balance:", ethers.formatEther(balance));
        
        if (balance < INITIAL_TOKEN_AMOUNT) {
            console.error("❌ Insufficient token balance for liquidity");
            console.log("Required:", ethers.formatEther(INITIAL_TOKEN_AMOUNT));
            console.log("Available:", ethers.formatEther(balance));
            return;
        }
        
        // Create Uniswap contracts
        const factoryABI = [
            "function createPool(address tokenA, address tokenB, uint24 fee) external returns (address pool)",
            "function getPool(address tokenA, address tokenB, uint24 fee) external view returns (address pool)"
        ];
        
        const positionManagerABI = [
            "function createAndInitializePoolIfNecessary(address token0, address token1, uint24 fee, uint160 sqrtPriceX96) external payable returns (address pool)",
            "function mint((address token0, address token1, uint24 fee, int24 tickLower, int24 tickUpper, uint256 amount0Desired, uint256 amount1Desired, uint256 amount0Min, uint256 amount1Min, address recipient, uint256 deadline)) external payable returns (uint256 tokenId, uint128 liquidity, uint256 amount0, uint256 amount1)"
        ];
        
        const factory = new ethers.Contract(UNISWAP_V3_FACTORY, factoryABI, deployer);
        const positionManager = new ethers.Contract(UNISWAP_V3_POSITION_MANAGER, positionManagerABI, deployer);
        
        // Determine token order
        const token0 = tokenAddress.toLowerCase() < WETH_ADDRESS.toLowerCase() ? tokenAddress : WETH_ADDRESS;
        const token1 = tokenAddress.toLowerCase() < WETH_ADDRESS.toLowerCase() ? WETH_ADDRESS : tokenAddress;
        const isToken0 = tokenAddress.toLowerCase() === token0.toLowerCase();
        
        console.log("\n🔄 Token Order:");
        console.log("Token0:", token0);
        console.log("Token1:", token1);
        console.log(`${tokenSymbol} is token0:`, isToken0);
        
        // Check if pool exists
        const existingPool = await factory.getPool(token0, token1, FEE_TIER);
        if (existingPool !== ethers.ZeroAddress) {
            console.log("⚠️  Pool already exists at:", existingPool);
            const dexScreenerUrl = `https://dexscreener.com/base/${existingPool}`;
            console.log("📊 DEXScreener:", dexScreenerUrl);
            return;
        }
        
        // Calculate price: 1 ETH = X tokens
        let price;
        if (isToken0) {
            price = INITIAL_ETH_AMOUNT * (10n ** 18n) / INITIAL_TOKEN_AMOUNT;
        } else {
            price = INITIAL_TOKEN_AMOUNT * (10n ** 18n) / INITIAL_ETH_AMOUNT;
        }
        
        const sqrtPrice = Math.sqrt(Number(price) / Number(10n ** 18n));
        const sqrtPriceX96 = BigInt(Math.floor(sqrtPrice * Math.pow(2, 96)));
        
        console.log("\n💰 Liquidity Setup:");
        console.log("ETH Amount:", ethers.formatEther(INITIAL_ETH_AMOUNT));
        console.log("Token Amount:", ethers.formatEther(INITIAL_TOKEN_AMOUNT));
        console.log("Initial Price:", `1 ETH = ${Number(INITIAL_TOKEN_AMOUNT) / Number(INITIAL_ETH_AMOUNT)} ${tokenSymbol}`);
        
        // Approve tokens
        console.log("\n📝 Approving tokens...");
        const approveTx = await token.approve(UNISWAP_V3_POSITION_MANAGER, INITIAL_TOKEN_AMOUNT);
        await approveTx.wait();
        console.log("✅ Tokens approved");
        
        // Create pool
        console.log("\n🏊 Creating pool...");
        const createPoolTx = await positionManager.createAndInitializePoolIfNecessary(
            token0,
            token1,
            FEE_TIER,
            sqrtPriceX96,
            { value: isToken0 ? 0 : INITIAL_ETH_AMOUNT }
        );
        const createPoolReceipt = await createPoolTx.wait();
        console.log("✅ Pool created! Tx:", createPoolReceipt.hash);
        
        const poolAddress = await factory.getPool(token0, token1, FEE_TIER);
        console.log("🏊 Pool Address:", poolAddress);
        
        // Add liquidity
        console.log("\n💰 Adding liquidity...");
        
        const amount0Desired = isToken0 ? INITIAL_TOKEN_AMOUNT : INITIAL_ETH_AMOUNT;
        const amount1Desired = isToken0 ? INITIAL_ETH_AMOUNT : INITIAL_TOKEN_AMOUNT;
        
        const mintParams = {
            token0: token0,
            token1: token1,
            fee: FEE_TIER,
            tickLower: -887272, // Full range
            tickUpper: 887272,
            amount0Desired: amount0Desired,
            amount1Desired: amount1Desired,
            amount0Min: 0,
            amount1Min: 0,
            recipient: deployer.address,
            deadline: Math.floor(Date.now() / 1000) + 3600
        };
        
        const mintTx = await positionManager.mint(mintParams, {
            value: isToken0 ? INITIAL_ETH_AMOUNT : 0
        });
        const mintReceipt = await mintTx.wait();
        console.log("✅ Liquidity added! Tx:", mintReceipt.hash);
        
        console.log("\n🎉 Success! Pool created for", tokenName, `(${tokenSymbol})`);
        console.log("🏊 Pool Address:", poolAddress);
        console.log("📊 DEXScreener:", `https://dexscreener.com/base/${poolAddress}`);
        console.log("🦄 Uniswap:", `https://app.uniswap.org/#/pools/${poolAddress}`);
        
    } catch (error) {
        console.error("❌ Error:", error.message);
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    }); 