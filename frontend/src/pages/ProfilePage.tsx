import React, { useState } from 'react'
import {
  Card,
  Form,
  Input,
  Button,
  Avatar,
  Tabs,
  Typography,
  Row,
  Col,
  Statistic,
  Divider,
  App
} from 'antd'
import {
  UserOutlined,
  EditOutlined,
  LockOutlined,
  LogoutOutlined,
  SaveOutlined,
  CalendarOutlined
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import dayjs from 'dayjs'

const { Title, Text } = Typography
const { TextArea } = Input

const ProfilePage: React.FC = () => {
  const { user, updateProfile, changePassword, logout, isLoading } = useAuthStore()
  const navigate = useNavigate()
  const { message, modal } = App.useApp()
  const [profileForm] = Form.useForm()
  const [passwordForm] = Form.useForm()
  const [editingProfile, setEditingProfile] = useState(false)
  const [activeTab, setActiveTab] = useState('profile')

  const handleUpdateProfile = async (values: { username: string; bio: string }) => {
    try {
      await updateProfile(values)
      message.success('资料更新成功')
      setEditingProfile(false)
      profileForm.resetFields()
    } catch {
    }
  }

  const handleChangePassword = async (values: {
    currentPassword: string
    newPassword: string
    confirmPassword: string
  }) => {
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword
      })
      message.success('密码修改成功')
      passwordForm.resetFields()
      setActiveTab('profile')
    } catch {
    }
  }

  const handleLogout = () => {
    modal.confirm({
      title: '确认退出',
      content: '确定要退出登录吗？',
      okText: '确认',
      cancelText: '取消',
      onOk: () => {
        logout()
        message.success('已退出登录')
        navigate('/login', { replace: true })
      }
    })
  }

  const tabItems = [
    {
      key: 'profile',
      label: '基本资料',
      children: (
        <div>
          {editingProfile ? (
            <Form
              form={profileForm}
              layout="vertical"
              onFinish={handleUpdateProfile}
              initialValues={{
                username: user?.username,
                bio: user?.bio || ''
              }}
            >
              <Form.Item
                name="username"
                label="用户名"
                rules={[
                  { required: true, message: '请输入用户名' },
                  { min: 3, message: '用户名至少3位' }
                ]}
              >
                <Input prefix={<UserOutlined />} size="large" />
              </Form.Item>

              <Form.Item name="bio" label="个人简介">
                <TextArea rows={4} placeholder="介绍一下自己..." maxLength={200} showCount />
              </Form.Item>

              <Form.Item>
                <Button type="primary" htmlType="submit" loading={isLoading} icon={<SaveOutlined />}>
                  保存修改
                </Button>
                <Button
                  style={{ marginLeft: 12 }}
                  onClick={() => {
                    setEditingProfile(false)
                    profileForm.resetFields()
                  }}
                >
                  取消
                </Button>
              </Form.Item>
            </Form>
          ) : (
            <div>
              <Row gutter={[24, 24]}>
                <Col xs={24} sm={12}>
                  <Statistic title="用户名" value={user?.username} prefix={<UserOutlined />} />
                </Col>
                <Col xs={24} sm={12}>
                  <Statistic
                    title="邮箱" value={user?.email} />
                </Col>
              </Row>

              <Divider />

              <div style={{ marginTop: 24 }}>
                <Text strong style={{ fontSize: 16, display: 'block', marginBottom: 8 }}>
                  个人简介
                </Text>
                <Text type={user?.bio ? 'secondary' : undefined}>
                  {user?.bio || '暂无简介'}
                </Text>
              </div>

              <div style={{ marginTop: 24 }}>
                <Text type="secondary" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CalendarOutlined />
                  注册时间：{user?.createdAt ? dayjs(user.createdAt).format('YYYY-MM-DD') : '-'}
                </Text>
              </div>

              <Button
                type="primary"
                icon={<EditOutlined />}
                style={{ marginTop: 24 }}
                onClick={() => setEditingProfile(true)}
              >
                编辑资料
              </Button>
            </div>
          )}
        </div>
      )
    },
    {
      key: 'password',
      label: '修改密码',
      children: (
        <Form
          form={passwordForm}
          layout="vertical"
          onFinish={handleChangePassword}
        >
          <Form.Item
            name="currentPassword"
            label="当前密码"
            rules={[
              { required: true, message: '请输入当前密码' }
            ]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="请输入当前密码"
              size="large"
            />
          </Form.Item>

          <Form.Item
            name="newPassword"
            label="新密码"
            rules={[
              { required: true, message: '请输入新密码' },
              { min: 6, message: '密码至少6位' }
            ]}
            hasFeedback
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="请输入新密码"
              size="large"
            />
          </Form.Item>

          <Form.Item
            name="confirmPassword"
            label="确认新密码"
            dependencies={['newPassword']}
            hasFeedback
            rules={[
              { required: true, message: '请确认新密码' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) {
                    return Promise.resolve()
                  }
                  return Promise.reject(new Error('两次输入的密码不一致'))
                }
              })
            ]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="请再次输入新密码"
              size="large"
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={isLoading}
              icon={<SaveOutlined />}
            >
              修改密码
            </Button>
          </Form.Item>
        </Form>
      )
    }
  ]

  return (
    <div style={{ padding: 24 }}>
      <Card
        style={{
          borderRadius: 12,
          marginBottom: 24
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <Avatar
            size={80}
            src={user?.avatar}
            icon={<UserOutlined />}
            style={{
              backgroundColor: '#667eea',
              fontSize: 32
            }}
          />
          <div style={{ flex: 1 }}>
            <Title level={3} style={{ margin: 0 }}>
              {user?.username}
            </Title>
            <Text type="secondary" style={{ fontSize: 14 }}>
              {user?.email}
            </Text>
          </div>
          <Button
            danger
            icon={<LogoutOutlined />}
            onClick={handleLogout}
          >
            退出登录
          </Button>
        </div>
      </Card>

      <Card style={{ borderRadius: 12 }}>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={tabItems}
        />
      </Card>
    </div>
  )
}

export default ProfilePage
