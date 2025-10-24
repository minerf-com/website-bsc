// MongoDB initialization script for MinerF
// This script runs when the MongoDB container starts for the first time

// Switch to the minerf database
db = db.getSiblingDB('minerf');

// Create a user for the minerf database
db.createUser({
  user: 'minerf_user',
  pwd: 'minerf_password',
  roles: [
    {
      role: 'readWrite',
      db: 'minerf'
    }
  ]
});

// Create initial collections with validation
db.createCollection('users', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['address', 'chainId', 'domain'],
      properties: {
        address: {
          bsonType: 'string',
          description: 'Wallet address is required and must be a string'
        },
        chainId: {
          bsonType: 'number',
          description: 'Chain ID is required and must be a number'
        },
        domain: {
          bsonType: 'string',
          description: 'Domain is required and must be a string'
        },
        level: {
          bsonType: 'number',
          minimum: 1,
          description: 'Level must be a number >= 1'
        },
        experience: {
          bsonType: 'number',
          minimum: 0,
          description: 'Experience must be a number >= 0'
        }
      }
    }
  }
});

db.createCollection('games', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['name', 'description', 'tokenSymbol', 'creator', 'contactEmail'],
      properties: {
        name: {
          bsonType: 'string',
          description: 'Game name is required and must be a string'
        },
        description: {
          bsonType: 'string',
          description: 'Description is required and must be a string'
        },
        tokenSymbol: {
          bsonType: 'string',
          description: 'Token symbol is required and must be a string'
        },
        creator: {
          bsonType: 'string',
          description: 'Creator address is required and must be a string'
        },
        contactEmail: {
          bsonType: 'string',
          description: 'Contact email is required and must be a string'
        },
        status: {
          bsonType: 'string',
          enum: ['pending', 'deployed', 'active', 'paused', 'ended'],
          description: 'Status must be one of the allowed values'
        }
      }
    }
  }
});

// Create indexes for better performance
db.users.createIndex({ address: 1 }, { unique: true });
db.users.createIndex({ address: 1, chainId: 1 });
db.users.createIndex({ lastLogin: -1 });
db.users.createIndex({ level: -1 });

db.games.createIndex({ creator: 1, createdAt: -1 });
db.games.createIndex({ status: 1, createdAt: -1 });
db.games.createIndex({ gameType: 1 });
db.games.createIndex({ name: 'text', description: 'text' });

print('✅ MinerF database initialized successfully!');
print('📊 Collections created: users, games');
print('🔐 User created: minerf_user');
print('📈 Indexes created for optimal performance'); 