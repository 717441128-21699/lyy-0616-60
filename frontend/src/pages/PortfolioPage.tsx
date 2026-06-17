import React, { useEffect, useState, useCallback } from 'react'
import { Row, Col, Card, Button, Space, Typography, message, Modal, Form, Input, InputNumber, Select, Tabs } from 'antd'
import { PlusOutlined, ReloadOutlined, PieChartOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { PortfolioTable, Loading, EmptyState, NumberDisplay } from '../components'
import portfolioService from '../services/portfolioService'
import assetService from '../services/assetService'
import { formatSymbol, formatPrice } from '../utils/format'
import type { PortfolioWithValue, PortfolioWithAsset, CreatePortfolioRequest, PortfolioStats, AllocationItem, Asset } from '../types'
import ReactECharts from 'echarts-for-react'
import type { EChartsOption } from 'echarts'

const { Text } = Typography
const { Option } = Select

const PortfolioPage: React.FC = () => {
  const navigate = useNavigate()
  const [form] = Form.useForm()

  const [portfolio, setPortfolio] = useState<PortfolioWithValue[]>([])
  const [stats, setStats] = useState<PortfolioStats | null>(null)
  const [allocation, setAllocation] = useState<AllocationItem[]>([])
  const [allAssets, setAllAssets] = useState<Asset[]>([])
  const [loading, setLoading] = useState(true)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingItem, setEditingItem] = useState<PortfolioWithAsset | null>(null)
  const [activeTab, setActiveTab] = useState('list')
  const [bestPerformer, setBestPerformer] = useState<PortfolioWithValue | null>(null)
  const [worstPerformer, setWorstPerformer] = useState<PortfolioWithValue | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [portfolioRes, statsRes, allocationRes, assetsRes] = await Promise.all([
        portfolioService.getDetailedPortfolio(),
        portfolioService.getPortfolioStats(),
        portfolioService.getPortfolioAllocation(),
        assetService.getAssets({ limit: 100 })
      ])
      
      const portfolioData = portfolioRes || []
      setPortfolio(portfolioData)
      setStats(statsRes)
      setAllocation(allocationRes)
      setAllAssets(assetsRes.assets || assetsRes.data || assetsRes.items || [])
      
      if (portfolioData.length > 0) {
        const sortedByProfit = [...portfolioData].sort(
          (a, b) => (b.profitLossPercent || 0) - (a.profitLossPercent || 0)
        )
        setBestPerformer(sortedByProfit[0] || null)
        setWorstPerformer(sortedByProfit[sortedByProfit.length - 1] || null)
      } else {
        setBestPerformer(null)
        setWorstPerformer(null)
      }
    } catch (error) {
      console.error('Load portfolio failed:', error)
      message.error('加载投资组合失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleAdd = () => {
    setEditingItem(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEdit = (item: PortfolioWithAsset) => {
    setEditingItem(item)
    form.setFieldsValue({
      assetId: item.assetId,
      quantity: item.quantity,
      avgCost: item.avgCost,
      notes: item.notes || ''
    })
    setModalVisible(true)
  }

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      
      if (editingItem) {
        await portfolioService.updatePortfolio(editingItem.id, {
          quantity: values.quantity,
          avgCost: values.avgCost,
          notes: values.notes
        })
        message.success('持仓更新成功')
      } else {
        const request: CreatePortfolioRequest = {
          assetId: values.assetId,
          quantity: values.quantity,
          avgCost: values.avgCost,
          notes: values.notes
        }
        await portfolioService.addToPortfolio(request)
        message.success('持仓添加成功')
      }
      
      setModalVisible(false)
      loadData()
    } catch (error) {
      console.error('Submit failed:', error)
      message.error(editingItem ? '更新失败' : '添加失败')
    }
  }

  const handleViewDetail = (item: PortfolioWithValue) => {
    navigate(`/asset/${item.assetId}`)
  }

  const chartOption: EChartsOption = {
    tooltip: {
      trigger: 'item',
      formatter: (params: unknown) => {
        const p = params as { name: string; value: number; percent: number }
        return `${p.name}: $${formatPrice(p.value)} (${p.percent}%)`
      }
    },
    legend: {
      orient: 'vertical',
      left: 'left',
      top: 'center'
    },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        center: ['60%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 10,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          show: true,
          formatter: '{b}: {d}%'
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 16,
            fontWeight: 'bold'
          }
        },
        data: allocation.map(item => ({
          name: formatSymbol(item.symbol),
          value: item.value,
          itemStyle: { color: item.color }
        }))
      }
    ]
  }

  if (loading) {
    return <Loading text="加载投资组合..." />
  }

  const tabItems = [
    {
      key: 'list',
      label: '持仓列表',
      children: (
        <PortfolioTable
          data={portfolio}
          loading={loading}
          stats={{
            totalValue: stats?.totalValue ?? 0,
            totalCost: stats?.totalCost ?? 0,
            totalProfitLoss: stats?.totalProfitLoss ?? 0,
            totalProfitLossPercent: stats?.totalProfitLossPercent ?? 0,
            bestPerformer,
            worstPerformer,
          }}
          onEdit={handleEdit}
          onViewDetail={handleViewDetail}
          onAdd={handleAdd}
          onRefresh={loadData}
          showActions={true}
          showSummary={true}
        />
      )
    },
    {
      key: 'allocation',
      label: '资产配置',
      children: (
        <Card>
          {allocation.length > 0 ? (
            <Row gutter={[16, 16]}>
              <Col xs={24} lg={16}>
                <Card title="资产分布" style={{ height: '100%' }}>
                  <ReactECharts
                    option={chartOption}
                    style={{ height: 400 }}
                    opts={{ renderer: 'canvas' }}
                  />
                </Card>
              </Col>
              <Col xs={24} lg={8}>
                <Card title="配置详情" style={{ height: '100%' }}>
                  <Space direction="vertical" size={16} style={{ width: '100%' }}>
                    {allocation.map((item) => (
                      <div key={item.assetId}>
                        <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                          <Space>
                            <div
                              style={{
                                width: 12,
                                height: 12,
                                borderRadius: '50%',
                                backgroundColor: item.color
                              }}
                            />
                            <Text strong>{formatSymbol(item.symbol)}</Text>
                            <Text type="secondary">{item.name}</Text>
                          </Space>
                          <Space direction="vertical" size={0} style={{ alignItems: 'flex-end' }}>
                            <NumberDisplay value={item.value} type="price" prefix="$" style={{ fontWeight: 500 }} />
                            <Text type="secondary" style={{ fontSize: 12 }}>{item.percentage.toFixed(2)}%</Text>
                          </Space>
                        </Space>
                      </div>
                    ))}
                  </Space>
                </Card>
              </Col>
            </Row>
          ) : (
            <EmptyState
              title="暂无资产配置数据"
              description="添加持仓后即可查看资产配置分布"
              actionText="添加持仓"
              onAction={handleAdd}
              icon={<PieChartOutlined style={{ fontSize: 48, color: '#722ed1' }} />}
            />
          )}
        </Card>
      )
    }
  ]

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 className="page-title">投资组合</h1>
          <p className="page-description">管理您的投资持仓，追踪盈亏表现和资产配置</p>
        </div>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            添加持仓
          </Button>
          <Button icon={<ReloadOutlined />} onClick={loadData}>
            刷新
          </Button>
        </Space>
      </div>

      {stats && (
        <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
          <Col xs={12} sm={6}>
            <div className="stat-card stat-card-info">
              <Text style={{ fontSize: 14, opacity: 0.9 }}>总资产</Text>
              <div style={{ fontSize: 24, fontWeight: 'bold', marginTop: 8 }}>
                <NumberDisplay value={stats.totalValue} type="price" prefix="$" />
              </div>
            </div>
          </Col>
          <Col xs={12} sm={6}>
            <div className="stat-card">
              <Text style={{ fontSize: 14, opacity: 0.9 }}>总成本</Text>
              <div style={{ fontSize: 24, fontWeight: 'bold', marginTop: 8 }}>
                <NumberDisplay value={stats.totalCost} type="price" prefix="$" />
              </div>
            </div>
          </Col>
          <Col xs={12} sm={6}>
            <div className={`stat-card ${stats.totalProfitLoss >= 0 ? 'stat-card-success' : 'stat-card-warning'}`}>
              <Text style={{ fontSize: 14, opacity: 0.9 }}>总盈亏</Text>
              <div style={{ fontSize: 24, fontWeight: 'bold', marginTop: 8 }}>
                {stats.totalProfitLoss >= 0 ? '+' : ''}
                <NumberDisplay value={stats.totalProfitLoss} type="price" prefix="$" />
              </div>
            </div>
          </Col>
          <Col xs={12} sm={6}>
            <div className={`stat-card ${stats.totalProfitLossPercent >= 0 ? 'stat-card-success' : 'stat-card-warning'}`}>
              <Text style={{ fontSize: 14, opacity: 0.9 }}>收益率</Text>
              <div style={{ fontSize: 24, fontWeight: 'bold', marginTop: 8 }}>
                {stats.totalProfitLossPercent >= 0 ? '+' : ''}
                <NumberDisplay value={stats.totalProfitLossPercent} type="percent" />
              </div>
            </div>
          </Col>
        </Row>
      )}

      <Card style={{ padding: 0 }} bodyStyle={{ padding: 0 }}>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={tabItems}
          style={{ padding: '0 24px' }}
        />
      </Card>

      <Modal
        title={editingItem ? '编辑持仓' : '添加持仓'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={handleSubmit}
        width={520}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="assetId"
            label="选择资产"
            rules={[{ required: true, message: '请选择资产' }]}
          >
            <Select
              placeholder="搜索并选择资产"
              showSearch
              optionFilterProp="children"
              filterOption={(input, option) =>
                String(option?.label ?? '').toLowerCase().includes(input.toLowerCase())
              }
              disabled={!!editingItem}
            >
              {allAssets.map(asset => (
                <Option key={asset.id} label={`${formatSymbol(asset.symbol)} - ${asset.name}`}>
                  {formatSymbol(asset.symbol)} - {asset.name}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="quantity"
                label="持仓数量"
                rules={[
                  { required: true, message: '请输入持仓数量' },
                  { type: 'number', min: 0, message: '数量必须大于0' }
                ]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  placeholder="输入数量"
                  step="any"
                  min={0}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="avgCost"
                label="平均成本 (USD)"
                rules={[
                  { required: true, message: '请输入平均成本' },
                  { type: 'number', min: 0, message: '成本必须大于0' }
                ]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  placeholder="输入成本"
                  step="any"
                  min={0}
                  prefix="$"
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="notes"
            label="备注"
          >
            <Input.TextArea
              rows={3}
              placeholder="添加备注信息..."
              maxLength={200}
              showCount
            />
          </Form.Item>

          {editingItem && editingItem.asset && (
            <div
              style={{
                padding: 16,
                backgroundColor: '#f5f5f5',
                borderRadius: 8,
                marginBottom: 16
              }}
            >
              <Row gutter={16}>
                <Col span={12}>
                <Text type="secondary" style={{ fontSize: 12 }}>当前价格</Text>
                <div style={{ fontSize: 18, fontWeight: 'bold', marginTop: 4 }}>
                  <NumberDisplay value={editingItem.asset.currentPrice} type="price" prefix="$" />
                </div>
              </Col>
                <Col span={12} style={{ textAlign: 'right' }}>
                <Text type="secondary" style={{ fontSize: 12 }}>当前市值</Text>
                <div style={{ fontSize: 18, fontWeight: 'bold', marginTop: 4 }}>
                  <NumberDisplay
                    value={editingItem.quantity * editingItem.asset.currentPrice}
                    type="price"
                    prefix="$"
                  />
                </div>
              </Col>
              </Row>
            </div>
          )}
        </Form>
      </Modal>
    </div>
  )
}

export default PortfolioPage
