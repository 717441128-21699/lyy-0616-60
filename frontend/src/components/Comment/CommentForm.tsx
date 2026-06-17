import React, { useState, useEffect } from 'react'
import { Form, Input, Button, Space, Segmented, Card, message, Typography, Tag } from 'antd'
import {
  SendOutlined,
  RiseOutlined,
  FallOutlined,
  DollarOutlined,
  WarningOutlined
} from '@ant-design/icons'
import NumberDisplay from '../Common/NumberDisplay'
import { SENTIMENT_LABELS, SENTIMENT_COLORS, MAX_COMMENT_LENGTH } from '../../utils/constants'
import { formatPrice } from '../../utils/format'
import commentService from '../../services/commentService'
import useAuthStore from '../../store/authStore'
import type { SentimentType, Asset, CreateCommentRequest, CommentWithUser } from '../../types'

const { TextArea } = Input
const { Text } = Typography

export interface CommentFormProps {
  asset: Asset
  onSuccess?: (comment: CommentWithUser) => void
  onCancel?: () => void
  replyTo?: CommentWithUser
  showPriceInfo?: boolean
  style?: React.CSSProperties
  className?: string
}

interface FormValues {
  content: string
  sentiment: SentimentType
}

const sentimentOptions = [
  {
    label: (
      <Space>
        <RiseOutlined style={{ color: SENTIMENT_COLORS.positive }} />
        <span>看涨</span>
      </Space>
    ),
    value: 'positive' as SentimentType
  },
  {
    label: (
      <Space>
        <DollarOutlined style={{ color: SENTIMENT_COLORS.neutral }} />
        <span>中性</span>
      </Space>
    ),
    value: 'neutral' as SentimentType
  },
  {
    label: (
      <Space>
        <FallOutlined style={{ color: SENTIMENT_COLORS.negative }} />
        <span>看跌</span>
      </Space>
    ),
    value: 'negative' as SentimentType
  }
]

