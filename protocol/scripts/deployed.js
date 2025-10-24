const { ethers } = require("hardhat");

async function main() {
    const [deployer] = await ethers.getSigners();

    // Deploy MinerGameManager
    const MinerGameManager = await ethers.getContractFactory("MinerGameManager");
    const minerGameManager = await MinerGameManager.attach('0x757733833b3e5bD75Cc8D4636Ca10a5eF9ECb75c');

    const Token = await ethers.getContractFactory("Token");
    
    const [game] = await minerGameManager.getAllGames();
    console.log('game', game);
    const token = await Token.attach(game);

    const cooldown = await minerGameManager.cooldown();
    console.log('cooldown', cooldown);

    const lastFacilityUpgradeTimestamp = await minerGameManager.lastFacilityUpgradeTimestamp(game, deployer.address);
    console.log('lastFacilityUpgradeTimestamp', lastFacilityUpgradeTimestamp);

    // current time from block
    const currentTime = await ethers.provider.getBlock(await ethers.provider.getBlockNumber());
    console.log('currentTime', currentTime);

    const timeDiff = currentTime.timestamp - Number(lastFacilityUpgradeTimestamp);
    console.log('timeDiff', timeDiff);

    const facility = await minerGameManager.facilities(4);
    console.log('facility', facility);

    await minerGameManager.setCooldown(60 * 10); // 10 mins

    // await minerGameManager.setPowerBillPerPowerOutput(ethers.parseEther('0.0000001'));

    /* await minerGameManager.addSecondaryMarketForMiner(2, ethers.parseEther("0.08")); // S9
    await minerGameManager.addSecondaryMarketForMiner(3, ethers.parseEther("0.15")); // S19 Pro
    await minerGameManager.addSecondaryMarketForMiner(4, ethers.parseEther("0.25")); // S19 XP */

    // await minerGameManager.addSecondaryMarketForMiner(1, ethers.parseEther("0.01"));

    /* const balance = await token.balanceOf(await minerGameManager.getAddress());
    console.log('balance', ethers.formatEther(balance));

    await minerGameManager.addMiner(
        500, // hashrate
        3500, // power consumption (watts)
        ethers.parseEther("0.5"), // cost
        true // in production
    );
    console.log("Added S9 miner");

    // Add S19 Pro miner (110 TH/s, 3.25 kW)
    await minerGameManager.addMiner(
        1000, // hashrate
        5000, // power consumption (watts)
        ethers.parseEther("1.0"), // cost
        true // in production
    );
    console.log("Added S19 Pro miner");

    // Add S19 XP miner (140 TH/s, 3.01 kW)
    await minerGameManager.addMiner(
        1500, // hashrate
        7000, // power consumption (watts)
        ethers.parseEther("2.0"), // cost
        true // in production
    ); */

    
    
    
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });