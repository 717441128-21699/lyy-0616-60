import React, { useState } from 'react'
import { List, Avatar, Button, Space, Tag, Tooltip, Typography, message, Popconfirm } from 'antd'
import {
  LikeOutlined,
  LikeFilled,
  DislikeOutlined,
  DislikeFilled,
  DeleteOutlined,
  RiseOutlined,
  FallOutlined,
  DollarOutlined,
  MessageOutlined
} from '@ant-design/icons'
import EmptyState from '../Common/EmptyState'
import Loading from '../Common/Loading'
import {
  SENTIMENT_LABELS,
  SENTIMENT_COLORS,
  PRICE_CHANGE_COLORS
} from '../../utils/constants'
import {
  formatSymbol,
  formatRelativeTime,
  formatDate,
  formatPrice,
  truncateText
} from '../../utils/format'
import commentService from '../../services/commentService'
import useAuthStore from '../../store/authStore'
import type { CommentWithUser, SentimentType } from '../../types'
import type { ListProps } from 'antd/es/list'

const { Text, Paragraph } = Typography

export interface CommentListProps {
  comments: CommentWithUser[]
  loading?: boolean
  onRefresh?: () => void
  showActions?: boolean
  pagination?: ListProps<CommentWithUser>['pagination']
  onReply?: (comment: CommentWithUser) => void
  style?: React.CSSProperties
  className?: string
}

interface CommentActionState {
  likeCount: number
  dislikeCount: number
  userAction: 'like' | 'dislike' | null
}

