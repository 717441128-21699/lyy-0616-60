import prisma from '../lib/prisma'
import { Comment, User, Asset } from '@prisma/client'

export interface CreateCommentData {
  userId: number
  assetId: number
  content: string
  sentiment?: 'bullish' | 'bearish' | 'neutral'
}

export interface CommentWithRelations extends Comment {
  user: Pick<User, 'id' | 'username' | 'avatar'>
  asset: Pick<Asset, 'id' | 'symbol' | 'name' | 'imageUrl'>
}

export const commentService = {
  async create(data: CreateCommentData): Promise<Comment> {
    const asset = await prisma.asset.findUnique({
      where: { id: data.assetId },
    })

    if (!asset) {
      throw new Error('资产不存在')
    }

    return prisma.comment.create({
      data: {
        userId: data.userId,
        assetId: data.assetId,
        content: data.content,
        sentiment: data.sentiment ?? 'neutral',
        priceAtComment: asset.currentPrice,
      },
    })
  },

  async getById(commentId: number): Promise<Comment | null> {
    return prisma.comment.findUnique({
      where: { id: commentId },
    })
  },

  async getByIdWithRelations(commentId: number): Promise<CommentWithRelations | null> {
    return prisma.comment.findUnique({
      where: { id: commentId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
        asset: {
          select: {
            id: true,
            symbol: true,
            name: true,
            imageUrl: true,
          },
        },
      },
    })
  },

  async listByAsset(
    assetId: number,
    page: number = 1,
    limit: number = 20
  ): Promise<{ comments: CommentWithRelations[]; total: number; page: number; limit: number }> {
    const skip = (page - 1) * limit

    const [comments, total] = await Promise.all([
      prisma.comment.findMany({
        where: { assetId },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              avatar: true,
            },
          },
          asset: {
            select: {
              id: true,
              symbol: true,
              name: true,
              imageUrl: true,
            },
          },
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.comment.count({ where: { assetId } }),
    ])

    return {
      comments,
      total,
      page,
      limit,
    }
  },

  async listByUser(
    userId: number,
    page: number = 1,
    limit: number = 20
  ): Promise<{ comments: CommentWithRelations[]; total: number; page: number; limit: number }> {
    const skip = (page - 1) * limit

    const [comments, total] = await Promise.all([
      prisma.comment.findMany({
        where: { userId },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              avatar: true,
            },
          },
          asset: {
            select: {
              id: true,
              symbol: true,
              name: true,
              imageUrl: true,
            },
          },
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.comment.count({ where: { userId } }),
    ])

    return {
      comments,
      total,
      page,
      limit,
    }
  },

  async update(
    commentId: number,
    userId: number,
    content: string,
    sentiment?: 'bullish' | 'bearish' | 'neutral'
  ): Promise<Comment> {
    const comment = await prisma.comment.findFirst({
      where: {
        id: commentId,
        userId,
      },
    })

    if (!comment) {
      throw new Error('评论不存在或无权限修改')
    }

    return prisma.comment.update({
      where: { id: commentId },
      data: {
        content,
        sentiment: sentiment ?? comment.sentiment,
      },
    })
  },

  async delete(commentId: number, userId: number): Promise<void> {
    const comment = await prisma.comment.findFirst({
      where: {
        id: commentId,
        userId,
      },
    })

    if (!comment) {
      throw new Error('评论不存在或无权限删除')
    }

    await prisma.comment.delete({
      where: { id: commentId },
    })
  },

  async getSentimentStats(assetId: number): Promise<{
    positive: number
    negative: number
    neutral: number
    total: number
    sentimentScore: number
  }> {
    const comments = await prisma.comment.findMany({
      where: { assetId },
      select: { sentiment: true },
    })

    let positive = 0
    let negative = 0
    let neutral = 0

    for (const comment of comments) {
      switch (comment.sentiment) {
        case 'bullish':
          positive++
          break
        case 'bearish':
          negative++
          break
        default:
          neutral++
      }
    }

    const total = comments.length
    const sentimentScore = total > 0 ? (positive - negative) / total : 0

    return {
      positive,
      negative,
      neutral,
      total,
      sentimentScore,
    }
  },

  async getPriceImpact(assetId: number, days: number = 7): Promise<Array<{
    date: string
    avgPrice: number
    commentCount: number
    avgSentiment: number
  }>> {
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)

    const comments = await prisma.comment.findMany({
      where: {
        assetId,
        createdAt: {
          gte: startDate,
        },
      },
      select: {
        createdAt: true,
        priceAtComment: true,
        sentiment: true,
      },
    })

    const dailyData: { [key: string]: { prices: number[]; sentiments: number[]; count: number } } = {}

    for (const comment of comments) {
      const dateKey = comment.createdAt.toISOString().split('T')[0]

      if (!dailyData[dateKey]) {
        dailyData[dateKey] = { prices: [], sentiments: [], count: 0 }
      }

      dailyData[dateKey].prices.push(comment.priceAtComment ?? 0)
      dailyData[dateKey].count++

      const sentimentValue = comment.sentiment === 'bullish' ? 1 : comment.sentiment === 'bearish' ? -1 : 0
      dailyData[dateKey].sentiments.push(sentimentValue)
    }

    return Object.entries(dailyData)
      .map(([date, data]) => ({
        date,
        avgPrice: data.prices.length > 0 ? data.prices.reduce((a, b) => a + b, 0) / data.prices.length : 0,
        commentCount: data.count,
        avgSentiment: data.sentiments.length > 0 ? data.sentiments.reduce((a, b) => a + b, 0) / data.sentiments.length : 0,
      }))
      .sort((a, b) => a.date.localeCompare(b.date))
  },

  async countByAsset(assetId: number): Promise<number> {
    return prisma.comment.count({
      where: { assetId },
    })
  },

  async countByUser(userId: number): Promise<number> {
    return prisma.comment.count({
      where: { userId },
    })
  },

  async getRecentComments(limit: number = 10): Promise<CommentWithRelations[]> {
    return prisma.comment.findMany({
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
        asset: {
          select: {
            id: true,
            symbol: true,
            name: true,
            imageUrl: true,
          },
        },
      },
      take: limit,
      orderBy: { createdAt: 'desc' },
    })
  },
}

export default commentService
