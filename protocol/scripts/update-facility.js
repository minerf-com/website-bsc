const { ethers } = require("hardhat");

async function main() {
  // Replace with your deployed contract address
  const MINER_GAME_MANAGER_ADDRESS = "0x757733833b3e5bD75Cc8D4636Ca10a5eF9ECb75c";
  
  // Replace with the new facility count threshold you want to set
  const newFacilityCount = 4; // or 500, as needed

  // Get signer (the account that will send the transaction)
  const [deployer] = await ethers.getSigners();

  // Get contract factory and attach to deployed address
  const MinerGameManager = await ethers.getContractFactory("MinerGameManager");
  const minerGameManager = MinerGameManager.attach(MINER_GAME_MANAGER_ADDRESS);

  // Call the function
  const tx = await minerGameManager.setFacilityCountToActive(newFacilityCount);
  await tx.wait();

  console.log(`Facility count to claim set to ${newFacilityCount}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });