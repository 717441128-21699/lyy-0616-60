import prisma from '../lib/prisma'
import { Notification } from '@prisma/client'
import nodemailer from 'nodemailer'

export type NotificationType = 'price_alert' | 'portfolio_update' | 'system' | 'comment' | 'watchlist'

export interface CreateNotificationData {
  userId: number
  type: NotificationType
  title: string
  message: string
}

const EMAIL_HOST = process.env.EMAIL_HOST || 'smtp.gmail.com'
const EMAIL_PORT = parseInt(process.env.EMAIL_PORT || '587')
const EMAIL_USER = process.env.EMAIL_USER || ''
const EMAIL_PASS = process.env.EMAIL_PASS || ''
const EMAIL_FROM = process.env.EMAIL_FROM || 'noreply@example.com'

const getTransporter = () => {
  if (!EMAIL_USER || !EMAIL_PASS) {
    return null
  }

  return nodemailer.createTransport({
    host: EMAIL_HOST,
    port: EMAIL_PORT,
    secure: EMAIL_PORT === 465,
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS,
    },
  })
}

export const notificationService = {
  async create(data: CreateNotificationData): Promise<Notification> {
    return prisma.notification.create({
      data: {
        userId: data.userId,
        type: data.type,
        title: data.title,
        message: data.message,
      },
    })
  },

  async createMany(notifications: CreateNotificationData[]): Promise<Notification[]> {
    const created: Notification[] = []

    for (const notification of notifications) {
      const result = await this.create(notification)
      created.push(result)
    }

    return created
  },

  async getById(notificationId: number, userId: number): Promise<Notification | null> {
    return prisma.notification.findFirst({
      where: {
        id: notificationId,
        userId,
      },
    })
  },

  async listByUser(
    userId: number,
    read?: boolean,
    type?: NotificationType,
    page: number = 1,
    limit: number = 20
  ): Promise<{ notifications: Notification[]; total: number; page: number; limit: number }> {
    const skip = (page - 1) * limit
    const where: any = { userId }

    if (read !== undefined) {
      where.read = read
    }

    if (type) {
      where.type = type
    }

    const [notifications, total] = await Promise.all([
      prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.notification.count({ where }),
    ])

    return {
      notifications,
      total,
      page,
      limit,
    }
  },

  async markAsRead(notificationId: number, userId: number): Promise<Notification> {
    const notification = await prisma.notification.findFirst({
      where: {
        id: notificationId,
        userId,
      },
    })

    if (!notification) {
      throw new Error('通知不存在或无权限修改')
    }

    return prisma.notification.update({
      where: { id: notificationId },
      data: { read: true },
    })
  },

  async markAllAsRead(userId: number): Promise<number> {
    const result = await prisma.notification.updateMany({
      where: {
        userId,
        read: false,
      },
      data: { read: true },
    })

    return result.count
  },

  async delete(notificationId: number, userId: number): Promise<void> {
    const notification = await prisma.notification.findFirst({
      where: {
        id: notificationId,
        userId,
      },
    })

    if (!notification) {
      throw new Error('通知不存在或无权限删除')
    }

    await prisma.notification.delete({
      where: { id: notificationId },
    })
  },

  async deleteAll(userId: number): Promise<number> {
    const result = await prisma.notification.deleteMany({
      where: { userId },
    })

    return result.count
  },

  async deleteRead(userId: number): Promise<number> {
    const result = await prisma.notification.deleteMany({
      where: {
        userId,
        read: true,
      },
    })

    return result.count
  },

  async getUnreadCount(userId: number, type?: NotificationType): Promise<number> {
    const where: any = {
      userId,
      read: false,
    }

    if (type) {
      where.type = type
    }

    return prisma.notification.count({ where })
  },

  async getStats(userId: number): Promise<{
    total: number
    unread: number
    byType: Record<NotificationType, { total: number; unread: number }>
  }> {
    const types: NotificationType[] = ['price_alert', 'portfolio_update', 'system', 'comment', 'watchlist']

    const [total, unread] = await Promise.all([
      prisma.notification.count({ where: { userId } }),
      prisma.notification.count({ where: { userId, read: false } }),
    ])

    const byType: Record<string, { total: number; unread: number }> = {}

    for (const type of types) {
      const [typeTotal, typeUnread] = await Promise.all([
        prisma.notification.count({ where: { userId, type } }),
        prisma.notification.count({ where: { userId, type, read: false } }),
      ])
      byType[type] = { total: typeTotal, unread: typeUnread }
    }

    return {
      total,
      unread,
      byType: byType as Record<NotificationType, { total: number; unread: number }>,
    }
  },

  async sendPriceAlert(userId: number, assetSymbol: string, assetName: string, condition: string, targetPrice: number, currentPrice: number): Promise<Notification> {
    const conditionText: Record<string, string> = {
      above: '上涨至',
      below: '下跌至',
      cross_above: '向上突破',
      cross_below: '向下跌破',
    }

    const title = `价格提醒: ${assetSymbol}`
    const message = `${assetName} (${assetSymbol}) 已${conditionText[condition] || condition} $${targetPrice.toFixed(2)}，当前价格: $${currentPrice.toFixed(2)}`

    return this.create({
      userId,
      type: 'price_alert',
      title,
      message,
    })
  },

  async sendPortfolioUpdate(userId: number, message: string): Promise<Notification> {
    return this.create({
      userId,
      type: 'portfolio_update',
      title: '投资组合更新',
      message,
    })
  },

  async sendSystemNotification(userId: number, title: string, message: string): Promise<Notification> {
    return this.create({
      userId,
      type: 'system',
      title,
      message,
    })
  },

  async sendCommentReply(userId: number, commenterName: string, assetSymbol: string): Promise<Notification> {
    return this.create({
      userId,
      type: 'comment',
      title: '新评论回复',
      message: `${commenterName} 回复了你在 ${assetSymbol} 的评论`,
    })
  },

  async sendWatchlistAlert(userId: number, assetSymbol: string, changePercent: number): Promise<Notification> {
    const direction = changePercent >= 0 ? '上涨' : '下跌'
    const absChange = Math.abs(changePercent).toFixed(2)

    return this.create({
      userId,
      type: 'watchlist',
      title: `自选股异动: ${assetSymbol}`,
      message: `${assetSymbol} ${direction} ${absChange}%`,
    })
  },

  async sendEmail(to: string, subject: string, html: string): Promise<boolean> {
    const transporter = getTransporter()

    if (!transporter) {
      console.warn('Email transport not configured, skipping email send')
      return false
    }

    try {
      await transporter.sendMail({
        from: EMAIL_FROM,
        to,
        subject,
        html,
      })
      return true
    } catch (error) {
      console.error('Failed to send email:', error)
      return false
    }
  },

  async sendPriceAlertEmail(to: string, assetSymbol: string, assetName: string, condition: string, targetPrice: number, currentPrice: number): Promise<boolean> {
    const conditionText: Record<string, string> = {
      above: '上涨至',
      below: '下跌至',
      cross_above: '向上突破',
      cross_below: '向下跌破',
    }

    const subject = `价格提醒: ${assetSymbol} 已${conditionText[condition] || condition}目标价格`
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>🔔 价格提醒触发</h2>
        <p>尊敬的用户，</p>
        <p>您设置的价格提醒已触发：</p>
        <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin: 0 0 10px 0;">${assetName} (${assetSymbol})</h3>
          <p><strong>提醒条件：</strong>${conditionText[condition] || condition} $${targetPrice.toFixed(2)}</p>
          <p><strong>当前价格：</strong>$${currentPrice.toFixed(2)}</p>
          <p><strong>触发时间：</strong>${new Date().toLocaleString()}</p>
        </div>
        <p>登录账户查看详情。</p>
        <hr />
        <p style="color: #888; font-size: 12px;">这是系统自动发送的邮件，请不要直接回复。</p>
      </div>
    `

    return this.sendEmail(to, subject, html)
  },

  async getLatest(userId: number, limit: number = 5): Promise<Notification[]> {
    return prisma.notification.findMany({
      where: { userId },
      take: limit,
      orderBy: { createdAt: 'desc' },
    })
  },
}

export default notificationService
