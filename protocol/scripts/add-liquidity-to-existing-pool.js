const { ethers } = require("hardhat");

// Uniswap V3 addresses on Base
const UNISWAP_V3_FACTORY = "0x33128a8fC17869897dcE68Ed026d694621f6FDfD";
const UNISWAP_V3_POSITION_MANAGER = "0x03a520b32C04BF3bEEf7BF5d3000F9F7E9Ae9C1F";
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
    const TOKEN_ADDRESS = "0x7adc9340565b3006aa996209745af9ba2689c225"; // Your game token address
    const LIQUIDITY_ETH_AMOUNT = ethers.parseEther("4"); // Add 4 ETH to match what was used for initialization
    const LIQUIDITY_TOKEN_AMOUNT = ethers.parseEther("10000"); // Amount of tokens to add as liquidity 
    const FEE_TIER = FEE_TIERS.MEDIUM; // Choose fee tier
    
    console.log("💰 Adding Liquidity to Existing Uniswap V3 Pool");
    console.log("Token Address:", TOKEN_ADDRESS);
    console.log("WETH Address:", WETH_ADDRESS);
    console.log("Fee Tier:", FEE_TIER);
    console.log("ETH Amount to add:", ethers.formatEther(LIQUIDITY_ETH_AMOUNT));
    console.log("Token Amount:", ethers.formatEther(LIQUIDITY_TOKEN_AMOUNT));
    console.log("💡 Strategy: Add substantial liquidity to become dominant LP");
    console.log("💡 This gives you control over most of the pool's value");
    
    try {
        // Get contract instances
        const Token = await ethers.getContractFactory("Token");
        const token = Token.attach(TOKEN_ADDRESS);
        
        // Uniswap V3 Factory ABI (minimal)
        const factoryABI = [
            "function getPool(address tokenA, address tokenB, uint24 fee) external view returns (address pool)"
        ];
        
        // Uniswap V3 Position Manager ABI (minimal)
        const positionManagerABI = [
            "function mint((address token0, address token1, uint24 fee, int24 tickLower, int24 tickUpper, uint256 amount0Desired, uint256 amount1Desired, uint256 amount0Min, uint256 amount1Min, address recipient, uint256 deadline)) external payable returns (uint256 tokenId, uint128 liquidity, uint256 amount0, uint256 amount1)"
        ];
        
        // Pool ABI to get current price
        const poolABI = [
            "function slot0() external view returns (uint160 sqrtPriceX96, int24 tick, uint16 observationIndex, uint16 observationCardinality, uint16 observationCardinalityNext, uint8 feeProtocol, bool unlocked)"
        ];
        
        const factory = new ethers.Contract(UNISWAP_V3_FACTORY, factoryABI, deployer);
        const positionManager = new ethers.Contract(UNISWAP_V3_POSITION_MANAGER, positionManagerABI, deployer);
        
        // Determine token order (Uniswap requires token0 < token1)
        const token0 = TOKEN_ADDRESS.toLowerCase() < WETH_ADDRESS.toLowerCase() ? TOKEN_ADDRESS : WETH_ADDRESS;
        const token1 = TOKEN_ADDRESS.toLowerCase() < WETH_ADDRESS.toLowerCase() ? WETH_ADDRESS : TOKEN_ADDRESS;
        const isToken0 = TOKEN_ADDRESS.toLowerCase() === token0.toLowerCase();
        
        console.log("\n🔄 Token Order:");
        console.log("Token0 (lower address):", token0);
        console.log("Token1 (higher address):", token1);
        console.log("Game token is token0:", isToken0);
        
        // Check if pool exists
        const poolAddress = await factory.getPool(token0, token1, FEE_TIER);
        if (poolAddress === ethers.ZeroAddress) {
            console.log("❌ Pool doesn't exist! Create it first.");
            return;
        }
        
        console.log("✅ Pool exists at:", poolAddress);
        
        // Get current pool price
        const pool = new ethers.Contract(poolAddress, poolABI, deployer);
        const slot0 = await pool.slot0();
        const currentSqrtPriceX96 = slot0.sqrtPriceX96;
        const currentTick = slot0.tick;
        
        console.log("Current sqrtPriceX96:", currentSqrtPriceX96.toString());
        console.log("Current tick:", currentTick.toString());
        
        // Calculate current price
        const sqrtPrice = Number(currentSqrtPriceX96) / Math.pow(2, 96);
        const price = sqrtPrice * sqrtPrice;
        
        if (isToken0) {
            // Game token is token0, WETH is token1
            // Price = token1/token0 = WETH/GameToken
            const tokensPerEth = 1 / price * Math.pow(10, 18);
            console.log("Current price: 1 ETH =", tokensPerEth.toFixed(2), "tokens");
        } else {
            // WETH is token0, Game token is token1
            // Price = token1/token0 = GameToken/WETH
            const tokensPerEth = price * Math.pow(10, 18);
            console.log("Current price: 1 ETH =", tokensPerEth.toFixed(2), "tokens");
        }
        
        // Check token balance and allowance
        const tokenBalance = await token.balanceOf(deployer.address);
        const currentAllowance = await token.allowance(deployer.address, UNISWAP_V3_POSITION_MANAGER);
        
        console.log("\n📊 Balance Check:");
        console.log("Your token balance:", ethers.formatEther(tokenBalance));
        console.log("Current allowance:", ethers.formatEther(currentAllowance));
        console.log("Required tokens:", ethers.formatEther(LIQUIDITY_TOKEN_AMOUNT));
        
        if (tokenBalance < LIQUIDITY_TOKEN_AMOUNT) {
            console.error("❌ Insufficient token balance!");
            console.log("Required:", ethers.formatEther(LIQUIDITY_TOKEN_AMOUNT));
            console.log("Available:", ethers.formatEther(tokenBalance));
            return;
        }
        
        // Step 1: Approve tokens for position manager
        console.log("\n📝 Approving tokens...");
        if (currentAllowance < LIQUIDITY_TOKEN_AMOUNT) {
            const approveTx = await token.approve(UNISWAP_V3_POSITION_MANAGER, LIQUIDITY_TOKEN_AMOUNT);
            await approveTx.wait();
            console.log("✅ Tokens approved");
        } else {
            console.log("✅ Tokens already approved");
        }
        
        // Step 2: Add liquidity
        console.log("\n💰 Adding liquidity to existing pool...");
        
        // Use full range for simplicity (you can adjust this for concentrated liquidity)
        const tickLower = -887272; // Min tick for full range
        const tickUpper = 887272;  // Max tick for full range
        
        // Prepare amounts based on token order
        const amount0Desired = isToken0 ? LIQUIDITY_TOKEN_AMOUNT : LIQUIDITY_ETH_AMOUNT;
        const amount1Desired = isToken0 ? LIQUIDITY_ETH_AMOUNT : LIQUIDITY_TOKEN_AMOUNT;
        
        // Set minimum amounts (accept at least 90% of desired amounts)
        const amount0Min = amount0Desired * 9n / 10n;
        const amount1Min = amount1Desired * 9n / 10n;
        
        console.log("Amount0 desired:", ethers.formatEther(amount0Desired));
        console.log("Amount1 desired:", ethers.formatEther(amount1Desired));
        console.log("Amount0 min:", ethers.formatEther(amount0Min));
        console.log("Amount1 min:", ethers.formatEther(amount1Min));
        console.log("ETH value to send:", ethers.formatEther(LIQUIDITY_ETH_AMOUNT));
        
        const mintParams = {
            token0: token0,
            token1: token1,
            fee: FEE_TIER,
            tickLower: tickLower,
            tickUpper: tickUpper,
            amount0Desired: amount0Desired,
            amount1Desired: amount1Desired,
            amount0Min: amount0Min,
            amount1Min: amount1Min,
            recipient: deployer.address,
            deadline: Math.floor(Date.now() / 1000) + 3600 // 1 hour from now
        };
        
        const mintTx = await positionManager.mint(mintParams, {
            value: LIQUIDITY_ETH_AMOUNT
        });
        const mintReceipt = await mintTx.wait();
        console.log("✅ Liquidity added! Transaction:", mintReceipt.hash);
        
        // Check final balances
        const finalTokenBalance = await token.balanceOf(deployer.address);
        const tokensUsed = tokenBalance - finalTokenBalance;
        
        console.log("\n📊 Transaction Summary:");
        console.log("Tokens used:", ethers.formatEther(tokensUsed));
        console.log("ETH used:", ethers.formatEther(LIQUIDITY_ETH_AMOUNT));
        console.log("Initial token balance:", ethers.formatEther(tokenBalance));
        console.log("Final token balance:", ethers.formatEther(finalTokenBalance));
        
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
            console.log("\n🎯 Position Created:");
            console.log("Position Token ID:", parsedEvent.args.tokenId?.toString() || "Not found");
            console.log("Liquidity Added:", parsedEvent.args.liquidity?.toString() || "Not found");
        }
        
        console.log("\n🎉 Success! Liquidity Position Created!");
        console.log("🏊 Pool Address:", poolAddress);
        console.log("📊 DEXScreener:", `https://dexscreener.com/base/${poolAddress}`);
        console.log("🦄 Uniswap:", `https://app.uniswap.org/#/pools/${poolAddress}`);
        console.log("\n💡 You now have a liquidity position NFT that you can use to withdraw your liquidity later!");
        
    } catch (error) {
        console.error("❌ Error adding liquidity:", error);
        
        // Common error handling
        if (error.message.includes("STF")) {
            console.log("💡 Slippage issue. The pool price may have moved. Try adjusting amounts.");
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