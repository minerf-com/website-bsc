const { ethers } = require("hardhat");

async function main() {
  const MinerGameManager = await ethers.getContractFactory("MinerGameManager");
  const minerGameManager = await MinerGameManager.attach('0xC6dE0d1ef12F064b783F6Eb974D75E1672e931aF');
  const authority = await minerGameManager.authority();
  console.log('authority', authority);
}
main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });