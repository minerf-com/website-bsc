const { ethers } = require("hardhat");

async function main() {
    const [deployer] = await ethers.getSigners();
    
    console.log("🔍 Checking recent transactions for:", deployer.address);
    
    try {
        // Get current balance
        const currentBalance = await ethers.provider.getBalance(deployer.address);
        console.log("Current ETH balance:", ethers.formatEther(currentBalance));
        
        // Get recent block number
        const currentBlock = await ethers.provider.getBlockNumber();
        console.log("Current block:", currentBlock);
        
        // Check last 1000 blocks for transactions from this address
        const fromBlock = Math.max(0, currentBlock - 1000);
        
        console.log(`\n📜 Checking transactions from block ${fromBlock} to ${currentBlock}...`);
        
        // Get transaction history (this is a simplified approach)
        // In practice, you'd use an indexer like Etherscan API
        
        let foundTransactions = [];
        
        // Check recent blocks for transactions
        for (let blockNum = currentBlock; blockNum > currentBlock - 50; blockNum--) {
            try {
                const block = await ethers.provider.getBlock(blockNum, true);
                if (block && block.transactions) {
                    for (const tx of block.transactions) {
                        if (tx.from && tx.from.toLowerCase() === deployer.address.toLowerCase()) {
                            foundTransactions.push({
                                hash: tx.hash,
                                block: blockNum,
                                to: tx.to,
                                value: tx.value,
                                gasUsed: tx.gasLimit
                            });
                        }
                    }
                }
            } catch (e) {
                // Skip blocks that can't be fetched
                continue;
            }
        }
        
        console.log(`\n📋 Found ${foundTransactions.length} recent transactions:`);
        
        for (const tx of foundTransactions.slice(0, 10)) { // Show last 10
            console.log(`\n🔸 Transaction: ${tx.hash}`);
            console.log(`  Block: ${tx.block}`);
            console.log(`  To: ${tx.to}`);
            console.log(`  Value: ${ethers.formatEther(tx.value)} ETH`);
            
            // Get transaction receipt for more details
            try {
                const receipt = await ethers.provider.getTransactionReceipt(tx.hash);
                console.log(`  Status: ${receipt.status === 1 ? '✅ Success' : '❌ Failed'}`);
                console.log(`  Gas Used: ${receipt.gasUsed.toString()}`);
                
                // Check if it's a Uniswap transaction
                if (tx.to && (
                    tx.to.toLowerCase() === "0x03a520b32c04bf3beef7beb72e919cf822ed34f1" ||
                    tx.to.toLowerCase() === "0x03a520b32c04bf3beef7bf5d3000f9f7e9ae9c1f" ||
                    tx.to.toLowerCase() === "0x33128a8fc17869897dce68ed026d694621f6fdf"
                )) {
                    console.log(`  🦄 This is a Uniswap transaction!`);
                    
                    // Parse logs to see what happened
                    if (receipt.logs && receipt.logs.length > 0) {
                        console.log(`  📋 ${receipt.logs.length} events emitted`);
                        
                        // Look for Transfer events or pool creation events
                        for (const log of receipt.logs) {
                            // Basic event detection
                            if (log.topics && log.topics.length > 0) {
                                const topic = log.topics[0];
                                if (topic === "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef") {
                                    console.log(`    📤 Transfer event detected`);
                                }
                            }
                        }
                    }
                }
            } catch (e) {
                console.log(`  ⚠️ Could not get receipt details`);
            }
        }
        
        // Check both position manager addresses
        console.log("\n🔍 Checking Uniswap Position Manager balances:");
        
        const positionManagerABI = [
            "function balanceOf(address owner) external view returns (uint256 balance)"
        ];
        
        const addresses = [
            "0x03a520b32C04BF3bEEf7BEb72E919cf822Ed34f1", // Your updated address
            "0x03a520b32C04BF3bEEf7BF5d3000F9F7E9Ae9C1F"  // Original address
        ];
        
        for (const addr of addresses) {
            try {
                const positionManager = new ethers.Contract(addr, positionManagerABI, deployer);
                const balance = await positionManager.balanceOf(deployer.address);
                console.log(`${addr}: ${balance.toString()} positions`);
            } catch (e) {
                console.log(`${addr}: Error checking balance - ${e.message}`);
            }
        }
        
    } catch (error) {
        console.error("❌ Error checking transactions:", error);
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    }); 