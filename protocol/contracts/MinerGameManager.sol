// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {EnumerableSetLib} from "solady/src/utils/EnumerableSetLib.sol";
import {FixedPointMathLib} from "./libraries/FixedPointMathLib.sol";
import {IToken} from "./interfaces/IToken.sol";
import {ITokenCreation} from "./interfaces/ITokenCreation.sol";
import {Miner} from "./types/Miner.sol";
import {Facility} from "./types/Facility.sol";
import {NewFacility} from "./types/NewFacility.sol";
import {Errors} from "./libraries/Errors.sol";
import {Events} from "./libraries/Events.sol";
import { Authority } from "./Authority.sol";

/**
 * @title MinerGameManager
 * @dev Manages multiple mining games in a single contract with shared miner and facility logic
 */
contract MinerGameManager is Ownable {
    using EnumerableSetLib for EnumerableSetLib.Uint256Set;

    // Game struct to store game-specific data
    struct Game {
        address creator;
        bool isActive;
        /// @dev Mining start block.
        uint256 startBlock;
        bool miningHasStarted;
        /// @dev Tracks last time we updated rewards.
        uint256 lastRewardBlock;
        /// @dev Total network hashrate.
        uint256 totalHashrate;
        /// @dev Tracks token per single hash.
        uint256 cumulativeTokenPerHash;
        /// @dev Total facilities.
        uint256 totalFacilities;
        /// @dev Affiliated token address
        address affiliatedToken;
        /// @dev Affiliated token claim max amount
        uint256 affiliatedTokenClaimMaxAmount;
        /// @dev Game creation timestamp
        uint256 createdAt;
        /// @dev Premint amount
        uint256 premintAmount;
    }

    /// @dev Token creation contract
    address public tokenCreation;

    /// @dev Authority contract address
    address public authority;

    /// @dev Initial cooldown time is 24H.
    uint256 public cooldown = 24 hours;

    /// @dev Initial referral fee is 2.5%.
    uint256 public referralFee = 0.025e18;

    /// @dev Initial burn is 75%.
    uint256 public burnPct = 0.75e18;

    /// @dev Claim lock time is 12 hours.
    uint256 public claimLockTime = 4 hours;

    /// @dev Refund claim time is 2 days.
    uint256 public refundClaimTime = 2 days;

    // Game tracking
    mapping(address => Game) public games; // tokenAddr -> Game
    mapping(address => address[]) public creatorGames;  // tokenCreator -> tokenAddr List
    address[] public allGames; // tokenAddr List

    /// @dev every miner has an id
    uint256 universalMinerId;

    /// @dev Total unique miners.
    uint256 public uniqueMinerCount;

    /// @dev Total facilities.
    uint256 public facilityCount;

    uint256 public facilityCountToActive = 400;

    /// @dev Tracks different miners and its stats.
    mapping(uint256 => Miner) public miners;

    /// @dev Tracks different facilities and its stats.
    mapping(uint256 => NewFacility) public facilities;

    // Player data per game
    /// @dev Tracks players facility stats.
    mapping(address => mapping(address => Facility)) public ownerToFacility;

    /// @dev Tracks how many of each miner a player has. Only tracks Id.
    mapping(address => mapping(address => EnumerableSetLib.Uint256Set)) public playerMinersOwned;

    /// @dev Maps minerId to the actual miner struct
    mapping(address => mapping(uint256 => Miner)) public playerMinersId;

    /// @dev Tracks each miners coords for a player
    mapping(address => mapping(address => mapping(uint256 => mapping(uint256 => bool)))) public playerOccupiedCoords;

    /// @dev Tracks new players initializing in the game.
    mapping(address => mapping(address => bool)) public initializedStarterFacility;

    /// @dev Tracks if a player has acquired a free miner.
    mapping(address => mapping(address => bool)) public acquiredStarterMiner;

    /// @dev Players total hashrate.
    mapping(address => mapping(address => uint256)) public playerHashrate;

    /// @dev Players pending rewards.
    mapping(address => mapping(address => uint256)) public playerPendingRewards;

    /// @dev Players pending power bill.
    mapping(address => mapping(address => uint256)) public playerPendingPowerBill;

    /// @dev Players game claim timestamp.
    mapping(address => mapping(address => uint256)) public playerGameClaimTimestamp;

    /// @dev Players last power bill timestamp
    mapping(address => mapping(address => uint256)) public playerLastPowerBillTimestamp;

    /// @dev Players game eth balance
    mapping(address => mapping(address => uint256)) public playerGameEthBalance;

    /// @dev Players debt (updated after rewards are updated for a player).
    mapping(address => mapping(address => uint256)) public playerTokenDebt;

    /// @dev Tracks last time we updated rewards.
    mapping(address => mapping(address => uint256)) public lastFacilityUpgradeTimestamp;

    /// @dev Tracks referrals.
    mapping(address => mapping(address => address)) public referrals;

    /// @dev Tracks referred users.
    mapping(address => mapping(address => address[])) public referredUsers;

    /// @dev Track how much each referrer got paid.
    mapping(address => mapping(address => uint256)) public referralBonusPaid;

    /// @dev Affiliated miners cost
    mapping(address => mapping(uint256 => uint256)) public affiliatedMinerCost;

    /// @dev Affiliated facility cost
    mapping(address => mapping(uint256 => uint256)) public affiliatedFacilityCost;

    /// @dev Tracks initial facility price for each game.
    mapping(address => uint256) public initialFacilityPricePerGame;

    /// @dev Tracks claim cost per game.
    mapping(address => uint256) public claimCostPerGame;
    /// @dev Tracks game's profit.
    mapping(address => uint256) public gameEthBalance;

    /// @dev Tracks game creator profit.
    mapping(address => uint256) public gameCreatorProfit; // tokenAddr -> profit

    mapping(address => uint256) public gamePlatformProfit; // tokenAddr -> profit

    /// @dev Tracks if a there's a secondary market for a certain miner.
    mapping(uint256 => uint256) public minerSecondHandMarket;

    /// @dev Only whitelisted addresses can create games.
    // mapping(address => bool) public whitelistedCreators;

    /// @dev Is only whitelisted addresses can create games.
    // bool public isWhitelisted = true;

    // Platform fees
    uint256 public platformFee = 250; // 2.5%
    uint256 public ratePlatformAndCreator = 5000; // 50%
    address public feeRecipient;
    uint256 public deploymentFee = 0.1 ether; //0.1BNB

    /// @dev Power bill per power output.
    uint256 public powerBillPerPowerOutput = 0.00000001 ether;
    
    /// @dev Purchasing initial facility price in BERA.
    uint256 public initialFacilityPrice = 0.15 ether; // 0.15 BNB

    /// @dev start miner and facility index (these will never change since every player starts with same facility).
    uint256 public immutable STARTER_MINER_INDEX;
    uint256 public immutable STARTER_FACILITY_INDEX;

    /// @dev Halving every 4,200,000 blocks, roughly 50 days
    uint256 public constant HALVING_INTERVAL = 4_200_000;

    /// @dev Initial token per block
    uint256 public constant INITIAL_TOKEN_PER_BLOCK = 2.1e18; // 2.3 Token per block

    uint256 public constant REWARDS_PRECISION = 1e18;

    /// @dev Players total lock time reduction applied.
    mapping(address => mapping(address => uint256)) public playerLockTimeReduction;

    modifier gameExists(address token) {
        if (games[token].creator == address(0)) revert Errors.NonExistentToken();
        _;
    }

    modifier gameActive(address token) {
        if (!games[token].isActive) revert Errors.GameNotActive();
        _;
    }

    modifier onlyAuthority() {
        if (msg.sender != authority) revert Errors.InvalidAuthority();
        _;
    }

    constructor(address _feeRecipient, address _authority) Ownable(msg.sender) {
        feeRecipient = _feeRecipient;
        authority = _authority;
        // whitelistedCreators[msg.sender] = true; // Initialize whitelisted creators
        // Initialize starter facility
        STARTER_MINER_INDEX = ++uniqueMinerCount;

        // add starter free miner
        miners[STARTER_MINER_INDEX] = Miner(
            STARTER_MINER_INDEX,
            type(uint256).max,
            type(uint256).max,
            type(uint256).max,
            100,
            1,
            type(uint256).max, // this is the free starter miner, people cannot buy it
            false
        );

        // add starter facility
        facilities[++facilityCount] = NewFacility(
            4,
            28,
            type(uint256).max, // starter facility, people cannot buy it
            false,
            2,
            2
        );

        STARTER_FACILITY_INDEX = facilityCount;
    }

    /**
     * @dev Create a new game instance
     * @param tokenName Name of the token
     * @param tokenSymbol Symbol of the token
     * @param premintAmount Amount of tokens to premint
     */
    function createGame(string memory tokenName, string memory tokenSymbol, uint256 premintAmount) external payable {
        // if (isWhitelisted && !whitelistedCreators[msg.sender]) {
        //     revert Errors.NotWhitelisted();
        // }

        if (tokenCreation == address(0)) {
            revert Errors.TokenCreationNotSet();
        }

        if (msg.value < deploymentFee) {
            revert Errors.IncorrectValue();
        }

        address tokenAddress = ITokenCreation(tokenCreation).createToken(tokenName, tokenSymbol, msg.sender);     

        // Create new game
        games[tokenAddress].creator = msg.sender;
        games[tokenAddress].createdAt = block.timestamp;
        games[tokenAddress].premintAmount = premintAmount;

        // Track creator's games and mark token as game token
        creatorGames[msg.sender].push(tokenAddress);
        allGames.push(tokenAddress);
        
        // Transfer deployment fee
        if (msg.value > 0) {
            (bool success, ) = feeRecipient.call{value: msg.value}("");
            if (!success) revert Errors.WithdrawFailed();
        }
        
        emit Events.GameCreated(tokenAddress, msg.sender, tokenName, tokenSymbol);
    }

    /**
     * @dev Purchase initial facility for a game
     * @param token The game's token address
     * @param referrer The referrer address
     */
    function purchaseInitialFacility(address token, address referrer) external payable gameExists(token) {
        if (msg.value != getInitialFacilityPrice(token)) {
            revert Errors.IncorrectValue();
        }

        if (initializedStarterFacility[token][msg.sender]) {
            revert Errors.AlreadyPurchasedInitialFactory();
        }

        if (referrer == msg.sender) {
            revert Errors.InvalidReferrer();
        }

        initializedStarterFacility[token][msg.sender] = true;

        if (referrer != address(0)) {
            referrals[token][msg.sender] = referrer;
            referredUsers[token][referrer].push(msg.sender);
        }

        NewFacility memory newFacility = facilities[STARTER_FACILITY_INDEX];
        Facility storage facility = ownerToFacility[token][msg.sender];

        // initialize players starter facility
        facility.facilityIndex = STARTER_FACILITY_INDEX;
        facility.maxMiners = newFacility.maxMiners;
        facility.totalPowerOutput = newFacility.totalPowerOutput;
        facility.x = newFacility.x;
        facility.y = newFacility.y;

        // Initialize power bill timestamp
        playerLastPowerBillTimestamp[token][msg.sender] = block.timestamp;
        // Initialize game claim timestamp
        playerGameClaimTimestamp[token][msg.sender] = block.timestamp + claimLockTime;

        Game storage game = games[token];
        game.totalFacilities++;
        gameEthBalance[token] += msg.value;
        gamePlatformProfit[token] += msg.value * ratePlatformAndCreator / 10000;
        gameCreatorProfit[token] += msg.value - msg.value * ratePlatformAndCreator / 10000;

        playerGameEthBalance[token][msg.sender] += msg.value;

        if (game.totalFacilities >= facilityCountToActive && !game.isActive) {
            game.isActive = true;
            if (game.premintAmount > 0) {
                require(authority != address(0), "Authority not set");
                IToken(token).mint(authority, game.premintAmount);
                Authority(payable(authority)).addLiquidity{value: gameEthBalance[token]}(token, gameEthBalance[token]);
            }

            gameEthBalance[token] = 0;
            gamePlatformProfit[token] = 0;
            gameCreatorProfit[token] = 0;
        }

        emit Events.InitialFacilityPurchased(msg.sender);
    }

    function claimRefund(address token) external gameExists(token) {
        Game storage game = games[token];
        if (game.isActive) {
            revert Errors.GameIsActive();
        }
        if (game.createdAt + refundClaimTime > block.timestamp) {
            revert Errors.CantClaimRefundYet();
        }
        uint256 transferAmount = playerGameEthBalance[token][msg.sender];
        if (transferAmount == 0) {
            revert Errors.NoRefundToClaim();
        }
        playerGameEthBalance[token][msg.sender] = 0;
        payable(msg.sender).transfer(transferAmount);
        gameEthBalance[token] -= transferAmount;

        uint256 creatorProfitReduction = transferAmount * ratePlatformAndCreator / 10000;
        if (gameCreatorProfit[token] > creatorProfitReduction) {
            gameCreatorProfit[token] -= creatorProfitReduction;
        } else {
            gameCreatorProfit[token] = 0;
        }

        uint256 platformProfitReduction = transferAmount - creatorProfitReduction;
        if (gamePlatformProfit[token] > platformProfitReduction) {
            gamePlatformProfit[token] -= platformProfitReduction;
        } else {
            gamePlatformProfit[token] = 0;
        }

        game.totalFacilities--;
        initializedStarterFacility[token][msg.sender] = false;
        delete ownerToFacility[token][msg.sender];
        delete playerLastPowerBillTimestamp[token][msg.sender];

        emit Events.RefundClaimed(msg.sender, transferAmount);
    }

    /**
     * @dev Get free starter miner for a game
     * @param token The game's token address
     * @param x X coordinate
     * @param y Y coordinate
     */
    function getFreeStarterMiner(address token, uint256 x, uint256 y) external gameExists(token) gameActive(token) {
        if (acquiredStarterMiner[token][msg.sender]) {
            revert Errors.StarterMinerAlreadyAcquired();
        }

        acquiredStarterMiner[token][msg.sender] = true;
        
        // Update power bill before adding new miner
        _updatePowerBill(token, msg.sender);
        
        Miner memory miner = miners[STARTER_MINER_INDEX];
        Facility storage facility = ownerToFacility[token][msg.sender];

        if (_isInvalidCoordinates(token, x, y, facility.x, facility.y)) {
            revert Errors.InvalidMinerCoordinates();
        }
        
        if (facility.currPowerOutput + miner.powerConsumption > facility.totalPowerOutput) {
            revert Errors.FacilityInadequatePowerOutput();
        }
        
        _addMinerToFacility(token, msg.sender, miner, x, y, facility);
        
        emit Events.MinerBought(msg.sender, STARTER_MINER_INDEX, 0, miner.id, x, y);
        
        _increaseHashrate(token, msg.sender, miner.hashrate);
    }

    /**
     * @dev Purchase new miners using token
     * @param token The game's token address
     * @param minerIndex The miner index to purchase
     * @param x X coordinate
     * @param y Y coordinate
     */
    function buyMiner(address token, uint256 minerIndex, uint256 x, uint256 y) external gameExists(token) gameActive(token) {
        // Update power bill before adding new miner
        _updatePowerBill(token, msg.sender);
        
        // check user has enough funds for miner and facility allows it
        Miner memory miner = miners[minerIndex];
        Facility storage facility = ownerToFacility[token][msg.sender];

        if (_isInvalidCoordinates(token, x, y, facility.x, facility.y)) {
            revert Errors.InvalidMinerCoordinates();
        }

        // this case will cover if an index too large is passed in
        if (!miner.inProduction) revert Errors.MinerNotInProduction();

        if (IToken(token).balanceOf(msg.sender) < miner.cost) {
            revert Errors.TooPoor();
        }

        if (facility.currPowerOutput + miner.powerConsumption > facility.totalPowerOutput) {
            revert Errors.FacilityInadequatePowerOutput();
        }

        // transfer correct amt of token
        IToken(token).transferFrom(msg.sender, address(this), miner.cost);

        // burn
        IToken(token).burn(FixedPointMathLib.mulWad(miner.cost, burnPct));

        Game storage game = games[token];

        if (game.affiliatedToken != address(0) && affiliatedMinerCost[token][minerIndex] > 0) {
            uint256 affiliatedTokenAmount = affiliatedMinerCost[token][minerIndex];
            if (IToken(game.affiliatedToken).balanceOf(msg.sender) < affiliatedTokenAmount) {
                revert Errors.TooPoorAffiliatedToken();
            }
            IToken(game.affiliatedToken).transferFrom(msg.sender, address(this), affiliatedTokenAmount);
        }

        _addMinerToFacility(token, msg.sender, miner, x, y, facility);

        emit Events.MinerBought(msg.sender, minerIndex, miner.cost, miner.id, x, y);

        _increaseHashrate(token, msg.sender, miner.hashrate);
    }

    function _addMinerToFacility(address token, address player, Miner memory miner, uint256 x, uint256 y, Facility storage facility) internal {
        miner.x = x;
        miner.y = y;
        miner.id = ++universalMinerId;
        playerOccupiedCoords[token][player][x][y] = true;
        
        playerMinersOwned[token][player].add(miner.id);
        playerMinersId[token][miner.id] = miner;
        
        facility.currMiners++;
        facility.currPowerOutput += miner.powerConsumption;
    }

    /**
     * @dev Sell miners, if there's a secondary market, player will get token in return
     * @param token The game's token address
     * @param minerId The miner ID to sell
     */
    function sellMiner(address token, uint256 minerId) external gameExists(token) gameActive(token) payable {
        if (!playerMinersOwned[token][msg.sender].contains(minerId)) {
            revert Errors.PlayerDoesNotOwnMiner();
        }

        // Update power bill before removing miner
        _updatePowerBill(token, msg.sender);

        Miner memory miner = playerMinersId[token][minerId];

        uint256 secondHandPrice = minerSecondHandMarket[miner.minerIndex];

        // if there's not enough token in this contract to pay out, revert
        if (msg.value < secondHandPrice) {
            revert Errors.GreatDepression();
        }

        gameEthBalance[token] += msg.value;

        gameCreatorProfit[token] += msg.value * ratePlatformAndCreator / 10000;
        gamePlatformProfit[token] += msg.value - msg.value * ratePlatformAndCreator / 10000;

        Facility storage facility = ownerToFacility[token][msg.sender];

        // decrease facility miners
        facility.currMiners--;

        // decrease power consumption from factory
        facility.currPowerOutput -= miner.powerConsumption;

        playerMinersOwned[token][msg.sender].remove(minerId);
        delete playerMinersId[token][minerId];
        playerOccupiedCoords[token][msg.sender][miner.x][miner.y] = false;

        emit Events.MinerSold(msg.sender, miner.minerIndex, secondHandPrice, minerId, miner.x, miner.y);

        _decreaseHashrate(token, msg.sender, miner.hashrate);
    }

    /**
     * @dev Purchase larger or more power output facility
     * @param token The game's token address
     */
    function buyNewFacility(address token) external gameExists(token) gameActive(token) {
        // need to purchase initial facility first
        if (!initializedStarterFacility[token][msg.sender]) {
            revert Errors.NeedToInitializeFacility();
        }

        Facility storage currFacility = ownerToFacility[token][msg.sender];
        uint256 currFacilityIndex = currFacility.facilityIndex;

        if (currFacilityIndex == facilityCount) {
            revert Errors.AlreadyAtMaxFacility();
        }

        // 24H cooldown between each facility upgrade
        if (block.timestamp - lastFacilityUpgradeTimestamp[token][msg.sender] < cooldown) {
            revert Errors.CantBuyNewFacilityYet();
        }

        NewFacility memory newFacility = facilities[currFacilityIndex + 1];

        if (!newFacility.inProduction) {
            revert Errors.NewFacilityNotInProduction();
        }

        if (IToken(token).balanceOf(msg.sender) < newFacility.cost) {
            revert Errors.TooPoor();
        }

        IToken(token).transferFrom(msg.sender, address(this), newFacility.cost);

        // burn
        IToken(token).burn(FixedPointMathLib.mulWad(newFacility.cost, burnPct));

        Game storage game = games[token];

        if (game.affiliatedToken != address(0) && affiliatedFacilityCost[token][currFacilityIndex + 1] > 0) {
            uint256 affiliatedTokenAmount = affiliatedFacilityCost[token][currFacilityIndex + 1];
            if (IToken(game.affiliatedToken).balanceOf(msg.sender) < affiliatedTokenAmount) {
                revert Errors.TooPoorAffiliatedToken();
            }
            IToken(game.affiliatedToken).transferFrom(msg.sender, address(this), affiliatedTokenAmount);
        }

        currFacility.facilityIndex++;
        currFacility.maxMiners = newFacility.maxMiners;
        currFacility.totalPowerOutput = newFacility.totalPowerOutput;
        currFacility.x = newFacility.x;
        currFacility.y = newFacility.y;

        lastFacilityUpgradeTimestamp[token][msg.sender] = block.timestamp;

        emit Events.FacilityBought(msg.sender, currFacility.facilityIndex, newFacility.cost);
    }

    /**
     * @dev Claim rewards for a game
     * @param token The game's token address
     */
    function claimRewards(address token) external gameExists(token) gameActive(token) payable {
        if (block.timestamp < playerGameClaimTimestamp[token][msg.sender]) {
            revert Errors.ClaimLock();
        }

        if (msg.value < claimCostPerGame[token]) {
            revert Errors.TooPoor();
        }

        _updateRewards(token, msg.sender);
        _updatePowerBill(token, msg.sender);
        
        uint256 rewards = playerPendingRewards[token][msg.sender];
        uint256 powerBill = playerPendingPowerBill[token][msg.sender];
        
        if (rewards == 0) {
            revert Errors.NoRewardsPending();
        }
        
        // Handle referral bonus first (deduct from raw rewards)
        uint256 referralBonus = FixedPointMathLib.mulWad(rewards, referralFee);
        uint256 finalRewards = rewards - referralBonus - powerBill;
        
        playerPendingRewards[token][msg.sender] = 0;
        playerPendingPowerBill[token][msg.sender] = 0;
        gameEthBalance[token] += msg.value;
        gameCreatorProfit[token] += msg.value * ratePlatformAndCreator / 10000;
        gamePlatformProfit[token] += msg.value - msg.value * ratePlatformAndCreator / 10000;

        if (finalRewards == 0) {
            emit Events.RewardsClaimed(msg.sender, 0);
            return;
        }
        
        // Mint rewards
        IToken(token).mint(msg.sender, finalRewards);
        // Mint power bill
        IToken(token).mint(address(this), powerBill);
        
        address referrer = referrals[token][msg.sender];
        if (referrer != address(0)) {
            IToken(token).mint(referrer, referralBonus);
            referralBonusPaid[token][referrer] += referralBonus;
        } else {
            IToken(token).mint(address(this), referralBonus);
            referralBonusPaid[token][address(this)] += referralBonus;
        }
        
        emit Events.RewardsClaimed(msg.sender, rewards);
    }

    function reduceLockTime(address token, uint256 amount) public {
        Game storage game = games[token];
        if (game.affiliatedTokenClaimMaxAmount > 0 && game.affiliatedToken != address(0) && amount > 0) {
            uint256 affiliatedTokenClaimMaxAmount = game.affiliatedTokenClaimMaxAmount;
            if (amount > affiliatedTokenClaimMaxAmount) {
                amount = affiliatedTokenClaimMaxAmount;
            }

            if (IToken(game.affiliatedToken).balanceOf(msg.sender) < amount) {
                revert Errors.TooPoorAffiliatedToken();
            }

            IToken(game.affiliatedToken).transferFrom(msg.sender, address(this), amount);

            uint256 MaxLockTimeReduction = claimLockTime / 2; // 50% max reduction
            uint256 lockTimeReduction = amount * MaxLockTimeReduction / affiliatedTokenClaimMaxAmount;
            
            // Check if this reduction would exceed the 50% maximum
            if (playerLockTimeReduction[token][msg.sender] + lockTimeReduction > MaxLockTimeReduction) {
                revert Errors.MaxLockTimeReductionExceeded();
            }
            
            playerGameClaimTimestamp[token][msg.sender] -= lockTimeReduction;
            playerLockTimeReduction[token][msg.sender] += lockTimeReduction;
            emit Events.LockTimeReduced(msg.sender, lockTimeReduction);
        }
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    //       INTERNAL FUNCTIONS
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    /**
     * @dev Update cumulative rewards for a game
     * @param token The game's token address
     */
    function _updateCumulativeRewards(address token) internal {
        Game storage game = games[token];
        if (game.totalHashrate == 0) {
            game.lastRewardBlock = block.number;
            return;
        }
        
        // if we have not updated rewards and a halving occurs, we must add the different
        // token emissions per halving
        uint256 currentBlock = game.lastRewardBlock;
        uint256 lastTokenPerBlock =
            INITIAL_TOKEN_PER_BLOCK / (2 ** ((game.lastRewardBlock - game.startBlock) / HALVING_INTERVAL));
        
        while (currentBlock < block.number) {
            uint256 nextHalvingBlock =
                game.startBlock + (((currentBlock - game.startBlock) / HALVING_INTERVAL) + 1) * HALVING_INTERVAL;
            uint256 endBlock = (nextHalvingBlock < block.number) ? nextHalvingBlock : block.number;
            
            // apply correct emission rate for this segment
            game.cumulativeTokenPerHash += 
                ((lastTokenPerBlock * (endBlock - currentBlock) * REWARDS_PRECISION) / game.totalHashrate);
            
            // move to next segment
            currentBlock = endBlock;
            
            // if a halving has happened, apply the new rate
            if (currentBlock == nextHalvingBlock) {
                lastTokenPerBlock /= 2;
            }
        }
        
        game.lastRewardBlock = block.number;
    }

    /**
     * @dev Update rewards for a player in a game
     * @param token The game's token address
     * @param player The player address
     */
    function _updateRewards(address token, address player) internal {
        _updateCumulativeRewards(token);
        
        Game storage game = games[token];
        playerPendingRewards[token][player] += 
            (playerHashrate[token][player] * (game.cumulativeTokenPerHash - playerTokenDebt[token][player])) / REWARDS_PRECISION;
        
        playerTokenDebt[token][player] = game.cumulativeTokenPerHash;
    }

    /**
     * @dev Increase player hashrate in a game
     * @param token The game's token address
     * @param player The player address
     * @param hashrate The hashrate to add
     */
    function _increaseHashrate(address token, address player, uint256 hashrate) internal {
        // only start rewarding token per block when the first miner is added
        Game storage game = games[token];
        if (!game.miningHasStarted) {
            game.miningHasStarted = true;
            game.startBlock = block.number;
            game.lastRewardBlock = block.number;

            emit Events.MiningStarted(game.startBlock);
        }
        
        // update rewards and global state before modifying players state
        _updateRewards(token, player);
        
        game.totalHashrate += hashrate;
        playerHashrate[token][player] += hashrate;
        
        emit Events.PlayerHashrateIncreased(player, playerHashrate[token][player], playerPendingRewards[token][player]);
    }

    /**
     * @dev Decrease player hashrate in a game
     * @param token The game's token address
     * @param player The player address
     * @param hashrate The hashrate to remove
     */
    function _decreaseHashrate(address token, address player, uint256 hashrate) internal {
        // update rewards and global state before modifying players state
        _updateRewards(token, player);
        
        Game storage game = games[token];
        game.totalHashrate -= hashrate;
        playerHashrate[token][player] -= hashrate;
        
        emit Events.PlayerHashrateDecreased(player, playerHashrate[token][player], playerPendingRewards[token][player]);
    }

    /**
     * @dev checks the miners x,y coords are within bounds and there isn't an existent miner at that position.
     * @param token The game's token address
     * @param desiredX The desired X coordinate
     * @param desiredY The desired Y coordinate
     * @param facilityX The facility's X dimension
     * @param facilityY The facility's Y dimension
     */
    function _isInvalidCoordinates(
        address token,
        uint256 desiredX,
        uint256 desiredY,
        uint256 facilityX,
        uint256 facilityY
    ) internal view returns (bool) {
        if (desiredX >= facilityX || desiredY >= facilityY) {
            return true;
        }
        
        return playerOccupiedCoords[token][msg.sender][desiredX][desiredY];
    }

    /**
     * @dev Calculate power bill increase for a player in a game
     * @param token The game's token address
     * @param player The player address
     * @return The calculated power bill increase
     */
    function _calculatePowerBillIncrease(address token, address player) internal view returns (uint256) {
        Facility storage facility = ownerToFacility[token][player];
        
        uint256 lastTimestamp = playerLastPowerBillTimestamp[token][player];
        uint256 timeElapsed = block.timestamp - lastTimestamp;
        
        if (lastTimestamp == 0 || timeElapsed == 0) {
            return 0;
        }
        
        return facility.currPowerOutput * powerBillPerPowerOutput * timeElapsed;
    }

    /**
     * @dev Update power bill for a player in a game
     * @param token The game's token address
     * @param player The player address
     */
    function _updatePowerBill(address token, address player) internal {
        uint256 billIncrease = _calculatePowerBillIncrease(token, player);
        
        if (billIncrease > 0) {
            playerPendingPowerBill[token][player] += billIncrease;
        }
        
        // Update last power bill timestamp
        playerLastPowerBillTimestamp[token][player] = block.timestamp;
    }

    /**
     * @dev Calculate pending power bill for a player in a game
     * @param token The game's token address
     * @param player The player address
     */
    function pendingPowerBill(address token, address player) public view gameExists(token) returns (uint256) {
        uint256 billIncrease = _calculatePowerBillIncrease(token, player);
        return playerPendingPowerBill[token][player] + billIncrease;
    }

    /**
     * @dev Get initial facility price for a game
     * @param token The game's token address
     */
    function getInitialFacilityPrice(address token) public view returns (uint256) {
        return initialFacilityPricePerGame[token] > 0 ? initialFacilityPricePerGame[token] : initialFacilityPrice;
    }

    /**
     * @dev Get total power consumption of all miners owned by a player
     * @param token The game's token address
     * @param player The player address
     */
    function getPlayerPowerConsumption(address token, address player) external view gameExists(token) returns (uint256) {
        return ownerToFacility[token][player].currPowerOutput;
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    //         VIEW FUNCTIONS
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    /**
     * @dev Get current token per block for a game
     * @param token The game's token address
     */
    function getTokenPerBlock(address token) public view gameExists(token) returns (uint256) {
        if (!games[token].miningHasStarted) {
            return 0;
        }
        
        uint256 halvingsSinceStart = (block.number - games[token].startBlock) / HALVING_INTERVAL;

        return INITIAL_TOKEN_PER_BLOCK / (2 ** halvingsSinceStart);
    }

    /**
     * @dev Calculate pending rewards for a player in a game
     * @param token The game's token address
     * @param player The player address
     */
    function pendingRewards(address token, address player) public view gameExists(token) returns (uint256) {
        Game storage game = games[token];
        if (!game.miningHasStarted) {
            return 0;
        }
        
        if (game.totalHashrate == 0) {
            return FixedPointMathLib.mulWad(playerPendingRewards[token][player], 1e18 - referralFee);
        }
        
        uint256 currentBlock = game.lastRewardBlock;
        uint256 lastTokenPerBlock =
            INITIAL_TOKEN_PER_BLOCK / (2 ** ((game.lastRewardBlock - game.startBlock) / HALVING_INTERVAL));

        uint256 simulatedCumulativeTokenPerHash = game.cumulativeTokenPerHash;
        
        while (currentBlock < block.number) {
            uint256 nextHalvingBlock =
                game.startBlock + (((currentBlock - game.startBlock) / HALVING_INTERVAL) + 1) * HALVING_INTERVAL;
            uint256 endBlock = (nextHalvingBlock < block.number) ? nextHalvingBlock : block.number;
            
            // simulate rewards accumulation
            if (game.totalHashrate > 0) {
                simulatedCumulativeTokenPerHash += ((lastTokenPerBlock * (endBlock - currentBlock) * REWARDS_PRECISION) / game.totalHashrate);
            }

            // move to next segment
            currentBlock = endBlock;
            
            // if we reached a halving point, apply the new emission rate
            if (currentBlock == nextHalvingBlock) {
                lastTokenPerBlock /= 2;
            }
        }
        
        return FixedPointMathLib.mulWad(
            playerPendingRewards[token][player]
                + (
                    (playerHashrate[token][player] * (simulatedCumulativeTokenPerHash - playerTokenDebt[token][player]))
                        / REWARDS_PRECISION
                ),
            1e18 - referralFee
        );
    }

    /**
     * @dev Get current token per block for a player in a game
     * @param token The game's token address
     * @param player The player address
     */
    function playerTokenPerBlock(address token, address player) public view gameExists(token) returns (uint256) {
        if (games[token].totalHashrate == 0) {
            return 0;
        }

        uint256 currTokenPerBlock = 
            INITIAL_TOKEN_PER_BLOCK / (2 ** ((block.number - games[token].startBlock) / HALVING_INTERVAL));

        return FixedPointMathLib.mulDiv(playerHashrate[token][player], currTokenPerBlock, games[token].totalHashrate);
    }

    /**
     * @dev Get blocks until next halving for a game
     * @param token The game's token address
     */
    function blocksUntilNextHalving(address token) external view gameExists(token) returns (uint256) {
        Game storage game = games[token];
        if (game.startBlock == 0) revert Errors.MiningHasntStarted();
        
        uint256 nextHalvingBlock =
            game.startBlock + (((block.number - game.startBlock) / HALVING_INTERVAL) + 1) * HALVING_INTERVAL;
        
        return nextHalvingBlock - block.number;
    }

    /**
     * @dev Get time until next facility upgrade for a player in a game
     * @param token The game's token address
     * @param player The player address
     */
    function timeUntilNextFacilityUpgrade(address token, address player) external view gameExists(token) returns (uint256) {
        if (lastFacilityUpgradeTimestamp[token][player] + cooldown < block.timestamp) {
            return 0;
        }
        return (lastFacilityUpgradeTimestamp[token][player] + cooldown) - block.timestamp;
    }

    /**
     * @dev Get all miners for a player.
     * @param token The game's token address
     * @param player The player address
     * @param startIndex The start index
     * @param size The size
     */
    function getPlayerMinersPaginated(address token,address player, uint256 startIndex, uint256 size)
        external
        view
        returns (Miner[] memory)
    {
        EnumerableSetLib.Uint256Set storage set = playerMinersOwned[token][player];
        uint256 length = set.length();

        // Return empty array if start index is beyond array bounds
        if (startIndex >= length) {
            return new Miner[](0);
        }

        // Calculate how many items we can actually return
        uint256 remaining = length - startIndex;
        uint256 returnSize = size > remaining ? remaining : size;

        Miner[] memory playerMiners = new Miner[](returnSize);
        for (uint256 i = 0; i < returnSize; i++) {
            playerMiners[i] = playerMinersId[token][set.at(startIndex + i)];
        }

        return playerMiners;
    }

    /**
     * @dev Get all referred users for a game
     * @param token The game's token address
     * @param referrer The referrer address
     */
    function getReferrals(address token, address referrer) external view gameExists(token) returns (address[] memory) {
        return referredUsers[token][referrer];
    }

    /**
     * @dev Get all games
     * @return Array of all game token addresses
     */
    function getAllGames() external view returns (address[] memory) {
        return allGames;
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    //        OWNER FUNCTIONS
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    /**
     * @dev Add a new miner type (admin only)
     * @param hashrate The miner's hashrate
     * @param powerConsumption The miner's power consumption
     * @param cost The miner's price
     * @param inProduction Whether the miner is in production
     */
    function addMiner(uint256 hashrate, uint256 powerConsumption, uint256 cost, bool inProduction) external onlyOwner {
        // must increment first cause compiler evaluates function arg before evaluating the assignment
        ++uniqueMinerCount;
        miners[uniqueMinerCount] = Miner(uniqueMinerCount, 0, 0, 0, hashrate, powerConsumption, cost, inProduction);

        emit Events.NewMinerAdded(uniqueMinerCount, hashrate, powerConsumption, cost, inProduction);
    }

    /**
     * @dev Toggle miner production status (admin only)
     * @param minerIndex The miner index
     * @param inProduction Whether the miner should be in production
     */
    function toggleMinerProduction(uint256 minerIndex, bool inProduction) external onlyOwner {
        if (minerIndex < STARTER_MINER_INDEX || minerIndex > uniqueMinerCount) {
            revert Errors.InvalidMinerIndex();
        }
        Miner storage miner = miners[minerIndex];
        miner.inProduction = inProduction;
        
        emit Events.MinerProductionToggled(minerIndex, inProduction);
    }

    /**
     * @dev Add a new facility type (admin only)
     * @param maxMiners Maximum number of miners
     * @param totalPowerOutput Total power output
     * @param cost Facility price
     * @param inProduction Whether the facility is active
     * @param x Facility width
     * @param y Facility height
     */
    function addFacility(
        uint256 maxMiners,
        uint256 totalPowerOutput,
        uint256 cost,
        bool inProduction,
        uint256 x,
        uint256 y
    ) external onlyOwner {
        if (x * y != maxMiners) {
            revert Errors.FacilityDimensionsInvalid();
        }
        
        if (facilities[facilityCount].x > x || facilities[facilityCount].y > y) {
            revert Errors.FacilityDimensionsInvalid();
        }
        
        if (facilities[facilityCount].totalPowerOutput > totalPowerOutput) {
            revert Errors.InvalidPowerOutput();
        }
        
        facilities[++facilityCount] = NewFacility(maxMiners, totalPowerOutput, cost, inProduction, x, y);

        emit Events.NewFacilityAdded(facilityCount, totalPowerOutput, cost, inProduction, x, y);
    }

    /**
     * @dev Toggle facility production status (admin only)
     * @param facilityIndex The facility index
     * @param inProduction Whether the facility should be in production
     */
    function toggleFacilityProduction(uint256 facilityIndex, bool inProduction) external onlyOwner {
        if (facilityIndex < STARTER_FACILITY_INDEX || facilityIndex > facilityCount) {
            revert Errors.InvalidFacilityIndex();
        }
        NewFacility storage facility = facilities[facilityIndex];
        facility.inProduction = inProduction;
        
        emit Events.FacilityProductionToggled(facilityIndex, inProduction);
    }

    /**
     * @dev Add secondary market for a miner (admin only)
     * @param minerIndex The miner index
     * @param price The secondary market price
     */
    function addSecondaryMarketForMiner(uint256 minerIndex, uint256 price) external onlyOwner {
        minerSecondHandMarket[minerIndex] = price;

        emit Events.MinerSecondaryMarketAdded(minerIndex, price);
    }

    /**
     * @dev Update initial facility price (admin only)
     * @param newPrice New initial facility price
     */
    function setInitialFacilityPrice(uint256 newPrice) external onlyOwner {
        initialFacilityPrice = newPrice;
    }

    /**
     * @dev Set initial facility price for a game (admin only)
     * @param token The game's token address
     * @param newPrice New initial facility price
     */
    function setInitialFacilityPricePerGame(address token, uint256 newPrice) external onlyOwner {
        initialFacilityPricePerGame[token] = newPrice;
    }

    /**
     * @dev Update referral fee (admin only)
     * @param newFee New referral fee
     */
    function setReferralFee(uint256 newFee) external onlyOwner {
        if (newFee > 1e18) revert Errors.InvalidFee();
        referralFee = newFee;
    }

    /**
     * @dev Update burn percentage (admin only)
     * @param newBurnPct New burn percentage
     */
    function setBurnPct(uint256 newBurnPct) external onlyOwner {
        if (newBurnPct > 1e18) revert Errors.InvalidFee();
        burnPct = newBurnPct;
    }

    /**
     * @dev Update cooldown period (admin only)
     * @param newCooldown New cooldown period
     */
    function setCooldown(uint256 newCooldown) external onlyOwner {
        cooldown = newCooldown;
    }

    /**
     * @dev Set if the contract is whitelisted (admin only)
     * @param _isWhitelisted Whether the contract should be whitelisted
     */
    // function setIsWhitelisted(bool _isWhitelisted) external onlyOwner {
    //     isWhitelisted = _isWhitelisted;
    // }

    /**
     * @dev Set if an address is whitelisted (admin only)
     * @param _address The address to set
     * @param _isWhitelisted Whether the address should be whitelisted
     */
    // function setAddressIsWhitelisted(address _address, bool _isWhitelisted) external onlyOwner {
    //     whitelistedCreators[_address] = _isWhitelisted;
    // }

    /**
     * @dev Set the facility count to active(admin only)
     * @param newFacilityCount The new facility count
     */
    function setFacilityCountToActive(uint256 newFacilityCount) external onlyOwner {
        facilityCountToActive = newFacilityCount;
    }

    /**
     * @dev Withdraw ETH from contract (admin only)
     */
    function emergencyWithdraw() external onlyOwner {
        uint256 balance = address(this).balance;
        (bool success,) = payable(owner()).call{value: balance}("");
        if (!success) revert Errors.WithdrawFailed();
    }

    /**
     * @dev Withdraw ETH from a game to Authority contract by only authority
     * @param token The game's token address
     */
    function withdrawFromGame(address token) external onlyAuthority gameExists(token) gameActive(token){
        uint256 balance = gamePlatformProfit[token];
        gamePlatformProfit[token] = 0;
        if (balance > 0 ) {
            (bool success,) = payable(authority).call{value: balance}("");
            if (!success) revert Errors.WithdrawFailed();
        }
    }

    function withdrawFromGameCreator(address token) external gameExists(token) gameActive(token){
        if (games[token].creator != msg.sender) revert Errors.InvalidGameCreator();
        uint256 balance = gameCreatorProfit[token];
        gameCreatorProfit[token] = 0;
        if (balance > 0 ) {
            (bool success,) = payable(msg.sender).call{value: balance}("");
            if (!success) revert Errors.WithdrawFailed();
        }
    }

    /**
     * @dev Change miner cost (admin only)
     * @param minerIndex The miner index
     * @param newCost The new cost
     */
    function changeMinerCost(uint256 minerIndex, uint256 newCost) external onlyOwner {
        if (minerIndex > uniqueMinerCount) {
            revert Errors.NonExistentMiner();
        }
        if (minerIndex == STARTER_MINER_INDEX) {
            revert Errors.CantModifyStarterMiner();
        }
        
        Miner storage miner = miners[minerIndex];
        miner.cost = newCost;
        
        emit Events.MinerCostChanged(minerIndex, newCost);
    }

    /**
     * @dev Change facility cost (admin only)
     * @param facilityIndex The facility index
     * @param newCost The new cost
     */
    function changeFacilityCost(uint256 facilityIndex, uint256 newCost) external onlyOwner {
        if (facilityIndex > facilityCount) {
            revert Errors.NonExistentFacility();
        }
        if (facilityIndex == STARTER_FACILITY_INDEX) {
            revert Errors.CantModifyStarterFacility();
        }
        
        NewFacility storage facility = facilities[facilityIndex];
        facility.cost = newCost;
        
        emit Events.FacilityCostChanged(facilityIndex, newCost);
    }

    /**
     * @dev Get all games created by an address
     * @param creator The creator address
     */
    function getCreatorGames(address creator) external view returns (address[] memory) {
        return creatorGames[creator];
    }

    /**
     * @dev Update platform fee (admin only)
     * @param newFee New fee in basis points
     */
    function setPlatformFee(uint256 newFee) external onlyOwner {
        if (newFee > 50000) revert Errors.InvalidFee(); // Max 50%
        platformFee = newFee;
    }

    function setRatePlatformAndCreator(uint256 newRate) external onlyOwner {
        if (newRate > 10000) revert Errors.InvalidFee(); // Max 100%
        ratePlatformAndCreator = newRate;
    }

    /**
     * @dev Update deployment fee (admin only)
     * @param newFee New deployment fee in wei
     */
    function setDeploymentFee(uint256 newFee) external onlyOwner {
        deploymentFee = newFee;
    }

    /**
     * @dev Update fee recipient (admin only)
     * @param newRecipient New fee recipient address
     */
    function setFeeRecipient(address newRecipient) external onlyOwner {
        if (newRecipient == address(0)) revert Errors.InvalidFee();
        feeRecipient = newRecipient;
    }

    function setAuthority(address newAuthority) external onlyOwner {
        if (newAuthority == address(0)) revert Errors.InvalidAuthority();
        authority = newAuthority;
    }

    /**
     * @dev Set claim cost per game (admin only)
     * @param token The game's token address
     * @param newClaimCost The new claim cost
     */
    function setClaimCostPerGame(address token, uint256 newClaimCost) external onlyOwner {
        claimCostPerGame[token] = newClaimCost;
    }

    /**
     * @dev Set game active status (admin only)
     * @param token The game's token address
     * @param active Whether the game should be active
     */
    function setGameActive(address token, bool active) external onlyOwner gameExists(token) {
        games[token].isActive = active;
    }

    /**
     * @dev Set affiliated token (admin only)
     * @param token The game's token address
     * @param _affiliatedToken The affiliated token address
     */
    function setAffiliatedToken(address token, address _affiliatedToken) external onlyOwner {
        games[token].affiliatedToken = _affiliatedToken;
    }

    /**
     * @dev Set affiliated miner cost (admin only)
     * @param token The game's token address
     * @param minerIndex The miner index
     * @param _affiliatedMinerCost The affiliated miner cost
     */
    function setAffiliatedMinerCost(address token, uint256 minerIndex, uint256 _affiliatedMinerCost) external onlyOwner {
        affiliatedMinerCost[token][minerIndex] = _affiliatedMinerCost;
    }

    /**
     * @dev Set affiliated facility cost (admin only)
     * @param token The game's token address
     * @param facilityIndex The facility index
     * @param _affiliatedFacilityCost The affiliated facility cost
     */
    function setAffiliatedFacilityCost(address token, uint256 facilityIndex, uint256 _affiliatedFacilityCost) external onlyOwner {
        affiliatedFacilityCost[token][facilityIndex] = _affiliatedFacilityCost;
    }

    /**
     * @dev Set affiliated token claim max amount (admin only)
     * @param token The game's token address
     * @param _affiliatedTokenClaimMaxAmount The affiliated token claim max amount
     */
    function setAffiliatedTokenClaimMaxAmount(address token, uint256 _affiliatedTokenClaimMaxAmount) external onlyOwner {
        games[token].affiliatedTokenClaimMaxAmount = _affiliatedTokenClaimMaxAmount;
    }

    /**
     * @dev Update power bill per power output rate (admin only)
     * @param newRate New power bill rate per power output per second
     */
    function setPowerBillPerPowerOutput(uint256 newRate) external onlyOwner {
        powerBillPerPowerOutput = newRate;
    }

    /**
     * @dev Set claim lock time (admin only)
     * @param newClaimLockTime New claim lock time
     */
    function setClaimLockTime(uint256 newClaimLockTime) external onlyOwner {
        claimLockTime = newClaimLockTime;
    }

    /**
     * @dev Set token creation contract (admin only)
     * @param newTokenCreation New token creation contract address
     */
    function setTokenCreation(address newTokenCreation) external onlyOwner {
        tokenCreation = newTokenCreation;
    }

    function setRefundClaimTime(uint256 newRefundClaimTime) external onlyOwner {
        refundClaimTime = newRefundClaimTime;
    }
}