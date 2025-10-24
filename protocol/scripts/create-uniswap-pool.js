const { ethers } = require("hardhat");

// Uniswap V3 addresses on Base
const UNISWAP_V3_FACTORY = "0x33128a8fC17869897dcE68Ed026d694621f6FDfD";
const UNISWAP_V3_POSITION_MANAGER = "0x03a520b32C04BF3bEEf7BEb72E919cf822Ed34f1";
const WETH_ADDRESS = "0x4200000000000000000000000000000000000006"; // WETH on Base

// Pool fee tiers (in basis points)
const FEE_TIERS = {
    LOW: 500,    // 0.05%
    MEDIUM: 3000, // 0.3%
    HIGH: 10000   // 1%
};

async function main() {
    const [deployer] = await ethers.getSigners();
    
    // Configuration - Update these values
    const TOKEN_ADDRESS = "0x7adc9340565b3006aa996209745af9ba2689c225"; // Replace with your game token address
    const INITIAL_ETH_AMOUNT = ethers.parseEther("4"); // Amount of ETH to add as liquidity
    const INITIAL_TOKEN_AMOUNT = ethers.parseEther("10000"); // Amount of tokens to add as liquidity
    const FEE_TIER = FEE_TIERS.MEDIUM; // Choose fee tier
    
    console.log("🏊 Creating Uniswap V3 Pool for Game Token");
    console.log("Token Address:", TOKEN_ADDRESS);
    console.log("WETH Address:", WETH_ADDRESS);
    console.log("Fee Tier:", FEE_TIER);
    
    try {
        // Get contract instances
        const Token = await ethers.getContractFactory("Token");
        const token = Token.attach(TOKEN_ADDRESS);
        
        // Uniswap V3 Factory ABI (minimal)
        const factoryABI = [
            "function createPool(address tokenA, address tokenB, uint24 fee) external returns (address pool)",
            "function getPool(address tokenA, address tokenB, uint24 fee) external view returns (address pool)"
        ];
        
        // Uniswap V3 Position Manager ABI (minimal)
        const positionManagerABI = [
            "function createAndInitializePoolIfNecessary(address token0, address token1, uint24 fee, uint160 sqrtPriceX96) external payable returns (address pool)",
            "function mint((address token0, address token1, uint24 fee, int24 tickLower, int24 tickUpper, uint256 amount0Desired, uint256 amount1Desired, uint256 amount0Min, uint256 amount1Min, address recipient, uint256 deadline)) external payable returns (uint256 tokenId, uint128 liquidity, uint256 amount0, uint256 amount1)"
        ];
        
        const factory = new ethers.Contract(UNISWAP_V3_FACTORY, factoryABI, deployer);
        const positionManager = new ethers.Contract(UNISWAP_V3_POSITION_MANAGER, positionManagerABI, deployer);
        
        // Determine token order (Uniswap requires token0 < token1)
        const token0 = TOKEN_ADDRESS.toLowerCase() < WETH_ADDRESS.toLowerCase() ? TOKEN_ADDRESS : WETH_ADDRESS;
        const token1 = TOKEN_ADDRESS.toLowerCase() < WETH_ADDRESS.toLowerCase() ? WETH_ADDRESS : TOKEN_ADDRESS;
        const isToken0 = TOKEN_ADDRESS.toLowerCase() === token0.toLowerCase();
        
        console.log("Token0 (lower address):", token0);
        console.log("Token1 (higher address):", token1);
        console.log("Game token is token0:", isToken0);
        
        // Check if pool already exists (for informational purposes only)
        const existingPool = await factory.getPool(token0, token1, FEE_TIER);
        if (existingPool !== ethers.ZeroAddress) {
            console.log("ℹ️  Note: Pool already exists at:", existingPool);
            console.log("🔄 Creating new pool anyway...");
        } else {
            console.log("✅ No existing pool found, creating new one...");
        }
        
        // Calculate initial price (1 ETH = X tokens)
        // This sets the initial price ratio
        const ethAmount = ethers.parseEther("4"); // 4 eth
        const tokenAmount = ethers.parseEther("10000"); // 1000 tokens
        
        // Calculate sqrtPriceX96 for initial price
        // Price = (token1/token0) ratio
        // sqrtPriceX96 = sqrt(price) * 2^96
        let price, sqrtPriceX96;
        
        if (isToken0) {
            // Game token is token0, WETH is token1
            // Price = WETH/GameToken ratio
            price = ethAmount * (10n ** 18n) / tokenAmount;
        } else {
            // WETH is token0, Game token is token1  
            // Price = GameToken/WETH ratio
            price = tokenAmount * (10n ** 18n) / ethAmount;
        }
        
        // Calculate sqrtPriceX96 = sqrt(price) * 2^96
        const sqrtPrice = Math.sqrt(Number(price) / Number(10n ** 18n));
        sqrtPriceX96 = BigInt(Math.floor(sqrtPrice * Math.pow(2, 96)));
        
        console.log("Initial price ratio:", ethers.formatEther(price));
        console.log("sqrtPriceX96:", sqrtPriceX96.toString());
        
        // Step 1: Approve tokens for position manager
        console.log("\n📝 Approving tokens...");
        const approveTx = await token.approve(UNISWAP_V3_POSITION_MANAGER, INITIAL_TOKEN_AMOUNT);
        await approveTx.wait();
        console.log("✅ Tokens approved");
        
        // Step 2: Create and initialize pool
        console.log("\n🏊 Creating pool...");
        const createPoolTx = await positionManager.createAndInitializePoolIfNecessary(
            token0,
            token1,
            FEE_TIER,
            sqrtPriceX96,
            { value: isToken0 ? 0 : INITIAL_ETH_AMOUNT }
        );
        const createPoolReceipt = await createPoolTx.wait();
        console.log("✅ Pool created! Transaction:", createPoolReceipt.hash);
        
        // Get the pool address
        const poolAddress = await factory.getPool(token0, token1, FEE_TIER);
        console.log("🏊 Pool Address:", poolAddress);
        
        // Step 3: Add initial liquidity
        console.log("\n💰 Adding initial liquidity...");
        
        // Define tick range (full range for simplicity)
        const tickLower = -887272; // Min tick for full range
        const tickUpper = 887272;  // Max tick for full range
        
        // Prepare amounts based on token order
        const amount0Desired = isToken0 ? INITIAL_TOKEN_AMOUNT : INITIAL_ETH_AMOUNT;
        const amount1Desired = isToken0 ? INITIAL_ETH_AMOUNT : INITIAL_TOKEN_AMOUNT;
        
        const mintParams = {
            token0: token0,
            token1: token1,
            fee: FEE_TIER,
            tickLower: tickLower,
            tickUpper: tickUpper,
            amount0Desired: amount0Desired,
            amount1Desired: amount1Desired,
            amount0Min: 0, // Accept any amount of token0
            amount1Min: 0, // Accept any amount of token1
            recipient: deployer.address,
            deadline: Math.floor(Date.now() / 1000) + 3600 // 1 hour from now
        };
        
        const mintTx = await positionManager.mint(mintParams, {
            value: isToken0 ? INITIAL_ETH_AMOUNT : 0
        });
        const mintReceipt = await mintTx.wait();
        console.log("✅ Liquidity added! Transaction:", mintReceipt.hash);
        
        // Parse the mint event to get position details
        const mintEvent = mintReceipt.logs.find(log => {
            try {
                const parsed = positionManager.interface.parseLog(log);
                return parsed.name === "IncreaseLiquidity";
            } catch (e) {
                return false;
            }
        });
        
        if (mintEvent) {
            const parsedEvent = positionManager.interface.parseLog(mintEvent);
            console.log("Position Token ID:", parsedEvent.args.tokenId.toString());
            console.log("Liquidity Added:", parsedEvent.args.liquidity.toString());
        }
        
        console.log("\n🎉 Uniswap V3 Pool Creation Complete!");
        console.log("Pool Address:", poolAddress);
        console.log("Token0:", token0);
        console.log("Token1:", token1);
        console.log("Fee Tier:", FEE_TIER);
        console.log("Initial ETH:", ethers.formatEther(INITIAL_ETH_AMOUNT));
        console.log("Initial Tokens:", ethers.formatEther(INITIAL_TOKEN_AMOUNT));
        
        // Generate DEXScreener link
        const dexScreenerUrl = `https://dexscreener.com/base/${poolAddress}`;
        console.log("📊 DEXScreener:", dexScreenerUrl);
        
    } catch (error) {
        console.error("❌ Error creating pool:", error);
        
        // Common error handling
        if (error.message.includes("STF")) {
            console.log("💡 This might be a slippage issue. Try adjusting the amounts or price.");
        }
        if (error.message.includes("T")) {
            console.log("💡 Transaction failed. Check if you have enough ETH for gas and liquidity.");
        }
        if (error.message.includes("TF")) {
            console.log("💡 Transfer failed. Make sure you have approved enough tokens.");
        }
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    }); 