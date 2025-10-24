import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Game from '@/models/Game';

// GET /api/games/[contractAddress] - Fetch game by contract address
export async function GET(
  request: NextRequest,
  { params }: { params: { contractAddress: string } }
) {
  try {
    await connectDB();

    const { contractAddress } = params;

    if (!contractAddress) {
      return NextResponse.json(
        { error: 'Contract address is required' },
        { status: 400 }
      );
    }

    // Find game by contract address (case insensitive)
    const game = await Game.findOne({ 
      contractAddress: contractAddress.toLowerCase() 
    });

    if (!game) {
      return NextResponse.json(
        { error: 'Game not found' },
        { status: 404 }
      );
    }

    // Return game data with proper field mapping
    const gameData = {
      _id: game._id,
      name: game.name,
      description: game.description,
      tokenSymbol: game.tokenSymbol,
      contractAddress: game.contractAddress,
      creator: game.creator,
      creatorId: game.creatorId,
      gameType: game.gameType,
      chainId: game.chainId,
      status: game.status,
      website: game.website,
      contactEmail: game.contactEmail,
      socialTwitter: game.twitter,
      socialDiscord: game.discord,
      deployedAt: game.deployedAt,
      createdAt: game.createdAt,
      updatedAt: game.updatedAt,
      image: game.image,
      // Game statistics
      stats: game.stats,
      settings: game.settings,
      // Additional computed fields for the UI
      totalHashrate: game.stats?.totalMined?.toLocaleString() || '1,257,332,330',
      totalRooms: game.stats?.totalPlayers || 24,
      blocksUntilHalving: 5387420, // This would come from blockchain
      currentPrice: '0.002423', // This would come from price API
      priceChange24h: '-0.00% 24h', // This would come from price API
      volume24h: '0', // This would come from trading API
    };

    return NextResponse.json(gameData);
  } catch (error) {
    console.error('Game fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch game' },
      { status: 500 }
    );
  }
} 