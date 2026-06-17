import prisma from '../lib/prisma'
import { Portfolio, Asset } from '@prisma/client'

export interface CreatePortfolioData {
  userId: number
  assetId: number
  quantity: number
  avgCost: number
  notes?: string
}

export interface UpdatePortfolioData {
  quantity?: number
  avgCost?: number
  notes?: string
}

export interface PortfolioWithAsset extends Portfolio {
  asset: Asset
}

export interface PortfolioStats {
  totalValue: number
  totalCost: number
  totalProfit: number
  totalProfitPercent: number
  totalProfitLoss: number
  totalProfitLossPercent: number
  dailyChange: number
  dailyChangePercent: number
  assetCount: number
}

export const portfolioService = {
  async add(data: CreatePortfolioData): Promise<Portfolio> {
    const existing = await prisma.portfolio.findUnique({
      where: {
        userId_assetId: {
          userId: data.userId,
          assetId: data.assetId,
        },
      },
    })

    if (existing) {
      const totalQuantity = existing.quantity + data.quantity
      const totalCost = existing.quantity * existing.avgCost + data.quantity * data.avgCost
      const newAvgCost = totalCost / totalQuantity

      return prisma.portfolio.update({
        where: {
          userId_assetId: {
            userId: data.userId,
            assetId: data.assetId,
          },
        },
        data: {
          quantity: totalQuantity,
          avgCost: newAvgCost,
          notes: data.notes ?? existing.notes,
        },
      })
    }

    return prisma.portfolio.create({
      data: {
        userId: data.userId,
        assetId: data.assetId,
        quantity: data.quantity,
        avgCost: data.avgCost,
        notes: data.notes,
      },
    })
  },

  async getById(portfolioId: number, userId: number): Promise<Portfolio | null> {
    return prisma.portfolio.findFirst({
      where: {
        id: portfolioId,
        userId,
      },
    })
  },

  async getByIdWithAsset(portfolioId: number, userId: number): Promise<PortfolioWithAsset | null> {
    return prisma.portfolio.findFirst({
      where: {
        id: portfolioId,
        userId,
      },
      include: {
        asset: true,
      },
    })
  },

  async getByAsset(userId: number, assetId: number): Promise<Portfolio | null> {
    return prisma.portfolio.findUnique({
      where: {
        userId_assetId: {
          userId,
          assetId,
        },
      },
    })
  },

  async listByUser(userId: number): Promise<PortfolioWithAsset[]> {
    return prisma.portfolio.findMany({
      where: { userId },
      include: {
        asset: true,
      },
      orderBy: { createdAt: 'desc' },
    })
  },

  async update(
    portfolioId: number,
    userId: number,
    data: UpdatePortfolioData
  ): Promise<Portfolio> {
    const portfolio = await prisma.portfolio.findFirst({
      where: {
        id: portfolioId,
        userId,
      },
    })

    if (!portfolio) {
      throw new Error('投资组合项不存在或无权限修改')
    }

    return prisma.portfolio.update({
      where: { id: portfolioId },
      data,
    })
  },

  async remove(portfolioId: number, userId: number): Promise<void> {
    const portfolio = await prisma.portfolio.findFirst({
      where: {
        id: portfolioId,
        userId,
      },
    })

    if (!portfolio) {
      throw new Error('投资组合项不存在或无权限删除')
    }

    await prisma.portfolio.delete({
      where: { id: portfolioId },
    })
  },

  async removeByAsset(userId: number, assetId: number): Promise<void> {
    await prisma.portfolio.deleteMany({
      where: {
        userId,
        assetId,
      },
    })
  },

  async calculatePnL(item: PortfolioWithAsset): Promise<{
    currentValue: number
    totalCost: number
    profit: number
    profitPercent: number
    profitLoss: number
    profitLossPercent: number
    dailyChange: number
    dailyChangePercent: number
  }> {
    const currentPrice = item.asset.currentPrice
    const currentValue = item.quantity * currentPrice
    const totalCost = item.quantity * item.avgCost
    const profit = currentValue - totalCost
    const profitPercent = totalCost > 0 ? (profit / totalCost) * 100 : 0
    const profitLoss = profit
    const profitLossPercent = profitPercent

    const change24h = item.asset.change24h ?? 0
    const dailyChange = currentValue * (change24h / 100)
    const dailyChangePercent = change24h

    return {
      currentValue: Number(currentValue.toFixed(2)),
      totalCost: Number(totalCost.toFixed(2)),
      profit: Number(profit.toFixed(2)),
      profitPercent: Number(profitPercent.toFixed(2)),
      profitLoss: Number(profitLoss.toFixed(2)),
      profitLossPercent: Number(profitLossPercent.toFixed(2)),
      dailyChange: Number(dailyChange.toFixed(2)),
      dailyChangePercent: Number(dailyChangePercent.toFixed(2)),
    }
  },

  async getStats(userId: number): Promise<PortfolioStats> {
    const portfolios = await this.listByUser(userId)

    let totalValue = 0
    let totalCost = 0
    let dailyChange = 0

    for (const item of portfolios) {
      const pnl = await this.calculatePnL(item)
      totalValue += pnl.currentValue
      totalCost += pnl.totalCost
      dailyChange += pnl.dailyChange
    }

    const totalProfit = totalValue - totalCost
    const totalProfitPercent = totalCost > 0 ? (totalProfit / totalCost) * 100 : 0
    const totalProfitLoss = totalProfit
    const totalProfitLossPercent = totalProfitPercent
    const dailyChangePercent = totalValue > 0 ? (dailyChange / (totalValue - dailyChange)) * 100 : 0
    const assetCount = portfolios.length

    return {
      totalValue: Number(totalValue.toFixed(2)),
      totalCost: Number(totalCost.toFixed(2)),
      totalProfit: Number(totalProfit.toFixed(2)),
      totalProfitPercent: Number(totalProfitPercent.toFixed(2)),
      totalProfitLoss: Number(totalProfitLoss.toFixed(2)),
      totalProfitLossPercent: Number(totalProfitLossPercent.toFixed(2)),
      dailyChange: Number(dailyChange.toFixed(2)),
      dailyChangePercent: Number(dailyChangePercent.toFixed(2)),
      assetCount,
    }
  },

  async getDetailedList(userId: number): Promise<Array<PortfolioWithAsset & {
    currentValue: number
    totalCost: number
    profit: number
    profitPercent: number
    dailyChange: number
    dailyChangePercent: number
    weight: number
  }>> {
    const portfolios = await this.listByUser(userId)
    const stats = await this.getStats(userId)

    const detailedList = []

    for (const item of portfolios) {
      const pnl = await this.calculatePnL(item)
      const weight = stats.totalValue > 0 ? (pnl.currentValue / stats.totalValue) * 100 : 0

      detailedList.push({
        ...item,
        ...pnl,
        weight,
      })
    }

    return detailedList.sort((a, b) => b.currentValue - a.currentValue)
  },

  async getAssetAllocation(userId: number): Promise<Array<{
    assetId: number
    symbol: string
    name: string
    value: number
    percentage: number
    color: string
  }>> {
    const portfolios = await this.listByUser(userId)
    const stats = await this.getStats(userId)

    const colors = ['#5B8FF9', '#61DDAA', '#65789B', '#F6BD16', '#7262fd', '#78D3F8', '#9661BC', '#F6903D', '#008685', '#F08BB4']

    const allocation = []

    for (let i = 0; i < portfolios.length; i++) {
      const item = portfolios[i]
      const currentValue = item.quantity * item.asset.currentPrice
      const percentage = stats.totalValue > 0 ? (currentValue / stats.totalValue) * 100 : 0

      allocation.push({
        assetId: item.assetId,
        symbol: item.asset.symbol,
        name: item.asset.name,
        value: Number(currentValue.toFixed(2)),
        percentage: Number(percentage.toFixed(2)),
        color: colors[i % colors.length],
      })
    }

    return allocation.sort((a, b) => b.value - a.value)
  },

  async adjustQuantity(
    portfolioId: number,
    userId: number,
    quantityChange: number,
    price?: number
  ): Promise<Portfolio> {
    const portfolio = await prisma.portfolio.findFirst({
      where: {
        id: portfolioId,
        userId,
      },
    })

    if (!portfolio) {
      throw new Error('投资组合项不存在或无权限修改')
    }

    const newQuantity = portfolio.quantity + quantityChange

    if (newQuantity <= 0) {
      await prisma.portfolio.delete({
        where: { id: portfolioId },
      })
      throw new Error('数量归零，已删除该持仓')
    }

    let newAvgCost = portfolio.avgCost

    if (quantityChange > 0 && price !== undefined) {
      const totalCost = portfolio.quantity * portfolio.avgCost + quantityChange * price
      newAvgCost = totalCost / newQuantity
    } else if (quantityChange < 0) {
      newAvgCost = portfolio.avgCost
    }

    return prisma.portfolio.update({
      where: { id: portfolioId },
      data: {
        quantity: newQuantity,
        avgCost: newAvgCost,
      },
    })
  },
}

export default portfolioService
