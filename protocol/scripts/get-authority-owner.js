const { ethers } = require("hardhat");

async function main() {
  const MINER_GAME_AUTHORITY = "0xEcAa642D711799400fcabFE57c234BBdd98cAf4A";
  const Authority = await ethers.getContractFactory("Authority");
  const authority = Authority.attach(MINER_GAME_AUTHORITY);
  const owner = await authority.owner();
  console.log('owner', owner);
}
main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });