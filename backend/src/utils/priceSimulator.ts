export interface SimulatedAsset {
  symbol: string
  name: string
  type: 'stock' | 'crypto'
  basePrice: number
  currentPrice: number
  volatility: number
  marketCap?: number
  volume24h?: number
}

export interface PriceUpdateResult {
  symbol: string
  oldPrice: number
  newPrice: number
  changePercent: number
  change24h: number
  volume24h: number
}

export interface HistoricalPricePoint {
  timestamp: Date
  price: number
  volume?: number
}

const defaultAssets: SimulatedAsset[] = [
  { symbol: 'AAPL', name: 'Apple Inc.', type: 'stock', basePrice: 178.5, currentPrice: 178.5, volatility: 0.015, marketCap: 2800000000000 },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', type: 'stock', basePrice: 141.8, currentPrice: 141.8, volatility: 0.018, marketCap: 1800000000000 },
  { symbol: 'MSFT', name: 'Microsoft Corp.', type: 'stock', basePrice: 378.9, currentPrice: 378.9, volatility: 0.016, marketCap: 2800000000000 },
  { symbol: 'AMZN', name: 'Amazon.com Inc.', type: 'stock', basePrice: 178.25, currentPrice: 178.25, volatility: 0.02, marketCap: 1850000000000 },
  { symbol: 'TSLA', name: 'Tesla Inc.', type: 'stock', basePrice: 248.5, currentPrice: 248.5, volatility: 0.035, marketCap: 790000000000 },
  { symbol: 'NVDA', name: 'NVIDIA Corp.', type: 'stock', basePrice: 875.3, currentPrice: 875.3, volatility: 0.03, marketCap: 2160000000000 },
  { symbol: 'META', name: 'Meta Platforms', type: 'stock', basePrice: 505.75, currentPrice: 505.75, volatility: 0.022, marketCap: 1290000000000 },
  { symbol: 'BTC', name: 'Bitcoin', type: 'crypto', basePrice: 67500, currentPrice: 67500, volatility: 0.04, marketCap: 1320000000000 },
  { symbol: 'ETH', name: 'Ethereum', type: 'crypto', basePrice: 3450, currentPrice: 3450, volatility: 0.045, marketCap: 415000000000 },
  { symbol: 'BNB', name: 'Binance Coin', type: 'crypto', basePrice: 598, currentPrice: 598, volatility: 0.035, marketCap: 89000000000 },
  { symbol: 'SOL', name: 'Solana', type: 'crypto', basePrice: 178.5, currentPrice: 178.5, volatility: 0.055, marketCap: 78000000000 },
  { symbol: 'XRP', name: 'Ripple', type: 'crypto', basePrice: 0.52, currentPrice: 0.52, volatility: 0.045, marketCap: 28000000000 },
  { symbol: 'ADA', name: 'Cardano', type: 'crypto', basePrice: 0.45, currentPrice: 0.45, volatility: 0.04, marketCap: 16000000000 },
  { symbol: 'DOGE', name: 'Dogecoin', type: 'crypto', basePrice: 0.12, currentPrice: 0.12, volatility: 0.06, marketCap: 17000000000 },
]

const simulatedAssets = new Map<string, SimulatedAsset>()
const priceHistory = new Map<string, HistoricalPricePoint[]>()

function initAssets() {
  defaultAssets.forEach((asset) => {
    simulatedAssets.set(asset.symbol, { ...asset })
    priceHistory.set(asset.symbol, [])
  })
}

initAssets()

function gaussianRandom(): number {
  let u = 0
  let v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v)
}

function calculateNextPrice(currentPrice: number, volatility: number, meanReversionRate: number = 0.01, basePrice: number): number {
  const randomShock = gaussianRandom() * volatility
  const meanReversion = meanReversionRate * (basePrice - currentPrice) / basePrice
  const drift = 0.0001
  const changePercent = drift + randomShock + meanReversion
  return Math.max(currentPrice * (1 + changePercent), currentPrice * 0.5)
}

function generateVolume(basePrice: number, volatility: number): number {
  const baseVolume = basePrice * (Math.random() * 0.5 + 0.1)
  const volatilityFactor = 1 + volatility * 2
  return baseVolume * volatilityFactor * (Math.random() * 0.5 + 0.75)
}

