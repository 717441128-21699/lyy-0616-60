import prisma from '../lib/prisma'
import { Watchlist, Asset } from '@prisma/client'

export interface WatchlistWithAsset extends Watchlist {
  asset: Asset
}

export const watchlistService = {
  async add(userId: number, assetId: number): Promise<Watchlist> {
    const existing = await prisma.watchlist.findUnique({
      where: {
        userId_assetId: {
          userId,
          assetId,
        },
      },
    })

    if (existing) {
      throw new Error('该资产已在自选列表中')
    }

    return prisma.watchlist.create({
      data: {
        userId,
        assetId,
      },
    })
  },

  async addBySymbol(userId: number, symbol: string): Promise<Watchlist> {
    const asset = await prisma.asset.findUnique({
      where: { symbol: symbol.toUpperCase() },
    })

    if (!asset) {
      throw new Error('资产不存在')
    }

    return this.add(userId, asset.id)
  },

  async remove(userId: number, assetId: number): Promise<void> {
    const watchlist = await prisma.watchlist.findUnique({
      where: {
        userId_assetId: {
          userId,
          assetId,
        },
      },
    })

    if (!watchlist) {
      throw new Error('该资产不在自选列表中')
    }

    await prisma.watchlist.delete({
      where: {
        userId_assetId: {
          userId,
          assetId,
        },
      },
    })
  },

  async removeById(userId: number, watchlistId: number): Promise<void> {
    const watchlist = await prisma.watchlist.findFirst({
      where: {
        id: watchlistId,
        userId,
      },
    })

    if (!watchlist) {
      throw new Error('自选记录不存在或无权限删除')
    }

    await prisma.watchlist.delete({
      where: { id: watchlistId },
    })
  },

  async isWatching(userId: number, assetId: number): Promise<boolean> {
    const watchlist = await prisma.watchlist.findUnique({
      where: {
        userId_assetId: {
          userId,
          assetId,
        },
      },
    })

    return !!watchlist
  },

  async listByUser(userId: number): Promise<WatchlistWithAsset[]> {
    return prisma.watchlist.findMany({
      where: { userId },
      include: {
        asset: true,
      },
      orderBy: { createdAt: 'desc' },
    })
  },

  async listWithPrices(userId: number): Promise<Array<WatchlistWithAsset & {
    priceChange24h: number
    priceChangePercent24h: number
  }>> {
    const watchlist = await this.listByUser(userId)

    return watchlist.map((item) => ({
      ...item,
      priceChange24h: item.asset.change24h ?? 0,
      priceChangePercent24h: item.asset.change24h ?? 0,
    }))
  },

  async toggle(userId: number, assetId: number): Promise<{ added: boolean; watchlist?: Watchlist }> {
    const existing = await prisma.watchlist.findUnique({
      where: {
        userId_assetId: {
          userId,
          assetId,
        },
      },
    })

    if (existing) {
      await prisma.watchlist.delete({
        where: {
          userId_assetId: {
            userId,
            assetId,
          },
        },
      })
      return { added: false }
    } else {
      const watchlist = await prisma.watchlist.create({
        data: {
          userId,
          assetId,
        },
      })
      return { added: true, watchlist }
    }
  },

  async batchAdd(userId: number, assetIds: number[]): Promise<Watchlist[]> {
    const results: Watchlist[] = []

    for (const assetId of assetIds) {
      try {
        const watchlist = await this.add(userId, assetId)
        results.push(watchlist)
      } catch (error) {
        // 忽略已存在的错误
      }
    }

    return results
  },

  async batchRemove(userId: number, assetIds: number[]): Promise<void> {
    await prisma.watchlist.deleteMany({
      where: {
        userId,
        assetId: {
          in: assetIds,
        },
      },
    })
  },

  async clear(userId: number): Promise<void> {
    await prisma.watchlist.deleteMany({
      where: { userId },
    })
  },

  async getStats(userId: number): Promise<{
    totalAssets: number
    totalValue: number
    avgChange24h: number
    gainersCount: number
    losersCount: number
    unchangedCount: number
  }> {
    const watchlist = await this.listByUser(userId)

    let gainersCount = 0
    let losersCount = 0
    let unchangedCount = 0
    let totalValue = 0
    let totalChange = 0

    for (const item of watchlist) {
      const change = item.asset.change24h ?? 0
      const price = item.asset.currentPrice ?? 0
      
      totalValue += price
      totalChange += change
      
      if (change > 0) {
        gainersCount++
      } else if (change < 0) {
        losersCount++
      } else {
        unchangedCount++
      }
    }

    const avgChange24h = watchlist.length > 0 ? totalChange / watchlist.length : 0

    return {
      totalAssets: watchlist.length,
      totalValue: Number(totalValue.toFixed(2)),
      avgChange24h: Number(avgChange24h.toFixed(2)),
      gainersCount,
      losersCount,
      unchangedCount,
    }
  },

  async getBestPerformer(userId: number): Promise<WatchlistWithAsset | null> {
    const watchlist = await this.listByUser(userId)

    if (watchlist.length === 0) {
      return null
    }

    return watchlist.reduce((best, current) => {
      const bestChange = best.asset.change24h ?? -Infinity
      const currentChange = current.asset.change24h ?? -Infinity
      return currentChange > bestChange ? current : best
    })
  },

  async getWorstPerformer(userId: number): Promise<WatchlistWithAsset | null> {
    const watchlist = await this.listByUser(userId)

    if (watchlist.length === 0) {
      return null
    }

    return watchlist.reduce((worst, current) => {
      const worstChange = worst.asset.change24h ?? Infinity
      const currentChange = current.asset.change24h ?? Infinity
      return currentChange < worstChange ? current : worst
    })
  },
}

export default watchlistService
