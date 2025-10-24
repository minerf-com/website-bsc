const { ethers } = require("hardhat");

// Uniswap V3 addresses on Base
const UNISWAP_V3_POSITION_MANAGER = "0x03a520b32C04BF3bEEf7BEb72E919cf822Ed34f1";

async function main() {
    const [deployer] = await ethers.getSigners();
    
    // Configuration - Update these values
    const TOKEN_ADDRESS = "0x7adc9340565b3006aa996209745af9ba2689c225";
    const POSITION_TOKEN_ID = null; // We'll find this automatically
    
    console.log("🔄 Removing Liquidity from Uniswap V3 Position");
    console.log("Token Address:", TOKEN_ADDRESS);
    console.log("Deployer:", deployer.address);
    
    try {
        // Position Manager ABI (minimal)
        const positionManagerABI = [
            "function balanceOf(address owner) external view returns (uint256 balance)",
            "function tokenOfOwnerByIndex(address owner, uint256 index) external view returns (uint256 tokenId)",
            "function positions(uint256 tokenId) external view returns (uint96 nonce, address operator, address token0, address token1, uint24 fee, int24 tickLower, int24 tickUpper, uint128 liquidity, uint256 feeGrowthInside0LastX128, uint256 feeGrowthInside1LastX128, uint128 tokensOwed0, uint128 tokensOwed1)",
            "function decreaseLiquidity((uint256 tokenId, uint128 liquidity, uint256 amount0Min, uint256 amount1Min, uint256 deadline)) external payable returns (uint256 amount0, uint256 amount1)",
            "function collect((uint256 tokenId, address recipient, uint128 amount0Max, uint128 amount1Max)) external payable returns (uint256 amount0, uint256 amount1)",
            "function burn(uint256 tokenId) external payable"
        ];
        
        const positionManager = new ethers.Contract(UNISWAP_V3_POSITION_MANAGER, positionManagerABI, deployer);
        
        // Find all positions owned by deployer
        const balance = await positionManager.balanceOf(deployer.address);
        console.log("Number of positions owned:", balance.toString());
        
        if (balance === 0n) {
            console.log("❌ No positions found for this address");
            return;
        }
        
        // Check each position to find the one with our token
        let targetPositionId = null;
        let targetPosition = null;
        
        for (let i = 0; i < balance; i++) {
            const tokenId = await positionManager.tokenOfOwnerByIndex(deployer.address, i);
            const position = await positionManager.positions(tokenId);
            
            console.log(`\n📍 Position ${i + 1} (Token ID: ${tokenId}):`);
            console.log("  Token0:", position.token0);
            console.log("  Token1:", position.token1);
            console.log("  Fee:", position.fee);
            console.log("  Liquidity:", position.liquidity.toString());
            
            // Check if this position involves our token
            if (position.token0.toLowerCase() === TOKEN_ADDRESS.toLowerCase() || 
                position.token1.toLowerCase() === TOKEN_ADDRESS.toLowerCase()) {
                targetPositionId = tokenId;
                targetPosition = position;
                console.log("  ✅ This is our target position!");
            }
        }
        
        if (!targetPositionId) {
            console.log("❌ No position found containing the specified token");
            return;
        }
        
        console.log(`\n🎯 Removing liquidity from position ${targetPositionId}`);
        console.log("Current liquidity:", targetPosition.liquidity.toString());
        
        if (targetPosition.liquidity === 0n) {
            console.log("❌ Position has no liquidity to remove");
            return;
        }
        
        // Step 1: Decrease liquidity (remove all)
        console.log("\n📉 Decreasing liquidity...");
        const decreaseParams = {
            tokenId: targetPositionId,
            liquidity: targetPosition.liquidity, // Remove all liquidity
            amount0Min: 0, // Accept any amount
            amount1Min: 0, // Accept any amount
            deadline: Math.floor(Date.now() / 1000) + 3600 // 1 hour
        };
        
        const decreaseTx = await positionManager.decreaseLiquidity(decreaseParams);
        const decreaseReceipt = await decreaseTx.wait();
        console.log("✅ Liquidity decreased! Tx:", decreaseReceipt.hash);
        
        // Step 2: Collect the tokens
        console.log("\n💰 Collecting tokens...");
        const collectParams = {
            tokenId: targetPositionId,
            recipient: deployer.address,
            amount0Max: ethers.MaxUint128, // Collect all
            amount1Max: ethers.MaxUint128  // Collect all
        };
        
        const collectTx = await positionManager.collect(collectParams);
        const collectReceipt = await collectTx.wait();
        console.log("✅ Tokens collected! Tx:", collectReceipt.hash);
        
        // Step 3: Burn the empty position NFT
        console.log("\n🔥 Burning position NFT...");
        const burnTx = await positionManager.burn(targetPositionId);
        const burnReceipt = await burnTx.wait();
        console.log("✅ Position NFT burned! Tx:", burnReceipt.hash);
        
        console.log("\n🎉 Liquidity removal complete!");
        console.log("Your ETH and tokens have been returned to your wallet");
        console.log("Position NFT has been burned");
        
        // Show final balance
        const ethBalance = await ethers.provider.getBalance(deployer.address);
        console.log("Current ETH balance:", ethers.formatEther(ethBalance));
        
    } catch (error) {
        console.error("❌ Error removing liquidity:", error);
        
        if (error.message.includes("Invalid token ID")) {
            console.log("💡 The position might have already been removed or doesn't exist");
        }
        if (error.message.includes("Not approved")) {
            console.log("💡 You might not own this position or it's not approved");
        }
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    }); 