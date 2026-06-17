import React from 'react'
import { Spin } from 'antd'
import type { SpinProps } from 'antd/es/spin'

export interface LoadingProps extends SpinProps {
  text?: string
  fullscreen?: boolean
  style?: React.CSSProperties
}

const Loading: React.FC<LoadingProps> = ({
  text = '加载中...',
  fullscreen = false,
  style,
  ...spinProps
}) => {
  if (fullscreen) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(255, 255, 255, 0.8)',
          zIndex: 9999,
          ...style
        }}
      >
        <Spin size="large" tip={text} {...spinProps} />
      </div>
    )
  }

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '40px 20px',
        ...style
      }}
    >
      <Spin tip={text} {...spinProps} />
    </div>
  )
}

export default Loading
