import { Router, Request, Response } from 'express'
import { optionalAuth, AuthRequest, isAuthRequest } from '../middleware/auth'
import assetService from '../services/assetService'
import watchlistService from '../services/watchlistService'

const router = Router()

router.get('/search', optionalAuth, async (req: Request, res: Response) => {
  try {
    const { q, type, page, limit } = req.query

    if (!q || typeof q !== 'string') {
      res.status(400).json({ error: '请提供搜索关键词' })
      return
    }

    const pageNum = page ? parseInt(page as string, 10) : 1
    const limitNum = limit ? parseInt(limit as string, 10) : 20
    const typeStr = type ? (type as string) : undefined

    const result = await assetService.search(q, typeStr, pageNum, limitNum)

    let assetsWithWatchlist = result.assets
    if (isAuthRequest(req)) {
      assetsWithWatchlist = await Promise.all(
        result.assets.map(async (asset) => {
          const isWatching = await watchlistService.isWatching(req.user.id, asset.id)
          return { ...asset, isWatching }
        })
      )
    }

    res.json({
      success: true,
      data: {
        assets: assetsWithWatchlist,
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: Math.ceil(result.total / result.limit),
      },
    })
  } catch (error) {
    res.status(500).json({ error: '搜索失败' })
  }
})

router.get('/', optionalAuth, async (req: Request, res: Response) => {
  try {
    const { type, sortBy, sortOrder, page, limit } = req.query

    const pageNum = page ? parseInt(page as string, 10) : 1
    const limitNum = limit ? parseInt(limit as string, 10) : 20
    const typeStr = type ? (type as string) : undefined
    const sortByStr = sortBy as 'marketCap' | 'currentPrice' | 'change24h' | 'volume24h' || 'marketCap'
    const sortOrderStr = sortOrder as 'asc' | 'desc' || 'desc'

    const result = await assetService.list(typeStr, sortByStr, sortOrderStr, pageNum, limitNum)

    let assetsWithWatchlist = result.assets
    if (isAuthRequest(req)) {
      assetsWithWatchlist = await Promise.all(
        result.assets.map(async (asset) => {
          const isWatching = await watchlistService.isWatching(req.user.id, asset.id)
          return { ...asset, isWatching }
        })
      )
    }

    res.json({
      success: true,
      data: {
        assets: assetsWithWatchlist,
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: Math.ceil(result.total / result.limit),
      },
    })
  } catch (error) {
    res.status(500).json({ error: '获取资产列表失败' })
  }
})

router.get('/:id', optionalAuth, async (req: Request, res: Response) => {
  try {
    const assetId = parseInt(req.params.id, 10)

    if (isNaN(assetId)) {
      res.status(400).json({ error: '无效的资产ID' })
      return
    }

    const asset = await assetService.getByIdWithHistory(assetId, 30)

    if (!asset) {
      res.status(404).json({ error: '资产不存在' })
      return
    }

    let assetWithWatchlist: any = asset
    if (isAuthRequest(req)) {
      const isWatching = await watchlistService.isWatching(req.user.id, asset.id)
      assetWithWatchlist = { ...asset, isWatching }
    }

    res.json({
      success: true,
      data: assetWithWatchlist,
    })
  } catch (error) {
    res.status(500).json({ error: '获取资产详情失败' })
  }
})

router.get('/symbol/:symbol', optionalAuth, async (req: Request, res: Response) => {
  try {
    const { symbol } = req.params

    const asset = await assetService.getBySymbol(symbol)

    if (!asset) {
      res.status(404).json({ error: '资产不存在' })
      return
    }

    let assetWithWatchlist: any = asset
    if (isAuthRequest(req)) {
      const isWatching = await watchlistService.isWatching(req.user.id, asset.id)
      assetWithWatchlist = { ...asset, isWatching }
    }

    res.json({
      success: true,
      data: assetWithWatchlist,
    })
  } catch (error) {
    res.status(500).json({ error: '获取资产详情失败' })
  }
})

router.get('/:id/price-history', async (req: Request, res: Response) => {
  try {
    const assetId = parseInt(req.params.id, 10)
    const { startDate, endDate, limit } = req.query

    if (isNaN(assetId)) {
      res.status(400).json({ error: '无效的资产ID' })
      return
    }

    const limitNum = limit ? parseInt(limit as string, 10) : 100
    const start = startDate ? new Date(startDate as string) : undefined
    const end = endDate ? new Date(endDate as string) : undefined

    const history = await assetService.getPriceHistory(assetId, start, end, limitNum)

    res.json({
      success: true,
      data: history,
    })
  } catch (error) {
    res.status(500).json({ error: '获取价格历史失败' })
  }
})

router.get('/top/gainers', async (req: Request, res: Response) => {
  try {
    const { limit } = req.query
    const limitNum = limit ? parseInt(limit as string, 10) : 10

    const gainers = await assetService.getTopGainers(limitNum)

    res.json({
      success: true,
      data: gainers,
    })
  } catch (error) {
    res.status(500).json({ error: '获取涨幅榜失败' })
  }
})

router.get('/top/losers', async (req: Request, res: Response) => {
  try {
    const { limit } = req.query
    const limitNum = limit ? parseInt(limit as string, 10) : 10

    const losers = await assetService.getTopLosers(limitNum)

    res.json({
      success: true,
      data: losers,
    })
  } catch (error) {
    res.status(500).json({ error: '获取跌幅榜失败' })
  }
})

export default router
