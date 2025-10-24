const { ethers } = require("hardhat");

async function main() {
    const [deployer] = await ethers.getSigners();
    console.log("Deploying contracts with the account:", deployer.address);

    // Deploy MinerGameManager
    const feeRecipient = '0xc277735e8C3fe5F3e7F2646D82C2E24a27Bb367F';
    const MinerGameManager = await ethers.getContractFactory("MinerGameManager");
    const minerGameManager = await MinerGameManager.deploy(feeRecipient, ethers.ZeroAddress);
    await minerGameManager.waitForDeployment();
    console.log("MinerGameManager deployed to:", await minerGameManager.getAddress());

    // Deploy Authority
    const Authority = await ethers.getContractFactory("Authority");
    //0xFE5E8C83FFE4d9627A75EaA7Fee864768dB989bD testnet
    //0xd91dd58387Ccd9B66B390ae2d7c66dBD46BC6022  mainnet
    //0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24  bsc mainnet's router
    const authority = await Authority.deploy(minerGameManager.target, "0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24"); //uniswap v2 router address
    await authority.waitForDeployment();
    console.log("Authority deployed to:", await authority.getAddress());

    // Deploy TokenCreation
    const TokenCreation = await ethers.getContractFactory("TokenCreation");
    const tokenCreation = await TokenCreation.deploy(minerGameManager.target);
    await tokenCreation.waitForDeployment();
    console.log("TokenCreation deployed to:", await tokenCreation.getAddress());

    // Set TokenCreation address in MinerGameManager
    await minerGameManager.setTokenCreation(tokenCreation.target);
    await minerGameManager.setAuthority(authority.target);
    // Add miners
    /* console.log("Adding miners...");

    // Add S9 miner (100 TH/s, 1.3 kW)
    await minerGameManager.addMiner(
        250, // hashrate
        1300, // power consumption (watts)
        ethers.parseEther("0.1"), // cost
        true // in production
    );
    console.log("Added S9 miner");

    // Add S19 Pro miner (110 TH/s, 3.25 kW)
    await minerGameManager.addMiner(
        300, // hashrate
        3250, // power consumption (watts)
        ethers.parseEther("0.2"), // cost
        true // in production
    );
    console.log("Added S19 Pro miner");

    // Add S19 XP miner (140 TH/s, 3.01 kW)
    await minerGameManager.addMiner(
        400, // hashrate
        3010, // power consumption (watts)
        ethers.parseEther("0.3"), // cost
        true // in production
    );
    console.log("Added S19 XP miner");

    // Add facilities
    console.log("Adding facilities...");

    // Add Small Facility (4 miners, 28 kW)
    await minerGameManager.addFacility(
        4, // max miners
        28000, // total power output (watts)
        ethers.parseEther("0.5"), // cost
        true, // in production
        2, // x dimension
        2 // y dimension
    );
    console.log("Added Small Facility");

    // Add Medium Facility (9 miners, 56 kW)
    await minerGameManager.addFacility(
        9, // max miners
        56000, // total power output (watts)
        ethers.parseEther("1.0"), // cost
        true, // in production
        3, // x dimension
        3 // y dimension
    );
    console.log("Added Medium Facility");

    // Add Large Facility (16 miners, 112 kW)
    await minerGameManager.addFacility(
        16, // max miners
        112000, // total power output (watts)
        ethers.parseEther("2.0"), // cost
        true, // in production
        4, // x dimension
        4 // y dimension
    );
    console.log("Added Large Facility"); */

    // Add secondary market prices for miners
    /* console.log("Setting up secondary market...");
    await minerGameManager.addSecondaryMarketForMiner(2, ethers.parseEther("0.08")); // S9
    await minerGameManager.addSecondaryMarketForMiner(3, ethers.parseEther("0.15")); // S19 Pro
    await minerGameManager.addSecondaryMarketForMiner(4, ethers.parseEther("0.25")); // S19 XP */

    console.log("Deployment completed!");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    }); 