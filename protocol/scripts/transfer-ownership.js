const { ethers } = require("hardhat");

async function main() {
  // Replace with your deployed contract address
  const MINER_GAME_AUTHORITY = "0xEcAa642D711799400fcabFE57c234BBdd98cAf4A";
  const newOwner = "0xc277735e8C3fe5F3e7F2646D82C2E24a27Bb367F"

  // Get contract factory and attach to deployed address
  const Authority = await ethers.getContractFactory("Authority");
  const authority = Authority.attach(MINER_GAME_AUTHORITY);

  // Call the function
  const tx = await authority.transferOwnership(newOwner);
  await tx.wait();

  console.log(`Transfered authority's ownership to ${newOwner}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });