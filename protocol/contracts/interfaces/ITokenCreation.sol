//SPDX-License-Identifier: Unlicense
pragma solidity ^0.8.19;

interface ITokenCreation {
    function createToken(string memory tokenName, string memory tokenSymbol, address creator) external returns (address);
}