const CommentList: React.FC<CommentListProps> = ({
  comments,
  loading = false,
  onRefresh,
  showActions = true,
  pagination = { pageSize: 10, showSizeChanger: true, showTotal: (total) => `共 ${total} 条评论` },
  onReply,
  style,
  className
}) => {
  const { user } = useAuthStore()
  const [actionStates, setActionStates] = useState<Record<number, CommentActionState>>({})
  const [actionLoading, setActionLoading] = useState<number | null>(null)

  const getSentimentIcon = (sentiment: SentimentType) => {
    switch (sentiment) {
      case 'positive':
        return <RiseOutlined style={{ color: SENTIMENT_COLORS.positive }} />
      case 'negative':
        return <FallOutlined style={{ color: SENTIMENT_COLORS.negative }} />
      case 'neutral':
      default:
        return <DollarOutlined style={{ color: SENTIMENT_COLORS.neutral }} />
    }
  }

  const getSentimentBgColor = (sentiment: SentimentType) => {
    return `${SENTIMENT_COLORS[sentiment]}15`
  }

  const handleLike = async (comment: CommentWithUser) => {
    const currentState = actionStates[comment.id] || {
      likeCount: 0,
      dislikeCount: 0,
      userAction: null
    }

    if (currentState.userAction === 'like') {
      return
    }

    try {
      setActionLoading(comment.id)
      await commentService.likeComment(comment.id)
      setActionStates((prev) => ({
        ...prev,
        [comment.id]: {
          likeCount: currentState.likeCount + 1,
          dislikeCount: currentState.userAction === 'dislike' ? currentState.dislikeCount - 1 : currentState.dislikeCount,
          userAction: 'like'
        }
      }))
    } catch (error) {
      console.error('Like failed:', error)
      message.error('点赞失败')
    } finally {
      setActionLoading(null)
    }
  }

  const handleDislike = async (comment: CommentWithUser) => {
    const currentState = actionStates[comment.id] || {
      likeCount: 0,
      dislikeCount: 0,
      userAction: null
    }

    if (currentState.userAction === 'dislike') {
      return
    }

    try {
      setActionLoading(comment.id)
      await commentService.dislikeComment(comment.id)
      setActionStates((prev) => ({
        ...prev,
        [comment.id]: {
          likeCount: currentState.userAction === 'like' ? currentState.likeCount - 1 : currentState.likeCount,
          dislikeCount: currentState.dislikeCount + 1,
          userAction: 'dislike'
        }
      }))
    } catch (error) {
      console.error('Dislike failed:', error)
      message.error('操作失败')
    } finally {
      setActionLoading(null)
    }
  }

  const handleDelete = async (commentId: number) => {
    try {
      setActionLoading(commentId)
      await commentService.deleteComment(commentId)
      message.success('评论已删除')
      if (onRefresh) {
        onRefresh()
      }
    } catch (error) {
      console.error('Delete failed:', error)
      message.error('删除失败')
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) {
    return <Loading text="加载评论..." />
  }

  if (!comments || comments.length === 0) {
    return (
      <EmptyState
        title="暂无评论"
        description="成为第一个发表观点的人，分享您对市场的看法"
        actionText="发表评论"
        onAction={() => {}}
      />
    )
  }

  return (
    <div style={style} className={className}>
      <List<CommentWithUser>
        dataSource={comments}
        pagination={pagination}
        loading={loading}
        renderItem={(comment) => {
          const state = actionStates[comment.id] || {
            likeCount: 0,
            dislikeCount: 0,
            userAction: null
          }
          const isOwner = user && user.id === comment.userId

          return (
            <List.Item
              key={comment.id}
              style={{
                padding: 20,
                borderRadius: 12,
                marginBottom: 12,
                backgroundColor: '#fff',
                boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
                border: `1px solid ${getSentimentBgColor(comment.sentiment)}`,
                borderLeft: `4px solid ${SENTIMENT_COLORS[comment.sentiment]}`
              }}
            >
              <List.Item.Meta
                avatar={
                  <Avatar
                    size={48}
                    src={comment.user.avatar || undefined}
                    style={{ backgroundColor: '#1890ff20', color: '#1890ff' }}
                  >
                    {comment.user.username?.charAt(0).toUpperCase()}
                  </Avatar>
                }
                title={
                  <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                    <Space align="center">
                      <span style={{ fontWeight: 500, fontSize: 15 }}>
                        {formatSymbol(comment.user.username)}
                      </span>
                      <Tag
                        color={SENTIMENT_COLORS[comment.sentiment]}
                        icon={getSentimentIcon(comment.sentiment)}
                        style={{ borderRadius: 12, padding: '0 10px' }}
                      >
                        {SENTIMENT_LABELS[comment.sentiment]}
                      </Tag>
                      {comment.priceAtComment !== null && comment.priceAtComment !== undefined && (
                        <Tag style={{ borderRadius: 12, padding: '0 10px' }}>
                          <DollarOutlined style={{ marginRight: 4 }} />
                          ${formatPrice(comment.priceAtComment)}
                        </Tag>
                      )}
                    </Space>
                    <Tooltip title={formatDate(comment.createdAt)}>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {formatRelativeTime(comment.createdAt)}
                      </Text>
                    </Tooltip>
                  </Space>
                }
                description={
                  <div style={{ marginTop: 8 }}>
                    <Paragraph
                      style={{
                        margin: 0,
                        fontSize: 14,
                        lineHeight: 1.7,
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word'
                      }}
                    >
                      {truncateText(comment.content, 500)}
                    </Paragraph>

                    {comment.updatedAt !== comment.createdAt && (
                      <Text type="secondary" style={{ fontSize: 11, fontStyle: 'italic' }}>
                        (已编辑 {formatRelativeTime(comment.updatedAt)})
                      </Text>
                    )}

                    {showActions && (
                      <Space style={{ marginTop: 12 }} size={16}>
                        <Button
                          type="text"
                          size="small"
                          icon={state.userAction === 'like' ? <LikeFilled style={{ color: PRICE_CHANGE_COLORS.up }} /> : <LikeOutlined />}
                          onClick={() => handleLike(comment)}
                          loading={actionLoading === comment.id && state.userAction !== 'dislike'}
                          style={{
                            color: state.userAction === 'like' ? PRICE_CHANGE_COLORS.up : undefined,
                            padding: '4px 8px'
                          }}
                        >
                          {state.likeCount > 0 && state.likeCount}
                        </Button>

                        <Button
                          type="text"
                          size="small"
                          icon={state.userAction === 'dislike' ? <DislikeFilled style={{ color: PRICE_CHANGE_COLORS.down }} /> : <DislikeOutlined />}
                          onClick={() => handleDislike(comment)}
                          loading={actionLoading === comment.id && state.userAction !== 'like'}
                          style={{
                            color: state.userAction === 'dislike' ? PRICE_CHANGE_COLORS.down : undefined,
                            padding: '4px 8px'
                          }}
                        >
                          {state.dislikeCount > 0 && state.dislikeCount}
                        </Button>

                        {onReply && (
                          <Button
                            type="text"
                            size="small"
                            icon={<MessageOutlined />}
                            onClick={() => onReply(comment)}
                            style={{ padding: '4px 8px' }}
                          >
                            回复
                          </Button>
                        )}

                        {isOwner && (
                          <Popconfirm
                            title="确定删除此评论？"
                            description="删除后无法恢复"
                            onConfirm={() => handleDelete(comment.id)}
                            okText="删除"
                            cancelText="取消"
                            okButtonProps={{ danger: true }}
                          >
                            <Button
                              type="text"
                              danger
                              size="small"
                              icon={<DeleteOutlined />}
                              loading={actionLoading === comment.id}
                              style={{ padding: '4px 8px' }}
                            >
                              删除
                            </Button>
                          </Popconfirm>
                        )}
                      </Space>
                    )}
                  </div>
                }
              />
            </List.Item>
          )
        }}
      />
    </div>
  )
}

export default CommentList
