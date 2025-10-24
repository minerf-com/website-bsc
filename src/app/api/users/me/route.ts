import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

interface JWTPayload {
  userId: string;
  address: string;
  chainId: number;
  domain: string;
  iat: number;
  exp: number;
}

export async function GET(request: NextRequest) {
  try {
    // Connect to MongoDB
    await connectDB();

    const authHeader = request.headers.get('authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'No token provided' },
        { status: 401 }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;
      
      // Fetch user data from MongoDB
      const user = await User.findById(decoded.userId);
      
      if (!user) {
        return NextResponse.json(
          { error: 'User not found' },
          { status: 404 }
        );
      }

      // Return comprehensive user data
      const userData = {
        id: user._id,
        address: user.address,
        chainId: user.chainId,
        domain: user.domain,
        level: user.level,
        experience: user.experience,
        totalGames: user.totalGames,
        totalEarnings: user.totalEarnings,
        displayName: user.displayName,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        twitter: user.twitter,
        discord: user.discord,
        website: user.website,
        notifications: user.notifications,
        stats: user.stats,
        lastLogin: user.lastLogin,
        createdAt: user.createdAt,
        isAuthenticated: true,
      };

      return NextResponse.json(userData);
    } catch (jwtError) {
      console.error('JWT verification failed:', jwtError);
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }
  } catch (error) {
    console.error('User fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user data' },
      { status: 500 }
    );
  }
} 