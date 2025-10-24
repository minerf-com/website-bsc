const { expect } = require("chai");
const { ethers } = require("hardhat");

const factoryArtifact = require("@uniswap/v2-core/build/UniswapV2Factory.json");
const routerArtifact = require("@uniswap/v2-periphery/build/UniswapV2Router02.json");
const wethArtifact = require("@uniswap/v2-periphery/build/WETH9.json");

describe("Debug", function () {
    let minerGameManager;
    let owner;

    beforeEach(async function () {
        [owner] = await ethers.getSigners();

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
        minerGameManager = await MinerGameManager.deploy(owner.address, ethers.ZeroAddress);
        await minerGameManager.waitForDeployment();

        const Authority = await ethers.getContractFactory("Authority");
        authority = await Authority.deploy(minerGameManager.target, router.target);
        await authority.waitForDeployment();
        await minerGameManager.setAuthority(authority.target);
    });

    it("Should check deployment fee", async function () {
        const deploymentFee = await minerGameManager.deploymentFee();
        console.log("Deployment fee:", ethers.formatEther(deploymentFee), "ETH");
        console.log("Deployment fee (wei):", deploymentFee.toString());
        
        const testValue = ethers.parseEther("0.001");
        console.log("Test value:", ethers.formatEther(testValue), "ETH");
        console.log("Test value (wei):", testValue.toString());

        console.log("Is test value less than deployment fee?", testValue < deploymentFee);

        // Try the exact same syntax as the failing test
        try {
            await expect(
                minerGameManager.createGame("Test Token", "TEST", { value: testValue })
            ).to.be.revertedWithCustomError(minerGameManager, "IncorrectValue");
            console.log("Test passed - transaction reverted as expected");
        } catch (error) {
            console.log("Test failed:", error.message);

            // Try the transaction directly to see what happens
            try {
                const tx = await minerGameManager.createGame("Test Token", "TEST", { value: testValue });
                console.log("Transaction succeeded when it should have failed!");
                console.log("Transaction hash:", tx.hash);

                // Wait for the transaction to be mined
                const receipt = await tx.wait();
                console.log("Transaction receipt:", receipt);

                // Check if a game was actually created
                const games = await minerGameManager.allGames();
                console.log("Total games created:", games.length);

            } catch (txError) {
                console.log("Transaction failed as expected:", txError.message);
            }
        }
    });
});