export function getAllAssets(): SimulatedAsset[] {
  return Array.from(simulatedAssets.values())
}

export function getAssetBySymbol(symbol: string): SimulatedAsset | undefined {
  return simulatedAssets.get(symbol.toUpperCase())
}

export function updateAssetPrice(symbol: string): PriceUpdateResult | null {
  const asset = simulatedAssets.get(symbol.toUpperCase())
  if (!asset) return null

  const oldPrice = asset.currentPrice
  const newPrice = calculateNextPrice(oldPrice, asset.volatility, 0.01, asset.basePrice)
  const changePercent = ((newPrice - oldPrice) / oldPrice) * 100
  const change24h = ((newPrice - asset.basePrice) / asset.basePrice) * 100
  const volume24h = generateVolume(newPrice, asset.volatility)

  asset.currentPrice = newPrice
  if (asset.marketCap) {
    asset.marketCap = asset.marketCap * (newPrice / oldPrice)
  }
  asset.volume24h = (asset.volume24h || 0) * 0.95 + volume24h * 0.05

  const history = priceHistory.get(symbol.toUpperCase()) || []
  history.push({
    timestamp: new Date(),
    price: newPrice,
    volume: volume24h,
  })
  if (history.length > 1000) {
    history.shift()
  }
  priceHistory.set(symbol.toUpperCase(), history)

  return {
    symbol: asset.symbol,
    oldPrice,
    newPrice,
    changePercent,
    change24h,
    volume24h,
  }
}

export function updateAllAssetPrices(): PriceUpdateResult[] {
  const results: PriceUpdateResult[] = []
  simulatedAssets.forEach((_, symbol) => {
    const result = updateAssetPrice(symbol)
    if (result) {
      results.push(result)
    }
  })
  return results
}

export function getPriceHistory(symbol: string, limit: number = 100): HistoricalPricePoint[] {
  const history = priceHistory.get(symbol.toUpperCase()) || []
  return history.slice(-limit)
}

export function generateHistoricalData(
  symbol: string,
  days: number = 30,
  intervalMinutes: number = 60
): HistoricalPricePoint[] {
  const asset = simulatedAssets.get(symbol.toUpperCase())
  if (!asset) return []

  const points: HistoricalPricePoint[] = []
  const now = new Date()
  const totalPoints = (days * 24 * 60) / intervalMinutes
  let price = asset.basePrice * (0.8 + Math.random() * 0.4)

  for (let i = totalPoints; i >= 0; i--) {
    const timestamp = new Date(now.getTime() - i * intervalMinutes * 60 * 1000)
    price = calculateNextPrice(price, asset.volatility * 0.5, 0.005, asset.basePrice)
    const volume = generateVolume(price, asset.volatility)

    points.push({
      timestamp,
      price,
      volume,
    })
  }

  priceHistory.set(symbol.toUpperCase(), points)
  return points
}

export function generateAllHistoricalData(days: number = 30): void {
  simulatedAssets.forEach((_, symbol) => {
    generateHistoricalData(symbol, days)
  })
}

export function resetSimulator(): void {
  simulatedAssets.clear()
  priceHistory.clear()
  initAssets()
}

export function getMarketSummary(): {
  totalMarketCap: number
  totalVolume24h: number
  gainers: PriceUpdateResult[]
  losers: PriceUpdateResult[]
} {
  const assets = getAllAssets()
  let totalMarketCap = 0
  let totalVolume24h = 0
  const changes: PriceUpdateResult[] = []

  assets.forEach((asset) => {
    if (asset.marketCap) totalMarketCap += asset.marketCap
    if (asset.volume24h) totalVolume24h += asset.volume24h
    changes.push({
      symbol: asset.symbol,
      oldPrice: asset.basePrice,
      newPrice: asset.currentPrice,
      changePercent: ((asset.currentPrice - asset.basePrice) / asset.basePrice) * 100,
      change24h: ((asset.currentPrice - asset.basePrice) / asset.basePrice) * 100,
      volume24h: asset.volume24h || 0,
    })
  })

  const sorted = [...changes].sort((a, b) => b.changePercent - a.changePercent)

  return {
    totalMarketCap,
    totalVolume24h,
    gainers: sorted.slice(0, 3),
    losers: sorted.slice(-3).reverse(),
  }
}
