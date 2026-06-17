import { Router, Request, Response } from 'express'
import { authenticateToken, requireAuth, AuthRequest, optionalAuth, isAuthRequest } from '../middleware/auth'
import commentService from '../services/commentService'

const router = Router()

router.post('/', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const { assetId, content, sentiment } = req.body

    if (!assetId || !content) {
      res.status(400).json({ error: '请提供资产ID和评论内容' })
      return
    }

    if (content.trim().length === 0) {
      res.status(400).json({ error: '评论内容不能为空' })
      return
    }

    const validSentiments = ['bullish', 'bearish', 'neutral']
    if (sentiment && !validSentiments.includes(sentiment)) {
      res.status(400).json({ error: '无效的情绪类型' })
      return
    }

    const comment = await commentService.create({
      userId: req.user.id,
      assetId: parseInt(assetId, 10),
      content: content.trim(),
      sentiment: sentiment as 'bullish' | 'bearish' | 'neutral' | undefined,
    })

    const commentWithRelations = await commentService.getByIdWithRelations(comment.id)

    res.status(201).json({
      success: true,
      data: commentWithRelations,
      message: '评论发布成功',
    })
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message })
    } else {
      res.status(500).json({ error: '发布评论失败' })
    }
  }
}))

router.get('/asset/:assetId', optionalAuth, async (req: Request, res: Response) => {
  try {
    const assetId = parseInt(req.params.assetId, 10)
    const { page, limit } = req.query

    if (isNaN(assetId)) {
      res.status(400).json({ error: '无效的资产ID' })
      return
    }

    const pageNum = page ? parseInt(page as string, 10) : 1
    const limitNum = limit ? parseInt(limit as string, 10) : 20

    const result = await commentService.listByAsset(assetId, pageNum, limitNum)

    res.json({
      success: true,
      data: {
        comments: result.comments,
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: Math.ceil(result.total / result.limit),
      },
    })
  } catch (error) {
    res.status(500).json({ error: '获取评论列表失败' })
  }
})

router.get('/asset/:assetId/sentiment', async (req: Request, res: Response) => {
  try {
    const assetId = parseInt(req.params.assetId, 10)

    if (isNaN(assetId)) {
      res.status(400).json({ error: '无效的资产ID' })
      return
    }

    const stats = await commentService.getSentimentStats(assetId)

    res.json({
      success: true,
      data: stats,
    })
  } catch (error) {
    res.status(500).json({ error: '获取情绪统计失败' })
  }
})

router.get('/asset/:assetId/price-impact', async (req: Request, res: Response) => {
  try {
    const assetId = parseInt(req.params.assetId, 10)
    const { days } = req.query

    if (isNaN(assetId)) {
      res.status(400).json({ error: '无效的资产ID' })
      return
    }

    const daysNum = days ? parseInt(days as string, 10) : 7
    const data = await commentService.getPriceImpact(assetId, daysNum)

    res.json({
      success: true,
      data,
    })
  } catch (error) {
    res.status(500).json({ error: '获取价格影响数据失败' })
  }
})

router.get('/user/:userId', async (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.params.userId, 10)
    const { page, limit } = req.query

    if (isNaN(userId)) {
      res.status(400).json({ error: '无效的用户ID' })
      return
    }

    const pageNum = page ? parseInt(page as string, 10) : 1
    const limitNum = limit ? parseInt(limit as string, 10) : 20

    const result = await commentService.listByUser(userId, pageNum, limitNum)

    res.json({
      success: true,
      data: {
        comments: result.comments,
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: Math.ceil(result.total / result.limit),
      },
    })
  } catch (error) {
    res.status(500).json({ error: '获取用户评论失败' })
  }
})

router.get('/recent', async (req: Request, res: Response) => {
  try {
    const { limit } = req.query
    const limitNum = limit ? parseInt(limit as string, 10) : 10

    const comments = await commentService.getRecentComments(limitNum)

    res.json({
      success: true,
      data: comments,
    })
  } catch (error) {
    res.status(500).json({ error: '获取最新评论失败' })
  }
})

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const commentId = parseInt(req.params.id, 10)

    if (isNaN(commentId)) {
      res.status(400).json({ error: '无效的评论ID' })
      return
    }

    const comment = await commentService.getByIdWithRelations(commentId)

    if (!comment) {
      res.status(404).json({ error: '评论不存在' })
      return
    }

    res.json({
      success: true,
      data: comment,
    })
  } catch (error) {
    res.status(500).json({ error: '获取评论详情失败' })
  }
})

router.put('/:id', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const commentId = parseInt(req.params.id, 10)
    const { content, sentiment } = req.body

    if (isNaN(commentId)) {
      res.status(400).json({ error: '无效的评论ID' })
      return
    }

    if (!content || content.trim().length === 0) {
      res.status(400).json({ error: '评论内容不能为空' })
      return
    }

    const validSentiments = ['bullish', 'bearish', 'neutral']
    if (sentiment && !validSentiments.includes(sentiment)) {
      res.status(400).json({ error: '无效的情绪类型' })
      return
    }

    const comment = await commentService.update(
      commentId,
      req.user.id,
      content.trim(),
      sentiment as 'bullish' | 'bearish' | 'neutral' | undefined
    )

    const commentWithRelations = await commentService.getByIdWithRelations(comment.id)

    res.json({
      success: true,
      data: commentWithRelations,
      message: '评论更新成功',
    })
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message })
    } else {
      res.status(500).json({ error: '更新评论失败' })
    }
  }
}))

router.delete('/:id', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const commentId = parseInt(req.params.id, 10)

    if (isNaN(commentId)) {
      res.status(400).json({ error: '无效的评论ID' })
      return
    }

    await commentService.delete(commentId, req.user.id)

    res.json({
      success: true,
      message: '评论删除成功',
    })
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message })
    } else {
      res.status(500).json({ error: '删除评论失败' })
    }
  }
}))

router.get('/asset/:assetId/count', async (req: Request, res: Response) => {
  try {
    const assetId = parseInt(req.params.assetId, 10)

    if (isNaN(assetId)) {
      res.status(400).json({ error: '无效的资产ID' })
      return
    }

    const count = await commentService.countByAsset(assetId)

    res.json({
      success: true,
      data: { count },
    })
  } catch (error) {
    res.status(500).json({ error: '获取评论数量失败' })
  }
})

export default router
