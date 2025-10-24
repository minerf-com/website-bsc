const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MinerFactory Contract", function () {
  let factory;
  let owner;
  let user1;
  let user2;
  let feeRecipient;

  beforeEach(async function () {
    [owner, user1, user2, feeRecipient] = await ethers.getSigners();

    // Deploy factory
    const MinerFactory = await ethers.getContractFactory("MinerFactory");
    factory = await MinerFactory.deploy(feeRecipient.address);
    await factory.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the correct fee recipient", async function () {
      expect(await factory.feeRecipient()).to.equal(feeRecipient.address);
    });

    it("Should set the correct initial fees", async function () {
      expect(await factory.platformFee()).to.equal(250); // 2.5%
      expect(await factory.deploymentFee()).to.equal(ethers.parseEther("0.01")); // 0.01 ETH
    });
  });

  describe("Game Deployment", function () {
    it("Should deploy a new game with token", async function () {
      const deploymentFee = await factory.deploymentFee();
      const tx = await factory.connect(user1).deployGame("Game Token", "GAME", { value: deploymentFee });
      const receipt = await tx.wait();

      // Get the GameDeployed event
      const event = receipt.logs.find(log => log.fragment?.name === 'GameDeployed');
      expect(event).to.not.be.undefined;
      expect(event.args.creator).to.equal(user1.address);
      expect(event.args.tokenName).to.equal("Game Token");
      expect(event.args.tokenSymbol).to.equal("GAME");

      // Get deployed game and token addresses
      const gameAddress = event.args.game;
      const tokenAddress = event.args.token;

      // Verify token setup
      const token = await ethers.getContractAt("Token", tokenAddress);
      expect(await token.name()).to.equal("Game Token");
      expect(await token.symbol()).to.equal("GAME");
      expect(await token.owner()).to.equal(user1.address);

      // Verify game setup
      const game = await ethers.getContractAt("Main", gameAddress);
      expect(await game.token()).to.equal(tokenAddress);
      expect(await game.owner()).to.equal(user1.address);

      // Verify token minter is set to game
      expect(await token.minter()).to.equal(gameAddress);

      // Check if game is tracked
      const games = await factory.getCreatorGames(user1.address);
      expect(games.length).to.equal(1);
      expect(await factory.getTotalGames()).to.equal(1);
      expect(await factory.getGameToken(gameAddress)).to.equal(tokenAddress);
    });

    it("Should not deploy game with insufficient fee", async function () {
      await expect(
        factory.connect(user1).deployGame("Game Token", "GAME", { value: ethers.parseEther("0.001") })
      ).to.be.revertedWith("Insufficient deployment fee");
    });

    it("Should transfer deployment fee to fee recipient", async function () {
      const deploymentFee = await factory.deploymentFee();
      const beforeBalance = await ethers.provider.getBalance(feeRecipient.address);
      
      await factory.connect(user1).deployGame("Game Token", "GAME", { value: deploymentFee });
      
      const afterBalance = await ethers.provider.getBalance(feeRecipient.address);
      expect(afterBalance - beforeBalance).to.equal(deploymentFee);
    });
  });

  describe("Admin Functions", function () {
    it("Should allow owner to update platform fee", async function () {
      await factory.setPlatformFee(300); // 3%
      expect(await factory.platformFee()).to.equal(300);
    });

    it("Should not allow non-owner to update platform fee", async function () {
      await expect(
        factory.connect(user1).setPlatformFee(300)
      ).to.be.revertedWithCustomError(factory, "OwnableUnauthorizedAccount");
    });

    it("Should not allow setting platform fee too high", async function () {
      await expect(
        factory.setPlatformFee(1001) // Max is 1000 (10%)
      ).to.be.revertedWith("Fee too high");
    });

    it("Should allow owner to update deployment fee", async function () {
      const newFee = ethers.parseEther("0.02");
      await factory.setDeploymentFee(newFee);
      expect(await factory.deploymentFee()).to.equal(newFee);
    });

    it("Should allow owner to update fee recipient", async function () {
      await factory.setFeeRecipient(user1.address);
      expect(await factory.feeRecipient()).to.equal(user1.address);
    });

    it("Should not allow setting zero address as fee recipient", async function () {
      await expect(
        factory.setFeeRecipient(ethers.ZeroAddress)
      ).to.be.revertedWith("Invalid recipient");
    });
  });

  describe("Game Tracking", function () {
    beforeEach(async function () {
      const deploymentFee = await factory.deploymentFee();
      const tx = await factory.connect(user1).deployGame("Game Token", "GAME", { value: deploymentFee });
      await tx.wait();
    });

    it("Should track games correctly", async function () {
      const games = await factory.getCreatorGames(user1.address);
      expect(games.length).to.equal(1);
      expect(await factory.getTotalGames()).to.equal(1);
    });

    it("Should track multiple games from same creator", async function () {
      const deploymentFee = await factory.deploymentFee();
      const tx = await factory.connect(user1).deployGame("Game Token 2", "GAME2", { value: deploymentFee });
      await tx.wait();
      
      const games = await factory.getCreatorGames(user1.address);
      expect(games.length).to.equal(2);
      expect(await factory.getTotalGames()).to.equal(2);
    });

    it("Should track games from different creators", async function () {
      const deploymentFee = await factory.deploymentFee();
      const tx = await factory.connect(user2).deployGame("Game Token 2", "GAME2", { value: deploymentFee });
      await tx.wait();
      
      const user1Games = await factory.getCreatorGames(user1.address);
      const user2Games = await factory.getCreatorGames(user2.address);
      expect(user1Games.length).to.equal(1);
      expect(user2Games.length).to.equal(1);
      expect(await factory.getTotalGames()).to.equal(2);
    });

    it("Should track token addresses correctly", async function () {
      const games = await factory.getCreatorGames(user1.address);
      const gameAddress = games[0];
      const tokenAddress = await factory.getGameToken(gameAddress);
      
      const token = await ethers.getContractAt("Token", tokenAddress);
      expect(await token.name()).to.equal("Game Token");
      expect(await token.symbol()).to.equal("GAME");
    });
  });
}); 