// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IUniswapV2Router02} from "./interfaces/IUniswapV2Router.sol";
import { IToken } from "./interfaces/IToken.sol";
import { MinerGameManager } from "./MinerGameManager.sol";

contract Authority is Ownable {
    // MinerGameManager's address
    address public gameManager;
    // UniswapV2Router's address
    address public uniswapV2Router;

    constructor(address _gameManager, address _router) Ownable(msg.sender) {
      // Set the game manager and uniswapV2Router addresses
      uniswapV2Router = _router;
      gameManager = _gameManager;
    }
    // update MinerGameManager's address by owner
    function setGameManager(address _gameManager) external onlyOwner {
      gameManager = _gameManager;
    }

    modifier onlyGameManager() {
        require(msg.sender == gameManager, "Only game manager can call");
        _;
    }

    // withdraw ETH from Authority contract to owner
    function withdrawETH() public onlyOwner {
      uint256 balance = address(this).balance;
      require(balance > 0, "No ETH to withdraw");
      (bool success, ) = payable(msg.sender).call{value: balance}("");
      require(success, "ETH withdraw failed");
    }

    // withdraw ETH for token from MinerGameManager contract to Authority contract
    function withdrawFromGame(address token) external onlyOwner {
      MinerGameManager(gameManager).withdrawFromGame(token);
      withdrawETH();
    }


    // withdraw token from Authority to owner
    function withdrawToken(address token, uint256 amount) external onlyOwner {
      require(IToken(token).balanceOf(address(this)) >= amount, "Insufficient token balance");
      IToken(token).transfer(msg.sender, amount);
    }
    // add liquidity with all tokens and all ETH of Authority contract to create Uniswap V2 pool
    function addLiquidity(address token, uint256 _ethBalance) external onlyGameManager payable {
        uint256 tokenBalance = IToken(token).balanceOf(address(this));
        uint256 ethBalance = address(this).balance;
        require(tokenBalance > 0, "No token balance");
        require(ethBalance > 0, "No ETH balance");
        require(ethBalance >= _ethBalance, "Insufficient ETH balance");
        // Approve router for all tokens
        IToken(token).approve(uniswapV2Router, tokenBalance);
        // Add liquidity with all tokens and all ETH
        IUniswapV2Router02(uniswapV2Router).addLiquidityETH{value: _ethBalance}(
            token,
            tokenBalance,
            0, // min token
            0, // min ETH
            address(this),
            block.timestamp + 1200
        );
    }

    // receive ETH from MinerGameManager contract
    receive() external payable {}
}