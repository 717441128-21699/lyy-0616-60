import { Router, Request, Response } from 'express'
import { authenticateToken, requireAuth, AuthRequest } from '../middleware/auth'
import alertService from '../services/alertService'

const router = Router()

router.post('/', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const { assetId, targetPrice, condition, cooldownHours } = req.body

    if (!assetId || targetPrice === undefined || !condition) {
      res.status(400).json({ error: '请提供资产ID、目标价格和条件' })
      return
    }

    const validConditions = ['above', 'below', 'cross_above', 'cross_below']
    if (!validConditions.includes(condition)) {
      res.status(400).json({ error: '无效的条件类型' })
      return
    }

    const alert = await alertService.create({
      userId: req.user.id,
      assetId: parseInt(assetId, 10),
      targetPrice: parseFloat(targetPrice),
      condition,
      cooldownHours: cooldownHours ? parseInt(cooldownHours, 10) : undefined,
    })

    res.status(201).json({
      success: true,
      data: alert,
      message: '价格提醒创建成功',
    })
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message })
    } else {
      res.status(500).json({ error: '创建价格提醒失败' })
    }
  }
}))

router.get('/', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const { active, page, limit } = req.query

    const pageNum = page ? parseInt(page as string, 10) : 1
    const limitNum = limit ? parseInt(limit as string, 10) : 20
    const activeBool = active !== undefined ? active === 'true' : undefined

    const result = await alertService.listByUser(req.user.id, activeBool, pageNum, limitNum)

    res.json({
      success: true,
      data: {
        alerts: result.alerts,
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: Math.ceil(result.total / result.limit),
      },
    })
  } catch (error) {
    res.status(500).json({ error: '获取价格提醒列表失败' })
  }
}))

router.get('/:id', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const alertId = parseInt(req.params.id, 10)

    if (isNaN(alertId)) {
      res.status(400).json({ error: '无效的提醒ID' })
      return
    }

    const alert = await alertService.getByIdWithAsset(alertId, req.user.id)

    if (!alert) {
      res.status(404).json({ error: '提醒不存在或无权限查看' })
      return
    }

    res.json({
      success: true,
      data: alert,
    })
  } catch (error) {
    res.status(500).json({ error: '获取价格提醒详情失败' })
  }
}))

router.put('/:id', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const alertId = parseInt(req.params.id, 10)
    const { targetPrice, condition, active, cooldownHours } = req.body

    if (isNaN(alertId)) {
      res.status(400).json({ error: '无效的提醒ID' })
      return
    }

    const updateData: any = {}
    if (targetPrice !== undefined) updateData.targetPrice = parseFloat(targetPrice)
    if (condition !== undefined) {
      const validConditions = ['above', 'below', 'cross_above', 'cross_below']
      if (!validConditions.includes(condition)) {
        res.status(400).json({ error: '无效的条件类型' })
        return
      }
      updateData.condition = condition
    }
    if (active !== undefined) updateData.active = active === 'true' || active === true
    if (cooldownHours !== undefined) updateData.cooldownHours = parseInt(cooldownHours, 10)

    const alert = await alertService.update(alertId, req.user.id, updateData)

    res.json({
      success: true,
      data: alert,
      message: '价格提醒更新成功',
    })
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message })
    } else {
      res.status(500).json({ error: '更新价格提醒失败' })
    }
  }
}))

router.delete('/:id', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const alertId = parseInt(req.params.id, 10)

    if (isNaN(alertId)) {
      res.status(400).json({ error: '无效的提醒ID' })
      return
    }

    await alertService.delete(alertId, req.user.id)

    res.json({
      success: true,
      message: '价格提醒删除成功',
    })
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message })
    } else {
      res.status(500).json({ error: '删除价格提醒失败' })
    }
  }
}))

router.patch('/:id/toggle', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const alertId = parseInt(req.params.id, 10)

    if (isNaN(alertId)) {
      res.status(400).json({ error: '无效的提醒ID' })
      return
    }

    const alert = await alertService.toggleActive(alertId, req.user.id)

    res.json({
      success: true,
      data: alert,
      message: alert.active ? '价格提醒已启用' : '价格提醒已停用',
    })
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message })
    } else {
      res.status(500).json({ error: '切换价格提醒状态失败' })
    }
  }
}))

router.patch('/:id/reset', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const alertId = parseInt(req.params.id, 10)

    if (isNaN(alertId)) {
      res.status(400).json({ error: '无效的提醒ID' })
      return
    }

    const alert = await alertService.resetTriggered(alertId, req.user.id)

    res.json({
      success: true,
      data: alert,
      message: '价格提醒已重置',
    })
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message })
    } else {
      res.status(500).json({ error: '重置价格提醒失败' })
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

    await alertService.deleteByAsset(req.user.id, assetId)

    res.json({
      success: true,
      message: '该资产的所有价格提醒已删除',
    })
  } catch (error) {
    res.status(500).json({ error: '删除价格提醒失败' })
  }
}))

export default router
