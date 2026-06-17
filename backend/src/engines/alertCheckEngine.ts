import cron from 'node-cron'
import alertService from '../services/alertService'
import notificationService from '../services/notificationService'
import userService from '../services/userService'
import { PriceAlert, Asset } from '@prisma/client'

export interface TriggeredAlertResult {
  alert: PriceAlert
  asset: Asset
  userId: number
  notificationId?: number
  emailSent?: boolean
}

export class AlertCheckEngine {
  private task: cron.ScheduledTask | null = null
  private isRunning: boolean = false
  private checkInterval: string = '*/30 * * * * *'

  constructor(interval?: string) {
    if (interval) {
      this.checkInterval = interval
    }
  }

  private async performCheck(): Promise<TriggeredAlertResult[]> {
    if (this.isRunning) {
      console.log('[AlertCheckEngine] 检查已在进行中，跳过本次执行')
      return []
    }

    this.isRunning = true
    const startTime = Date.now()
    const results: TriggeredAlertResult[] = []

    try {
      console.log('[AlertCheckEngine] 开始检查价格提醒...')

      const triggeredAlerts = await alertService.checkAllAlerts()

      console.log(`[AlertCheckEngine] 发现 ${triggeredAlerts.length} 个触发的提醒`)

      for (const item of triggeredAlerts) {
        const result: TriggeredAlertResult = {
          alert: item.alert,
          asset: item.asset,
          userId: item.userId,
        }

        try {
          const notification = await notificationService.sendPriceAlert(
            item.userId,
            item.asset.symbol,
            item.asset.name,
            item.alert.condition,
            item.alert.targetPrice,
            item.asset.currentPrice
          )
          result.notificationId = notification.id

          const user = await userService.getById(item.userId)
          if (user && (user as any).email) {
            const emailSent = await notificationService.sendPriceAlertEmail(
              (user as any).email,
              item.asset.symbol,
              item.asset.name,
              item.alert.condition,
              item.alert.targetPrice,
              item.asset.currentPrice
            )
            result.emailSent = emailSent
          }

          console.log(`[AlertCheckEngine] 提醒已发送: ${item.asset.symbol} - ${item.alert.condition} $${item.alert.targetPrice}`)
        } catch (error) {
          console.error(`[AlertCheckEngine] 发送提醒失败 (alertId: ${item.alert.id}):`, error)
        }

        results.push(result)
      }

      const duration = Date.now() - startTime
      console.log(`[AlertCheckEngine] 提醒检查完成，共触发 ${results.length} 个提醒，耗时 ${duration}ms`)

      return results
    } catch (error) {
      console.error('[AlertCheckEngine] 检查价格提醒失败:', error)
      return results
    } finally {
      this.isRunning = false
    }
  }

  public start(): void {
    if (this.task) {
      console.log('[AlertCheckEngine] 引擎已在运行')
      return
    }

    console.log(`[AlertCheckEngine] 启动提醒检查引擎，间隔: ${this.checkInterval}`)

    this.task = cron.schedule(this.checkInterval, async () => {
      await this.performCheck()
    }, {
      scheduled: true,
      timezone: 'Asia/Shanghai',
    })

    this.task.start()
  }

  public stop(): void {
    if (this.task) {
      this.task.stop()
      this.task = null
      console.log('[AlertCheckEngine] 引擎已停止')
    }
  }

  public async triggerCheck(): Promise<TriggeredAlertResult[]> {
    console.log('[AlertCheckEngine] 手动触发提醒检查')
    return this.performCheck()
  }

  public setInterval(interval: string): void {
    this.checkInterval = interval
    console.log(`[AlertCheckEngine] 检查间隔已设置为: ${interval}`)

    if (this.task) {
      this.stop()
      this.start()
    }
  }

  public getStatus(): {
    isRunning: boolean
    isActive: boolean
    checkInterval: string
  } {
    return {
      isRunning: this.isRunning,
      isActive: this.task !== null,
      checkInterval: this.checkInterval,
    }
  }

  public async checkAssetAlerts(assetId: number): Promise<TriggeredAlertResult[]> {
    console.log(`[AlertCheckEngine] 检查资产 ${assetId} 的提醒`)

    const results: TriggeredAlertResult[] = []

    try {
      const { prisma } = await import('../utils/prisma')

      const asset = await prisma.asset.findUnique({
        where: { id: assetId },
        include: {
          priceHistories: {
            orderBy: { timestamp: 'desc' },
            take: 2,
          },
        },
      })

      if (!asset) {
        throw new Error('资产不存在')
      }

      const currentPrice = asset.currentPrice
      const previousPrice = asset.priceHistories.length >= 2 ? asset.priceHistories[1].price : undefined

      const triggered = await alertService.checkAndTriggerAlerts(assetId, currentPrice, previousPrice)

      for (const item of triggered) {
        const result: TriggeredAlertResult = {
          alert: item.alert,
          asset: item.asset,
          userId: item.alert.userId,
        }

        try {
          const notification = await notificationService.sendPriceAlert(
            item.alert.userId,
            item.asset.symbol,
            item.asset.name,
            item.alert.condition,
            item.alert.targetPrice,
            item.asset.currentPrice
          )
          result.notificationId = notification.id
        } catch (error) {
          console.error(`[AlertCheckEngine] 发送提醒失败:`, error)
        }

        results.push(result)
      }

      return results
    } catch (error) {
      console.error('[AlertCheckEngine] 检查资产提醒失败:', error)
      return results
    }
  }

  public async resetAllTriggeredAlerts(): Promise<number> {
    console.log('[AlertCheckEngine] 重置所有已触发的提醒')

    try {
      const { prisma } = await import('../utils/prisma')

      const result = await prisma.priceAlert.updateMany({
        where: { triggered: true },
        data: { triggered: false },
      })

      console.log(`[AlertCheckEngine] 已重置 ${result.count} 个提醒`)
      return result.count
    } catch (error) {
      console.error('[AlertCheckEngine] 重置提醒失败:', error)
      return 0
    }
  }

  public async getActiveAlertsCount(): Promise<number> {
    try {
      const { prisma } = await import('../utils/prisma')

      return await prisma.priceAlert.count({
        where: { active: true, triggered: false },
      })
    } catch (error) {
      console.error('[AlertCheckEngine] 获取活跃提醒数量失败:', error)
      return 0
    }
  }
}

export const alertCheckEngine = new AlertCheckEngine()

export function startAlertCheckEngine(): AlertCheckEngine {
  alertCheckEngine.start()
  return alertCheckEngine
}

export function stopAlertCheckEngine(): void {
  alertCheckEngine.stop()
}

export async function startAllEngines(): Promise<{
  priceEngine: AlertCheckEngine
  alertEngine: AlertCheckEngine
}> {
  const { priceUpdateEngine } = await import('./priceUpdateEngine')
  priceUpdateEngine.start()
  alertCheckEngine.start()

  return {
    priceEngine: priceUpdateEngine as unknown as AlertCheckEngine,
    alertEngine: alertCheckEngine,
  }
}

export async function stopAllEngines(): Promise<void> {
  const { priceUpdateEngine } = await import('./priceUpdateEngine')
  priceUpdateEngine.stop()
  alertCheckEngine.stop()
}

export default alertCheckEngine
