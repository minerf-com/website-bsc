const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Main Contract", function () {
  let main;
  let token;
  let owner;
  let user1;
  let user2;
  let user3;

  beforeEach(async function () {
    [owner, user1, user2, user3] = await ethers.getSigners();

    // Deploy mock token
    const MockToken = await ethers.getContractFactory("MockToken");
    token = await MockToken.deploy();
    await token.waitForDeployment();

    // Deploy Main contract
    const Main = await ethers.getContractFactory("Main");
    main = await Main.deploy();
    await main.waitForDeployment();

    // Set token in Main contract
    await main.setToken(await token.getAddress());
  });

  describe("Initial Setup", function () {
    it("Should set the correct token address", async function () {
      expect(await main.token()).to.equal(await token.getAddress());
    });

    it("Should have correct initial values", async function () {
      expect(await main.cooldown()).to.equal(24 * 60 * 60); // 24 hours
      expect(await main.referralFee()).to.equal(ethers.parseEther("0.025")); // 2.5%
      expect(await main.burnPct()).to.equal(ethers.parseEther("0.75")); // 75%
      expect(await main.initialFacilityPrice()).to.equal(ethers.parseEther("0.005")); // 0.005 ETH
    });
  });

  describe("Facility Management", function () {
    it("Should allow purchasing initial facility", async function () {
      const initialPrice = await main.initialFacilityPrice();
      await main.connect(user1).purchaseInitialFacility(ethers.ZeroAddress, { value: initialPrice });
      
      const facility = await main.ownerToFacility(user1.address);
      expect(facility.facilityIndex).to.equal(await main.STARTER_FACILITY_INDEX());
    });

    it("Should not allow purchasing initial facility twice", async function () {
      const initialPrice = await main.initialFacilityPrice();
      await main.connect(user1).purchaseInitialFacility(ethers.ZeroAddress, { value: initialPrice });
      
      await expect(
        main.connect(user1).purchaseInitialFacility(ethers.ZeroAddress, { value: initialPrice })
      ).to.be.revertedWithCustomError(main, "AlreadyPurchasedInitialFactory");
    });

    it("Should not allow purchasing initial facility with wrong price", async function () {
      await expect(
        main.connect(user1).purchaseInitialFacility(ethers.ZeroAddress, { value: ethers.parseEther("0.001") })
      ).to.be.revertedWithCustomError(main, "IncorrectValue");
    });
  });

  describe("Miner Management", function () {
    beforeEach(async function () {
      // Purchase initial facility first
      const initialPrice = await main.initialFacilityPrice();
      await main.connect(user1).purchaseInitialFacility(ethers.ZeroAddress, { value: initialPrice });
    });

    it("Should allow getting free starter miner", async function () {
      await main.connect(user1).getFreeStarterMiner(0, 0);
      
      const miners = await main.getPlayerMinersPaginated(user1.address, 0, 1);
      expect(miners[0].minerIndex).to.equal(await main.STARTER_MINER_INDEX());
    });

    it("Should not allow getting free starter miner twice", async function () {
      await main.connect(user1).getFreeStarterMiner(0, 0);
      
      await expect(
        main.connect(user1).getFreeStarterMiner(0, 0)
      ).to.be.revertedWithCustomError(main, "StarterMinerAlreadyAcquired");
    });

    it("Should not allow getting free starter miner without facility", async function () {
      await expect(
        main.connect(user2).getFreeStarterMiner(0, 0)
      ).to.be.revertedWithCustomError(main, "InvalidMinerCoordinates");
    });
  });

  describe("Rewards System", function () {
    beforeEach(async function () {
      // Setup: User1 has facility and miner
      const initialPrice = await main.initialFacilityPrice();
      await main.connect(user1).purchaseInitialFacility(ethers.ZeroAddress, { value: initialPrice });
      await main.connect(user1).getFreeStarterMiner(0, 0);
    });

    it("Should calculate correct pending rewards", async function () {
      // Mine for some blocks
      await ethers.provider.send("evm_mine");
      await ethers.provider.send("evm_mine");
      
      const rewards = await main.pendingRewards(user1.address);
      expect(rewards).to.be.gt(0);
    });

    it("Should allow claiming rewards", async function () {
      // Mine for some blocks
      await ethers.provider.send("evm_mine");
      await ethers.provider.send("evm_mine");
      
      const beforeBalance = await token.balanceOf(user1.address);
      await main.connect(user1).claimRewards();
      const afterBalance = await token.balanceOf(user1.address);
      
      expect(afterBalance).to.be.gt(beforeBalance);
    });
  });

  describe("Admin Functions", function () {
    it("Should allow owner to add new miners", async function () {
      await main.addMiner(1000, 10, ethers.parseEther("1"), true);
      const miner = await main.miners(2); // Index 2 because 1 is starter miner
      expect(miner.hashrate).to.equal(1000);
    });

    it("Should allow owner to add new facilities", async function () {
      await main.addFacility(9, 50, ethers.parseEther("2"), true, 3, 3);
      const facility = await main.facilities(2); // Index 2 because 1 is starter facility
      expect(facility.maxMiners).to.equal(9);
    });

    it("Should not allow non-owner to call admin functions", async function () {
      await expect(
        main.connect(user1).addMiner(1000, 10, ethers.parseEther("1"), true)
      ).to.be.revertedWithCustomError(main, "OwnableUnauthorizedAccount");
    });
  });
}); 