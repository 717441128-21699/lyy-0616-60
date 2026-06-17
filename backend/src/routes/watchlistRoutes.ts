import { Router, Request, Response } from 'express'
import { authenticateToken, requireAuth, AuthRequest } from '../middleware/auth'
import watchlistService from '../services/watchlistService'

const router = Router()

router.post('/', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const { assetId, symbol } = req.body

    if (!assetId && !symbol) {
      res.status(400).json({ error: '请提供资产ID或代码' })
      return
    }

    let watchlist
    if (symbol) {
      watchlist = await watchlistService.addBySymbol(req.user.id, symbol as string)
    } else {
      watchlist = await watchlistService.add(req.user.id, parseInt(assetId, 10))
    }

    res.status(201).json({
      success: true,
      data: watchlist,
      message: '已添加到自选列表',
    })
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message })
    } else {
      res.status(500).json({ error: '添加到自选列表失败' })
    }
  }
}))

router.post('/toggle', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const { assetId } = req.body

    if (!assetId) {
      res.status(400).json({ error: '请提供资产ID' })
      return
    }

    const result = await watchlistService.toggle(req.user.id, parseInt(assetId, 10))

    res.json({
      success: true,
      data: result,
      message: result.added ? '已添加到自选列表' : '已从自选列表移除',
    })
  } catch (error) {
    res.status(500).json({ error: '操作自选列表失败' })
  }
}))

router.post('/batch', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const { assetIds } = req.body

    if (!Array.isArray(assetIds) || assetIds.length === 0) {
      res.status(400).json({ error: '请提供有效的资产ID数组' })
      return
    }

    const watchlist = await watchlistService.batchAdd(
      req.user.id,
      assetIds.map((id: string | number) => parseInt(String(id), 10))
    )

    res.status(201).json({
      success: true,
      data: watchlist,
      message: `已添加 ${watchlist.length} 项到自选列表`,
    })
  } catch (error) {
    res.status(500).json({ error: '批量添加到自选列表失败' })
  }
}))

router.get('/', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const watchlist = await watchlistService.listByUser(req.user.id)

    res.json({
      success: true,
      data: watchlist,
    })
  } catch (error) {
    res.status(500).json({ error: '获取自选列表失败' })
  }
}))

router.get('/with-prices', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const watchlist = await watchlistService.listWithPrices(req.user.id)

    res.json({
      success: true,
      data: watchlist,
    })
  } catch (error) {
    res.status(500).json({ error: '获取自选列表失败' })
  }
}))

router.get('/stats', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const stats = await watchlistService.getStats(req.user.id)

    res.json({
      success: true,
      data: stats,
    })
  } catch (error) {
    res.status(500).json({ error: '获取自选列表统计失败' })
  }
}))

router.get('/best-performer', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const performer = await watchlistService.getBestPerformer(req.user.id)

    res.json({
      success: true,
      data: performer,
    })
  } catch (error) {
    res.status(500).json({ error: '获取最佳表现资产失败' })
  }
}))

router.get('/worst-performer', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const performer = await watchlistService.getWorstPerformer(req.user.id)

    res.json({
      success: true,
      data: performer,
    })
  } catch (error) {
    res.status(500).json({ error: '获取最差表现资产失败' })
  }
}))

router.get('/check/:assetId', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const assetId = parseInt(req.params.assetId, 10)

    if (isNaN(assetId)) {
      res.status(400).json({ error: '无效的资产ID' })
      return
    }

    const isWatching = await watchlistService.isWatching(req.user.id, assetId)

    res.json({
      success: true,
      data: { isWatching },
    })
  } catch (error) {
    res.status(500).json({ error: '检查自选状态失败' })
  }
}))

router.delete('/:id', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const watchlistId = parseInt(req.params.id, 10)

    if (isNaN(watchlistId)) {
      res.status(400).json({ error: '无效的自选记录ID' })
      return
    }

    await watchlistService.removeById(req.user.id, watchlistId)

    res.json({
      success: true,
      message: '已从自选列表移除',
    })
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message })
    } else {
      res.status(500).json({ error: '从自选列表移除失败' })
    }
  }
}))

router.delete('/asset/:assetId', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const assetId = parseInt(req.params.assetId, 10)

    if (isNaN(assetId)) {
      res.status(400).json({ error: '无效的资产ID' })
      return
    }

    await watchlistService.remove(req.user.id, assetId)

    res.json({
      success: true,
      message: '已从自选列表移除',
    })
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message })
    } else {
      res.status(500).json({ error: '从自选列表移除失败' })
    }
  }
}))

router.delete('/batch', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const { assetIds } = req.body

    if (!Array.isArray(assetIds) || assetIds.length === 0) {
      res.status(400).json({ error: '请提供有效的资产ID数组' })
      return
    }

    await watchlistService.batchRemove(
      req.user.id,
      assetIds.map((id: string | number) => parseInt(String(id), 10))
    )

    res.json({
      success: true,
      message: '已从自选列表批量移除',
    })
  } catch (error) {
    res.status(500).json({ error: '批量从自选列表移除失败' })
  }
}))

router.delete('/clear', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    await watchlistService.clear(req.user.id)

    res.json({
      success: true,
      message: '自选列表已清空',
    })
  } catch (error) {
    res.status(500).json({ error: '清空自选列表失败' })
  }
}))

export default router
