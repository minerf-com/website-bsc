// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Main} from "./Main.sol";
import {Token} from "./Token.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MinerFactory
 * @dev Factory contract for deploying new mining game instances
 */
contract MinerFactory is Ownable {
    // Array to track all deployed mining games
    address[] public deployedGames;
    
    // Mapping to track game creators
    mapping(address => address[]) public creatorGames;
    
    // Mapping to track game tokens
    mapping(address => address) public gameTokens;
    
    // Platform fee percentage (in basis points, e.g., 250 = 2.5%)
    uint256 public platformFee = 250;
    
    // Platform fee recipient
    address public feeRecipient;
    
    // Deployment fee in ETH
    uint256 public deploymentFee = 0.01 ether;
    
    // Events
    event GameDeployed(
        address indexed creator, 
        address indexed game, 
        address indexed token,
        string tokenName,
        string tokenSymbol
    );
    event PlatformFeeUpdated(uint256 newFee);
    event DeploymentFeeUpdated(uint256 newFee);
    event FeeRecipientUpdated(address newRecipient);
    
    constructor(address _feeRecipient) Ownable(msg.sender) {
        feeRecipient = _feeRecipient;
    }
    
    /**
     * @dev Deploy a new mining game instance with its token
     * @param tokenName Name of the token
     * @param tokenSymbol Symbol of the token
     */
    function deployGame(string memory tokenName, string memory tokenSymbol) external payable {
        require(msg.value >= deploymentFee, "Insufficient deployment fee");
        
        // Deploy token
        Token newToken = new Token(tokenName, tokenSymbol);
        
        // Deploy new Main contract
        Main newGame = new Main();
        
        // Initialize the game
        newGame.setToken(address(newToken));
        
        // Set minter in token
        newToken.setMinter(address(newGame));
        
        // Transfer token ownership to the creator
        newToken.transferOwnership(msg.sender);
        
        // Transfer game ownership to the creator
        newGame.transferOwnership(msg.sender);
        
        // Track the deployed game and token
        deployedGames.push(address(newGame));
        creatorGames[msg.sender].push(address(newGame));
        gameTokens[address(newGame)] = address(newToken);
        
        // Transfer deployment fee to fee recipient
        if (msg.value > 0) {
            (bool success, ) = feeRecipient.call{value: msg.value}("");
            require(success, "Fee transfer failed");
        }
        
        emit GameDeployed(msg.sender, address(newGame), address(newToken), tokenName, tokenSymbol);
    }
    
    /**
     * @dev Get all games deployed by a creator
     * @param creator The address of the game creator
     */
    function getCreatorGames(address creator) external view returns (address[] memory) {
        return creatorGames[creator];
    }
    
    /**
     * @dev Get total number of deployed games
     */
    function getTotalGames() external view returns (uint256) {
        return deployedGames.length;
    }
    
    /**
     * @dev Get token address for a game
     * @param game The address of the game
     */
    function getGameToken(address game) external view returns (address) {
        return gameTokens[game];
    }
    
    /**
     * @dev Update platform fee (only owner)
     * @param newFee New fee in basis points
     */
    function setPlatformFee(uint256 newFee) external onlyOwner {
        require(newFee <= 1000, "Fee too high"); // Max 10%
        platformFee = newFee;
        emit PlatformFeeUpdated(newFee);
    }
    
    /**
     * @dev Update deployment fee (only owner)
     * @param newFee New deployment fee in wei
     */
    function setDeploymentFee(uint256 newFee) external onlyOwner {
        deploymentFee = newFee;
        emit DeploymentFeeUpdated(newFee);
    }
    
    /**
     * @dev Update fee recipient (only owner)
     * @param newRecipient New fee recipient address
     */
    function setFeeRecipient(address newRecipient) external onlyOwner {
        require(newRecipient != address(0), "Invalid recipient");
        feeRecipient = newRecipient;
        emit FeeRecipientUpdated(newRecipient);
    }
} 