const CommentForm: React.FC<CommentFormProps> = ({
  asset,
  onSuccess,
  onCancel,
  replyTo,
  showPriceInfo = true,
  style,
  className
}) => {
  const [form] = Form.useForm<FormValues>()
  const [loading, setLoading] = useState(false)
  const [contentLength, setContentLength] = useState(0)
  const { isAuthenticated, user } = useAuthStore()

  useEffect(() => {
    form.resetFields()
    form.setFieldsValue({
      sentiment: 'neutral'
    })
    setContentLength(0)
  }, [asset, replyTo, form])

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setContentLength(e.target.value.length)
  }

  const handleSubmit = async (values: FormValues) => {
    if (!isAuthenticated) {
      message.warning('请先登录后再发表评论')
      return
    }

    if (!values.content.trim()) {
      message.warning('请输入评论内容')
      return
    }

    try {
      setLoading(true)
      const request: CreateCommentRequest = {
        assetId: asset.id,
        content: values.content.trim(),
        sentiment: values.sentiment
      }

      const comment = await commentService.createComment(request)
      message.success('评论发表成功')
      form.resetFields()
      setContentLength(0)

      if (onSuccess) {
        onSuccess(comment)
      }
    } catch (error) {
      console.error('Submit failed:', error)
      message.error('评论发表失败')
    } finally {
      setLoading(false)
    }
  }

  const getRemainingChars = () => {
    return MAX_COMMENT_LENGTH - contentLength
  }

  const isNearLimit = getRemainingChars() < 50
  const isOverLimit = getRemainingChars() < 0

  if (!isAuthenticated) {
    return (
      <Card
        style={{
          borderRadius: 12,
          textAlign: 'center',
          padding: '20px 0',
          ...style
        }}
        className={className}
      >
        <Space direction="vertical" size={8}>
          <WarningOutlined style={{ fontSize: 24, color: '#faad14' }} />
          <Text type="secondary">请登录后发表您的观点</Text>
        </Space>
      </Card>
    )
  }

  return (
    <Card
      style={{ borderRadius: 12, ...style }}
      className={className}
      title={
        <Space>
          <span style={{ fontSize: 16, fontWeight: 600 }}>
            {replyTo ? '回复评论' : '发表评论'}
          </span>
          {replyTo && (
            <Tag style={{ margin: 0 }}>
              回复 @{replyTo.user.username}
            </Tag>
          )}
        </Space>
      }
      extra={
        showPriceInfo && (
          <Space>
            <Text type="secondary">当前价格:</Text>
            <NumberDisplay
              value={asset.currentPrice}
              type="price"
              prefix="$"
              style={{ fontWeight: 'bold', fontSize: 16 }}
            />
            {asset.change24h !== null && asset.change24h !== undefined && (
              <NumberDisplay value={asset.change24h} type="change" />
            )}
          </Space>
        )
      }
    >
      {replyTo && (
        <div
          style={{
            padding: 12,
            backgroundColor: '#f5f5f5',
            borderRadius: 8,
            marginBottom: 16,
            borderLeft: `3px solid ${SENTIMENT_COLORS[replyTo.sentiment]}`
          }}
        >
          <Space align="center" style={{ marginBottom: 4 }}>
            <Text strong>{replyTo.user.username}</Text>
            <Tag color={SENTIMENT_COLORS[replyTo.sentiment]} style={{ margin: 0 }}>
              {SENTIMENT_LABELS[replyTo.sentiment]}
            </Tag>
            {replyTo.priceAtComment !== null && replyTo.priceAtComment !== undefined && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                ${formatPrice(replyTo.priceAtComment)}
              </Text>
            )}
          </Space>
          <Text type="secondary" style={{ fontSize: 13 }}>
            "{replyTo.content.slice(0, 100)}
            {replyTo.content.length > 100 && '...'}"
          </Text>
        </div>
      )}

      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{ sentiment: 'neutral' }}
      >
        <Form.Item
          name="sentiment"
          label={
            <Space>
              <span>市场观点</span>
              <Text type="secondary" style={{ fontSize: 12, fontWeight: 'normal' }}>
                选择您对该资产的看法
              </Text>
            </Space>
          }
          rules={[{ required: true, message: '请选择市场观点' }]}
        >
          <Segmented
            options={sentimentOptions}
            size="large"
            style={{ width: '100%' }}
          />
        </Form.Item>

        <Form.Item
          name="content"
          label={
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
              <span>评论内容</span>
              <span
                style={{
                  fontSize: 12,
                  color: isOverLimit
                    ? '#ff4d4f'
                    : isNearLimit
                    ? '#faad14'
                    : 'rgba(0, 0, 0, 0.45)',
                  fontWeight: isOverLimit ? 'bold' : 'normal'
                }}
              >
                {contentLength} / {MAX_COMMENT_LENGTH}
              </span>
            </div>
          }
          rules={[
            { required: true, message: '请输入评论内容' },
            {
              max: MAX_COMMENT_LENGTH,
              message: `评论内容不能超过 ${MAX_COMMENT_LENGTH} 个字符`
            },
            {
              validator: (_, value) => {
                if (value && !value.trim()) {
                  return Promise.reject('评论内容不能为空')
                }
                return Promise.resolve()
              }
            }
          ]}
        >
          <TextArea
            rows={4}
            placeholder={`分享您对 ${asset.symbol?.toUpperCase()} 的看法、分析或交易策略...`}
            showCount={false}
            onChange={handleContentChange}
            maxLength={MAX_COMMENT_LENGTH}
            style={{ resize: 'vertical' }}
          />
        </Form.Item>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 8
          }}
        >
          <Space>
            {user && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                发表为: <Text strong>{user.username}</Text>
              </Text>
            )}
          </Space>
          <Space>
            {onCancel && (
              <Button onClick={onCancel} disabled={loading}>
                取消
              </Button>
            )}
            <Button
              type="primary"
              htmlType="submit"
              icon={<SendOutlined />}
              loading={loading}
              disabled={isOverLimit || contentLength === 0}
            >
              {replyTo ? '发送回复' : '发表评论'}
            </Button>
          </Space>
        </div>

        <div
          style={{
            marginTop: 16,
            padding: 12,
            backgroundColor: '#fafafa',
            borderRadius: 8,
            fontSize: 12,
            color: '#999'
          }}
        >
          <div style={{ marginBottom: 4 }}>
            <strong>提示：</strong>
          </div>
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            <li>发表评论时，系统将自动记录当前价格，便于后续追踪您的观点准确性</li>
            <li>请遵守社区规范，文明发言，禁止发布广告、恶意攻击或虚假信息</li>
            <li>所有评论仅代表作者个人观点，不构成投资建议</li>
          </ul>
        </div>
      </Form>
    </Card>
  )
}

export default CommentForm
