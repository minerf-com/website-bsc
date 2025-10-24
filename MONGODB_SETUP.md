# MongoDB Setup for MinerF

This guide explains how to set up MongoDB for the MinerF application to store user authentication data, game information, and statistics.

## 🚀 Quick Start

### Option 1: Local MongoDB (Development)

1. **Install MongoDB locally:**
   ```bash
   # macOS (using Homebrew)
   brew tap mongodb/brew
   brew install mongodb-community
   
   # Ubuntu/Debian
   sudo apt-get install mongodb
   
   # Windows
   # Download from https://www.mongodb.com/try/download/community
   ```

2. **Start MongoDB service:**
   ```bash
   # macOS
   brew services start mongodb/brew/mongodb-community
   
   # Ubuntu/Debian
   sudo systemctl start mongod
   
   # Windows
   # MongoDB should start automatically after installation
   ```

3. **Set environment variable:**
   ```bash
   # In your .env.local file
   MONGODB_URI=mongodb://localhost:27017/minerf
   ```

### Option 2: MongoDB Atlas (Production/Cloud)

1. **Create a MongoDB Atlas account:**
   - Go to [MongoDB Atlas](https://www.mongodb.com/atlas)
   - Sign up for a free account

2. **Create a new cluster:**
   - Choose the free tier (M0)
   - Select your preferred region
   - Create the cluster

3. **Set up database access:**
   - Go to "Database Access" in the left sidebar
   - Add a new database user with read/write permissions
   - Remember the username and password

4. **Set up network access:**
   - Go to "Network Access" in the left sidebar
   - Add your IP address (or 0.0.0.0/0 for development)

5. **Get connection string:**
   - Go to "Clusters" and click "Connect"
   - Choose "Connect your application"
   - Copy the connection string
   - Replace `<password>` with your database user password

6. **Set environment variable:**
   ```bash
   # In your .env.local file
   MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/minerf?retryWrites=true&w=majority
   ```

## 📊 Database Schema

### Users Collection
```javascript
{
  _id: ObjectId,
  address: String,           // Wallet address (unique)
  chainId: Number,          // Blockchain chain ID
  domain: String,           // Domain from SIWE message
  lastLogin: Date,          // Last authentication time
  level: Number,            // User level (starts at 1)
  experience: Number,       // Experience points
  totalGames: Number,       // Number of games created
  totalEarnings: Number,    // Total earnings across all games
  username: String,         // Optional display name
  email: String,           // Optional email
  avatar: String,          // Optional avatar URL
  twitter: String,         // Optional Twitter handle
  discord: String,         // Optional Discord username
  website: String,         // Optional website URL
  notifications: {
    email: Boolean,
    browser: Boolean,
    gameUpdates: Boolean,
    earnings: Boolean
  },
  stats: {
    gamesCreated: Number,
    gamesPlayed: Number,
    totalMined: Number,
    totalStaked: Number,
    referrals: Number
  },
  createdAt: Date,
  updatedAt: Date
}
```

### Games Collection
```javascript
{
  _id: ObjectId,
  name: String,             // Game name
  description: String,      // Game description
  tokenSymbol: String,      // Token symbol (e.g., "PIX")
  contractAddress: String,  // Deployed contract address
  creator: String,          // Creator wallet address
  creatorId: ObjectId,      // Reference to User document
  gameType: String,         // "mining", "staking", "nft", "other"
  chainId: Number,          // Blockchain chain ID
  contactEmail: String,     // Contact email
  website: String,          // Optional website
  twitter: String,          // Optional Twitter
  discord: String,          // Optional Discord
  status: String,           // "pending", "deployed", "active", "paused", "ended"
  deployedAt: Date,         // When contract was deployed
  stats: {
    totalPlayers: Number,
    totalMined: Number,
    totalStaked: Number,
    totalRewards: Number,
    totalTransactions: Number
  },
  settings: {
    miningRate: Number,     // Tokens per hour
    stakingAPY: Number,     // Annual percentage yield
    maxSupply: Number,      // Maximum token supply
    minStake: Number,       // Minimum stake amount
    withdrawalFee: Number   // Withdrawal fee percentage
  },
  createdAt: Date,
  updatedAt: Date
}
```

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/login` - Authenticate with SIWE message
- `GET /api/users/me` - Get current user data

### Games
- `GET /api/games` - Get all games (with pagination)
- `POST /api/games` - Create a new game
- `GET /api/games?creator=0x...` - Get games by creator
- `GET /api/games?status=active` - Get games by status

### Query Parameters for Games
- `creator` - Filter by creator address
- `status` - Filter by game status
- `limit` - Number of results per page (default: 20)
- `page` - Page number (default: 1)

## 🛠️ Development Tools

### MongoDB Compass (GUI)
1. Download [MongoDB Compass](https://www.mongodb.com/products/compass)
2. Connect using your MongoDB URI
3. Browse collections and documents visually

### MongoDB Shell
```bash
# Connect to local MongoDB
mongosh

# Connect to Atlas
mongosh "mongodb+srv://cluster0.xxxxx.mongodb.net/minerf" --username your-username

# Basic commands
use minerf                    # Switch to minerf database
db.users.find()              # List all users
db.games.find()              # List all games
db.users.countDocuments()    # Count users
db.games.countDocuments()    # Count games
```

## 📈 Monitoring & Analytics

### User Statistics
```javascript
// Get user level distribution
db.users.aggregate([
  { $group: { _id: "$level", count: { $sum: 1 } } },
  { $sort: { _id: 1 } }
])

// Get most active creators
db.users.find().sort({ "stats.gamesCreated": -1 }).limit(10)
```

### Game Statistics
```javascript
// Get games by type
db.games.aggregate([
  { $group: { _id: "$gameType", count: { $sum: 1 } } }
])

// Get most popular games
db.games.find().sort({ "stats.totalPlayers": -1 }).limit(10)
```

## 🔒 Security Best Practices

1. **Environment Variables:**
   - Never commit `.env.local` to version control
   - Use strong, unique passwords for database users
   - Rotate JWT secrets regularly

2. **Network Security:**
   - Restrict IP access in MongoDB Atlas
   - Use VPC peering for production deployments
   - Enable MongoDB authentication

3. **Data Validation:**
   - All user inputs are validated before database insertion
   - Wallet addresses are normalized to lowercase
   - Required fields are enforced at the schema level

## 🚨 Troubleshooting

### Common Issues

1. **Connection Failed:**
   ```
   Error: connect ECONNREFUSED 127.0.0.1:27017
   ```
   - Ensure MongoDB service is running
   - Check if port 27017 is available
   - Verify MONGODB_URI in .env.local

2. **Authentication Failed:**
   ```
   Error: Authentication failed
   ```
   - Check username/password in connection string
   - Verify database user permissions in Atlas
   - Ensure network access is configured

3. **Database Not Found:**
   - MongoDB creates databases automatically when first document is inserted
   - Check database name in connection string
   - Verify you're connected to the correct cluster

### Debug Mode
Enable debug logging by adding to your .env.local:
```bash
DEBUG=mongoose:*
```

## 📚 Additional Resources

- [MongoDB Documentation](https://docs.mongodb.com/)
- [Mongoose Documentation](https://mongoosejs.com/docs/)
- [MongoDB Atlas Documentation](https://docs.atlas.mongodb.com/)
- [MongoDB University (Free Courses)](https://university.mongodb.com/)

## 🎯 Next Steps

After setting up MongoDB:

1. **Test the connection** by running the development server
2. **Create your first user** by signing in with your wallet
3. **Launch a test game** to verify the complete flow
4. **Monitor the database** using MongoDB Compass
5. **Set up backups** for production deployments

---

For questions or issues, check the console logs or enable debug mode for detailed MongoDB operation logs. 