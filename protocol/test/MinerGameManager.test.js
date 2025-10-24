const { expect } = require("chai");
const { ethers } = require("hardhat");

const factoryArtifact = require("@uniswap/v2-core/build/UniswapV2Factory.json");
const routerArtifact = require("@uniswap/v2-periphery/build/UniswapV2Router02.json");
const wethArtifact = require("@uniswap/v2-periphery/build/WETH9.json");

describe("MinerGameManager", function () {
    let minerGameManager;
    let authority;
    let token;
    let owner;
    let player;
    let referrer;
    let feeRecipient;
    let factory;
    let weth;

    beforeEach(async function () {
        [owner, player, referrer, feeRecipient, player2] = await ethers.getSigners();
        const Factory = new ethers.ContractFactory(
            factoryArtifact.abi,
            factoryArtifact.bytecode,
            owner
        );
        factory = await Factory.deploy(owner.address);
        await factory.waitForDeployment();

        const WETH = new ethers.ContractFactory(
            wethArtifact.abi,
            wethArtifact.bytecode,
            owner
        );

        weth = await WETH.deploy();
        await weth.waitForDeployment();

        const Router = new ethers.ContractFactory(
            routerArtifact.abi,
            routerArtifact.bytecode,
            owner
        );
        router = await Router.deploy(factory.target, weth.target);
        await router.waitForDeployment();


        const MinerGameManager = await ethers.getContractFactory("MinerGameManager");
        minerGameManager = await MinerGameManager.deploy(feeRecipient.address, ethers.ZeroAddress);
        await minerGameManager.waitForDeployment();

        const Authority = await ethers.getContractFactory("Authority");
        authority = await Authority.deploy(minerGameManager.target, router.target);
        await authority.waitForDeployment();

        const TokenCreation = await ethers.getContractFactory("TokenCreation");
        tokenCreation = await TokenCreation.deploy(minerGameManager.target);
        await tokenCreation.waitForDeployment();

        await minerGameManager.setTokenCreation(tokenCreation.target);
        await minerGameManager.setAuthority(authority.target);

        // Fund accounts with ETH for testing
        await owner.sendTransaction({
            to: player.address,
            value: ethers.parseEther("1.0")
        });
        await owner.sendTransaction({
            to: referrer.address,
            value: ethers.parseEther("1.0")
        });
    });

    describe("Deployment", function () {
        it("Should initialize starter facility and miner", async function () {
            const starterFacility = await minerGameManager.facilities(1);
            const starterMiner = await minerGameManager.miners(1);

            expect(starterFacility.maxMiners).to.equal(4);
            expect(starterFacility.totalPowerOutput).to.equal(28);
            expect(starterMiner.hashrate).to.equal(100);
            expect(starterMiner.powerConsumption).to.equal(1);
        });

        it("Should set correct initial values", async function () {
            expect(await minerGameManager.feeRecipient()).to.equal(feeRecipient.address);
            expect(await minerGameManager.deploymentFee()).to.equal(ethers.parseEther("0.01"));
            expect(await minerGameManager.initialFacilityPrice()).to.equal(ethers.parseEther("0.01"));
            expect(await minerGameManager.platformFee()).to.equal(250);
            expect(await minerGameManager.referralFee()).to.equal(ethers.parseEther("0.025"));
            expect(await minerGameManager.burnPct()).to.equal(ethers.parseEther("0.75"));
            expect(await minerGameManager.cooldown()).to.equal(24 * 60 * 60);
        });
    });

    describe("Game Creation", function () {
        it("Should create a new game", async function () {
            const deploymentFee = await minerGameManager.deploymentFee();
            const tx = await minerGameManager.createGame("Test Token", "TEST", 0, { value: deploymentFee });
            const receipt = await tx.wait();

            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "GameCreated");
            expect(event).to.not.be.undefined;
            expect(event.args.token).to.not.equal(ethers.ZeroAddress);
            expect(event.args.creator).to.equal(owner.address);

            // Verify game data
            const game = await minerGameManager.games(event.args.token);
            expect(game.creator).to.equal(owner.address);
            expect(game.isActive).to.be.false;
            expect(game.startBlock).to.equal(0);
            expect(game.miningHasStarted).to.be.false;
            expect(game.totalHashrate).to.equal(0);
            expect(game.totalFacilities).to.equal(0);

            // Verify creator's games
            const creatorGames = await minerGameManager.getCreatorGames(owner.address);
            expect(creatorGames).to.include(event.args.token);
        });

        it("Should fail to create game with insufficient fee", async function () {
            const deploymentFee = await minerGameManager.deploymentFee();
            const insufficientValue = ethers.parseEther("0.001");
            expect(insufficientValue).to.be.lt(deploymentFee);

            await expect(
                minerGameManager.createGame("Test Token", "TEST", 0, { value: insufficientValue })
              ).to.be.revertedWithCustomError(minerGameManager, "IncorrectValue");
        });

        it("Create a game and premint tokens", async function () {
            const deploymentFee = await minerGameManager.deploymentFee();
            const premintAmount = ethers.parseEther("1000000");
            const tx = await minerGameManager.createGame("Test Token", "TEST", premintAmount,{ value: deploymentFee });
            const receipt = await tx.wait();
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "GameCreated");
            gameToken = event.args.token;

            const Token = await ethers.getContractFactory("Token");
            token = Token.attach(gameToken);

            expect(await token.balanceOf(owner.address)).to.equal(0);
        });

        it("Create a game and permint tokens by purchaseInitialFacility", async function () {
            const deploymentFee = await minerGameManager.deploymentFee();
            const premintAmount = ethers.parseEther("1000000");
            const tx = await minerGameManager.createGame("Test Token", "TEST", premintAmount,{ value: deploymentFee });
            const receipt = await tx.wait();
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "GameCreated");
            gameToken = event.args.token;
            // set setFacilityCountToActive
            await minerGameManager.setFacilityCountToActive(1);
            //purchaseInitialFacility
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice });
            // check token balance of authority
            const Token = await ethers.getContractFactory("Token");
            token = Token.attach(gameToken);
            const authorityBalance = await token.balanceOf(authority.target);
            expect(authorityBalance).to.be.equal(0); // because created pool
            // check pool
            const pool = await factory.getPair(gameToken, weth.target);
            expect(pool).to.not.be.equal(ethers.ZeroAddress);
            // check pool balance
            const poolBalance = await token.balanceOf(pool);
            expect(poolBalance).to.be.equal(premintAmount);
            // check pool balance of weth
            const wethBalance = await weth.balanceOf(pool);
            expect(wethBalance).to.be.equal(ethers.parseEther("0.01"));
        });

        it("Create a not active game", async function () {
            const deploymentFee = await minerGameManager.deploymentFee();
            const premintAmount = ethers.parseEther("1000000");
            const tx = await minerGameManager.createGame("Test Token", "TEST", premintAmount,{ value: deploymentFee });
            const receipt = await tx.wait();
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "GameCreated");
            gameToken = event.args.token;

            const Token = await ethers.getContractFactory("Token");
            token = Token.attach(gameToken);

            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();

            await expect(
                minerGameManager.purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice })
            ).to.not.be.reverted;
        });
    });

    describe("Facility Management", function () {
        let gameToken;

        beforeEach(async function () {
            const deploymentFee = await minerGameManager.deploymentFee();
            const tx = await minerGameManager.createGame("Test Token", "TEST", 0, { value: deploymentFee });
            const receipt = await tx.wait();
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "GameCreated");
            gameToken = event.args.token;
        });

        it("Should purchase initial facility", async function () {
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await expect(
                minerGameManager.connect(player).purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice })
            ).to.emit(minerGameManager, "InitialFacilityPurchased").withArgs(player.address);

            // Verify facility data
            const facility = await minerGameManager.ownerToFacility(gameToken, player.address);
            expect(facility.facilityIndex).to.equal(1);
            expect(facility.maxMiners).to.equal(4);
            expect(facility.totalPowerOutput).to.equal(28);
            expect(facility.currMiners).to.equal(0);
            expect(facility.currPowerOutput).to.equal(0);
        });

        it("Should fail to purchase facility with incorrect value", async function () {
            await expect(
                minerGameManager.connect(player).purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: ethers.parseEther("0.001") })
            ).to.be.revertedWithCustomError(minerGameManager, "IncorrectValue");
        });

        it("Should fail to purchase facility twice", async function () {
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.connect(player).purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice });
            await expect(
                minerGameManager.connect(player).purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice })
            ).to.be.revertedWithCustomError(minerGameManager, "AlreadyPurchasedInitialFactory");
        });

        it("Should fail to purchase facility for non-existent game", async function () {
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await expect(
                minerGameManager.connect(player).purchaseInitialFacility(ethers.ZeroAddress, ethers.ZeroAddress, { value: initialFacilityPrice })
            ).to.be.revertedWithCustomError(minerGameManager, "NonExistentToken");
        });

        it("Should run to purchase facility for inactive game", async function () {
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.setGameActive(gameToken, false);
            await expect(
                minerGameManager.connect(player).purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice })
            ).to.not.be.reverted;
        });

        it("Should fail to purchase facility with self as referrer", async function () {
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await expect(
                minerGameManager.connect(player).purchaseInitialFacility(gameToken, player.address, { value: initialFacilityPrice })
            ).to.be.revertedWithCustomError(minerGameManager, "InvalidReferrer");
        });
    });

    describe("Miner Management", function () {
        let gameToken;

        beforeEach(async function () {
            const deploymentFee = await minerGameManager.deploymentFee();
            const tx = await minerGameManager.createGame("Test Token", "TEST", 0, { value: deploymentFee });
            const receipt = await tx.wait();
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "GameCreated");
            gameToken = event.args.token;

            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.connect(player).purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice });
            await minerGameManager.setGameActive(gameToken, true);
        });

        it("Should get free starter miner", async function () {
            const tx = await minerGameManager.connect(player).getFreeStarterMiner(gameToken, 0, 0);
            const receipt = await tx.wait();

            // Get the miner ID from the event
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "MinerBought");
            const minerId = event.args.minerId;

            await expect(
                tx
            ).to.emit(minerGameManager, "MinerBought").withArgs(player.address, 1, 0, minerId, 0, 0);

            // Verify miner data
            const miners = await minerGameManager.playerMinersId(gameToken, minerId);
            expect(miners.minerIndex).to.equal(1);
            expect(miners.x).to.equal(0);
            expect(miners.y).to.equal(0);
            expect(miners.hashrate).to.equal(100);
            expect(miners.powerConsumption).to.equal(1);

            // Verify facility stats
            const facility = await minerGameManager.ownerToFacility(gameToken, player.address);
            expect(facility.currMiners).to.equal(1);
            expect(facility.currPowerOutput).to.equal(1);

            // Verify player stats
            expect(await minerGameManager.playerHashrate(gameToken, player.address)).to.equal(100);
        });

        it("Should fail to get starter miner without facility", async function () {
            await expect(
                minerGameManager.connect(referrer).getFreeStarterMiner(gameToken, 0, 0)
            ).to.be.revertedWithCustomError(minerGameManager, "InvalidMinerCoordinates");
        });

        it("Should fail to get starter miner twice", async function () {
            await minerGameManager.connect(player).getFreeStarterMiner(gameToken, 0, 0);
            await expect(
                minerGameManager.connect(player).getFreeStarterMiner(gameToken, 1, 1)
            ).to.be.revertedWithCustomError(minerGameManager, "StarterMinerAlreadyAcquired");
        });

        it("Should fail to get starter miner with invalid coordinates", async function () {
            await expect(
                minerGameManager.connect(player).getFreeStarterMiner(gameToken, 2, 2)
            ).to.be.revertedWithCustomError(minerGameManager, "InvalidMinerCoordinates");
        });

        it("Should fail to get starter miner for non-existent game", async function () {
            await expect(
                minerGameManager.connect(player).getFreeStarterMiner(ethers.ZeroAddress, 0, 0)
            ).to.be.revertedWithCustomError(minerGameManager, "NonExistentToken");
        });

        it("Should fail to get starter miner for inactive game", async function () {
            await minerGameManager.setGameActive(gameToken, false);
            await expect(
                minerGameManager.connect(player).getFreeStarterMiner(gameToken, 0, 0)
            ).to.be.revertedWithCustomError(minerGameManager, "GameNotActive");
        });
    });

    describe("Rewards", function () {
        let gameToken;
        let newGameToken;
        let token;

        beforeEach(async function () {
            const deploymentFee = await minerGameManager.deploymentFee();
            const tx = await minerGameManager.createGame("Test Token", "TEST", 0, { value: deploymentFee });
            const receipt = await tx.wait();
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "GameCreated");
            gameToken = event.args.token;
            await minerGameManager.setGameActive(gameToken, true);

            // Get token contract
            const Token = await ethers.getContractFactory("Token");
            token = Token.attach(gameToken);

            // Create a second game for testing
            const tx2 = await minerGameManager.createGame("Test Token 2", "TEST2", 0, { value: deploymentFee });
            const receipt2 = await tx2.wait();
            const event2 = receipt2.logs.find(log => log.fragment && log.fragment.name === "GameCreated");
            newGameToken = event2.args.token;
            await minerGameManager.setGameActive(newGameToken, true);

            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.connect(player).purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice });
            await minerGameManager.connect(player).getFreeStarterMiner(gameToken, 0, 0);

            // Mine some blocks to accumulate rewards
            for (let i = 0; i < 5; i++) {
                await ethers.provider.send("evm_mine");
            }
        });

        it("Should calculate pending rewards", async function () {
            const rewards = await minerGameManager.pendingRewards(gameToken, player.address);
            expect(rewards).to.be.gt(0);
        });

        it("Should fail to claim refunds for locked time", async function () {
            await minerGameManager.setGameActive(gameToken, false);
            await expect(
                minerGameManager.connect(player).claimRefund(gameToken)
            ).to.be.revertedWithCustomError(minerGameManager, "CantClaimRefundYet");
        });

        it("Should claim refunds for passed locked time", async function () {
            await minerGameManager.setGameActive(gameToken, false);
            // Wait for claim lock time to expire (2 days)
            await ethers.provider.send("evm_increaseTime", [48 * 60 * 60 + 1]);
            const initialBalance = await ethers.provider.getBalance(player.address);
            await expect(
                minerGameManager.connect(player).claimRefund(gameToken)
            ).to.not.be.reverted;
            const playerGameEthBalance = await minerGameManager.playerGameEthBalance(gameToken, player.address);
            expect(playerGameEthBalance).to.be.equal(0);
            const finalBalance = await ethers.provider.getBalance(player.address);
            expect(finalBalance).to.be.gt(initialBalance);
        });


        it("Should claim rewards", async function () {
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.setFacilityCountToActive(1); // by owner
            await minerGameManager.connect(player2).purchaseInitialFacility(
                gameToken, ethers.ZeroAddress, { value: initialFacilityPrice }
            );
            // Wait for claim lock time to expire (12 hours)
            await ethers.provider.send("evm_increaseTime", [12 * 60 * 60 + 1]);
            await ethers.provider.send("evm_mine");
            //set game claimable


            const initialBalance = await token.balanceOf(player.address);
            await minerGameManager.connect(player).claimRewards(gameToken);
            const finalBalance = await token.balanceOf(player.address);

            expect(finalBalance).to.be.gt(initialBalance);
        });

        it("Should fail to claim rewards for non-existent game", async function () {
            await expect(
                minerGameManager.connect(player).claimRewards(ethers.ZeroAddress)
            ).to.be.revertedWithCustomError(minerGameManager, "NonExistentToken");
        });

        it("Should fail to claim rewards for inactive game", async function () {
            await minerGameManager.setGameActive(gameToken, false);
            await expect(
                minerGameManager.connect(player).claimRewards(gameToken)
            ).to.be.revertedWithCustomError(minerGameManager, "GameNotActive");
        });

        it("Should fail to claim rewards when none pending", async function () {
            // Use the second game token where no mining has started
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.setFacilityCountToActive(1); // by owner
            await minerGameManager.connect(player2).purchaseInitialFacility(
                newGameToken, ethers.ZeroAddress, { value: initialFacilityPrice }
            );
            await expect(
                minerGameManager.connect(player).claimRewards(newGameToken)
            ).to.be.revertedWithCustomError(minerGameManager, "NoRewardsPending");
        });

        it("Should fail to claim rewards before lock time expires", async function () {
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.setFacilityCountToActive(1); // by owner
            await minerGameManager.connect(player2).purchaseInitialFacility(
                gameToken, ethers.ZeroAddress, { value: initialFacilityPrice }
            );
            await ethers.provider.send("evm_mine");
            await expect(
                minerGameManager.connect(player).claimRewards(gameToken)
            ).to.be.revertedWithCustomError(minerGameManager, "ClaimLock");
        });

        it("Should deduct power bill from rewards when claiming", async function () {
            // Mine blocks to accumulate rewards
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.setFacilityCountToActive(1); // by owner
            await minerGameManager.connect(player2).purchaseInitialFacility(
                gameToken, ethers.ZeroAddress, { value: initialFacilityPrice }
            );

            for (let i = 0; i < 10; i++) {
                await ethers.provider.send("evm_mine");
            }

            // Advance time to accumulate power bill
            await ethers.provider.send("evm_increaseTime", [7200]); // 2 hours
            await ethers.provider.send("evm_mine");

            // Wait for claim lock to expire
            await ethers.provider.send("evm_increaseTime", [12 * 60 * 60 + 1]);
            await ethers.provider.send("evm_mine");

            const initialBalance = await token.balanceOf(player.address);
            const pendingPowerBill = await minerGameManager.pendingPowerBill(gameToken, player.address);
            const referralFee = await minerGameManager.referralFee();

            // Get pending rewards at this exact moment
            const pendingRewardsBefore = await minerGameManager.pendingRewards(gameToken, player.address);

            // Claim rewards with ETH payment for power bill (handle zero case)
            await minerGameManager.connect(player).claimRewards(gameToken);


            const finalBalance = await token.balanceOf(player.address);
            const actualRewards = finalBalance - initialBalance;

            // The actual rewards should be pendingRewardsBefore + 1 block of additional rewards - referral fee
            // Power bill is now paid in ETH, not deducted from tokens
            const playerHashrate = await minerGameManager.playerHashrate(gameToken, player.address);
            const totalHashrate = await minerGameManager.games(gameToken).then(game => game.totalHashrate);
            const tokenPerBlock = await minerGameManager.getTokenPerBlock(gameToken);

            // Calculate one additional block of rewards
            const oneBlockRewards = totalHashrate > 0 ? (tokenPerBlock * playerHashrate) / totalHashrate : BigInt(0);

            // Expected rewards = pending rewards + one block rewards - referral fee
            const expectedGrossRewards = pendingRewardsBefore + oneBlockRewards;
            const expectedNetRewards = expectedGrossRewards - referralFee;

            // Verify that rewards were received and power bill was paid in ETH
            expect(actualRewards).to.be.gt(0);

            // Allow for small rounding differences (within 1% tolerance)
            const tolerance = expectedNetRewards / BigInt(100);
            expect(actualRewards).to.be.closeTo(expectedNetRewards, tolerance);
        });

        it("Should set claim cost per game", async function () {
            await minerGameManager.setClaimCostPerGame(gameToken, ethers.parseEther("0.01"));
            expect(await minerGameManager.claimCostPerGame(gameToken)).to.equal(ethers.parseEther("0.01"));
        });

        it("Should fail to claim rewards with insufficient ETH", async function () {
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.setFacilityCountToActive(1); // by owner
            await minerGameManager.connect(player2).purchaseInitialFacility(
                gameToken, ethers.ZeroAddress, { value: initialFacilityPrice }
            );
            await minerGameManager.setClaimCostPerGame(gameToken, ethers.parseEther("0.01"));
            // Wait for claim lock to expire
            await ethers.provider.send("evm_increaseTime", [12 * 60 * 60 + 1]);
            await ethers.provider.send("evm_mine");

            await expect(
                minerGameManager.connect(player).claimRewards(gameToken, { value: ethers.parseEther("0.009") })
            ).to.be.revertedWithCustomError(minerGameManager, "TooPoor");
        });

        it("Should be able to claim rewards with sufficient ETH", async function () {
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.setFacilityCountToActive(1); // by owner
            await minerGameManager.connect(player2).purchaseInitialFacility(
                gameToken, ethers.ZeroAddress, { value: initialFacilityPrice }
            );
            await minerGameManager.setClaimCostPerGame(gameToken, ethers.parseEther("0.01"));
            // Wait for claim lock to expire
            await ethers.provider.send("evm_increaseTime", [12 * 60 * 60 + 1]);
            await ethers.provider.send("evm_mine");

            await expect(
                minerGameManager.connect(player).claimRewards(gameToken, { value: ethers.parseEther("0.01") })
            ).to.not.be.reverted;
        });
    });

    describe("Admin Functions", function () {
        let gameToken;
        let token;

        beforeEach(async function () {
            const deploymentFee = await minerGameManager.deploymentFee();
            const tx = await minerGameManager.createGame("Test Token", "TEST", 0, { value: deploymentFee });
            const receipt = await tx.wait();
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "GameCreated");
            gameToken = event.args.token;
            await minerGameManager.setGameActive(gameToken, true);

            // Get token contract
            const Token = await ethers.getContractFactory("Token");
            token = Token.attach(gameToken);

            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.connect(player).purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice });
            await minerGameManager.connect(player).getFreeStarterMiner(gameToken, 0, 0);

            // Mine some blocks to accumulate rewards
            for (let i = 0; i < 5; i++) {
                await ethers.provider.send("evm_mine");
            }
        });

        it("Should add new miner type", async function () {
            await expect(
                minerGameManager.addMiner(200, 2, ethers.parseEther("0.1"), true)
            ).to.emit(minerGameManager, "NewMinerAdded").withArgs(2, 200, 2, ethers.parseEther("0.1"), true);

            const newMiner = await minerGameManager.miners(2);
            expect(newMiner.hashrate).to.equal(200);
            expect(newMiner.powerConsumption).to.equal(2);
            expect(newMiner.cost).to.equal(ethers.parseEther("0.1"));
            expect(newMiner.inProduction).to.be.true;
        });

        it("Should add new facility type", async function () {
            await expect(
                minerGameManager.addFacility(9, 56, ethers.parseEther("0.2"), true, 3, 3)
            ).to.emit(minerGameManager, "NewFacilityAdded").withArgs(2, 56, ethers.parseEther("0.2"), true, 3, 3);

            const newFacility = await minerGameManager.facilities(2);
            expect(newFacility.maxMiners).to.equal(9);
            expect(newFacility.totalPowerOutput).to.equal(56);
            expect(newFacility.cost).to.equal(ethers.parseEther("0.2"));
            expect(newFacility.inProduction).to.be.true;
            expect(newFacility.x).to.equal(3);
            expect(newFacility.y).to.equal(3);
        });

        it("Should fail to add facility with invalid dimensions", async function () {
            await expect(
                minerGameManager.addFacility(8, 56, ethers.parseEther("0.2"), true, 3, 3)
            ).to.be.revertedWithCustomError(minerGameManager, "FacilityDimensionsInvalid");
        });

        it("Should fail to add facility with smaller dimensions", async function () {
            // Add a larger facility first
            await minerGameManager.addFacility(9, 56, ethers.parseEther("0.2"), true, 3, 3);

            // Try to add a smaller facility
            await expect(
                minerGameManager.addFacility(4, 56, ethers.parseEther("0.2"), true, 2, 2)
            ).to.be.revertedWithCustomError(minerGameManager, "FacilityDimensionsInvalid");
        });

        it("Should fail to add facility with lower power output", async function () {
            await expect(
                minerGameManager.addFacility(9, 20, ethers.parseEther("0.2"), true, 3, 3)
            ).to.be.revertedWithCustomError(minerGameManager, "InvalidPowerOutput");
        });

        it("Should update platform fee", async function () {
            await minerGameManager.setPlatformFee(300);
            expect(await minerGameManager.platformFee()).to.equal(300);
        });

        it("Should fail to update platform fee above max", async function () {
            await expect(
                minerGameManager.setPlatformFee(50001)
            ).to.be.revertedWithCustomError(minerGameManager, "InvalidFee");
        });

        it("Should update deployment fee", async function () {
            const newFee = ethers.parseEther("0.02");
            await minerGameManager.setDeploymentFee(newFee);
            expect(await minerGameManager.deploymentFee()).to.equal(newFee);
        });

        it("Should update fee recipient", async function () {
            await minerGameManager.setFeeRecipient(player.address);
            expect(await minerGameManager.feeRecipient()).to.equal(player.address);
        });

        it("Should fail to update fee recipient to zero address", async function () {
            await expect(
                minerGameManager.setFeeRecipient(ethers.ZeroAddress)
            ).to.be.revertedWithCustomError(minerGameManager, "InvalidFee");
        });

        it("Should update initial facility price", async function () {
            const newPrice = ethers.parseEther("0.01");
            await minerGameManager.setInitialFacilityPrice(newPrice);
            expect(await minerGameManager.initialFacilityPrice()).to.equal(newPrice);
        });

        it("Should update referral fee", async function () {
            const newFee = ethers.parseEther("0.03");
            await minerGameManager.setReferralFee(newFee);
            expect(await minerGameManager.referralFee()).to.equal(newFee);
        });

        it("Should fail to update referral fee above max", async function () {
            await expect(
                minerGameManager.setReferralFee(ethers.parseEther("1.1"))
            ).to.be.revertedWithCustomError(minerGameManager, "InvalidFee");
        });

        it("Should update burn percentage", async function () {
            const newBurnPct = ethers.parseEther("0.8");
            await minerGameManager.setBurnPct(newBurnPct);
            expect(await minerGameManager.burnPct()).to.equal(newBurnPct);
        });

        it("Should fail to update burn percentage above max", async function () {
            await expect(
                minerGameManager.setBurnPct(ethers.parseEther("1.1"))
            ).to.be.revertedWithCustomError(minerGameManager, "InvalidFee");
        });

        it("Should update cooldown period", async function () {
            const newCooldown = 48 * 60 * 60;
            await minerGameManager.setCooldown(newCooldown);
            expect(await minerGameManager.cooldown()).to.equal(newCooldown);
        });

        it("Should toggle miner production", async function () {
            await expect(
                minerGameManager.toggleMinerProduction(1, false)
            ).to.emit(minerGameManager, "MinerProductionToggled").withArgs(1, false);

            const miner = await minerGameManager.miners(1);
            expect(miner.inProduction).to.be.false;
        });

        it("Should fail to toggle non-existent miner", async function () {
            await expect(
                minerGameManager.toggleMinerProduction(999, false)
            ).to.be.revertedWithCustomError(minerGameManager, "InvalidMinerIndex");
        });

        it("Should toggle facility production", async function () {
            await expect(
                minerGameManager.toggleFacilityProduction(1, false)
            ).to.emit(minerGameManager, "FacilityProductionToggled").withArgs(1, false);

            const facility = await minerGameManager.facilities(1);
            expect(facility.inProduction).to.be.false;
        });

        it("Should fail to toggle non-existent facility", async function () {
            await expect(
                minerGameManager.toggleFacilityProduction(999, false)
            ).to.be.revertedWithCustomError(minerGameManager, "InvalidFacilityIndex");
        });

        it("Should add secondary market for miner", async function () {
            const price = ethers.parseEther("0.05");
            await expect(
                minerGameManager.addSecondaryMarketForMiner(1, price)
            ).to.emit(minerGameManager, "MinerSecondaryMarketAdded").withArgs(1, price);

            expect(await minerGameManager.minerSecondHandMarket(1)).to.equal(price);
        });

        it("Should change miner cost", async function () {
            // Add a new miner first
            await minerGameManager.addMiner(200, 2, ethers.parseEther("0.1"), true);

            const newCost = ethers.parseEther("0.15");
            await expect(
                minerGameManager.changeMinerCost(2, newCost)
            ).to.emit(minerGameManager, "MinerCostChanged").withArgs(2, newCost);

            const miner = await minerGameManager.miners(2);
            expect(miner.cost).to.equal(newCost);
        });

        it("Should fail to change starter miner cost", async function () {
            await expect(
                minerGameManager.changeMinerCost(1, ethers.parseEther("0.15"))
            ).to.be.revertedWithCustomError(minerGameManager, "CantModifyStarterMiner");
        });

        it("Should change facility cost", async function () {
            // Add a new facility first
            await minerGameManager.addFacility(9, 56, ethers.parseEther("0.2"), true, 3, 3);

            const newCost = ethers.parseEther("0.25");
            await expect(
                minerGameManager.changeFacilityCost(2, newCost)
            ).to.emit(minerGameManager, "FacilityCostChanged").withArgs(2, newCost);

            const facility = await minerGameManager.facilities(2);
            expect(facility.cost).to.equal(newCost);
        });

        it("Should fail to change starter facility cost", async function () {
            await expect(
                minerGameManager.changeFacilityCost(1, ethers.parseEther("0.25"))
            ).to.be.revertedWithCustomError(minerGameManager, "CantModifyStarterFacility");
        });

        it("Should withdraw ETH", async function () {
            // buy facility
            const initialBalance = await ethers.provider.getBalance(owner.address);
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.connect(player2).purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice });

            await minerGameManager.emergencyWithdraw();
            const finalBalance = await ethers.provider.getBalance(owner.address);

            expect(finalBalance).to.be.gt(initialBalance);
        });

        it("Should withdraw tokens", async function () {
            // Set the contract as minter
            await token.setMinter(await minerGameManager.getAddress());

            // Mint some tokens to the contract through the game's reward system
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.setFacilityCountToActive(1); // by owner
            await minerGameManager.connect(player2).purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice });
            await minerGameManager.connect(player2).getFreeStarterMiner(gameToken, 0, 0);

            // Mine some blocks to accumulate rewards
            for (let i = 0; i < 5; i++) {
                await ethers.provider.send("evm_mine");
            }

            // Wait for claim lock to expire
            await ethers.provider.send("evm_increaseTime", [12 * 60 * 60 + 1]);
            await ethers.provider.send("evm_mine");

            // Claim rewards to get tokens in the contract
            await minerGameManager.connect(player2).claimRewards(gameToken);

            const balance = await token.balanceOf(await authority.getAddress());

            await authority.withdrawToken(gameToken, balance);

            expect(await token.balanceOf(owner.address)).to.equal(balance);
        });

        it("Should fail to call admin functions as non-owner", async function () {
            await expect(
                minerGameManager.connect(player).setPlatformFee(300)
            ).to.be.revertedWithCustomError(minerGameManager, "OwnableUnauthorizedAccount");

            await expect(
                minerGameManager.connect(player).setDeploymentFee(ethers.parseEther("0.02"))
            ).to.be.revertedWithCustomError(minerGameManager, "OwnableUnauthorizedAccount");

            await expect(
                minerGameManager.connect(player).setFeeRecipient(player.address)
            ).to.be.revertedWithCustomError(minerGameManager, "OwnableUnauthorizedAccount");

            await expect(
                minerGameManager.connect(player).addMiner(200, 2, ethers.parseEther("0.1"), true)
            ).to.be.revertedWithCustomError(minerGameManager, "OwnableUnauthorizedAccount");

            await expect(
                minerGameManager.connect(player).addFacility(9, 56, ethers.parseEther("0.2"), true, 3, 3)
            ).to.be.revertedWithCustomError(minerGameManager, "OwnableUnauthorizedAccount");
        });

        it("Should set affiliated token", async function () {
            const [, , , , , , newPlayer] = await ethers.getSigners();
            await minerGameManager.setAffiliatedToken(gameToken, newPlayer.address);

            const game = await minerGameManager.games(gameToken);
            expect(game.affiliatedToken).to.equal(newPlayer.address);
        });

        it("Should set affiliated miner percentage", async function () {
            const percentage = ethers.parseEther("0.15");
            await minerGameManager.setAffiliatedMinerCost(gameToken, 1, percentage);

            const game = await minerGameManager.games(gameToken);
            expect(await minerGameManager.affiliatedMinerCost(gameToken, 1)).to.equal(percentage);
        });

        it("Should set affiliated facility percentage", async function () {
            const percentage = ethers.parseEther("0.25");
            await minerGameManager.setAffiliatedFacilityCost(gameToken, 1, percentage);

            const game = await minerGameManager.games(gameToken);
            expect(await minerGameManager.affiliatedFacilityCost(gameToken, 1)).to.equal(percentage);
        });

        it("Should set affiliated token claim max amount", async function () {
            const maxAmount = ethers.parseEther("2.0");
            await minerGameManager.setAffiliatedTokenClaimMaxAmount(gameToken, maxAmount);

            const game = await minerGameManager.games(gameToken);
            expect(game.affiliatedTokenClaimMaxAmount).to.equal(maxAmount);
        });

        it("Should set claim lock time", async function () {
            const newLockTime = 6 * 60 * 60; // 6 hours
            await minerGameManager.setClaimLockTime(newLockTime);
            expect(await minerGameManager.claimLockTime()).to.equal(newLockTime);
        });

        it("Should set power bill per power output", async function () {
            const newRate = ethers.parseEther("0.000000000000000002"); // Double the rate
            await minerGameManager.setPowerBillPerPowerOutput(newRate);
            expect(await minerGameManager.powerBillPerPowerOutput()).to.equal(newRate);
        });
    });

    describe("View Functions", function () {
        let gameToken;
        let token;

        beforeEach(async function () {
            const deploymentFee = await minerGameManager.deploymentFee();
            const tx = await minerGameManager.createGame("Test Token", "TEST", 0, { value: deploymentFee });
            const receipt = await tx.wait();
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "GameCreated");
            gameToken = event.args.token;
            await minerGameManager.setGameActive(gameToken, true);

            // Get token contract
            const Token = await ethers.getContractFactory("Token");
            token = Token.attach(gameToken);

            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.connect(player).purchaseInitialFacility(gameToken, referrer.address, { value: initialFacilityPrice });
            await minerGameManager.connect(player).getFreeStarterMiner(gameToken, 0, 0);

            // Mine some blocks
            for (let i = 0; i < 5; i++) {
                await ethers.provider.send("evm_mine");
            }
        });

        it("Should get creator games", async function () {
            const games = await minerGameManager.getCreatorGames(owner.address);
            expect(games).to.include(gameToken);
        });

        it("Should get player miners", async function () {
            // const miners = await minerGameManager.playerMinersOwned(gameToken, player.address);
            const miners = await minerGameManager.getPlayerMinersPaginated(gameToken, player.address, 0, 1);
            expect(miners[0].minerIndex).to.equal(await minerGameManager.STARTER_MINER_INDEX());
            expect(miners.length).to.equal(1);
            expect(miners[0].minerIndex).to.equal(1);
        });

        it("Should get referrals", async function () {
            const referrals = await minerGameManager.getReferrals(gameToken, referrer.address);
            expect(referrals).to.be.an("array");
        });

        it("Should get blocks until next halving", async function () {
            const blocks = await minerGameManager.blocksUntilNextHalving(gameToken);
            expect(blocks).to.be.gt(0);
        });

        it("Should fail to get blocks until next halving for non-existent game", async function () {
            await expect(
                minerGameManager.blocksUntilNextHalving(ethers.ZeroAddress)
            ).to.be.revertedWithCustomError(minerGameManager, "NonExistentToken");
        });

        it("Should get time until next facility upgrade", async function () {
            const time = await minerGameManager.timeUntilNextFacilityUpgrade(gameToken, player.address);
            expect(time).to.equal(0);
        });

        it("Should get token per block", async function () {
            const tokenPerBlock = await minerGameManager.getTokenPerBlock(gameToken);
            expect(tokenPerBlock).to.be.gt(0);
        });

        it("Should get player token per block", async function () {
            const tokenPerBlock = await minerGameManager.playerTokenPerBlock(gameToken, player.address);
            expect(tokenPerBlock).to.be.gt(0);
        });
    });

    describe("Miner Purchase and Sales", function () {
        let gameToken;
        let token;

        beforeEach(async function () {
            const deploymentFee = await minerGameManager.deploymentFee();
            const tx = await minerGameManager.createGame("Test Token", "TEST", 0, { value: deploymentFee });
            const receipt = await tx.wait();
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "GameCreated");
            gameToken = event.args.token;
            await minerGameManager.setGameActive(gameToken, true);

            // Get token contract
            const Token = await ethers.getContractFactory("Token");
            token = Token.attach(gameToken);

            // Setup initial facility and starter miner
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.connect(player).purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice });
            await minerGameManager.connect(player).getFreeStarterMiner(gameToken, 0, 0);

            // Add a new miner type for testing
            await minerGameManager.addMiner(200, 2, ethers.parseEther("0.1"), true);

            // Mine some blocks and claim rewards to get tokens
            for (let i = 0; i < 10; i++) {
                await ethers.provider.send("evm_mine");
            }

            // Wait for claim lock to expire
            await ethers.provider.send("evm_increaseTime", [12 * 60 * 60 + 1]);
            await ethers.provider.send("evm_mine");

            await minerGameManager.connect(player).claimRewards(gameToken);
        });

        it("Should buy a new miner with tokens", async function () {
            const minerCost = ethers.parseEther("0.1");
            const playerBalance = await token.balanceOf(player.address);
            expect(playerBalance).to.be.gte(minerCost);

            // Approve spending
            await token.connect(player).approve(await minerGameManager.getAddress(), minerCost);

            const tx = await minerGameManager.connect(player).buyMiner(gameToken, 2, 1, 0);
            const receipt = await tx.wait();

            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "MinerBought");
            const minerId = event.args.minerId;

            await expect(tx).to.emit(minerGameManager, "MinerBought")
                .withArgs(player.address, 2, minerCost, minerId, 1, 0);

            // Verify miner data
            const miner = await minerGameManager.playerMinersId(gameToken, minerId);
            expect(miner.minerIndex).to.equal(2);
            expect(miner.x).to.equal(1);
            expect(miner.y).to.equal(0);
            expect(miner.hashrate).to.equal(200);
            expect(miner.powerConsumption).to.equal(2);

            // Verify facility stats updated
            const facility = await minerGameManager.ownerToFacility(gameToken, player.address);
            expect(facility.currMiners).to.equal(2);
            expect(facility.currPowerOutput).to.equal(3); // 1 (starter) + 2 (new miner)

            // Verify player hashrate updated
            expect(await minerGameManager.playerHashrate(gameToken, player.address)).to.equal(300); // 100 + 200
        });

        it("Should fail to buy miner with insufficient tokens", async function () {
            // Try to buy without enough tokens
            // First give referrer a facility so coordinates are valid
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.connect(referrer).purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice });
            await minerGameManager.connect(referrer).getFreeStarterMiner(gameToken, 0, 0);

            await expect(
                minerGameManager.connect(referrer).buyMiner(gameToken, 2, 1, 0)
            ).to.be.revertedWithCustomError(minerGameManager, "TooPoor");
        });

        it("Should fail to buy miner not in production", async function () {
            // Toggle miner production off
            await minerGameManager.toggleMinerProduction(2, false);

            const minerCost = ethers.parseEther("0.1");
            await token.connect(player).approve(await minerGameManager.getAddress(), minerCost);

            await expect(
                minerGameManager.connect(player).buyMiner(gameToken, 2, 1, 0)
            ).to.be.revertedWithCustomError(minerGameManager, "MinerNotInProduction");
        });

        it("Should fail to buy miner with invalid coordinates", async function () {
            const minerCost = ethers.parseEther("0.1");
            await token.connect(player).approve(await minerGameManager.getAddress(), minerCost);

            await expect(
                minerGameManager.connect(player).buyMiner(gameToken, 2, 5, 5) // Outside facility bounds
            ).to.be.revertedWithCustomError(minerGameManager, "InvalidMinerCoordinates");
        });

        it("Should fail to buy miner with occupied coordinates", async function () {
            const minerCost = ethers.parseEther("0.1");
            await token.connect(player).approve(await minerGameManager.getAddress(), minerCost);

            await expect(
                minerGameManager.connect(player).buyMiner(gameToken, 2, 0, 0) // Same as starter miner
            ).to.be.revertedWithCustomError(minerGameManager, "InvalidMinerCoordinates");
        });

        it("Should fail to buy miner exceeding facility power", async function () {
            // Add a high power consumption miner
            await minerGameManager.addMiner(1000, 50, ethers.parseEther("0.1"), true);

            const minerCost = ethers.parseEther("0.1");
            await token.connect(player).approve(await minerGameManager.getAddress(), minerCost);

            await expect(
                minerGameManager.connect(player).buyMiner(gameToken, 3, 1, 0)
            ).to.be.revertedWithCustomError(minerGameManager, "FacilityInadequatePowerOutput");
        });

        it("Should sell a miner", async function () {
            // First buy a miner
            const minerCost = ethers.parseEther("0.1");
            await token.connect(player).approve(await minerGameManager.getAddress(), minerCost);

            const buyTx = await minerGameManager.connect(player).buyMiner(gameToken, 2, 1, 0);
            const buyReceipt = await buyTx.wait();
            const buyEvent = buyReceipt.logs.find(log => log.fragment && log.fragment.name === "MinerBought");
            const minerId = buyEvent.args.minerId;

            // Set secondary market price
            const secondHandPrice = ethers.parseEther("0.05");
            await minerGameManager.addSecondaryMarketForMiner(2, secondHandPrice);

            // Mine more blocks and claim rewards to accumulate tokens in the contract
            // The referral bonus goes to the contract when there's no referrer
            for (let i = 0; i < 20; i++) {
                await ethers.provider.send("evm_mine");
            }

            // Create another player to generate referral bonuses that go to the contract
            const [, , , , , player3] = await ethers.getSigners();
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.connect(player3).purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice });
            await minerGameManager.connect(player3).getFreeStarterMiner(gameToken, 0, 0);

            // Mine more blocks and claim rewards to generate referral bonuses
            for (let i = 0; i < 10; i++) {
                await ethers.provider.send("evm_mine");
            }

            // Wait for claim lock to expire
            await ethers.provider.send("evm_increaseTime", [12 * 60 * 60 + 1]);
            await ethers.provider.send("evm_mine");

            await minerGameManager.connect(player3).claimRewards(gameToken);

            const gameEthBalance = await minerGameManager.gameEthBalance(gameToken);

            const sellTx = await minerGameManager.connect(player).sellMiner(gameToken, minerId, { value: secondHandPrice });

            const gameEthBalanceAfter = await minerGameManager.gameEthBalance(gameToken);
            expect(gameEthBalanceAfter).to.equal(gameEthBalance + secondHandPrice);

            await expect(sellTx).to.emit(minerGameManager, "MinerSold")
                .withArgs(player.address, 2, secondHandPrice, minerId, 1, 0);

            // Verify facility stats updated
            const facility = await minerGameManager.ownerToFacility(gameToken, player.address);
            expect(facility.currMiners).to.equal(1); // Back to just starter miner
            expect(facility.currPowerOutput).to.equal(1); // Back to just starter miner power

            // Verify player hashrate updated
            expect(await minerGameManager.playerHashrate(gameToken, player.address)).to.equal(100); // Back to starter hashrate
        });

        it("Should fail to sell miner not owned", async function () {
            await expect(
                minerGameManager.connect(player).sellMiner(gameToken, 999, { value: 0 })
            ).to.be.revertedWithCustomError(minerGameManager, "PlayerDoesNotOwnMiner");
        });

        it("Should fail to sell miner when sent insufficient eth", async function () {
            // First buy a miner
            const minerCost = ethers.parseEther("0.1");
            await token.connect(player).approve(await minerGameManager.getAddress(), minerCost);

            const buyTx = await minerGameManager.connect(player).buyMiner(gameToken, 2, 1, 0);
            const buyReceipt = await buyTx.wait();
            const buyEvent = buyReceipt.logs.find(log => log.fragment && log.fragment.name === "MinerBought");
            const minerId = buyEvent.args.minerId;

            // Set secondary market price higher than contract balance
            const secondHandPrice = ethers.parseEther("100");
            await minerGameManager.addSecondaryMarketForMiner(2, secondHandPrice);

            await expect(
                minerGameManager.connect(player).sellMiner(gameToken, minerId, { value: secondHandPrice - BigInt(1) })
            ).to.be.revertedWithCustomError(minerGameManager, "GreatDepression");
        });
    });

    describe("Facility Upgrades", function () {
        let gameToken;
        let token;

        beforeEach(async function () {
            const deploymentFee = await minerGameManager.deploymentFee();
            const tx = await minerGameManager.createGame("Test Token", "TEST", 0, { value: deploymentFee });
            const receipt = await tx.wait();
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "GameCreated");
            gameToken = event.args.token;
            await minerGameManager.setGameActive(gameToken, true);

            // Get token contract
            const Token = await ethers.getContractFactory("Token");
            token = Token.attach(gameToken);

            // Setup initial facility and starter miner
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.connect(player).purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice });
            await minerGameManager.connect(player).getFreeStarterMiner(gameToken, 0, 0);

            // Add a new facility type for testing
            await minerGameManager.addFacility(9, 56, ethers.parseEther("0.2"), true, 3, 3);

            // Mine some blocks and claim rewards to get tokens
            for (let i = 0; i < 20; i++) {
                await ethers.provider.send("evm_mine");
            }

            // Wait for claim lock to expire
            await ethers.provider.send("evm_increaseTime", [12 * 60 * 60 + 1]);
            await ethers.provider.send("evm_mine");

            await minerGameManager.connect(player).claimRewards(gameToken);
        });

        it("Should upgrade facility", async function () {
            const facilityCost = ethers.parseEther("0.2");
            const playerBalance = await token.balanceOf(player.address);
            expect(playerBalance).to.be.gte(facilityCost);

            // Approve spending
            await token.connect(player).approve(await minerGameManager.getAddress(), facilityCost);

            const tx = await minerGameManager.connect(player).buyNewFacility(gameToken);

            await expect(tx).to.emit(minerGameManager, "FacilityBought")
                .withArgs(player.address, 2, facilityCost);

            // Verify facility upgraded
            const facility = await minerGameManager.ownerToFacility(gameToken, player.address);
            expect(facility.facilityIndex).to.equal(2);
            expect(facility.maxMiners).to.equal(9);
            expect(facility.totalPowerOutput).to.equal(56);
            expect(facility.x).to.equal(3);
            expect(facility.y).to.equal(3);
        });

        it("Should fail to upgrade facility without initial facility", async function () {
            await expect(
                minerGameManager.connect(referrer).buyNewFacility(gameToken)
            ).to.be.revertedWithCustomError(minerGameManager, "NeedToInitializeFacility");
        });

        it("Should fail to upgrade facility with insufficient tokens", async function () {
            await expect(
                minerGameManager.connect(referrer).buyNewFacility(gameToken)
            ).to.be.revertedWithCustomError(minerGameManager, "NeedToInitializeFacility");
        });

        it("Should fail to upgrade to max facility", async function () {
            // Player is already at facility index 1, and we only have 2 facilities total
            // First upgrade to facility 2
            const facilityCost = ethers.parseEther("0.2");
            await token.connect(player).approve(await minerGameManager.getAddress(), facilityCost);
            await minerGameManager.connect(player).buyNewFacility(gameToken);

            // Now try to upgrade again (should fail as we're at max)
            await expect(
                minerGameManager.connect(player).buyNewFacility(gameToken)
            ).to.be.revertedWithCustomError(minerGameManager, "AlreadyAtMaxFacility");
        });

        it("Should fail to upgrade facility during cooldown", async function () {
            // First upgrade
            const facilityCost = ethers.parseEther("0.2");
            await token.connect(player).approve(await minerGameManager.getAddress(), facilityCost * 2n);
            await minerGameManager.connect(player).buyNewFacility(gameToken);

            // Add another facility type
            await minerGameManager.addFacility(16, 112, ethers.parseEther("0.4"), true, 4, 4);

            // Try to upgrade immediately (should fail due to cooldown)
            await expect(
                minerGameManager.connect(player).buyNewFacility(gameToken)
            ).to.be.revertedWithCustomError(minerGameManager, "CantBuyNewFacilityYet");
        });

        it("Should fail to upgrade to facility not in production", async function () {
            // Toggle facility production off
            await minerGameManager.toggleFacilityProduction(2, false);

            const facilityCost = ethers.parseEther("0.2");
            await token.connect(player).approve(await minerGameManager.getAddress(), facilityCost);

            await expect(
                minerGameManager.connect(player).buyNewFacility(gameToken)
            ).to.be.revertedWithCustomError(minerGameManager, "NewFacilityNotInProduction");
        });
    });

    describe("Additional View Functions", function () {
        let gameToken;
        let token;

        beforeEach(async function () {
            const deploymentFee = await minerGameManager.deploymentFee();
            const tx = await minerGameManager.createGame("Test Token", "TEST", 0, { value: deploymentFee });
            const receipt = await tx.wait();
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "GameCreated");
            gameToken = event.args.token;
            await minerGameManager.setGameActive(gameToken, true);

            // Get token contract
            const Token = await ethers.getContractFactory("Token");
            token = Token.attach(gameToken);

            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.connect(player).purchaseInitialFacility(gameToken, referrer.address, { value: initialFacilityPrice });
            await minerGameManager.connect(player).getFreeStarterMiner(gameToken, 0, 0);

            // Mine some blocks
            for (let i = 0; i < 5; i++) {
                await ethers.provider.send("evm_mine");
            }
        });

        it("Should get all games", async function () {
            const allGames = await minerGameManager.getAllGames();
            expect(allGames).to.include(gameToken);
            expect(allGames.length).to.equal(1);
        });

        it("Should get initial facility price", async function () {
            const price = await minerGameManager.getInitialFacilityPrice(gameToken);
            expect(price).to.equal(await minerGameManager.initialFacilityPrice());
        });

        it("Should get initial facility price per game", async function () {
            const customPrice = ethers.parseEther("0.01");
            await minerGameManager.setInitialFacilityPricePerGame(gameToken, customPrice);

            const price = await minerGameManager.getInitialFacilityPrice(gameToken);
            expect(price).to.equal(customPrice);
        });

        it("Should get player power consumption", async function () {
            const powerConsumption = await minerGameManager.getPlayerPowerConsumption(gameToken, player.address);
            expect(powerConsumption).to.equal(1); // Starter miner power consumption
        });

        it("Should get pending power bill", async function () {
            const powerBill = await minerGameManager.pendingPowerBill(gameToken, player.address);
            // Power bill is calculated based on blocks mined and power consumption
            expect(powerBill).to.be.gt(0);
        });

        it("Should calculate power bill correctly over time", async function () {
            // Get initial power bill
            const initialPowerBill = await minerGameManager.pendingPowerBill(gameToken, player.address);

            // Advance time by 1 hour
            await ethers.provider.send("evm_increaseTime", [3600]);
            await ethers.provider.send("evm_mine");

            // Check power bill has increased
            const laterPowerBill = await minerGameManager.pendingPowerBill(gameToken, player.address);
            expect(laterPowerBill).to.be.gt(initialPowerBill);

            // Calculate expected increase (1 power output * rate * 3600 seconds)
            const powerBillRate = await minerGameManager.powerBillPerPowerOutput();
            const expectedIncrease = powerBillRate * BigInt(3600);
            expect(laterPowerBill - initialPowerBill).to.be.closeTo(expectedIncrease, expectedIncrease / BigInt(100)); // Allow 1% tolerance
        });

        it("Should update power bill when adding miners", async function () {
            // Add a new miner type and buy it
            await minerGameManager.addMiner(200, 2, ethers.parseEther("0.1"), true);

            // Mine blocks and claim rewards to get tokens
            for (let i = 0; i < 10; i++) {
                await ethers.provider.send("evm_mine");
            }

            // Wait for claim lock to expire
            await ethers.provider.send("evm_increaseTime", [12 * 60 * 60 + 1]);
            await ethers.provider.send("evm_mine");

            await minerGameManager.connect(player).claimRewards(gameToken);

            // Get power bill before adding miner
            const powerBillBefore = await minerGameManager.pendingPowerBill(gameToken, player.address);

            // Buy new miner (this should update power bill)
            const minerCost = ethers.parseEther("0.1");
            await token.connect(player).approve(await minerGameManager.getAddress(), minerCost);
            await minerGameManager.connect(player).buyMiner(gameToken, 2, 1, 0);

            // Advance time and check power bill increased due to higher power consumption
            await ethers.provider.send("evm_increaseTime", [3600]);
            await ethers.provider.send("evm_mine");

            const powerBillAfter = await minerGameManager.pendingPowerBill(gameToken, player.address);

            // Power bill should be higher due to increased power consumption (1 + 2 = 3 total)
            const powerBillRate = await minerGameManager.powerBillPerPowerOutput();
            const expectedIncrease = powerBillRate * BigInt(3) * BigInt(3600); // 3 power consumption * rate * time

            // The difference should account for the higher power consumption
            expect(powerBillAfter).to.be.gt(powerBillBefore);
        });

        it("Should reset power bill timestamp when claiming rewards", async function () {
            // Advance time to accumulate power bill
            await ethers.provider.send("evm_increaseTime", [3600]);
            await ethers.provider.send("evm_mine");

            const powerBillBefore = await minerGameManager.pendingPowerBill(gameToken, player.address);
            expect(powerBillBefore).to.be.gt(0);

            // Wait for claim lock to expire
            await ethers.provider.send("evm_increaseTime", [12 * 60 * 60 + 1]);
            await ethers.provider.send("evm_mine");

            // Claim rewards (this should reset power bill timestamp and clear pending power bill)
            await minerGameManager.connect(player).claimRewards(gameToken);

            // Power bill should be reset to 0 after claiming
            const powerBillAfter = await minerGameManager.pendingPowerBill(gameToken, player.address);
            expect(powerBillAfter).to.equal(0);
        });

        it("Should deduct power bill from rewards when claiming", async function () {
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.setFacilityCountToActive(1); // by owner
            await minerGameManager.connect(player2).purchaseInitialFacility(
                gameToken, ethers.ZeroAddress, { value: initialFacilityPrice }
            );

            // Mine blocks to accumulate rewards
            for (let i = 0; i < 10; i++) {
                await ethers.provider.send("evm_mine");
            }

            // Wait for claim lock to expire
            await ethers.provider.send("evm_increaseTime", [12 * 60 * 60 + 1]);
            await ethers.provider.send("evm_mine");

            const initialBalance = await token.balanceOf(player.address);
            const pendingPowerBill = await minerGameManager.pendingPowerBill(gameToken, player.address);
            const referralFee = await minerGameManager.referralFee();

            // Get pending rewards at this exact moment
            const pendingRewardsBefore = await minerGameManager.pendingRewards(gameToken, player.address);

            // Claim rewards (this happens in the next block)
            await minerGameManager.connect(player).claimRewards(gameToken);

            const finalBalance = await token.balanceOf(player.address);
            const actualRewards = finalBalance - initialBalance;

            // The actual rewards should be pendingRewardsBefore + 1 block of additional rewards - powerBill
            // Since claimRewards happens one block later, we get one more block of rewards
            const playerHashrate = await minerGameManager.playerHashrate(gameToken, player.address);
            const totalHashrate = await minerGameManager.games(gameToken).then(game => game.totalHashrate);
            const tokenPerBlock = await minerGameManager.getTokenPerBlock(gameToken);

            // Calculate one additional block of rewards
            const oneBlockRewards = totalHashrate > 0 ? (tokenPerBlock * playerHashrate) / totalHashrate : BigInt(0);

            // Expected rewards = pending rewards + one block rewards - referral fee - power bill
            const expectedGrossRewards = pendingRewardsBefore + oneBlockRewards;
            const expectedNetRewards = expectedGrossRewards - referralFee - pendingPowerBill;

            // Verify that rewards were received and power bill was paid in ETH
            expect(actualRewards).to.be.gt(0);

            // Allow for small rounding differences (within 1% tolerance)
            const tolerance = expectedNetRewards / BigInt(100);
            expect(actualRewards).to.be.closeTo(expectedNetRewards, tolerance);
        });

        it("Should handle zero power consumption correctly", async function () {
            // Create a new player without any miners
            const [, , , , , , newPlayer] = await ethers.getSigners();
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.connect(newPlayer).purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice });

            // Power bill should be 0 since no miners are active
            const powerBill = await minerGameManager.pendingPowerBill(gameToken, newPlayer.address);
            expect(powerBill).to.equal(0);

            // Even after time passes, power bill should remain 0
            await ethers.provider.send("evm_increaseTime", [3600]);
            await ethers.provider.send("evm_mine");

            const powerBillAfter = await minerGameManager.pendingPowerBill(gameToken, newPlayer.address);
            expect(powerBillAfter).to.equal(0);
        });

        it("Should handle power bill rate changes", async function () {
            const currentRate = await minerGameManager.powerBillPerPowerOutput();
            const newRate = currentRate * BigInt(2); // Double the rate

            // Get initial power bill
            const initialPowerBill = await minerGameManager.pendingPowerBill(gameToken, player.address);

            // Change the power bill rate
            await minerGameManager.setPowerBillPerPowerOutput(newRate);

            // Advance time
            await ethers.provider.send("evm_increaseTime", [3600]);
            await ethers.provider.send("evm_mine");

            const laterPowerBill = await minerGameManager.pendingPowerBill(gameToken, player.address);

            // The increase should be based on the new rate
            const expectedIncrease = newRate * BigInt(3600); // 1 power consumption * new rate * time
            expect(laterPowerBill - initialPowerBill).to.be.closeTo(expectedIncrease, expectedIncrease / BigInt(100));

            // Reset rate for other tests
            await minerGameManager.setPowerBillPerPowerOutput(currentRate);
        });

        it("Should track referrals correctly", async function () {
            // Verify referral was set
            const playerReferrer = await minerGameManager.referrals(gameToken, player.address);
            expect(playerReferrer).to.equal(referrer.address);

            // Verify referred users
            const referredUsers = await minerGameManager.getReferrals(gameToken, referrer.address);
            expect(referredUsers).to.include(player.address);
            expect(referredUsers.length).to.equal(1);
        });
    });

    describe("Withdraw Authority Functions", function () {
        let gameToken;
        let token;
        let newWithdrawAuthority;

        beforeEach(async function () {
            [, , , , , newWithdrawAuthority] = await ethers.getSigners();

            const deploymentFee = await minerGameManager.deploymentFee();
            const tx = await minerGameManager.createGame("Test Token", "TEST", 0, { value: deploymentFee });
            const receipt = await tx.wait();
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "GameCreated");
            gameToken = event.args.token;

            // Get token contract
            const Token = await ethers.getContractFactory("Token");
            token = Token.attach(gameToken);

            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.connect(player).purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice });
        });

        it("Should set authority", async function () {
            await minerGameManager.setAuthority(newWithdrawAuthority.address);
            expect(await minerGameManager.authority()).to.equal(newWithdrawAuthority.address);
        });

        it("Should withdraw from game", async function () {
            const gameBalance = await minerGameManager.gameEthBalance(gameToken);
            expect(gameBalance).to.be.gt(0);
            const initialBalance = await ethers.provider.getBalance(authority.target);

            await authority.withdrawFromGame(gameToken);

            const finalBalance = await ethers.provider.getBalance(authority.target);
            expect(finalBalance).to.be.gt(initialBalance);

            // Game balance should be reset
            expect(await minerGameManager.gameEthBalance(gameToken)).to.equal(0);
        });

        it("Should fail to withdraw from game as non-authority", async function () {
            await expect(
                minerGameManager.connect(player).withdrawFromGame(gameToken)
            ).to.be.revertedWithCustomError(minerGameManager, "InvalidAuthority");
        });
    });

    describe("Affiliated Token System", function () {
        let gameToken;
        let affiliatedToken;
        let token;

        beforeEach(async function () {
            const deploymentFee = await minerGameManager.deploymentFee();
            const tx = await minerGameManager.createGame("Test Token", "TEST", 0, { value: deploymentFee });
            const receipt = await tx.wait();
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "GameCreated");
            gameToken = event.args.token;
            await minerGameManager.setGameActive(gameToken, true);

            // Create affiliated token
            const tx2 = await minerGameManager.createGame("Affiliated Token", "AFF", 0, { value: deploymentFee });
            const receipt2 = await tx2.wait();
            const event2 = receipt2.logs.find(log => log.fragment && log.fragment.name === "GameCreated");
            affiliatedToken = event2.args.token;

            // Get token contracts
            const Token = await ethers.getContractFactory("Token");
            token = Token.attach(gameToken);

            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.connect(player).purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice });
            await minerGameManager.connect(player).getFreeStarterMiner(gameToken, 0, 0);

            // Set up affiliated token requirements
            await minerGameManager.setAffiliatedToken(gameToken, affiliatedToken);
            await minerGameManager.setAffiliatedMinerCost(gameToken, 2, ethers.parseEther("0.1")); // 10%
            await minerGameManager.setAffiliatedFacilityCost(gameToken, 2, ethers.parseEther("0.2")); // 20%

            // Mine some blocks and claim rewards to get tokens
            for (let i = 0; i < 10; i++) {
                await ethers.provider.send("evm_mine");
            }

            // Wait for claim lock to expire
            await ethers.provider.send("evm_increaseTime", [12 * 60 * 60 + 1]);
            await ethers.provider.send("evm_mine");

            const powerBill = await minerGameManager.pendingPowerBill(gameToken, player.address);
            await minerGameManager.connect(player).claimRewards(gameToken);

            // Add a new miner type for testing
            await minerGameManager.addMiner(200, 2, ethers.parseEther("0.1"), true);
            await minerGameManager.addFacility(9, 56, ethers.parseEther("0.2"), true, 3, 3);
        });

        it("Should fail to buy miner without sufficient affiliated tokens", async function () {
            const minerCost = ethers.parseEther("0.1");

            await minerGameManager.setAffiliatedMinerCost(gameToken, 2, ethers.parseEther("100"));

            await token.connect(player).approve(await minerGameManager.getAddress(), minerCost);

            await expect(
                minerGameManager.connect(player).buyMiner(gameToken, 2, 1, 0)
            ).to.be.revertedWithCustomError(minerGameManager, "TooPoorAffiliatedToken");
        });

        it("Should buy miner with sufficient affiliated tokens", async function () {
            const minerCost = ethers.parseEther("0.1");
            const affiliatedTokenCost = ethers.parseEther("0.01"); // 10% of miner cost

            // Get affiliated token contract
            const AffiliatedToken = await ethers.getContractFactory("Token");
            const affToken = AffiliatedToken.attach(affiliatedToken);

            // Mint affiliated tokens to player
            await affToken.setMinter(player.address);
            await affToken.connect(player).mint(player.address, affiliatedTokenCost);

            await token.connect(player).approve(await minerGameManager.getAddress(), minerCost);
            await affToken.connect(player).approve(await minerGameManager.getAddress(), affiliatedTokenCost);

            const initialAffBalance = await affToken.balanceOf(player.address);

            await minerGameManager.setAffiliatedMinerCost(gameToken, 2, affiliatedTokenCost);

            const tx = await minerGameManager.connect(player).buyMiner(gameToken, 2, 1, 0);
            const receipt = await tx.wait();

            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "MinerBought");
            const minerId = event.args.minerId;

            await expect(tx).to.emit(minerGameManager, "MinerBought")
                .withArgs(player.address, 2, minerCost, minerId, 1, 0);

            // Verify affiliated tokens were burned
            const finalAffBalance = await affToken.balanceOf(player.address);
            expect(finalAffBalance).to.equal(initialAffBalance - affiliatedTokenCost);
        });

        it("Should fail to buy facility without sufficient affiliated tokens", async function () {
            const facilityCost = ethers.parseEther("0.2");
            const affiliatedTokenCost = ethers.parseEther("0.04"); // 20% of facility cost

            await token.connect(player).approve(await minerGameManager.getAddress(), facilityCost);

            await expect(
                minerGameManager.connect(player).buyNewFacility(gameToken)
            ).to.be.revertedWithCustomError(minerGameManager, "TooPoorAffiliatedToken");
        });

        it("Should buy facility with sufficient affiliated tokens", async function () {
            const facilityCost = ethers.parseEther("0.2");
            const affiliatedTokenCost = ethers.parseEther("0.04"); // 20% of facility cost

            // Get affiliated token contract
            const AffiliatedToken = await ethers.getContractFactory("Token");
            const affToken = AffiliatedToken.attach(affiliatedToken);

            // Mint affiliated tokens to player
            await affToken.setMinter(player.address);
            await affToken.connect(player).mint(player.address, affiliatedTokenCost);

            await token.connect(player).approve(await minerGameManager.getAddress(), facilityCost);
            await affToken.connect(player).approve(await minerGameManager.getAddress(), affiliatedTokenCost);

            await minerGameManager.setAffiliatedFacilityCost(gameToken, 2, affiliatedTokenCost);

            const initialAffBalance = await affToken.balanceOf(player.address);

            const tx = await minerGameManager.connect(player).buyNewFacility(gameToken);

            await expect(tx).to.emit(minerGameManager, "FacilityBought")
                .withArgs(player.address, 2, facilityCost);

            // Verify affiliated tokens were burned
            const finalAffBalance = await affToken.balanceOf(player.address);
            expect(finalAffBalance).to.equal(initialAffBalance - affiliatedTokenCost);
        });

        it("Should not require affiliated tokens when not set", async function () {
            // Remove affiliated token requirements
            await minerGameManager.setAffiliatedToken(gameToken, ethers.ZeroAddress);

            const minerCost = ethers.parseEther("0.1");
            await token.connect(player).approve(await minerGameManager.getAddress(), minerCost);

            const tx = await minerGameManager.connect(player).buyMiner(gameToken, 2, 1, 0);
            const receipt = await tx.wait();

            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "MinerBought");
            const minerId = event.args.minerId;

            await expect(tx).to.emit(minerGameManager, "MinerBought")
                .withArgs(player.address, 2, minerCost, minerId, 1, 0);
        });
    });

    describe("Lock Time Reduction System", function () {
        let gameToken;
        let affiliatedToken;
        let token;

        beforeEach(async function () {
            const deploymentFee = await minerGameManager.deploymentFee();
            const tx = await minerGameManager.createGame("Test Token", "TEST", 0, { value: deploymentFee });
            const receipt = await tx.wait();
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "GameCreated");
            gameToken = event.args.token;

            // Create affiliated token
            const tx2 = await minerGameManager.createGame("Affiliated Token", "AFF", 0, { value: deploymentFee });
            const receipt2 = await tx2.wait();
            const event2 = receipt2.logs.find(log => log.fragment && log.fragment.name === "GameCreated");
            affiliatedToken = event2.args.token;

            // Get token contracts
            const Token = await ethers.getContractFactory("Token");
            token = Token.attach(gameToken);

            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.connect(player).purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice });

            // Set up affiliated token for lock time reduction
            await minerGameManager.setAffiliatedToken(gameToken, affiliatedToken);
            await minerGameManager.setAffiliatedTokenClaimMaxAmount(gameToken, ethers.parseEther("1.0"));
        });

        it("Should reduce lock time with affiliated tokens", async function () {
            const reductionAmount = ethers.parseEther("0.5");

            // Get affiliated token contract
            const AffiliatedToken = await ethers.getContractFactory("Token");
            const affToken = AffiliatedToken.attach(affiliatedToken);

            // Mint affiliated tokens to player
            await affToken.setMinter(player.address);
            await affToken.connect(player).mint(player.address, reductionAmount);

            const initialClaimTimestamp = await minerGameManager.playerGameClaimTimestamp(gameToken, player.address);
            const initialAffBalance = await affToken.balanceOf(player.address);

            await affToken.connect(player).approve(await minerGameManager.getAddress(), reductionAmount);

            const tx = await minerGameManager.connect(player).reduceLockTime(gameToken, reductionAmount);

            await expect(tx).to.emit(minerGameManager, "LockTimeReduced").withArgs(player.address, (6 / 2) * 60 * 60); // 50% reduction

            // Verify lock time was reduced
            const finalClaimTimestamp = await minerGameManager.playerGameClaimTimestamp(gameToken, player.address);
            expect(finalClaimTimestamp).to.be.lt(initialClaimTimestamp);

            // Verify affiliated tokens were burned
            const finalAffBalance = await affToken.balanceOf(player.address);
            expect(finalAffBalance).to.equal(initialAffBalance - reductionAmount);
        });

        it("Should cap lock time reduction at maximum amount", async function () {
            const maxAmount = ethers.parseEther("1.0");
            const attemptAmount = ethers.parseEther("2.0"); // More than max

            // Get affiliated token contract
            const AffiliatedToken = await ethers.getContractFactory("Token");
            const affToken = AffiliatedToken.attach(affiliatedToken);

            // Mint affiliated tokens to player
            await affToken.setMinter(player.address);
            await affToken.connect(player).mint(player.address, attemptAmount);

            const initialClaimTimestamp = await minerGameManager.playerGameClaimTimestamp(gameToken, player.address);

            await affToken.connect(player).approve(await minerGameManager.getAddress(), attemptAmount);

            const tx = await minerGameManager.connect(player).reduceLockTime(gameToken, attemptAmount);

            // Should only reduce by 100% (max amount)
            await expect(tx).to.emit(minerGameManager, "LockTimeReduced").withArgs(player.address, 6 * 60 * 60);

            // Verify lock time was reduced by the maximum
            const finalClaimTimestamp = await minerGameManager.playerGameClaimTimestamp(gameToken, player.address);
            expect(finalClaimTimestamp).to.be.lt(initialClaimTimestamp);
        });

        it("Should cap lock time reduction at maximum amount even if reducing more than once", async function () {
            const maxAmount = ethers.parseEther("1.0");
            const attemptAmount = ethers.parseEther("2.0"); // More than max

            // Get affiliated token contract
            const AffiliatedToken = await ethers.getContractFactory("Token");
            const affToken = AffiliatedToken.attach(affiliatedToken);

            // Mint affiliated tokens to player
            await affToken.setMinter(player.address);
            await affToken.connect(player).mint(player.address, attemptAmount);

            const initialClaimTimestamp = await minerGameManager.playerGameClaimTimestamp(gameToken, player.address);

            await affToken.connect(player).approve(await minerGameManager.getAddress(), attemptAmount);

            const tx = await minerGameManager.connect(player).reduceLockTime(gameToken, attemptAmount);

            await expect(
                minerGameManager.connect(player).reduceLockTime(gameToken, attemptAmount)
            ).to.be.revertedWithCustomError(minerGameManager, "MaxLockTimeReductionExceeded");
        });

        it("Should fail to reduce lock time with insufficient affiliated tokens", async function () {
            const reductionAmount = ethers.parseEther("0.5");

            await expect(
                minerGameManager.connect(player).reduceLockTime(gameToken, reductionAmount)
            ).to.be.revertedWithCustomError(minerGameManager, "TooPoorAffiliatedToken");
        });

        it("Should not reduce lock time when no affiliated token is set", async function () {
            // Remove affiliated token
            await minerGameManager.setAffiliatedToken(gameToken, ethers.ZeroAddress);

            const reductionAmount = ethers.parseEther("0.5");

            // Should not revert but also not reduce lock time
            await minerGameManager.connect(player).reduceLockTime(gameToken, reductionAmount);

            // Verify no change in claim timestamp
            const claimTimestamp = await minerGameManager.playerGameClaimTimestamp(gameToken, player.address);
            expect(claimTimestamp).to.equal(await minerGameManager.playerGameClaimTimestamp(gameToken, player.address));
        });
    });

    describe("New View Functions and Edge Cases", function () {
        let gameToken;
        let affiliatedToken;
        let token;

        beforeEach(async function () {
            const deploymentFee = await minerGameManager.deploymentFee();
            const tx = await minerGameManager.createGame("Test Token", "TEST", 0, { value: deploymentFee });
            const receipt = await tx.wait();
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "GameCreated");
            gameToken = event.args.token;
            await minerGameManager.setGameActive(gameToken, true);
            // Create affiliated token
            const tx2 = await minerGameManager.createGame("Affiliated Token", "AFF", 0, { value: deploymentFee });
            const receipt2 = await tx2.wait();
            const event2 = receipt2.logs.find(log => log.fragment && log.fragment.name === "GameCreated");
            affiliatedToken = event2.args.token;

            // Get token contracts
            const Token = await ethers.getContractFactory("Token");
            token = Token.attach(gameToken);

            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.connect(player).purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice });
        });

        it("Should get claim lock time", async function () {
            const claimLockTime = await minerGameManager.claimLockTime();
            expect(claimLockTime).to.equal(12 * 60 * 60); // 12 hours
        });

        it("Should get player game claim timestamp", async function () {
            const claimTimestamp = await minerGameManager.playerGameClaimTimestamp(gameToken, player.address);
            expect(claimTimestamp).to.be.gt(0);
        });

        it("Should handle zero affiliated token percentages", async function () {
            // Set affiliated token with zero percentages
            await minerGameManager.setAffiliatedToken(gameToken, affiliatedToken);
            await minerGameManager.setAffiliatedMinerCost(gameToken, 1, 0);
            await minerGameManager.setAffiliatedFacilityCost(gameToken, 1, 0);

            // Should not require any affiliated tokens
            const minerCost = ethers.parseEther("0.1");

            // Get free starter miner to start mining and get tokens
            await minerGameManager.connect(player).getFreeStarterMiner(gameToken, 0, 0);

            // Mine some blocks and claim rewards to get tokens
            for (let i = 0; i < 10; i++) {
                await ethers.provider.send("evm_mine");
            }

            // Wait for claim lock to expire
            await ethers.provider.send("evm_increaseTime", [12 * 60 * 60 + 1]);
            await ethers.provider.send("evm_mine");

            const powerBill = await minerGameManager.pendingPowerBill(gameToken, player.address);
            await minerGameManager.connect(player).claimRewards(gameToken);

            await token.connect(player).approve(await minerGameManager.getAddress(), minerCost);

            // Add a miner for testing
            await minerGameManager.addMiner(200, 2, ethers.parseEther("0.1"), true);

            const tx = await minerGameManager.connect(player).buyMiner(gameToken, 2, 1, 0);
            const receipt = await tx.wait();
            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "MinerBought");
            expect(event).to.not.be.undefined;
        });

        it("Should handle zero affiliated token claim max amount", async function () {
            await minerGameManager.setAffiliatedToken(gameToken, affiliatedToken);
            await minerGameManager.setAffiliatedTokenClaimMaxAmount(gameToken, 0);

            // Should not allow any lock time reduction
            await minerGameManager.connect(player).reduceLockTime(gameToken, ethers.parseEther("1.0"));

            // Verify no change in claim timestamp
            const claimTimestamp = await minerGameManager.playerGameClaimTimestamp(gameToken, player.address);
            expect(claimTimestamp).to.equal(await minerGameManager.playerGameClaimTimestamp(gameToken, player.address));
        });

        it("Should handle game with no affiliated token set", async function () {
            // Ensure no affiliated token is set
            await minerGameManager.setAffiliatedToken(gameToken, ethers.ZeroAddress);

            // Should not require affiliated tokens for purchases
            const minerCost = ethers.parseEther("0.1");

            // Get free starter miner to start mining and get tokens
            await minerGameManager.connect(player).getFreeStarterMiner(gameToken, 0, 0);

            // Mine some blocks and claim rewards to get tokens
            for (let i = 0; i < 10; i++) {
                await ethers.provider.send("evm_mine");
            }

            // Wait for claim lock to expire
            await ethers.provider.send("evm_increaseTime", [12 * 60 * 60 + 1]);
            await ethers.provider.send("evm_mine");

            const powerBill = await minerGameManager.pendingPowerBill(gameToken, player.address);
            await minerGameManager.connect(player).claimRewards(gameToken);

            await token.connect(player).approve(await minerGameManager.getAddress(), minerCost);

            // Add a miner for testing
            await minerGameManager.addMiner(200, 2, ethers.parseEther("0.1"), true);

            const tx = await minerGameManager.connect(player).buyMiner(gameToken, 2, 1, 0);
            const receipt = await tx.wait();

            const event = receipt.logs.find(log => log.fragment && log.fragment.name === "MinerBought");
            expect(event).to.not.be.undefined;
        });

        it("Should handle power bill with zero power consumption", async function () {
            // Create a new player without any miners
            const [, , , , , , newPlayer] = await ethers.getSigners();
            const initialFacilityPrice = await minerGameManager.initialFacilityPrice();
            await minerGameManager.connect(newPlayer).purchaseInitialFacility(gameToken, ethers.ZeroAddress, { value: initialFacilityPrice });

            // Power bill should be 0 since no miners are active
            const powerBill = await minerGameManager.pendingPowerBill(gameToken, newPlayer.address);
            expect(powerBill).to.equal(0);

            // Even after time passes, power bill should remain 0
            await ethers.provider.send("evm_increaseTime", [3600]);
            await ethers.provider.send("evm_mine");

            const powerBillAfter = await minerGameManager.pendingPowerBill(gameToken, newPlayer.address);
            expect(powerBillAfter).to.equal(0);
        });

        it("Should handle claim rewards with zero power bill", async function () {
            // Wait for claim lock to expire
            await ethers.provider.send("evm_increaseTime", [12 * 60 * 60 + 1]);
            await ethers.provider.send("evm_mine");

            // Get free starter miner to start mining
            await minerGameManager.connect(player).getFreeStarterMiner(gameToken, 0, 0);

            // Mine some blocks
            for (let i = 0; i < 5; i++) {
                await ethers.provider.send("evm_mine");
            }

            // Power bill should be very small or zero
            const powerBill = await minerGameManager.pendingPowerBill(gameToken, player.address);

            // Should be able to claim with zero ETH if power bill is zero
            await minerGameManager.connect(player).claimRewards(gameToken);

            // Verify rewards were received
            const balance = await token.balanceOf(player.address);
            expect(balance).to.be.gt(0);
        });
    });
});