# MinerGameManager.sol - Changelog

## Version 2.0.0 - Major Update

### 🆕 New Features

#### **Affiliated Token System**
- Added support for affiliated tokens in the Game struct:
  - `affiliatedToken`: Address of the affiliated token
  - `affiliatedFacilityPercentage`: Percentage of affiliated token required for facility purchases
  - `affiliatedMinerPercentage`: Percentage of affiliated token required for miner purchases
  - `affiliatedTokenClaimMaxAmount`: Maximum amount of affiliated tokens that can be used to reduce claim lock time
- Players now need to hold and burn affiliated tokens when purchasing miners or facilities
- Added `TooPoorAffiliatedToken()` error for insufficient affiliated token balance
- **Simple explanation**: Players must now burn tokens from other games to buy items in this game, creating connections between different games.

#### **Claim Lock System**
- Added `claimLockTime` variable (default: 12 hours)
- Players must wait 12 hours after starting a game before they can claim rewards
- Added `playerGameClaimTimestamp` mapping to track when each player can claim
- Added `ClaimLock()` error for premature reward claims
- Added `setClaimLockTime()` admin function to configure the lock period
- **Simple explanation**: Players can't claim rewards immediately - they must wait 12 hours after starting, preventing instant reward farming.

#### **Lock Time Reduction System**
- Added `reduceLockTime()` function allowing players to burn affiliated tokens to reduce claim lock time
- Players can burn up to `affiliatedTokenClaimMaxAmount` to reduce lock time
- Lock time reduction is calculated as: `(amount * 100) / affiliatedTokenClaimMaxAmount`
- Added `LockTimeReduced` event to track reductions
- **Simple explanation**: Players can burn tokens from other games to claim rewards earlier, giving those tokens extra utility.

#### **Power Bill Payment System**
- Modified `claimRewards()` to be `payable` and require ETH payment for power bills
- Players must send the exact power bill amount in ETH when claiming rewards
- Power bill payments are added to `gameEthBalance[token]`
- Removed automatic deduction of power bills from token rewards
- **Simple explanation**: Players now pay power bills in real ETH instead of having them deducted from their game rewards, making the game more realistic.

### 🔧 Configuration Changes

#### **Economic Adjustments**
- **Initial Facility Price**: Increased from 0.005 ETH to 0.01 ETH
- **Token Emission Rate**: Reduced from 2.5 tokens per block to 2.3 tokens per block
- **Simple explanation**: Game entry cost doubled and rewards slightly reduced to make the game more challenging and sustainable.

### 🗑️ Removed Features

#### **Net Rewards Function**
- Removed `netPendingRewards()` function that calculated rewards minus power bills
- This calculation is now handled differently with the new power bill payment system
- **Simple explanation**: Removed the old way of calculating rewards since power bills are now paid separately in ETH.

### 🔄 Modified Functions

#### **claimRewards()**
- Now requires ETH payment for power bills
- Added claim lock time validation
- Power bills are paid in ETH instead of deducted from token rewards
- Added validation for correct ETH payment amount
- Power bill payments are now added to `gameEthBalance[token]`
- **Simple explanation**: Claiming rewards now requires paying ETH for power bills and respecting the 12-hour waiting period.

#### **buyMiner()**
- Added affiliated token requirement and burning logic
- Players must hold and burn affiliated tokens based on `affiliatedMinerPercentage`
- Added validation for affiliated token balance before purchase
- **Simple explanation**: Buying miners now requires burning tokens from other games, creating economic connections between games.

#### **buyNewFacility()**
- Added affiliated token requirement and burning logic
- Players must hold and burn affiliated tokens based on `affiliatedFacilityPercentage`
- Added validation for affiliated token balance before purchase
- **Simple explanation**: Upgrading facilities now requires burning tokens from other games, just like buying miners.

#### **purchaseInitialFacility()**
- Added initialization of `playerGameClaimTimestamp` with claim lock time
- **Simple explanation**: When players start a game, their claim timer begins counting down from 12 hours.

### 🆕 New Functions

#### **reduceLockTime()**
- Allows players to burn affiliated tokens to reduce claim lock time
- Validates player has sufficient affiliated token balance
- Caps reduction amount at `affiliatedTokenClaimMaxAmount`
- Calculates lock time reduction proportionally
- Emits `LockTimeReduced` event
- **Simple explanation**: Players can burn tokens from other games to claim rewards sooner, making those tokens more valuable.

#### **Admin Functions for Affiliated Token System**
- `setAffiliatedToken()`: Set the affiliated token address for a game
- `setAffiliatedMinerPercentage()`: Set the percentage of affiliated tokens required for miner purchases
- `setAffiliatedFacilityPercentage()`: Set the percentage of affiliated tokens required for facility purchases
- `setAffiliatedTokenClaimMaxAmount()`: Set the maximum amount of affiliated tokens for lock time reduction
- **Simple explanation**: Admins can now configure which other game's tokens are required and how much is needed for various actions.

### 🏗️ Structural Changes

#### **Game Struct Enhancement**
- Added four new fields for affiliated token functionality:
  - `affiliatedToken`
  - `affiliatedFacilityPercentage`
  - `affiliatedMinerPercentage`
  - `affiliatedTokenClaimMaxAmount`
- Maintains backward compatibility with existing game data
- **Simple explanation**: The game data structure now stores information about connected games and their token requirements.

#### **State Variable Additions**
- Added `claimLockTime` public variable (12 hours default)
- Added `playerGameClaimTimestamp` mapping for tracking claim eligibility
- **Simple explanation**: Added new variables to track when players can claim rewards and how long they must wait.

### 🔒 Security & Validation

#### **Enhanced Input Validation**
- Added validation for affiliated token balances
- Added claim lock time enforcement
- Added ETH payment validation for power bills
- Added validation for lock time reduction amounts
- **Simple explanation**: Added more checks to prevent cheating and ensure players have the required tokens and ETH.

### 📊 Impact Analysis

#### **Player Experience**
- **Positive**: More realistic power bill system with ETH payments
- **Positive**: Affiliated token system enables cross-game economies
- **Positive**: Lock time reduction provides flexibility for active players
- **Neutral**: Claim lock prevents immediate reward farming
- **Negative**: Higher initial facility cost (0.005 → 0.01 ETH)
- **Negative**: Lower token emission rate (2.5 → 2.3 tokens/block)
- **Simple explanation**: The game is now more complex but more realistic, with connections to other games and better economic balance.

#### **Economic Model**
- Power bills now generate ETH revenue for game creators
- Affiliated token burning creates deflationary pressure
- Lock time reduction creates additional affiliated token utility
- Reduced token emission extends game longevity
- Higher facility costs create stronger economic barriers
- **Simple explanation**: Game creators now earn real ETH, and the game economy is more sustainable with connections to other games.

#### **Technical Architecture**
- More complex reward calculation system
- Enhanced game state tracking
- Improved admin controls for economic parameters
- Flexible affiliated token integration system
- **Simple explanation**: The code is more sophisticated to handle the new features and cross-game connections.

### 🎯 Game Mechanics

#### **Affiliated Token Integration**
- Creates inter-game economic dependencies
- Provides utility for affiliated tokens beyond their native games
- Enables cross-game player engagement
- Creates deflationary pressure on affiliated tokens
- **Simple explanation**: Different games are now connected economically - tokens from one game are useful in others.

#### **Claim Lock Mechanics**
- Prevents immediate reward farming
- Creates strategic timing for reward claims
- Provides affiliated token utility through lock time reduction
- Balances early game progression with economic sustainability
- **Simple explanation**: Players can't exploit the game immediately and must think strategically about when to claim rewards. 