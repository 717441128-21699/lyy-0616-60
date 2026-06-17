import { Router, Request, Response } from 'express'
import { getMarketSummary, updateAllAssetPrices, getAllAssets } from '../utils/priceSimulator'
import assetService from '../services/assetService'
import prisma from '../lib/prisma'

const router = Router()

router.get('/summary', async (req: Request, res: Response) => {
  try {
    const simulatorSummary = getMarketSummary()

    const assets = await prisma.asset.findMany({
      select: {
        currentPrice: true,
        marketCap: true,
        volume24h: true,
        change24h: true,
      },
    })

    let totalMarketCap = 0
    let totalVolume24h = 0
    let gainersCount = 0
    let losersCount = 0

    assets.forEach((asset) => {
      if (asset.marketCap) totalMarketCap += asset.marketCap
      if (asset.volume24h) totalVolume24h += asset.volume24h
      if (asset.change24h !== undefined && asset.change24h !== null) {
        if (asset.change24h > 0) gainersCount++
        else if (asset.change24h < 0) losersCount++
      }
    })

    const topGainers = await assetService.getTopGainers(5)
    const topLosers = await assetService.getTopLosers(5)

    res.json({
      success: true,
      data: {
        totalMarketCap,
        totalVolume24h,
        gainersCount,
        losersCount,
        unchangedCount: assets.length - gainersCount - losersCount,
        topGainers,
        topLosers,
        simulatorData: {
          totalMarketCap: simulatorSummary.totalMarketCap,
          totalVolume24h: simulatorSummary.totalVolume24h,
          gainers: simulatorSummary.gainers,
          losers: simulatorSummary.losers,
        },
      },
    })
  } catch (error) {
    res.status(500).json({ error: '获取市场概览失败' })
  }
})

router.get('/indices', async (req: Request, res: Response) => {
  try {
    const assets = await prisma.asset.findMany({
      select: {
        id: true,
        symbol: true,
        name: true,
        type: true,
        currentPrice: true,
        marketCap: true,
        volume24h: true,
        change24h: true,
        imageUrl: true,
      },
    })

    const stocks = assets.filter(a => a.type === 'stock')
    const crypto = assets.filter(a => a.type === 'crypto')

    const calculateIndex = (assetList: typeof assets) => {
      if (assetList.length === 0) return null

      const totalMarketCap = assetList.reduce((sum, a) => sum + (a.marketCap || 0), 0)
      const weightedChange = assetList.reduce((sum, a) => {
        const weight = (a.marketCap || 0) / (totalMarketCap || 1)
        return sum + (a.change24h || 0) * weight
      }, 0)

      const topByMarketCap = [...assetList]
        .sort((a, b) => (b.marketCap || 0) - (a.marketCap || 0))
        .slice(0, 10)

      return {
        totalAssets: assetList.length,
        totalMarketCap,
        weightedChange24h: weightedChange,
        topComponents: topByMarketCap,
      }
    }

    res.json({
      success: true,
      data: {
        all: calculateIndex(assets),
        stocks: calculateIndex(stocks),
        crypto: calculateIndex(crypto),
      },
    })
  } catch (error) {
    res.status(500).json({ error: '获取市场指数失败' })
  }
})

router.get('/gainers', async (req: Request, res: Response) => {
  try {
    const { limit, type } = req.query
    const limitNum = limit ? parseInt(limit as string, 10) : 20

    let where: any = { change24h: { gt: 0 } }
    if (type) {
      where.type = type as string
    }

    const gainers = await prisma.asset.findMany({
      where,
      orderBy: { change24h: 'desc' },
      take: limitNum,
    })

    res.json({
      success: true,
      data: gainers,
    })
  } catch (error) {
    res.status(500).json({ error: '获取涨幅榜失败' })
  }
})

router.get('/losers', async (req: Request, res: Response) => {
  try {
    const { limit, type } = req.query
    const limitNum = limit ? parseInt(limit as string, 10) : 20

    let where: any = { change24h: { lt: 0 } }
    if (type) {
      where.type = type as string
    }

    const losers = await prisma.asset.findMany({
      where,
      orderBy: { change24h: 'asc' },
      take: limitNum,
    })

    res.json({
      success: true,
      data: losers,
    })
  } catch (error) {
    res.status(500).json({ error: '获取跌幅榜失败' })
  }
})

router.get('/most-active', async (req: Request, res: Response) => {
  try {
    const { limit, type } = req.query
    const limitNum = limit ? parseInt(limit as string, 10) : 20

    let where: any = {}
    if (type) {
      where.type = type as string
    }

    const mostActive = await prisma.asset.findMany({
      where,
      orderBy: { volume24h: 'desc' },
      take: limitNum,
    })

    res.json({
      success: true,
      data: mostActive,
    })
  } catch (error) {
    res.status(500).json({ error: '获取最活跃资产失败' })
  }
})

