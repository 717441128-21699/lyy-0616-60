import cron from 'node-cron'
import { updateAllAssetPrices, generateAllHistoricalData } from '../utils/priceSimulator'
import assetService from '../services/assetService'

export interface PriceUpdateResult {
  symbol: string
  oldPrice: number
  newPrice: number
  changePercent: number
  change24h: number
  volume24h: number
}

export class PriceUpdateEngine {
  private task: cron.ScheduledTask | null = null
  private isRunning: boolean = false
  private updateInterval: string = '*/10 * * * * *'

  constructor(interval?: string) {
    if (interval) {
      this.updateInterval = interval
    }
  }

  private async performUpdate(): Promise<PriceUpdateResult[]> {
    if (this.isRunning) {
      console.log('[PriceUpdateEngine] 更新已在进行中，跳过本次执行')
      return []
    }

    this.isRunning = true
    const startTime = Date.now()

    try {
      console.log('[PriceUpdateEngine] 开始更新资产价格...')

      const simulatorUpdates = updateAllAssetPrices()

      const dbUpdates = simulatorUpdates.map(update => ({
        symbol: update.symbol,
        data: {
          currentPrice: update.newPrice,
          change24h: update.change24h,
          volume24h: update.volume24h,
        },
      }))

      await assetService.batchUpdatePrices(dbUpdates)

      const duration = Date.now() - startTime
      console.log(`[PriceUpdateEngine] 价格更新完成，共更新 ${simulatorUpdates.length} 个资产，耗时 ${duration}ms`)

      return simulatorUpdates
    } catch (error) {
      console.error('[PriceUpdateEngine] 价格更新失败:', error)
      return []
    } finally {
      this.isRunning = false
    }
  }

  public start(): void {
    if (this.task) {
      console.log('[PriceUpdateEngine] 引擎已在运行')
      return
    }

    console.log(`[PriceUpdateEngine] 启动价格更新引擎，间隔: ${this.updateInterval}`)

    this.task = cron.schedule(this.updateInterval, async () => {
      await this.performUpdate()
    }, {
      scheduled: true,
      timezone: 'Asia/Shanghai',
    })

    this.task.start()
    this.performUpdate()
  }

  public stop(): void {
    if (this.task) {
      this.task.stop()
      this.task = null
      console.log('[PriceUpdateEngine] 引擎已停止')
    }
  }

  public async triggerUpdate(): Promise<PriceUpdateResult[]> {
    console.log('[PriceUpdateEngine] 手动触发价格更新')
    return this.performUpdate()
  }

  public setInterval(interval: string): void {
    this.updateInterval = interval
    console.log(`[PriceUpdateEngine] 更新间隔已设置为: ${interval}`)

    if (this.task) {
      this.stop()
      this.start()
    }
  }

  public getStatus(): {
    isRunning: boolean
    isActive: boolean
    updateInterval: string
  } {
    return {
      isRunning: this.isRunning,
      isActive: this.task !== null,
      updateInterval: this.updateInterval,
    }
  }

  public async initializeHistoricalData(days: number = 30): Promise<void> {
    console.log(`[PriceUpdateEngine] 开始生成 ${days} 天的历史数据...`)
    try {
      generateAllHistoricalData(days)

      const simulatorAssets = require('../utils/priceSimulator').getAllAssets()
      for (const asset of simulatorAssets) {
        const dbAsset = await assetService.getBySymbol(asset.symbol)
        if (dbAsset) {
          const history = require('../utils/priceSimulator').getPriceHistory(asset.symbol)
          for (const point of history) {
            await require('../lib/prisma').default.priceHistory.create({
              data: {
                assetId: dbAsset.id,
                price: point.price,
                volume: point.volume,
                timestamp: point.timestamp,
              },
            }).catch(() => {})
          }
        }
      }
      console.log('[PriceUpdateEngine] 历史数据初始化完成')
    } catch (error) {
      console.error('[PriceUpdateEngine] 历史数据初始化失败:', error)
    }
  }
}

export const priceUpdateEngine = new PriceUpdateEngine()

export function startPriceUpdateEngine(): PriceUpdateEngine {
  priceUpdateEngine.start()
  return priceUpdateEngine
}

export function stopPriceUpdateEngine(): void {
  priceUpdateEngine.stop()
}

export default priceUpdateEngine
