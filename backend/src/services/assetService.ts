import prisma from '../lib/prisma'
import { Asset, PriceHistory } from '@prisma/client'

export interface CreateAssetData {
  symbol: string
  name: string
  type: string
  currentPrice: number
  marketCap?: number
  volume24h?: number
  change24h?: number
  imageUrl?: string
  description?: string
}

export interface UpdatePriceData {
  currentPrice: number
  marketCap?: number
  volume24h?: number
  change24h?: number
}

export interface AssetWithPriceHistory extends Asset {
  priceHistories: PriceHistory[]
}

export const assetService = {
  async create(data: CreateAssetData): Promise<Asset> {
    const existingAsset = await prisma.asset.findUnique({
      where: { symbol: data.symbol },
    })

    if (existingAsset) {
      throw new Error('资产代码已存在')
    }

    const asset = await prisma.asset.create({
      data: {
        symbol: data.symbol.toUpperCase(),
        name: data.name,
        type: data.type,
        currentPrice: data.currentPrice,
        marketCap: data.marketCap,
        volume24h: data.volume24h,
        change24h: data.change24h,
        imageUrl: data.imageUrl,
        description: data.description,
      },
    })

    await prisma.priceHistory.create({
      data: {
        assetId: asset.id,
        price: data.currentPrice,
        volume: data.volume24h,
      },
    })

    return asset
  },

  async getById(assetId: number): Promise<Asset | null> {
    return prisma.asset.findUnique({
      where: { id: assetId },
    })
  },

  async getBySymbol(symbol: string): Promise<Asset | null> {
    return prisma.asset.findUnique({
      where: { symbol: symbol.toUpperCase() },
    })
  },

  async getByIdWithHistory(assetId: number, historyLimit: number = 30): Promise<AssetWithPriceHistory | null> {
    return prisma.asset.findUnique({
      where: { id: assetId },
      include: {
        priceHistories: {
          orderBy: { timestamp: 'desc' },
          take: historyLimit,
        },
      },
    })
  },

  async search(
    keyword: string,
    type?: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ assets: Asset[]; total: number; page: number; limit: number }> {
    const skip = (page - 1) * limit
    const where: any = {
      OR: [
        { symbol: { contains: keyword.toUpperCase() } },
        { name: { contains: keyword, mode: 'insensitive' } },
      ],
    }

    if (type) {
      where.type = type
    }

    const [assets, total] = await Promise.all([
      prisma.asset.findMany({
        where,
        skip,
        take: limit,
        orderBy: { marketCap: 'desc' },
      }),
      prisma.asset.count({ where }),
    ])

    return {
      assets,
      total,
      page,
      limit,
    }
  },

  async list(
    type?: string,
    sortBy: 'marketCap' | 'currentPrice' | 'change24h' | 'volume24h' = 'marketCap',
    sortOrder: 'asc' | 'desc' = 'desc',
    page: number = 1,
    limit: number = 20
  ): Promise<{ assets: Asset[]; total: number; page: number; limit: number }> {
    const skip = (page - 1) * limit
    const where = type ? { type } : {}

    const [assets, total] = await Promise.all([
      prisma.asset.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      prisma.asset.count({ where }),
    ])

    return {
      assets,
      total,
      page,
      limit,
    }
  },

  async updatePrice(assetId: number, data: UpdatePriceData): Promise<Asset> {
    const asset = await prisma.asset.update({
      where: { id: assetId },
      data: {
        currentPrice: data.currentPrice,
        marketCap: data.marketCap,
        volume24h: data.volume24h,
        change24h: data.change24h,
      },
    })

    await prisma.priceHistory.create({
      data: {
        assetId,
        price: data.currentPrice,
        volume: data.volume24h,
      },
    })

    return asset
  },

  async updatePriceBySymbol(symbol: string, data: UpdatePriceData): Promise<Asset | null> {
    const asset = await prisma.asset.findUnique({
      where: { symbol: symbol.toUpperCase() },
    })

    if (!asset) {
      return null
    }

    return this.updatePrice(asset.id, data)
  },

  async batchUpdatePrices(updates: Array<{ symbol: string; data: UpdatePriceData }>): Promise<Asset[]> {
    const updatedAssets: Asset[] = []

    for (const update of updates) {
      const asset = await this.updatePriceBySymbol(update.symbol, update.data)
      if (asset) {
        updatedAssets.push(asset)
      }
    }

    return updatedAssets
  },

  async getPriceHistory(
    assetId: number,
    startDate?: Date,
    endDate?: Date,
    limit: number = 100
  ): Promise<PriceHistory[]> {
    const where: any = { assetId }

    if (startDate) {
      where.timestamp = { ...where.timestamp, gte: startDate }
    }

    if (endDate) {
      where.timestamp = { ...where.timestamp, lte: endDate }
    }

    return prisma.priceHistory.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      take: limit,
    })
  },

  async update(assetId: number, data: Partial<CreateAssetData>): Promise<Asset> {
    const updateData: any = { ...data }
    if (data.symbol) {
      updateData.symbol = data.symbol.toUpperCase()
    }

    return prisma.asset.update({
      where: { id: assetId },
      data: updateData,
    })
  },

  async delete(assetId: number): Promise<void> {
    await prisma.asset.delete({
      where: { id: assetId },
    })
  },

  async getTopGainers(limit: number = 10): Promise<Asset[]> {
    return prisma.asset.findMany({
      where: {
        change24h: {
          gt: 0,
        },
      },
      orderBy: { change24h: 'desc' },
      take: limit,
    })
  },

  async getTopLosers(limit: number = 10): Promise<Asset[]> {
    return prisma.asset.findMany({
      where: {
        change24h: {
          lt: 0,
        },
      },
      orderBy: { change24h: 'asc' },
      take: limit,
    })
  },
}

export default assetService
