import React, { useState, useEffect } from 'react'
import { Modal, Form, Select, InputNumber, Switch, Button, Space, Row, Col, message } from 'antd'
import { AlertOutlined } from '@ant-design/icons'
import NumberDisplay from '../Common/NumberDisplay'
import AssetSearch from '../Asset/AssetSearch'
import { ALERT_CONDITION_LABELS, DEFAULT_COOLDOWN_HOURS } from '../../utils/constants'
import alertService from '../../services/alertService'
import type { PriceAlert, AlertCondition, Asset, CreatePriceAlertRequest, UpdatePriceAlertRequest } from '../../types'

const { Option } = Select

export interface AlertFormProps {
  visible: boolean
  onCancel: () => void
  onSuccess?: () => void
  initialData?: PriceAlert
  defaultAssetId?: number
  defaultAsset?: Asset
}

interface FormValues {
  assetId: number
  targetPrice: number
  condition: AlertCondition
  cooldownHours: number
  active: boolean
}

const AlertForm: React.FC<AlertFormProps> = ({
  visible,
  onCancel,
  onSuccess,
  initialData,
  defaultAssetId,
  defaultAsset
}) => {
  const [form] = Form.useForm<FormValues>()
  const [loading, setLoading] = useState(false)
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null)
  const isEdit = !!initialData

  useEffect(() => {
    if (visible) {
      if (initialData) {
        form.setFieldsValue({
          assetId: initialData.assetId,
          targetPrice: initialData.targetPrice,
          condition: initialData.condition,
          cooldownHours: initialData.cooldownHours,
          active: initialData.active
        })
        if (initialData.asset) {
          setSelectedAsset(initialData.asset)
        }
      } else {
        form.resetFields()
        form.setFieldsValue({
          condition: 'above',
          cooldownHours: DEFAULT_COOLDOWN_HOURS,
          active: true
        })
        if (defaultAssetId) {
          form.setFieldsValue({ assetId: defaultAssetId })
        }
        if (defaultAsset) {
          setSelectedAsset(defaultAsset)
        }
      }
    } else {
      setSelectedAsset(null)
    }
  }, [visible, initialData, defaultAssetId, defaultAsset, form])

  const handleAssetSelect = (asset: Asset) => {
    setSelectedAsset(asset)
    form.setFieldsValue({
      assetId: asset.id,
      targetPrice: asset.currentPrice
    })
  }

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      setLoading(true)

      if (isEdit && initialData) {
        const updateData: UpdatePriceAlertRequest = {
          targetPrice: values.targetPrice,
          condition: values.condition,
          cooldownHours: values.cooldownHours,
          active: values.active
        }
        await alertService.updateAlert(initialData.id, updateData)
        message.success('提醒更新成功')
      } else {
        const createData: CreatePriceAlertRequest = {
          assetId: values.assetId,
          targetPrice: values.targetPrice,
          condition: values.condition,
          cooldownHours: values.cooldownHours
        }
        await alertService.createAlert(createData)
        message.success('提醒创建成功')
      }

      if (onSuccess) {
        onSuccess()
      }
      onCancel()
    } catch (error) {
      console.error('Submit failed:', error)
      message.error(isEdit ? '更新提醒失败' : '创建提醒失败')
    } finally {
      setLoading(false)
    }
  }

  const getConditionOptions = () => {
    return Object.entries(ALERT_CONDITION_LABELS).map(([value, label]) => (
      <Option key={value} value={value as AlertCondition}>
        {label}
      </Option>
    ))
  }

  return (
    <Modal
      title={
        <Space>
          <AlertOutlined style={{ color: '#faad14' }} />
          <span>{isEdit ? '编辑价格提醒' : '创建价格提醒'}</span>
        </Space>
      }
      open={visible}
      onCancel={onCancel}
      width={520}
      destroyOnClose
      footer={
        <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
          <Button onClick={onCancel} disabled={loading}>
            取消
          </Button>
          <Button type="primary" onClick={handleSubmit} loading={loading}>
            {isEdit ? '更新' : '创建'}
          </Button>
        </Space>
      }
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          condition: 'above',
          cooldownHours: DEFAULT_COOLDOWN_HOURS,
          active: true
        }}
      >
        <Form.Item
          name="assetId"
          label="选择资产"
          rules={[{ required: true, message: '请选择资产' }]}
        >
          <AssetSearch
            onSelect={handleAssetSelect}
            placeholder="搜索并选择资产..."
            showRecentSearches={true}
          />
        </Form.Item>

        {selectedAsset && (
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
                <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>当前价格</div>
                <div style={{ fontSize: 20, fontWeight: 'bold' }}>
                  <NumberDisplay
                    value={selectedAsset.currentPrice}
                    type="price"
                    prefix="$"
                  />
                </div>
              </Col>
              <Col span={12} style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>24h涨跌</div>
                <div style={{ fontSize: 20, fontWeight: 'bold' }}>
                  <NumberDisplay value={selectedAsset.change24h} type="change" />
                </div>
              </Col>
            </Row>
          </div>
        )}

        <Row gutter={16}>
          <Col span={14}>
            <Form.Item
              name="targetPrice"
              label="目标价格 (USD)"
              rules={[
                { required: true, message: '请输入目标价格' },
                { type: 'number', min: 0, message: '价格必须大于等于0' }
              ]}
            >
              <InputNumber
                style={{ width: '100%' }}
                placeholder="输入目标价格"
                step="any"
                min={0}
                addonBefore="$"
              />
            </Form.Item>
          </Col>
          <Col span={10}>
            <Form.Item
              name="condition"
              label="触发条件"
              rules={[{ required: true, message: '请选择触发条件' }]}
            >
              <Select placeholder="选择条件">{getConditionOptions()}</Select>
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={14}>
            <Form.Item
              name="cooldownHours"
              label="冷却时间 (小时)"
              rules={[
                { required: true, message: '请输入冷却时间' },
                { type: 'number', min: 1, message: '冷却时间至少为1小时' }
              ]}
              tooltip="触发后在冷却时间内不会再次提醒"
            >
              <InputNumber
                style={{ width: '100%' }}
                placeholder="输入冷却时间"
                min={1}
                max={720}
                addonAfter="小时"
              />
            </Form.Item>
          </Col>
          <Col span={10}>
            <Form.Item
              name="active"
              label="启用状态"
              valuePropName="checked"
              tooltip="关闭后提醒将不会触发"
            >
              <Switch checkedChildren="开启" unCheckedChildren="关闭" />
            </Form.Item>
          </Col>
        </Row>

        <div style={{ color: '#999', fontSize: 12, marginTop: 8 }}>
          <div>
            <strong>提示：</strong>
          </div>
          <div>• 高于：当价格上涨到目标价格以上时触发</div>
          <div>• 低于：当价格下跌到目标价格以下时触发</div>
          <div>• 向上突破：价格从下方向上穿过目标价格时触发</div>
          <div>• 向下突破：价格从上方向下跌破目标价格时触发</div>
        </div>
      </Form>
    </Modal>
  )
}

export default AlertForm
