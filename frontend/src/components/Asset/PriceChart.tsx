import React, { useMemo, useState } from 'react'
import { Card, Segmented, Space } from 'antd'
import ReactECharts from 'echarts-for-react'
import type { EChartsOption } from 'echarts'
import type { TimeRange, HistoricalPricePoint } from '../../types'
import { TIME_RANGE_LABELS, PRICE_CHANGE_COLORS } from '../../utils/constants'
import { formatPrice, formatDateTimeShort } from '../../utils/format'
import Loading from '../Common/Loading'
import EmptyState from '../Common/EmptyState'

export interface PriceChartProps {
  data: HistoricalPricePoint[]
  loading?: boolean
  timeRange?: TimeRange
  onTimeRangeChange?: (range: TimeRange) => void
  assetName?: string
  height?: number
  showTimeRangeSelector?: boolean
  style?: React.CSSProperties
}

const timeRangeOptions: Array<{ label: string; value: TimeRange }> = [
  { label: TIME_RANGE_LABELS['24h'], value: '24h' },
  { label: TIME_RANGE_LABELS['7d'], value: '7d' },
  { label: TIME_RANGE_LABELS['30d'], value: '30d' },
  { label: TIME_RANGE_LABELS['1y'], value: '1y' },
  { label: TIME_RANGE_LABELS['all'], value: 'all' }
]

const PriceChart: React.FC<PriceChartProps> = ({
  data,
  loading = false,
  timeRange: controlledTimeRange,
  onTimeRangeChange,
  assetName,
  height = 400,
  showTimeRangeSelector = true,
  style
}) => {
  const [internalTimeRange, setInternalTimeRange] = useState<TimeRange>('24h')
  const timeRange = controlledTimeRange || internalTimeRange

  const handleTimeRangeChange = (range: TimeRange) => {
    if (onTimeRangeChange) {
      onTimeRangeChange(range)
    } else {
      setInternalTimeRange(range)
    }
  }

  const chartOption = useMemo<EChartsOption>(() => {
    if (!data || data.length === 0) {
      return {}
    }

    const sortedData = [...data].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    )

    const dates = sortedData.map((item) => formatDateTimeShort(item.timestamp))
    const prices = sortedData.map((item) => item.price)
    const volumes = sortedData.map((item) => item.volume || 0)

    const firstPrice = prices[0] || 0
    const lastPrice = prices[prices.length - 1] || 0
    const isPositive = lastPrice >= firstPrice
    const lineColor = isPositive ? PRICE_CHANGE_COLORS.up : PRICE_CHANGE_COLORS.down

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross'
        },
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderColor: '#e8e8e8',
        borderWidth: 1,
        textStyle: {
          color: '#333'
        },
        formatter: (params: unknown) => {
          const p = params as Array<{ axisValue: string; data: number; seriesName: string }>
          if (!p || p.length === 0) return ''
          const price = p[0]
          return `
            <div style="padding: 8px;">
              <div style="font-weight: bold; margin-bottom: 8px;">${price.axisValue}</div>
              <div style="color: ${lineColor};">
                <span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: ${lineColor}; margin-right: 8px;"></span>
                价格: <strong>$${formatPrice(price.data)}</strong>
              </div>
              ${p[1] ? `
              <div style="margin-top: 4px; color: #666;">
                <span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: #1890ff; margin-right: 8px;"></span>
                成交量: ${p[1].data.toLocaleString()}
              </div>` : ''}
            </div>
          `
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '10%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: dates,
        axisLine: {
          lineStyle: {
            color: '#e8e8e8'
          }
        },
        axisLabel: {
          color: '#666',
          fontSize: 11
        },
        axisTick: {
          show: false
        }
      },
      yAxis: [
        {
          type: 'value',
          position: 'right',
          axisLine: {
            show: false
          },
          axisTick: {
            show: false
          },
          axisLabel: {
            color: '#666',
            fontSize: 11,
            formatter: (value: number) => `$${formatPrice(value)}`
          },
          splitLine: {
            lineStyle: {
              color: '#f0f0f0',
              type: 'dashed'
            }
          }
        },
        {
          type: 'value',
          position: 'left',
          show: volumes.some((v) => v > 0),
          axisLine: {
            show: false
          },
          axisTick: {
            show: false
          },
          axisLabel: {
            color: '#666',
            fontSize: 11,
            formatter: (value: number) =>
              value >= 1000000000
                ? `${(value / 1000000000).toFixed(1)}B`
                : value >= 1000000
                ? `${(value / 1000000).toFixed(1)}M`
                : value >= 1000
                ? `${(value / 1000).toFixed(1)}K`
                : value.toString()
          },
          splitLine: {
            show: false
          }
        }
      ],
      dataZoom: [
        {
          type: 'inside',
          start: 0,
          end: 100
        }
      ],
      series: [
        {
          name: '价格',
          type: 'line',
          smooth: true,
          symbol: 'none',
          sampling: 'lttb',
          itemStyle: {
            color: lineColor
          },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                {
                  offset: 0,
                  color: `${lineColor}30`
                },
                {
                  offset: 1,
                  color: `${lineColor}05`
                }
              ]
            }
          },
          lineStyle: {
            width: 2,
            color: lineColor
          },
          data: prices,
          yAxisIndex: 0
        },
        {
          name: '成交量',
          type: 'bar',
          data: volumes,
          yAxisIndex: 1,
          itemStyle: {
            color: '#1890ff20'
          },
          barWidth: '60%',
          show: volumes.some((v) => v > 0)
        }
      ]
    }
  }, [data])

  if (loading) {
    return (
      <Card style={{ height, ...style }} bodyStyle={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loading text="加载图表数据..." />
      </Card>
    )
  }

  if (!data || data.length === 0) {
    return (
      <Card style={{ height, ...style }} bodyStyle={{ height: '100%' }}>
        <EmptyState
          title="暂无价格数据"
          description="当前时间段内没有价格数据，请尝试选择其他时间范围"
        />
      </Card>
    )
  }

  return (
    <Card
      style={{ borderRadius: 12, ...style }}
      title={
        <Space style={{ width: '100%', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 16, fontWeight: 600 }}>
            {assetName ? `${assetName} 价格走势` : '价格走势'}
          </span>
          {showTimeRangeSelector && (
            <Segmented
              size="small"
              options={timeRangeOptions}
              value={timeRange}
              onChange={(value) => handleTimeRangeChange(value as TimeRange)}
            />
          )}
        </Space>
      }
    >
      <ReactECharts
        option={chartOption}
        style={{ height: height - 80 }}
        opts={{ renderer: 'canvas' }}
        notMerge={true}
        lazyUpdate={true}
      />
    </Card>
  )
}

export default PriceChart