router.get('/by-market-cap', async (req: Request, res: Response) => {
  try {
    const { limit, type } = req.query
    const limitNum = limit ? parseInt(limit as string, 10) : 20

    let where: any = {}
    if (type) {
      where.type = type as string
    }

    const byMarketCap = await prisma.asset.findMany({
      where,
      orderBy: { marketCap: 'desc' },
      take: limitNum,
    })

    res.json({
      success: true,
      data: byMarketCap,
    })
  } catch (error) {
    res.status(500).json({ error: '获取市值排行失败' })
  }
})

router.get('/trending', async (req: Request, res: Response) => {
  try {
    const { limit } = req.query
    const limitNum = limit ? parseInt(limit as string, 10) : 10

    const trending = await prisma.asset.findMany({
      take: limitNum,
      orderBy: [
        { volume24h: 'desc' },
        { change24h: 'desc' },
      ],
      where: {
        volume24h: { gt: 0 },
      },
    })

    res.json({
      success: true,
      data: trending,
    })
  } catch (error) {
    res.status(500).json({ error: '获取热门资产失败' })
  }
})

router.post('/simulate-update', async (req: Request, res: Response) => {
  try {
    const updates = updateAllAssetPrices()

    const dbUpdates = updates.map(update => ({
      symbol: update.symbol,
      data: {
        currentPrice: update.newPrice,
        change24h: update.change24h,
        volume24h: update.volume24h,
      },
    }))

    await assetService.batchUpdatePrices(dbUpdates)

    res.json({
      success: true,
      data: {
        updatedCount: updates.length,
        updates,
      },
      message: '价格模拟更新完成',
    })
  } catch (error) {
    res.status(500).json({ error: '价格更新失败' })
  }
})

router.get('/simulator/assets', async (req: Request, res: Response) => {
  try {
    const assets = getAllAssets()

    res.json({
      success: true,
      data: assets,
    })
  } catch (error) {
    res.status(500).json({ error: '获取模拟器资产失败' })
  }
})

router.get('/heatmap', async (req: Request, res: Response) => {
  try {
    const { type } = req.query

    let where: any = {}
    if (type) {
      where.type = type as string
    }

    const assets = await prisma.asset.findMany({
      where,
      select: {
        id: true,
        symbol: true,
        name: true,
        type: true,
        currentPrice: true,
        marketCap: true,
        change24h: true,
        imageUrl: true,
      },
    })

    const totalMarketCap = assets.reduce((sum, a) => sum + (a.marketCap || 0), 0)

    const heatmapData = assets.map(asset => ({
      ...asset,
      percentage: totalMarketCap > 0 ? ((asset.marketCap || 0) / totalMarketCap) * 100 : 0,
    }))

    res.json({
      success: true,
      data: {
        totalMarketCap,
        assets: heatmapData,
      },
    })
  } catch (error) {
    res.status(500).json({ error: '获取热力图数据失败' })
  }
})

router.get('/sector-performance', async (req: Request, res: Response) => {
  try {
    const assets = await prisma.asset.findMany({
      select: {
        type: true,
        marketCap: true,
        change24h: true,
        currentPrice: true,
      },
    })

    const sectors: { [key: string]: {
      count: number
      totalMarketCap: number
      weightedChange: number
      avgChange: number
    } } = {}

    assets.forEach(asset => {
      if (!sectors[asset.type]) {
        sectors[asset.type] = {
          count: 0,
          totalMarketCap: 0,
          weightedChange: 0,
          avgChange: 0,
        }
      }

      sectors[asset.type].count++
      sectors[asset.type].totalMarketCap += asset.marketCap || 0
      sectors[asset.type].avgChange += asset.change24h || 0
    })

    const sectorPerformance = Object.entries(sectors).map(([type, data]) => {
      const typeAssets = assets.filter(a => a.type === type)
      const totalCap = typeAssets.reduce((sum, a) => sum + (a.marketCap || 0), 0)
      const weightedChange = typeAssets.reduce((sum, a) => {
        const weight = (a.marketCap || 0) / (totalCap || 1)
        return sum + (a.change24h || 0) * weight
      }, 0)

      return {
        type,
        count: data.count,
        totalMarketCap: data.totalMarketCap,
        avgChange24h: data.count > 0 ? data.avgChange / data.count : 0,
        weightedChange24h: weightedChange,
      }
    })

    res.json({
      success: true,
      data: sectorPerformance.sort((a, b) => b.totalMarketCap - a.totalMarketCap),
    })
  } catch (error) {
    res.status(500).json({ error: '获取板块表现失败' })
  }
})

export default router
