import mongoose, { Document, Schema } from 'mongoose';

export interface IGame extends Document {
  // Basic game info
  name: string;
  description: string;
  tokenSymbol: string;
  contractAddress?: string;
  creator: string; // User address
  creatorId: mongoose.Types.ObjectId; // Reference to User
  
  // Game configuration
  gameType: 'mining' | 'staking' | 'nft' | 'other';
  chainId: number;
  
  // Contact and social info
  contactEmail: string;
  website?: string;
  twitter?: string;
  discord?: string;
  image?: string; // Project image URL
  
  // Game status
  status: 'pending' | 'deployed' | 'active' | 'paused' | 'ended';
  deployedAt?: Date;
  
  // Game statistics
  stats: {
    totalPlayers: number;
    totalMined: number;
    totalStaked: number;
    totalRewards: number;
    totalTransactions: number;
  };
  
  // Game settings
  settings: {
    miningRate: number; // tokens per hour
    stakingAPY: number; // annual percentage yield
    maxSupply: number;
    minStake: number;
    withdrawalFee: number; // percentage
  };
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
}

const GameSchema = new Schema<IGame>({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
  },
  description: {
    type: String,
    required: true,
    maxlength: 500,
  },
  tokenSymbol: {
    type: String,
    required: true,
    uppercase: true,
    trim: true,
    maxlength: 10,
  },
  contractAddress: {
    type: String,
    lowercase: true,
    sparse: true, // Allow multiple null values
  },
  creator: {
    type: String,
    required: true,
    lowercase: true,
    index: true,
  },
  creatorId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  gameType: {
    type: String,
    enum: ['mining', 'staking', 'nft', 'other'],
    default: 'mining',
  },
  chainId: {
    type: Number,
    required: true,
  },
  contactEmail: {
    type: String,
    required: true,
    lowercase: true,
  },
  website: {
    type: String,
    trim: true,
  },
  twitter: {
    type: String,
    trim: true,
  },
  discord: {
    type: String,
    trim: true,
  },
  image: {
    type: String,
    trim: true,
  },
  status: {
    type: String,
    enum: ['pending', 'deployed', 'active', 'paused', 'ended'],
    default: 'pending',
    index: true,
  },
  deployedAt: {
    type: Date,
  },
  stats: {
    totalPlayers: {
      type: Number,
      default: 0,
    },
    totalMined: {
      type: Number,
      default: 0,
    },
    totalStaked: {
      type: Number,
      default: 0,
    },
    totalRewards: {
      type: Number,
      default: 0,
    },
    totalTransactions: {
      type: Number,
      default: 0,
    },
  },
  settings: {
    miningRate: {
      type: Number,
      default: 10, // 10 tokens per hour
    },
    stakingAPY: {
      type: Number,
      default: 12, // 12% APY
    },
    maxSupply: {
      type: Number,
      default: 1000000, // 1M tokens
    },
    minStake: {
      type: Number,
      default: 100, // 100 tokens minimum
    },
    withdrawalFee: {
      type: Number,
      default: 2, // 2% fee
    },
  },
}, {
  timestamps: true,
  toJSON: {
    transform: function(doc, ret) {
      delete ret.__v;
      return ret;
    }
  }
});

// Indexes for better query performance
GameSchema.index({ creator: 1, createdAt: -1 });
GameSchema.index({ status: 1, createdAt: -1 });
GameSchema.index({ gameType: 1 });
GameSchema.index({ chainId: 1 });
GameSchema.index({ name: 'text', description: 'text' }); // Text search

// Virtual for game URL slug
GameSchema.virtual('slug').get(function() {
  return this.name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
});

// Method to update game stats
GameSchema.methods.updateStats = function(statType: keyof IGame['stats'], increment: number = 1) {
  this.stats[statType] += increment;
  return this.save();
};

// Method to deploy game (set contract address and status)
GameSchema.methods.deploy = function(contractAddress: string) {
  this.contractAddress = contractAddress;
  this.status = 'deployed';
  this.deployedAt = new Date();
  return this.save();
};

// Method to activate game
GameSchema.methods.activate = function() {
  if (this.status === 'deployed') {
    this.status = 'active';
    return this.save();
  }
  throw new Error('Game must be deployed before activation');
};

// Static method to find games by creator
GameSchema.statics.findByCreator = function(creatorAddress: string) {
  return this.find({ creator: creatorAddress.toLowerCase() }).sort({ createdAt: -1 });
};

// Static method to find active games
GameSchema.statics.findActive = function() {
  return this.find({ status: 'active' }).sort({ 'stats.totalPlayers': -1 });
};

// Static method to get game statistics
GameSchema.statics.getGlobalStats = async function() {
  const stats = await this.aggregate([
    {
      $group: {
        _id: null,
        totalGames: { $sum: 1 },
        totalPlayers: { $sum: '$stats.totalPlayers' },
        totalMined: { $sum: '$stats.totalMined' },
        totalStaked: { $sum: '$stats.totalStaked' },
        totalRewards: { $sum: '$stats.totalRewards' },
      }
    }
  ]);
  
  return stats[0] || {
    totalGames: 0,
    totalPlayers: 0,
    totalMined: 0,
    totalStaked: 0,
    totalRewards: 0,
  };
};

export default mongoose.models.Game || mongoose.model<IGame>('Game', GameSchema); 