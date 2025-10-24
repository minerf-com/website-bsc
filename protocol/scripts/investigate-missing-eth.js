const { ethers } = require("hardhat");

// Uniswap V3 addresses on Base
const UNISWAP_V3_FACTORY = "0x33128a8fC17869897dcE68Ed026d694621f6FDfD";
const UNISWAP_V3_POSITION_MANAGER = "0x03a520b32C04BF3bEEf7BF5d3000F9F7E9Ae9C1F";
const WETH_ADDRESS = "0x4200000000000000000000000000000000000006";

async function main() {
    const [deployer] = await ethers.getSigners();
    
    const TOKEN_ADDRESS = "0x7adc9340565b3006aa996209745af9ba2689c225";
    const FEE_TIER = 3000; // 0.3%
    
    console.log("🔍 Investigating Missing 4 ETH");
    console.log("Deployer:", deployer.address);
    console.log("Token:", TOKEN_ADDRESS);
    
    try {
        // Check current balances
        const ethBalance = await ethers.provider.getBalance(deployer.address);
        console.log("Current ETH balance:", ethers.formatEther(ethBalance));
        
        // Get pool address
        const factoryABI = [
            "function getPool(address tokenA, address tokenB, uint24 fee) external view returns (address pool)"
        ];
        const factory = new ethers.Contract(UNISWAP_V3_FACTORY, factoryABI, deployer);
        
        const token0 = TOKEN_ADDRESS.toLowerCase() < WETH_ADDRESS.toLowerCase() ? TOKEN_ADDRESS : WETH_ADDRESS;
        const token1 = TOKEN_ADDRESS.toLowerCase() < WETH_ADDRESS.toLowerCase() ? WETH_ADDRESS : TOKEN_ADDRESS;
        
        const poolAddress = await factory.getPool(token0, token1, FEE_TIER);
        console.log("\n🏊 Pool Investigation:");
        console.log("Pool address:", poolAddress);
        
        if (poolAddress === ethers.ZeroAddress) {
            console.log("❌ No pool exists! The transaction might have failed.");
            return;
        }
        
        // Check pool state
        const poolABI = [
            "function slot0() external view returns (uint160 sqrtPriceX96, int24 tick, uint16 observationIndex, uint16 observationCardinality, uint16 observationCardinalityNext, uint8 feeProtocol, bool unlocked)",
            "function liquidity() external view returns (uint128)",
            "function token0() external view returns (address)",
            "function token1() external view returns (address)"
        ];
        
        const pool = new ethers.Contract(poolAddress, poolABI, deployer);
        
        const slot0 = await pool.slot0();
        const liquidity = await pool.liquidity();
        const poolToken0 = await pool.token0();
        const poolToken1 = await pool.token1();
        
        console.log("Pool token0:", poolToken0);
        console.log("Pool token1:", poolToken1);
        console.log("Current liquidity:", liquidity.toString());
        console.log("Current sqrtPriceX96:", slot0.sqrtPriceX96.toString());
        console.log("Current tick:", slot0.tick.toString());
        
        // Check if pool has any ETH/WETH
        const wethBalance = await ethers.provider.getBalance(poolAddress);
        console.log("Pool ETH balance:", ethers.formatEther(wethBalance));
        
        // Check WETH contract balance in pool
        const wethABI = [
            "function balanceOf(address account) external view returns (uint256)"
        ];
        const weth = new ethers.Contract(WETH_ADDRESS, wethABI, deployer);
        const poolWethBalance = await weth.balanceOf(poolAddress);
        console.log("Pool WETH balance:", ethers.formatEther(poolWethBalance));
        
        // Check token balance in pool
        const Token = await ethers.getContractFactory("Token");
        const token = Token.attach(TOKEN_ADDRESS);
        const poolTokenBalance = await token.balanceOf(poolAddress);
        console.log("Pool token balance:", ethers.formatEther(poolTokenBalance));
        
        // Check position manager balances
        console.log("\n🎯 Position Manager Investigation:");
        const positionManagerABI = [
            "function balanceOf(address owner) external view returns (uint256 balance)",
            "function tokenOfOwnerByIndex(address owner, uint256 index) external view returns (uint256 tokenId)",
            "function positions(uint256 tokenId) external view returns (uint96 nonce, address operator, address token0, address token1, uint24 fee, int24 tickLower, int24 tickUpper, uint128 liquidity, uint256 feeGrowthInside0LastX128, uint256 feeGrowthInside1LastX128, uint128 tokensOwed0, uint128 tokensOwed1)"
        ];
        
        const positionManager = new ethers.Contract(UNISWAP_V3_POSITION_MANAGER, positionManagerABI, deployer);
        const positionBalance = await positionManager.balanceOf(deployer.address);
        console.log("Your position NFTs:", positionBalance.toString());
        
        // Check WETH balance of position manager
        const positionManagerWethBalance = await weth.balanceOf(UNISWAP_V3_POSITION_MANAGER);
        console.log("Position Manager WETH balance:", ethers.formatEther(positionManagerWethBalance));
        
        // Check your WETH balance
        const yourWethBalance = await weth.balanceOf(deployer.address);
        console.log("Your WETH balance:", ethers.formatEther(yourWethBalance));
        
        // Look for recent transactions
        console.log("\n📜 Recent Transaction Analysis:");
        const currentBlock = await ethers.provider.getBlockNumber();
        console.log("Current block:", currentBlock);
        
        // Check if the createAndInitializePoolIfNecessary actually worked
        if (slot0.sqrtPriceX96 > 0) {
            console.log("✅ Pool is initialized (has a price)");
            
            // Calculate what the price means
            const sqrtPrice = Number(slot0.sqrtPriceX96) / Math.pow(2, 96);
            const price = sqrtPrice * sqrtPrice;
            
            const isToken0 = TOKEN_ADDRESS.toLowerCase() === token0.toLowerCase();
            if (isToken0) {
                const tokensPerEth = 1 / price * Math.pow(10, 18);
                console.log("Current price: 1 ETH =", tokensPerEth.toFixed(2), "tokens");
            } else {
                const tokensPerEth = price * Math.pow(10, 18);
                console.log("Current price: 1 ETH =", tokensPerEth.toFixed(2), "tokens");
            }
        } else {
            console.log("❌ Pool is not initialized (no price set)");
        }
        
        // Summary
        console.log("\n📊 Summary:");
        console.log("Pool exists:", poolAddress !== ethers.ZeroAddress ? "✅" : "❌");
        console.log("Pool initialized:", slot0.sqrtPriceX96 > 0 ? "✅" : "❌");
        console.log("Pool has liquidity:", liquidity > 0 ? "✅" : "❌");
        console.log("Pool has ETH:", wethBalance > 0 ? "✅" : "❌");
        console.log("Pool has WETH:", poolWethBalance > 0 ? "✅" : "❌");
        console.log("Pool has tokens:", poolTokenBalance > 0 ? "✅" : "❌");
        console.log("You have positions:", positionBalance > 0 ? "✅" : "❌");
        
        if (liquidity === 0n && slot0.sqrtPriceX96 > 0) {
            console.log("\n⚠️  ISSUE FOUND:");
            console.log("The pool is initialized but has no liquidity!");
            console.log("This means the 4 ETH was used to set the price but no actual liquidity was added.");
            console.log("The ETH might have been converted to WETH and is stuck in the initialization.");
            console.log("\n💡 Possible solutions:");
            console.log("1. The ETH was converted to WETH during initialization");
            console.log("2. Check if you have WETH balance that you can unwrap");
            console.log("3. The transaction might have partially failed");
        }
        
    } catch (error) {
        console.error("❌ Error investigating:", error);
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    }); 