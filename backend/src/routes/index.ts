import { Router } from 'express'
import authRoutes from './authRoutes'
import assetRoutes from './assetRoutes'
import alertRoutes from './alertRoutes'
import portfolioRoutes from './portfolioRoutes'
import watchlistRoutes from './watchlistRoutes'
import commentRoutes from './commentRoutes'
import notificationRoutes from './notificationRoutes'
import marketRoutes from './marketRoutes'

const router = Router()

router.get('/health', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    },
  })
})

router.use('/auth', authRoutes)
router.use('/assets', assetRoutes)
router.use('/alerts', alertRoutes)
router.use('/portfolio', portfolioRoutes)
router.use('/watchlist', watchlistRoutes)
router.use('/comments', commentRoutes)
router.use('/notifications', notificationRoutes)
router.use('/market', marketRoutes)

export interface RouteInfo {
  path: string
  method: string
  description: string
  authRequired: boolean
}

export const routeInfo: RouteInfo[] = [
  { path: '/api/health', method: 'GET', description: '健康检查', authRequired: false },
  { path: '/api/auth/register', method: 'POST', description: '用户注册', authRequired: false },
  { path: '/api/auth/login', method: 'POST', description: '用户登录', authRequired: false },
  { path: '/api/auth/me', method: 'GET', description: '获取当前用户信息', authRequired: true },
  { path: '/api/auth/profile', method: 'PUT', description: '更新个人资料', authRequired: true },
  { path: '/api/auth/refresh-token', method: 'POST', description: '刷新访问令牌', authRequired: true },
  { path: '/api/assets', method: 'GET', description: '获取资产列表', authRequired: false },
  { path: '/api/assets/search', method: 'GET', description: '搜索资产', authRequired: false },
  { path: '/api/assets/:id', method: 'GET', description: '获取资产详情', authRequired: false },
  { path: '/api/assets/symbol/:symbol', method: 'GET', description: '通过代码获取资产', authRequired: false },
  { path: '/api/assets/:id/price-history', method: 'GET', description: '获取价格历史', authRequired: false },
  { path: '/api/assets/top/gainers', method: 'GET', description: '获取涨幅榜', authRequired: false },
  { path: '/api/assets/top/losers', method: 'GET', description: '获取跌幅榜', authRequired: false },
  { path: '/api/alerts', method: 'POST', description: '创建价格提醒', authRequired: true },
  { path: '/api/alerts', method: 'GET', description: '获取价格提醒列表', authRequired: true },
  { path: '/api/alerts/:id', method: 'GET', description: '获取价格提醒详情', authRequired: true },
  { path: '/api/alerts/:id', method: 'PUT', description: '更新价格提醒', authRequired: true },
  { path: '/api/alerts/:id', method: 'DELETE', description: '删除价格提醒', authRequired: true },
  { path: '/api/alerts/:id/toggle', method: 'PATCH', description: '切换提醒状态', authRequired: true },
  { path: '/api/alerts/:id/reset', method: 'PATCH', description: '重置提醒触发状态', authRequired: true },
  { path: '/api/alerts/asset/:assetId', method: 'DELETE', description: '删除某资产的所有提醒', authRequired: true },
  { path: '/api/portfolio', method: 'POST', description: '添加到投资组合', authRequired: true },
  { path: '/api/portfolio', method: 'GET', description: '获取投资组合', authRequired: true },
  { path: '/api/portfolio/detailed', method: 'GET', description: '获取详细投资组合', authRequired: true },
  { path: '/api/portfolio/stats', method: 'GET', description: '获取投资组合统计', authRequired: true },
  { path: '/api/portfolio/allocation', method: 'GET', description: '获取资产配置', authRequired: true },
  { path: '/api/portfolio/asset/:assetId', method: 'GET', description: '获取某资产持仓', authRequired: true },
  { path: '/api/portfolio/:id', method: 'GET', description: '获取持仓详情', authRequired: true },
  { path: '/api/portfolio/:id', method: 'PUT', description: '更新持仓', authRequired: true },
  { path: '/api/portfolio/:id/adjust', method: 'PATCH', description: '调整持仓数量', authRequired: true },
  { path: '/api/portfolio/:id', method: 'DELETE', description: '删除持仓', authRequired: true },
  { path: '/api/portfolio/asset/:assetId', method: 'DELETE', description: '删除某资产持仓', authRequired: true },
  { path: '/api/watchlist', method: 'POST', description: '添加到自选', authRequired: true },
  { path: '/api/watchlist/toggle', method: 'POST', description: '切换自选状态', authRequired: true },
  { path: '/api/watchlist/batch', method: 'POST', description: '批量添加自选', authRequired: true },
  { path: '/api/watchlist', method: 'GET', description: '获取自选列表', authRequired: true },
  { path: '/api/watchlist/with-prices', method: 'GET', description: '获取带价格的自选', authRequired: true },
  { path: '/api/watchlist/stats', method: 'GET', description: '获取自选统计', authRequired: true },
  { path: '/api/watchlist/best-performer', method: 'GET', description: '获取最佳表现', authRequired: true },
  { path: '/api/watchlist/worst-performer', method: 'GET', description: '获取最差表现', authRequired: true },
  { path: '/api/watchlist/check/:assetId', method: 'GET', description: '检查自选状态', authRequired: true },
  { path: '/api/watchlist/:id', method: 'DELETE', description: '删除自选', authRequired: true },
  { path: '/api/watchlist/asset/:assetId', method: 'DELETE', description: '删除某资产自选', authRequired: true },
  { path: '/api/watchlist/batch', method: 'DELETE', description: '批量删除自选', authRequired: true },
  { path: '/api/watchlist/clear', method: 'DELETE', description: '清空自选', authRequired: true },
  { path: '/api/comments', method: 'POST', description: '发表评论', authRequired: true },
  { path: '/api/comments/asset/:assetId', method: 'GET', description: '获取资产评论', authRequired: false },
  { path: '/api/comments/asset/:assetId/sentiment', method: 'GET', description: '获取情绪统计', authRequired: false },
  { path: '/api/comments/asset/:assetId/price-impact', method: 'GET', description: '获取价格影响', authRequired: false },
  { path: '/api/comments/asset/:assetId/count', method: 'GET', description: '获取评论数量', authRequired: false },
  { path: '/api/comments/user/:userId', method: 'GET', description: '获取用户评论', authRequired: false },
  { path: '/api/comments/recent', method: 'GET', description: '获取最新评论', authRequired: false },
  { path: '/api/comments/:id', method: 'GET', description: '获取评论详情', authRequired: false },
  { path: '/api/comments/:id', method: 'PUT', description: '更新评论', authRequired: true },
  { path: '/api/comments/:id', method: 'DELETE', description: '删除评论', authRequired: true },
  { path: '/api/notifications', method: 'GET', description: '获取通知列表', authRequired: true },
  { path: '/api/notifications/unread-count', method: 'GET', description: '获取未读数量', authRequired: true },
  { path: '/api/notifications/stats', method: 'GET', description: '获取通知统计', authRequired: true },
  { path: '/api/notifications/latest', method: 'GET', description: '获取最新通知', authRequired: true },
  { path: '/api/notifications/:id', method: 'GET', description: '获取通知详情', authRequired: true },
  { path: '/api/notifications/:id/read', method: 'PATCH', description: '标记为已读', authRequired: true },
  { path: '/api/notifications/read-all', method: 'PATCH', description: '全部标记已读', authRequired: true },
  { path: '/api/notifications/:id', method: 'DELETE', description: '删除通知', authRequired: true },
  { path: '/api/notifications/clear', method: 'DELETE', description: '清空通知', authRequired: true },
  { path: '/api/notifications/clear-read', method: 'DELETE', description: '清除已读通知', authRequired: true },
  { path: '/api/market/summary', method: 'GET', description: '获取市场概览', authRequired: false },
  { path: '/api/market/indices', method: 'GET', description: '获取市场指数', authRequired: false },
  { path: '/api/market/gainers', method: 'GET', description: '获取涨幅榜', authRequired: false },
  { path: '/api/market/losers', method: 'GET', description: '获取跌幅榜', authRequired: false },
  { path: '/api/market/most-active', method: 'GET', description: '获取最活跃', authRequired: false },
  { path: '/api/market/by-market-cap', method: 'GET', description: '获取市值排行', authRequired: false },
  { path: '/api/market/trending', method: 'GET', description: '获取热门资产', authRequired: false },
  { path: '/api/market/heatmap', method: 'GET', description: '获取热力图数据', authRequired: false },
  { path: '/api/market/sector-performance', method: 'GET', description: '获取板块表现', authRequired: false },
  { path: '/api/market/simulate-update', method: 'POST', description: '触发价格模拟更新', authRequired: false },
  { path: '/api/market/simulator/assets', method: 'GET', description: '获取模拟器资产', authRequired: false },
]

export {
  authRoutes,
  assetRoutes,
  alertRoutes,
  portfolioRoutes,
  watchlistRoutes,
  commentRoutes,
  notificationRoutes,
  marketRoutes,
}

export default router
