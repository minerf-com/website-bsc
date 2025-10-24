const { ethers } = require("hardhat");

async function main() {
    const [deployer] = await ethers.getSigners();

    // Deploy MinerGameManager
    const MinerGameManager = await ethers.getContractFactory("MinerGameManager");
    const minerGameManager = await MinerGameManager.attach('0xAaE017517f352fF19970B74Ec4F7A6DFB962Fb62');
    console.log('---setup')
    /* const Token = await ethers.getContractFactory("Token");
    
    const [game] = await minerGameManager.getAllGames();
    console.log('game', game);
    const token = await Token.attach(game); */

    /* const cooldown = await minerGameManager.cooldown();
    console.log('cooldown', cooldown);

    await minerGameManager.setCooldown('10000'); */

    // await minerGameManager.setPowerBillPerPowerOutput(ethers.parseEther('0.0000001'));

    /* await minerGameManager.addSecondaryMarketForMiner(2, ethers.parseEther("0.08")); // S9
    await minerGameManager.addSecondaryMarketForMiner(3, ethers.parseEther("0.15")); // S19 Pro
    await minerGameManager.addSecondaryMarketForMiner(4, ethers.parseEther("0.25")); // S19 XP */

    // await minerGameManager.addSecondaryMarketForMiner(1, ethers.parseEther("0.01"));

    /* const balance = await token.balanceOf(await minerGameManager.getAddress());
    console.log('balance', ethers.formatEther(balance)); */

    const facilities = [
        { // 2
            maxMiners: 8,
            totalPowerOutput: 190,
            cost: ethers.parseEther("160"),
            inProduction: true,
            xDimension: 2,
            yDimension: 4
        },
        { // 3
            maxMiners: 12,
            totalPowerOutput: 660,
            cost: ethers.parseEther("620"),
            inProduction: true,
            xDimension: 3,
            yDimension: 4
        },
        { // 4
            maxMiners: 16,
            totalPowerOutput: 1500,
            cost: ethers.parseEther("1800"),
            inProduction: true,
            xDimension: 4,
            yDimension: 4
        },
        { // 5
            maxMiners: 20,
            totalPowerOutput: 6400,
            cost: ethers.parseEther("4200"),
            inProduction: true,
            xDimension: 4,
            yDimension: 5
        },
        { // 6
            maxMiners: 20,
            totalPowerOutput: 14000,
            cost: ethers.parseEther("11000"),
            inProduction: true,
            xDimension: 4,
            yDimension: 5
        },
        { // 7
            maxMiners: 24,
            totalPowerOutput: 30000,
            cost: ethers.parseEther("25000"),
            inProduction: true,
            xDimension: 4,
            yDimension: 6
        }
    ]

    for (const facility of facilities) {
        await minerGameManager.addFacility(
            facility.maxMiners,
            facility.totalPowerOutput,
            facility.cost,
            facility.inProduction,
            facility.xDimension,
            facility.yDimension
        );
        console.log('---addFacility')
    }

    const miners = [
        {
            hashrate: 1000,
            powerConsumption: 10,
            cost: ethers.parseEther("20"),
            inProduction: true
        },
        {
            hashrate: 5000,
            powerConsumption: 30,
            cost: ethers.parseEther("80"),
            inProduction: true
        },
        {
            hashrate: 60000,
            powerConsumption: 200,
            cost: ethers.parseEther("600"),
            inProduction: true
        },
        {
            hashrate: 200000,
            powerConsumption: 600,
            cost: ethers.parseEther("1500"),
            inProduction: true
        },
        {
            hashrate: 800000,
            powerConsumption: 2000,
            cost: ethers.parseEther("4000"),
            inProduction: true
        },
    ]

    for (const miner of miners) {
        await minerGameManager.addMiner(
            miner.hashrate, // hashrate
            miner.powerConsumption, // power consumption (watts)
            miner.cost, // cost
            miner.inProduction // in production
        );
        console.log("Added miner");
    }

        const minerPrices = [
            {
                minerType: 2,
                price: ethers.parseEther("0.0005")
            },
            {
                minerType: 3,
                price: ethers.parseEther("0.001")
            },
            {
                minerType: 4,
                price: ethers.parseEther("0.003")
            },
            {
                minerType: 5,
                price: ethers.parseEther("0.006")
            },
            {
                minerType: 6,
                price: ethers.parseEther("0.012")
            },
        ]

        for (const minerPrice of minerPrices) {
            await minerGameManager.addSecondaryMarketForMiner(minerPrice.minerType, minerPrice.price);
        }

}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });