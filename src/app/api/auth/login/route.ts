import { NextRequest, NextResponse } from 'next/server';
import { parseSiweMessage, validateSiweMessage, type SiweMessage } from 'viem/siwe';
import { createPublicClient, http } from 'viem';
import { mainnet, sepolia, localhost, bscTestnet, bsc } from 'viem/chains';
import jwt from 'jsonwebtoken';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Create a public client for signature verification
const getPublicClient = (chainId: number) => {
  const chainMap: Record<number, any> = {
    1: mainnet,
    11155111: sepolia,
    31337: localhost,
    97: bscTestnet,
    56: bsc,
  };
  
  const chain = chainMap[chainId] || mainnet;
  
  return createPublicClient({
    chain,
    transport: http(),
  });
};

export async function POST(request: NextRequest) {
  try {
    // Connect to MongoDB
    await connectDB();

    const { message, signature } = await request.json();
    
    if (!message || !signature) {
      return NextResponse.json(
        { error: 'Missing message or signature' },
        { status: 400 }
      );
    }

    // Parse the SIWE message
    const siweMessage = parseSiweMessage(message) as SiweMessage;
    
    if (!siweMessage) {
      return NextResponse.json(
        { error: 'Invalid SIWE message format' },
        { status: 400 }
      );
    }

    // Validate the SIWE message structure
    if (!validateSiweMessage({
      address: siweMessage.address,
      message: siweMessage,
    })) {
      return NextResponse.json(
        { error: 'Invalid SIWE message' },
        { status: 400 }
      );
    }

    // Verify the signature
    const publicClient = getPublicClient(siweMessage.chainId);
    
    const isValid = await publicClient.verifyMessage({
      address: siweMessage.address,
      message,
      signature,
    });

    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 401 }
      );
    }

    // Find or create user in database
    const user = await User.findOrCreate({
      address: siweMessage.address.toLowerCase(),
      chainId: siweMessage.chainId,
      domain: siweMessage.domain,
    });

    // Create JWT token
    const token = jwt.sign(
      {
        userId: user._id,
        address: siweMessage.address,
        chainId: siweMessage.chainId,
        domain: siweMessage.domain,
        iat: Math.floor(Date.now() / 1000),
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    console.log(`✅ User authenticated: ${user.address} (Level ${user.level})`);

    return NextResponse.json({ 
      token,
      user: {
        id: user._id,
        address: user.address,
        level: user.level,
        experience: user.experience,
        totalGames: user.totalGames,
        displayName: user.displayName,
      }
    });
  } catch (error) {
    console.error('Authentication error:', error);
    return NextResponse.json(
      { error: 'Authentication failed' },
      { status: 500 }
    );
  }
} 