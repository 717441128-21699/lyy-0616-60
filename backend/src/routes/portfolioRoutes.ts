import { Router, Request, Response } from 'express'
import { authenticateToken, requireAuth, AuthRequest } from '../middleware/auth'
import portfolioService from '../services/portfolioService'

const router = Router()

router.post('/', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const { assetId, quantity, avgCost, notes } = req.body

    if (!assetId || quantity === undefined || avgCost === undefined) {
      res.status(400).json({ error: '请提供资产ID、数量和平均成本' })
      return
    }

    const portfolio = await portfolioService.add({
      userId: req.user.id,
      assetId: parseInt(assetId, 10),
      quantity: parseFloat(quantity),
      avgCost: parseFloat(avgCost),
      notes,
    })

    res.status(201).json({
      success: true,
      data: portfolio,
      message: '已添加到投资组合',
    })
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message })
    } else {
      res.status(500).json({ error: '添加到投资组合失败' })
    }
  }
}))

router.get('/', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const portfolios = await portfolioService.listByUser(req.user.id)

    res.json({
      success: true,
      data: portfolios,
    })
  } catch (error) {
    res.status(500).json({ error: '获取投资组合失败' })
  }
}))

router.get('/detailed', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const portfolios = await portfolioService.getDetailedList(req.user.id)

    res.json({
      success: true,
      data: portfolios,
    })
  } catch (error) {
    res.status(500).json({ error: '获取投资组合详情失败' })
  }
}))

router.get('/stats', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const stats = await portfolioService.getStats(req.user.id)

    res.json({
      success: true,
      data: stats,
    })
  } catch (error) {
    res.status(500).json({ error: '获取投资组合统计失败' })
  }
}))

router.get('/allocation', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const allocation = await portfolioService.getAssetAllocation(req.user.id)

    res.json({
      success: true,
      data: allocation,
    })
  } catch (error) {
    res.status(500).json({ error: '获取资产配置失败' })
  }
}))

router.get('/asset/:assetId', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const assetId = parseInt(req.params.assetId, 10)

    if (isNaN(assetId)) {
      res.status(400).json({ error: '无效的资产ID' })
      return
    }

    const portfolio = await portfolioService.getByAsset(req.user.id, assetId)

    res.json({
      success: true,
      data: portfolio,
    })
  } catch (error) {
    res.status(500).json({ error: '获取持仓信息失败' })
  }
}))

router.get('/:id', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const portfolioId = parseInt(req.params.id, 10)

    if (isNaN(portfolioId)) {
      res.status(400).json({ error: '无效的投资组合ID' })
      return
    }

    const portfolio = await portfolioService.getByIdWithAsset(portfolioId, req.user.id)

    if (!portfolio) {
      res.status(404).json({ error: '持仓不存在或无权限查看' })
      return
    }

    res.json({
      success: true,
      data: portfolio,
    })
  } catch (error) {
    res.status(500).json({ error: '获取持仓详情失败' })
  }
}))

router.put('/:id', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const portfolioId = parseInt(req.params.id, 10)
    const { quantity, avgCost, notes } = req.body

    if (isNaN(portfolioId)) {
      res.status(400).json({ error: '无效的投资组合ID' })
      return
    }

    const updateData: any = {}
    if (quantity !== undefined) updateData.quantity = parseFloat(quantity)
    if (avgCost !== undefined) updateData.avgCost = parseFloat(avgCost)
    if (notes !== undefined) updateData.notes = notes

    const portfolio = await portfolioService.update(portfolioId, req.user.id, updateData)

    res.json({
      success: true,
      data: portfolio,
      message: '持仓更新成功',
    })
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message })
    } else {
      res.status(500).json({ error: '更新持仓失败' })
    }
  }
}))

router.patch('/:id/adjust', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const portfolioId = parseInt(req.params.id, 10)
    const { quantityChange, price } = req.body

    if (isNaN(portfolioId) || quantityChange === undefined) {
      res.status(400).json({ error: '请提供有效的投资组合ID和数量变化' })
      return
    }

    const portfolio = await portfolioService.adjustQuantity(
      portfolioId,
      req.user.id,
      parseFloat(quantityChange),
      price !== undefined ? parseFloat(price) : undefined
    )

    res.json({
      success: true,
      data: portfolio,
      message: '持仓调整成功',
    })
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message })
    } else {
      res.status(500).json({ error: '调整持仓失败' })
    }
  }
}))

router.delete('/:id', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const portfolioId = parseInt(req.params.id, 10)

    if (isNaN(portfolioId)) {
      res.status(400).json({ error: '无效的投资组合ID' })
      return
    }

    await portfolioService.remove(portfolioId, req.user.id)

    res.json({
      success: true,
      message: '持仓已删除',
    })
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message })
    } else {
      res.status(500).json({ error: '删除持仓失败' })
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

    await portfolioService.removeByAsset(req.user.id, assetId)

    res.json({
      success: true,
      message: '该资产的持仓已删除',
    })
  } catch (error) {
    res.status(500).json({ error: '删除持仓失败' })
  }
}))

export default router
