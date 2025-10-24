// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ITokenCreation} from "./interfaces/ITokenCreation.sol";
import {Token} from "./Token.sol";

/**
 * @title MinerGameManager
 * @dev Manages multiple mining games in a single contract with shared miner and facility logic
 */
contract TokenCreation is ITokenCreation, Ownable {

    address public minerGameManager;

    modifier onlyMinerGameManager() {
        require(msg.sender == minerGameManager, "TokenCreation: Only MinerGameManager can call this function");
        _;
    }

    constructor(address _minerGameManager) Ownable(msg.sender) {
        minerGameManager = _minerGameManager;
    }

    function createToken(string memory tokenName, string memory tokenSymbol, address creator) external onlyMinerGameManager returns (address) {
        Token newToken = new Token(tokenName, tokenSymbol);

        newToken.setMinter(minerGameManager);

        newToken.transferOwnership(creator);

        return address(newToken);
    }

    function setMinerGameManager(address _minerGameManager) external onlyOwner {
        minerGameManager = _minerGameManager;
    }
} 