import { Router, Request, Response } from 'express'
import { authenticateToken, requireAuth, AuthRequest } from '../middleware/auth'
import userService from '../services/userService'
import { generateToken } from '../utils/jwt'

const router = Router()

router.post('/register', async (req: Request, res: Response) => {
  try {
    const { email, username, password } = req.body

    if (!email || !username || !password) {
      res.status(400).json({ error: '请提供邮箱、用户名和密码' })
      return
    }

    if (password.length < 6) {
      res.status(400).json({ error: '密码长度至少为6位' })
      return
    }

    const result = await userService.register({ email, username, password })

    res.status(201).json({
      success: true,
      data: {
        user: result.user,
        token: result.token,
      },
      message: '注册成功',
    })
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message })
    } else {
      res.status(500).json({ error: '注册失败' })
    }
  }
})

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      res.status(400).json({ error: '请提供邮箱和密码' })
      return
    }

    const result = await userService.login({ email, password })

    res.json({
      success: true,
      data: {
        user: result.user,
        token: result.token,
      },
      message: '登录成功',
    })
  } catch (error) {
    if (error instanceof Error) {
      res.status(401).json({ error: error.message })
    } else {
      res.status(500).json({ error: '登录失败' })
    }
  }
})

router.get('/me', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const user = await userService.getById(req.user.id)

    if (!user) {
      res.status(404).json({ error: '用户不存在' })
      return
    }

    res.json({
      success: true,
      data: user,
    })
  } catch (error) {
    res.status(500).json({ error: '获取用户信息失败' })
  }
}))

router.put('/profile', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const { username, avatar, bio, currentPassword, newPassword } = req.body

    const updateData: any = {}
    if (username !== undefined) updateData.username = username
    if (avatar !== undefined) updateData.avatar = avatar
    if (bio !== undefined) updateData.bio = bio

    if (newPassword) {
      if (!currentPassword) {
        res.status(400).json({ error: '请提供当前密码' })
        return
      }

      const userWithPassword = await userService.getById(req.user.id)
      if (!userWithPassword) {
        res.status(404).json({ error: '用户不存在' })
        return
      }

      const loginResult = await userService.login({
        email: (userWithPassword as any).email,
        password: currentPassword,
      }).catch(() => null)

      if (!loginResult) {
        res.status(401).json({ error: '当前密码错误' })
        return
      }

      if (newPassword.length < 6) {
        res.status(400).json({ error: '新密码长度至少为6位' })
        return
      }

      updateData.password = newPassword
    }

    const updatedUser = await userService.update(req.user.id, updateData)

    res.json({
      success: true,
      data: updatedUser,
      message: '个人资料更新成功',
    })
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).json({ error: error.message })
    } else {
      res.status(500).json({ error: '更新个人资料失败' })
    }
  }
}))

router.post('/refresh-token', authenticateToken, requireAuth(async (req: AuthRequest, res: Response) => {
  try {
    const user = await userService.getById(req.user.id)

    if (!user) {
      res.status(404).json({ error: '用户不存在' })
      return
    }

    const token = generateToken({
      userId: user.id,
      email: user.email,
      username: user.username,
    })

    res.json({
      success: true,
      data: {
        token,
        user,
      },
    })
  } catch (error) {
    res.status(500).json({ error: '刷新令牌失败' })
  }
}))

export default router
