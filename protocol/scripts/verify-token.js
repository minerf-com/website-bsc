const { ethers } = require("hardhat");

async function main() {
    const [deployer] = await ethers.getSigners();
    
    // Replace with your MinerGameManager contract address
    const MINER_GAME_MANAGER_ADDRESS = "0xYourContractAddress";
    
    // Replace with the transaction hash of the game creation
    const GAME_CREATION_TX_HASH = "0xYourTransactionHash";
    
    console.log("🔍 Verifying token creation from game creation transaction...");
    console.log("Transaction hash:", GAME_CREATION_TX_HASH);
    
    try {
        // Get transaction receipt
        const receipt = await ethers.provider.getTransactionReceipt(GAME_CREATION_TX_HASH);
        
        if (!receipt) {
            console.error("❌ Transaction not found");
            return;
        }
        
        console.log("✅ Transaction found");
        console.log("Block number:", receipt.blockNumber);
        console.log("Gas used:", receipt.gasUsed.toString());
        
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
            console.error("❌ GameCreated event not found in transaction logs");
            return;
        }
        
        const parsedEvent = minerGameManager.interface.parseLog(gameCreatedEvent);
        const { token, creator, tokenName, tokenSymbol } = parsedEvent.args;
        
        console.log("\n🎮 Game Creation Details:");
        console.log("Token Address:", token);
        console.log("Creator:", creator);
        console.log("Token Name:", tokenName);
        console.log("Token Symbol:", tokenSymbol);
        
        // Verify token contract
        const Token = await ethers.getContractFactory("Token");
        const tokenContract = Token.attach(token);
        
        console.log("\n🔍 Verifying token contract...");
        
        try {
            const name = await tokenContract.name();
            const symbol = await tokenContract.symbol();
            const owner = await tokenContract.owner();
            const minter = await tokenContract.minter();
            const maxSupply = await tokenContract.MAX_SUPPLY();
            
            console.log("✅ Token contract verified:");
            console.log("  Name:", name);
            console.log("  Symbol:", symbol);
            console.log("  Owner:", owner);
            console.log("  Minter:", minter);
            console.log("  Max Supply:", ethers.formatEther(maxSupply));
            
            // Verify the token is in the game manager
            const gameData = await minerGameManager.games(token);
            console.log("\n🎯 Game Data Verification:");
            console.log("  Creator:", gameData.creator);
            console.log("  Is Active:", gameData.isActive);
            console.log("  Total Hashrate:", gameData.totalHashrate.toString());
            console.log("  Total Facilities:", gameData.totalFacilities.toString());
            
            // Check if token is in all games list
            const allGames = await minerGameManager.getAllGames();
            const isInAllGames = allGames.includes(token);
            console.log("  In All Games List:", isInAllGames ? "✅" : "❌");
            
            // Check creator's games
            const creatorGames = await minerGameManager.getCreatorGames(creator);
            const isInCreatorGames = creatorGames.includes(token);
            console.log("  In Creator's Games:", isInCreatorGames ? "✅" : "❌");
            
            console.log("\n🎉 Token verification complete!");
            console.log("This token was successfully created through the game creation process.");
            
        } catch (error) {
            console.error("❌ Failed to verify token contract:", error.message);
        }
        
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