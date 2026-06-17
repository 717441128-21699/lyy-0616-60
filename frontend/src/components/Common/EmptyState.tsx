import React from 'react'
import { Empty, Button } from 'antd'
import type { ButtonProps } from 'antd/es/button'
import type { EmptyProps } from 'antd/es/empty'

export interface EmptyStateProps extends EmptyProps {
  title?: string
  description?: string
  actionText?: string
  onAction?: () => void
  actionType?: ButtonProps['type']
  style?: React.CSSProperties
  icon?: React.ReactNode
}

const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionText,
  onAction,
  actionType = 'primary',
  style,
  icon,
  ...emptyProps
}) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '60px 20px',
        ...style
      }}
    >
      {icon && <div style={{ marginBottom: 16 }}>{icon}</div>}
      <Empty
        description={
          <div style={{ marginTop: 16 }}>
            {title && (
              <div style={{ fontSize: 16, fontWeight: 500, color: 'rgba(0, 0, 0, 0.85)', marginBottom: 8 }}>
                {title}
              </div>
            )}
            {description && (
              <div style={{ fontSize: 14, color: 'rgba(0, 0, 0, 0.45)' }}>
                {description}
              </div>
            )}
          </div>
        }
        {...emptyProps}
      >
        {actionText && onAction && (
          <Button type={actionType} onClick={onAction}>
            {actionText}
          </Button>
        )}
      </Empty>
    </div>
  )
}

export default EmptyState
