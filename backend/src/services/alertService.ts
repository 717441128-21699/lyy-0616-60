import prisma from '../lib/prisma'
import { PriceAlert, Asset } from '@prisma/client'

export interface CreateAlertData {
  userId: number
  assetId: number
  targetPrice: number
  condition: 'above' | 'below' | 'cross_above' | 'cross_below'
  cooldownHours?: number
}

export interface PriceAlertWithAsset extends PriceAlert {
  asset: Asset
}

export const alertService = {
  async create(data: CreateAlertData): Promise<PriceAlert> {
    const existingAlert = await prisma.priceAlert.findFirst({
      where: {
        userId: data.userId,
        assetId: data.assetId,
        condition: data.condition,
        targetPrice: data.targetPrice,
        active: true,
      },
    })

    if (existingAlert) {
      throw new Error('相同条件的提醒已存在')
    }

    return prisma.priceAlert.create({
      data: {
        userId: data.userId,
        assetId: data.assetId,
        targetPrice: data.targetPrice,
        condition: data.condition,
        cooldownHours: data.cooldownHours ?? 1,
      },
    })
  },

  async getById(alertId: number, userId: number): Promise<PriceAlert | null> {
    return prisma.priceAlert.findFirst({
      where: {
        id: alertId,
        userId,
      },
    })
  },

  async getByIdWithAsset(alertId: number, userId: number): Promise<PriceAlertWithAsset | null> {
    return prisma.priceAlert.findFirst({
      where: {
        id: alertId,
        userId,
      },
      include: {
        asset: true,
      },
    })
  },

  async listByUser(
    userId: number,
    active?: boolean,
    page: number = 1,
    limit: number = 20
  ): Promise<{ alerts: PriceAlertWithAsset[]; total: number; page: number; limit: number }> {
    const skip = (page - 1) * limit
    const where: any = { userId }

    if (active !== undefined) {
      where.active = active
    }

    const [alerts, total] = await Promise.all([
      prisma.priceAlert.findMany({
        where,
        include: {
          asset: true,
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.priceAlert.count({ where }),
    ])

    return {
      alerts,
      total,
      page,
      limit,
    }
  },

  async delete(alertId: number, userId: number): Promise<void> {
    const alert = await prisma.priceAlert.findFirst({
      where: {
        id: alertId,
        userId,
      },
    })

    if (!alert) {
      throw new Error('提醒不存在或无权限删除')
    }

    await prisma.priceAlert.delete({
      where: { id: alertId },
    })
  },

  async toggleActive(alertId: number, userId: number): Promise<PriceAlert> {
    const alert = await prisma.priceAlert.findFirst({
      where: {
        id: alertId,
        userId,
      },
    })

    if (!alert) {
      throw new Error('提醒不存在或无权限修改')
    }

    return prisma.priceAlert.update({
      where: { id: alertId },
      data: { active: !alert.active },
    })
  },

  async update(
    alertId: number,
    userId: number,
    data: Partial<Omit<CreateAlertData, 'userId' | 'assetId'>>
  ): Promise<PriceAlert> {
    const alert = await prisma.priceAlert.findFirst({
      where: {
        id: alertId,
        userId,
      },
    })

    if (!alert) {
      throw new Error('提醒不存在或无权限修改')
    }

    return prisma.priceAlert.update({
      where: { id: alertId },
      data: {
        ...data,
        triggered: false,
        lastTriggeredAt: null,
      },
    })
  },

  async checkCondition(condition: string, currentPrice: number, targetPrice: number, previousPrice?: number): Promise<boolean> {
    switch (condition) {
      case 'above':
        return currentPrice >= targetPrice
      case 'below':
        return currentPrice <= targetPrice
      case 'cross_above':
        return previousPrice !== undefined && previousPrice < targetPrice && currentPrice >= targetPrice
      case 'cross_below':
        return previousPrice !== undefined && previousPrice > targetPrice && currentPrice <= targetPrice
      default:
        return false
    }
  },

  async checkAndTriggerAlerts(assetId: number, currentPrice: number, previousPrice?: number): Promise<Array<{ alert: PriceAlert; asset: Asset }>> {
    const triggeredAlerts: Array<{ alert: PriceAlert; asset: Asset }> = []

    const activeAlerts = await prisma.priceAlert.findMany({
      where: {
        assetId,
        active: true,
        triggered: false,
      },
      include: {
        asset: true,
      },
    })

    for (const alert of activeAlerts) {
      const isTriggered = await this.checkCondition(alert.condition, currentPrice, alert.targetPrice, previousPrice)

      if (isTriggered) {
        const cooldownPassed = !alert.lastTriggeredAt ||
          Date.now() - alert.lastTriggeredAt.getTime() >= alert.cooldownHours * 60 * 60 * 1000

        if (cooldownPassed) {
          await prisma.priceAlert.update({
            where: { id: alert.id },
            data: {
              triggered: true,
              lastTriggeredAt: new Date(),
            },
          })

          triggeredAlerts.push({ alert, asset: alert.asset })
        }
      }
    }

    return triggeredAlerts
  },

  async checkAllAlerts(): Promise<Array<{ alert: PriceAlert; asset: Asset; userId: number }>> {
    const allTriggered: Array<{ alert: PriceAlert; asset: Asset; userId: number }> = []

    const assetsWithAlerts = await prisma.asset.findMany({
      where: {
        priceAlerts: {
          some: {
            active: true,
            triggered: false,
          },
        },
      },
      include: {
        priceAlerts: {
          where: {
            active: true,
            triggered: false,
          },
        },
        priceHistories: {
          orderBy: { timestamp: 'desc' },
          take: 2,
        },
      },
    })

    for (const asset of assetsWithAlerts) {
      const currentPrice = asset.currentPrice
      const previousPrice = asset.priceHistories.length >= 2 ? asset.priceHistories[1].price : undefined

      const triggered = await this.checkAndTriggerAlerts(asset.id, currentPrice, previousPrice)

      for (const item of triggered) {
        allTriggered.push({
          ...item,
          userId: item.alert.userId,
        })
      }
    }

    return allTriggered
  },

  async resetTriggered(alertId: number, userId: number): Promise<PriceAlert> {
    const alert = await prisma.priceAlert.findFirst({
      where: {
        id: alertId,
        userId,
      },
    })

    if (!alert) {
      throw new Error('提醒不存在或无权限修改')
    }

    return prisma.priceAlert.update({
      where: { id: alertId },
      data: {
        triggered: false,
      },
    })
  },

  async deleteByAsset(userId: number, assetId: number): Promise<void> {
    await prisma.priceAlert.deleteMany({
      where: {
        userId,
        assetId,
      },
    })
  },
}

export default alertService
