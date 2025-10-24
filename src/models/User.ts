import mongoose, { Document, Schema, Model } from 'mongoose';

export interface IUser extends Document {
  address: string;
  chainId: number;
  domain: string;
  nonce?: string;
  lastLogin: Date;
  createdAt: Date;
  updatedAt: Date;
  // Game-related fields
  totalGames: number;
  totalEarnings: number;
  level: number;
  experience: number;
  // Profile fields
  username?: string;
  email?: string;
  avatar?: string;
  // Social links
  twitter?: string;
  discord?: string;
  website?: string;
  // Settings
  notifications: {
    email: boolean;
    browser: boolean;
    gameUpdates: boolean;
    earnings: boolean;
  };
  // Statistics
  stats: {
    gamesCreated: number;
    gamesPlayed: number;
    totalMined: number;
    totalStaked: number;
    referrals: number;
  };
  // Instance methods
  updateStats(statType: keyof IUser['stats'], increment?: number): Promise<IUser>;
  addExperience(exp: number): Promise<IUser>;
  displayName: string;
}

export interface IUserModel extends Model<IUser> {
  findOrCreate(userData: Partial<IUser>): Promise<IUser>;
}

const UserSchema = new Schema<IUser>({
  address: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    index: true,
  },
  chainId: {
    type: Number,
    required: true,
  },
  domain: {
    type: String,
    required: true,
  },
  nonce: {
    type: String,
    sparse: true, // Allow multiple null values
  },
  lastLogin: {
    type: Date,
    default: Date.now,
  },
  totalGames: {
    type: Number,
    default: 0,
  },
  totalEarnings: {
    type: Number,
    default: 0,
  },
  level: {
    type: Number,
    default: 1,
  },
  experience: {
    type: Number,
    default: 0,
  },
  username: {
    type: String,
    sparse: true,
    maxlength: 50,
  },
  email: {
    type: String,
    sparse: true,
    lowercase: true,
  },
  avatar: {
    type: String,
  },
  twitter: {
    type: String,
  },
  discord: {
    type: String,
  },
  website: {
    type: String,
  },
  notifications: {
    email: {
      type: Boolean,
      default: true,
    },
    browser: {
      type: Boolean,
      default: true,
    },
    gameUpdates: {
      type: Boolean,
      default: true,
    },
    earnings: {
      type: Boolean,
      default: true,
    },
  },
  stats: {
    gamesCreated: {
      type: Number,
      default: 0,
    },
    gamesPlayed: {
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
    referrals: {
      type: Number,
      default: 0,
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
UserSchema.index({ address: 1, chainId: 1 });
UserSchema.index({ lastLogin: -1 });
UserSchema.index({ level: -1 });
UserSchema.index({ 'stats.gamesCreated': -1 });

// Virtual for user display name
UserSchema.virtual('displayName').get(function() {
  return this.username || `${this.address.slice(0, 6)}...${this.address.slice(-4)}`;
});

// Method to update user stats
UserSchema.methods.updateStats = function(statType: keyof IUser['stats'], increment: number = 1) {
  this.stats[statType] += increment;
  return this.save();
};

// Method to add experience and level up
UserSchema.methods.addExperience = function(exp: number) {
  this.experience += exp;
  
  // Level up logic (every 1000 XP = 1 level)
  const newLevel = Math.floor(this.experience / 1000) + 1;
  if (newLevel > this.level) {
    this.level = newLevel;
  }
  
  return this.save();
};

// Static method to find or create user
UserSchema.statics.findOrCreate = async function(userData: Partial<IUser>) {
  let user = await this.findOne({ address: userData.address });
  
  if (!user) {
    user = new this(userData);
    await user.save();
  } else {
    // Update last login and other fields
    user.lastLogin = new Date();
    if (userData.chainId) user.chainId = userData.chainId;
    if (userData.domain) user.domain = userData.domain;
    await user.save();
  }
  
  return user;
};

export default (mongoose.models.User as IUserModel) || mongoose.model<IUser, IUserModel>('User', UserSchema); 