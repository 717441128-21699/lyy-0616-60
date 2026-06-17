import React from 'react'
import { Typography } from 'antd'
import { getPriceChangeColor, formatPrice, formatPriceChange, formatPercent } from '../../utils/format'
import type { ReactNode } from 'react'

const { Text } = Typography

export interface NumberDisplayProps {
  value: number | undefined | null
  type?: 'price' | 'change' | 'percent' | 'plain'
  prefix?: string
  suffix?: string
  decimals?: number
  showColor?: boolean
  style?: React.CSSProperties
  className?: string
  emptyText?: ReactNode
}

const NumberDisplay: React.FC<NumberDisplayProps> = ({
  value,
  type = 'plain',
  prefix = '',
  suffix = '',
  decimals,
  showColor = true,
  style,
  className,
  emptyText = '--'
}) => {
  const isEmpty = value === undefined || value === null || isNaN(value)

  if (isEmpty) {
    return (
      <Text style={style} className={className}>
        {emptyText}
      </Text>
    )
  }

  let displayText = ''
  let color = 'inherit'

  switch (type) {
    case 'price':
      displayText = decimals !== undefined ? value.toFixed(decimals) : formatPrice(value)
      break
    case 'change':
      displayText = formatPriceChange(value)
      if (showColor) {
        color = getPriceChangeColor(value)
      }
      break
    case 'percent':
      displayText = decimals !== undefined 
        ? `${value >= 0 ? '+' : ''}${value.toFixed(decimals)}%` 
        : formatPercent(value)
      if (showColor) {
        color = getPriceChangeColor(value)
      }
      break
    case 'plain':
    default:
      displayText = decimals !== undefined 
        ? value.toFixed(decimals) 
        : value.toString()
      break
  }

  return (
    <Text style={{ ...style, color }} className={className}>
      {prefix}
      {displayText}
      {suffix}
    </Text>
  )
}

export default NumberDisplay
