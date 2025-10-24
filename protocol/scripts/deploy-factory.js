const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);

  // Deploy MinerFactory
  const MinerFactory = await hre.ethers.getContractFactory("MinerFactory");
  const feeRecipient = deployer.address; // Set initial fee recipient to deployer
  const factory = await MinerFactory.deploy(feeRecipient);
  await factory.waitForDeployment();

  console.log("MinerFactory deployed to:", await factory.getAddress());
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  }); 