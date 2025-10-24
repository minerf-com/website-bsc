import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import Game from '@/models/Game';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

interface JWTPayload {
  userId: string;
  address: string;
  chainId: number;
  domain: string;
  iat: number;
  exp: number;
}

// GET /api/games - Fetch all games or games by creator
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const creator = searchParams.get('creator');
    const status = searchParams.get('status');
    const limit = parseInt(searchParams.get('limit') || '20');
    const page = parseInt(searchParams.get('page') || '1');

    let query: any = {};
    
    if (creator) {
      query.creator = creator.toLowerCase();
    }
    
    if (status) {
      query.status = status;
    }

    const games = await Game.find(query)
      .populate('creatorId', 'username address level')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip((page - 1) * limit);

    const total = await Game.countDocuments(query);

    return NextResponse.json({
      games,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      }
    });
  } catch (error) {
    console.error('Games fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch games' },
      { status: 500 }
    );
  }
}

// POST /api/games - Create a new game
export async function POST(request: NextRequest) {
  try {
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
      
      // Verify user exists
      const user = await User.findById(decoded.userId);
      if (!user) {
        return NextResponse.json(
          { error: 'User not found' },
          { status: 404 }
        );
      }

      const gameData = await request.json();
      
      // Validate required fields
      const requiredFields = ['projectName', 'description', 'tokenSymbol', 'contactEmail', 'contractAddress'];
      for (const field of requiredFields) {
        if (!gameData[field]) {
          return NextResponse.json(
            { error: `Missing required field: ${field}` },
            { status: 400 }
          );
        }
      }

      // Check if game name already exists
      const existingGame = await Game.findOne({ 
        contractAddress: gameData.contractAddress,
        creator: user.address 
      });
      
      if (existingGame) {
        return NextResponse.json(
          { error: 'Game with this contract address already exists' },
          { status: 409 }
        );
      }

      // Create new game
      const game = new Game({
        contractAddress: gameData.contractAddress,
        name: gameData.projectName,
        description: gameData.description,
        tokenSymbol: gameData.tokenSymbol.toUpperCase(),
        creator: user.address,
        creatorId: user._id,
        gameType: gameData.projectType || 'mining',
        chainId: user.chainId,
        contactEmail: gameData.contactEmail,
        website: gameData.website,
        twitter: gameData.socialTwitter,
        discord: gameData.socialDiscord,
        image: gameData.image,
      });

      await game.save();

      // Update user stats
      await user.updateStats('gamesCreated');
      user.totalGames += 1;
      await user.save();

      console.log(`✅ Game created: ${game.contractAddress} by ${user.address}`);

      return NextResponse.json({
        game: {
          id: game._id,
          contractAddress: game.contractAddress,
          name: game.name,
          description: game.description,
          tokenSymbol: game.tokenSymbol,
          status: game.status,
          creator: game.creator,
          createdAt: game.createdAt,
          image: game.image,
        }
      }, { status: 201 });

    } catch (jwtError) {
      console.error('JWT verification failed:', jwtError);
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }
  } catch (error) {
    console.error('Game creation error:', error);
    return NextResponse.json(
      { error: 'Failed to create game' },
      { status: 500 }
    );
  }
} 