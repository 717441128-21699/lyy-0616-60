import { PrismaClient } from '@prisma/client';
import { hashPassword } from './password';
import { generateHistoricalData, getAllAssets, type SimulatedAsset } from './priceSimulator';

const prisma = new PrismaClient();

const assetImages: Record<string, string> = {
  AAPL: 'https://s2.coinmarketcap.com/static/img/coins/64x64/1.png',
  GOOGL: 'https://s2.coinmarketcap.com/static/img/coins/64x64/2.png',
  MSFT: 'https://s2.coinmarketcap.com/static/img/coins/64x64/3.png',
  AMZN: 'https://s2.coinmarketcap.com/static/img/coins/64x64/4.png',
  TSLA: 'https://s2.coinmarketcap.com/static/img/coins/64x64/5.png',
  NVDA: 'https://s2.coinmarketcap.com/static/img/coins/64x64/6.png',
  META: 'https://s2.coinmarketcap.com/static/img/coins/64x64/7.png',
  BTC: 'https://s2.coinmarketcap.com/static/img/coins/64x64/1.png',
  ETH: 'https://s2.coinmarketcap.com/static/img/coins/64x64/1027.png',
  BNB: 'https://s2.coinmarketcap.com/static/img/coins/64x64/1839.png',
  SOL: 'https://s2.coinmarketcap.com/static/img/coins/64x64/5426.png',
  XRP: 'https://s2.coinmarketcap.com/static/img/coins/64x64/52.png',
  ADA: 'https://s2.coinmarketcap.com/static/img/coins/64x64/2010.png',
  DOGE: 'https://s2.coinmarketcap.com/static/img/coins/64x64/74.png',
};

const assetDescriptions: Record<string, string> = {
  AAPL: 'Apple Inc. designs, manufactures, and markets smartphones, personal computers, tablets, wearables, and accessories worldwide.',
  GOOGL: 'Alphabet Inc. provides various products and platforms in the United States, Europe, the Middle East, Africa, the Asia-Pacific, and internationally.',
  MSFT: 'Microsoft Corporation develops, licenses, and supports software, services, devices, and solutions worldwide.',
  AMZN: 'Amazon.com, Inc. engages in the retail sale of consumer products and subscriptions in North America and internationally.',
  TSLA: 'Tesla, Inc. designs, develops, manufactures, leases, and sells electric vehicles, and energy generation and storage systems.',
  NVDA: 'NVIDIA Corporation provides graphics, and compute and networking solutions in the United States, Taiwan, China, and internationally.',
  META: 'Meta Platforms, Inc. develops products that enable people to connect and share with friends and family through mobile devices.',
  BTC: 'Bitcoin is a decentralized digital currency, without a central bank or single administrator.',
  ETH: 'Ethereum is a decentralized, open-source blockchain with smart contract functionality.',
  BNB: 'Binance Coin is the cryptocurrency issued by Binance exchange.',
  SOL: 'Solana is a public blockchain platform with smart contract functionality.',
  XRP: 'Ripple is a real-time gross settlement system, currency exchange, and remittance network.',
  ADA: 'Cardano is a public blockchain platform. It is open-source and decentralized.',
  DOGE: 'Dogecoin is a cryptocurrency featuring a likeness of the Shiba Inu dog from the "Doge" Internet meme as its logo.',
};

export async function initializeSeedData() {
  const existingAssets = await prisma.asset.count();
  
  if (existingAssets === 0) {
    console.log('🌱 Seeding initial asset data...');
    
    const defaultAssets = getAllAssets();
    
    for (const assetData of defaultAssets) {
      const change24h = ((assetData.currentPrice - assetData.basePrice) / assetData.basePrice) * 100;
      
      const asset = await prisma.asset.create({
        data: {
          symbol: assetData.symbol,
          name: assetData.name,
          type: assetData.type,
          currentPrice: assetData.currentPrice,
          marketCap: assetData.marketCap,
          volume24h: assetData.volume24h || 0,
          change24h: change24h,
          imageUrl: assetImages[assetData.symbol],
          description: assetDescriptions[assetData.symbol],
        },
      });
      
      const historyPoints = generateHistoricalData(assetData.symbol, 365);
      
      for (const point of historyPoints) {
        await prisma.priceHistory.create({
          data: {
            assetId: asset.id,
            price: point.price,
            volume: point.volume,
            timestamp: point.timestamp,
          },
        });
      }
      
      console.log(`✅ Created ${asset.symbol} with 365 days of history`);
    }
  }
  
  const demoUser = await prisma.user.findUnique({
    where: { email: 'demo@example.com' },
  });
  
  if (!demoUser) {
    console.log('🌱 Creating demo user...');
    const hashedPassword = await hashPassword('demo123456');
    
    const user = await prisma.user.create({
      data: {
        email: 'demo@example.com',
        username: 'demo',
        password: hashedPassword,
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=demo',
        bio: 'Demo user for testing purposes',
      },
    });
    
    const btc = await prisma.asset.findUnique({ where: { symbol: 'BTC' } });
    const eth = await prisma.asset.findUnique({ where: { symbol: 'ETH' } });
    const aapl = await prisma.asset.findUnique({ where: { symbol: 'AAPL' } });
    
    if (btc) {
      await prisma.watchlist.create({
        data: { userId: user.id, assetId: btc.id },
      });
      await prisma.portfolio.create({
        data: { userId: user.id, assetId: btc.id, quantity: 0.5, avgCost: 45000 },
      });
      await prisma.priceAlert.create({
        data: { userId: user.id, assetId: btc.id, targetPrice: 70000, condition: 'above', cooldownHours: 1 },
      });
    }
    
    if (eth) {
      await prisma.watchlist.create({
        data: { userId: user.id, assetId: eth.id },
      });
      await prisma.portfolio.create({
        data: { userId: user.id, assetId: eth.id, quantity: 5, avgCost: 2800 },
      });
    }
    
    if (aapl) {
      await prisma.watchlist.create({
        data: { userId: user.id, assetId: aapl.id },
      });
      await prisma.portfolio.create({
        data: { userId: user.id, assetId: aapl.id, quantity: 100, avgCost: 175 },
      });
    }
    
    console.log('✅ Demo user created: demo@example.com / demo123456');
  }
  
  await prisma.$disconnect();
}
