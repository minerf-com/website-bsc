export interface GameData {
    _id: string;
    name: string;
    description: string;
    tokenSymbol: string;
    contractAddress: string;
    creator: string;
    gameType: string;
    status: string;
    website?: string;
    contactEmail?: string;
    socialTwitter?: string;
    socialDiscord?: string;
    createdAt: string;
    // Game stats (these would come from blockchain/contract)
    totalHashrate?: string;
    totalRooms?: number;
    blocksUntilHalving?: number;
    currentPrice?: string;
    priceChange24h?: string;
    volume24h?: string;
    image?: string;
  }