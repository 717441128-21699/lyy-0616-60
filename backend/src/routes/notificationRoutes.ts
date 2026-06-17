import { Router, Request, Response } from 'express'
import { authenticateToken, requireAuth, AuthRequest } from '../middleware/auth'
import notificationService, { NotificationType } from '../services/notificationService'

const router = Router()

router.get('/', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const { read, type, page, limit } = req.query

    const pageNum = page ? parseInt(page as string, 10) : 1
    const limitNum = limit ? parseInt(limit as string, 10) : 20
    const readBool = read !== undefined ? read === 'true' : undefined
    const typeStr = type as NotificationType | undefined

    const validTypes: NotificationType[] = ['price_alert', 'portfolio_update', 'system', 'comment', 'watchlist']
    if (type && !validTypes.includes(typeStr!)) {
      res.status(400).json({ error: '无效的通知类型' })
      return
    }

    const result = await notificationService.listByUser(req.user.id, readBool, typeStr, pageNum, limitNum)

    res.json({
      success: true,
      data: {
        notifications: result.notifications,
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: Math.ceil(result.total / result.limit),
      },
    })
  } catch (error) {
    res.status(500).json({ error: '获取通知列表失败' })
  }
}))

router.get('/unread-count', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const { type } = req.query
    const typeStr = type as NotificationType | undefined

    const validTypes: NotificationType[] = ['price_alert', 'portfolio_update', 'system', 'comment', 'watchlist']
    if (type && !validTypes.includes(typeStr!)) {
      res.status(400).json({ error: '无效的通知类型' })
      return
    }

    const count = await notificationService.getUnreadCount(req.user.id, typeStr)

    res.json({
      success: true,
      data: { unreadCount: count },
    })
  } catch (error) {
    res.status(500).json({ error: '获取未读数量失败' })
  }
}))

router.get('/stats', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const stats = await notificationService.getStats(req.user.id)

    res.json({
      success: true,
      data: stats,
    })
  } catch (error) {
    res.status(500).json({ error: '获取通知统计失败' })
  }
}))

router.get('/latest', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const { limit } = req.query
    const limitNum = limit ? parseInt(limit as string, 10) : 5

    const notifications = await notificationService.getLatest(req.user.id, limitNum)

    res.json({
      success: true,
      data: notifications,
    })
  } catch (error) {
    res.status(500).json({ error: '获取最新通知失败' })
  }
}))

router.get('/:id', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const notificationId = parseInt(req.params.id, 10)

    if (isNaN(notificationId)) {
      res.status(400).json({ error: '无效的通知ID' })
      return
    }

    const notification = await notificationService.getById(notificationId, req.user.id)

    if (!notification) {
      res.status(404).json({ error: '通知不存在或无权限查看' })
      return
    }

    if (!notification.read) {
      await notificationService.markAsRead(notificationId, req.user.id)
    }

    res.json({
      success: true,
      data: notification,
    })
  } catch (error) {
    res.status(500).json({ error: '获取通知详情失败' })
  }
}))

router.patch('/:id/read', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const notificationId = parseInt(req.params.id, 10)

    if (isNaN(notificationId)) {
      res.status(400).json({ error: '无效的通知ID' })
      return
    }

    const notification = await notificationService.markAsRead(notificationId, req.user.id)

    res.json({
      success: true,
      data: notification,
      message: '已标记为已读',
    })
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message })
    } else {
      res.status(500).json({ error: '标记已读失败' })
    }
  }
}))

router.patch('/read-all', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const count = await notificationService.markAllAsRead(req.user.id)

    res.json({
      success: true,
      data: { markedCount: count },
      message: `已将 ${count} 条通知标记为已读`,
    })
  } catch (error) {
    res.status(500).json({ error: '标记全部已读失败' })
  }
}))

router.delete('/:id', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const notificationId = parseInt(req.params.id, 10)

    if (isNaN(notificationId)) {
      res.status(400).json({ error: '无效的通知ID' })
      return
    }

    await notificationService.delete(notificationId, req.user.id)

    res.json({
      success: true,
      message: '通知已删除',
    })
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message })
    } else {
      res.status(500).json({ error: '删除通知失败' })
    }
  }
}))

router.delete('/clear', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const count = await notificationService.deleteAll(req.user.id)

    res.json({
      success: true,
      data: { deletedCount: count },
      message: `已删除 ${count} 条通知`,
    })
  } catch (error) {
    res.status(500).json({ error: '清空通知失败' })
  }
}))

router.delete('/clear-read', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const count = await notificationService.deleteRead(req.user.id)

    res.json({
      success: true,
      data: { deletedCount: count },
      message: `已删除 ${count} 条已读通知`,
    })
  } catch (error) {
    res.status(500).json({ error: '清除已读通知失败' })
  }
}))

export default router
