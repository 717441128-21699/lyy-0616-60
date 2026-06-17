import prisma from '../lib/prisma'
import bcrypt from 'bcryptjs'
import jwt, { SignOptions } from 'jsonwebtoken'

export interface RegisterData {
  email: string
  username: string
  password: string
  avatar?: string
  bio?: string
}

export interface LoginData {
  email: string
  password: string
}

export interface UserResponse {
  id: number
  email: string
  username: string
  avatar?: string | null
  bio?: string | null
  createdAt: Date
  updatedAt: Date
}

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key'
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d'

const excludePassword = (user: any): UserResponse => {
  const { password, ...userWithoutPassword } = user
  return userWithoutPassword
}

export const userService = {
  async register(data: RegisterData): Promise<{ user: UserResponse; token: string }> {
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email: data.email }, { username: data.username }],
      },
    })

    if (existingUser) {
      if (existingUser.email === data.email) {
        throw new Error('邮箱已被注册')
      }
      throw new Error('用户名已被使用')
    }

    const hashedPassword = await bcrypt.hash(data.password, 10)

    const user = await prisma.user.create({
      data: {
        email: data.email,
        username: data.username,
        password: hashedPassword,
        avatar: data.avatar,
        bio: data.bio,
      },
    })

    const token = jwt.sign({ userId: user.id }, JWT_SECRET as string, {
      expiresIn: JWT_EXPIRES_IN,
    } as jwt.SignOptions)

    return {
      user: excludePassword(user),
      token,
    }
  },

  async login(data: LoginData): Promise<{ user: UserResponse; token: string }> {
    const user = await prisma.user.findUnique({
      where: { email: data.email },
    })

    if (!user) {
      throw new Error('用户不存在')
    }

    const isValidPassword = await bcrypt.compare(data.password, user.password)

    if (!isValidPassword) {
      throw new Error('密码错误')
    }

    const token = jwt.sign({ userId: user.id }, JWT_SECRET as string, {
      expiresIn: JWT_EXPIRES_IN,
    } as jwt.SignOptions)

    return {
      user: excludePassword(user),
      token,
    }
  },

  async getById(userId: number): Promise<UserResponse | null> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    })

    return user ? excludePassword(user) : null
  },

  async getByEmail(email: string): Promise<UserResponse | null> {
    const user = await prisma.user.findUnique({
      where: { email },
    })

    return user ? excludePassword(user) : null
  },

  async update(userId: number, data: Partial<Omit<RegisterData, 'password'>> & { password?: string }): Promise<UserResponse> {
    const updateData: any = { ...data }

    if (data.password) {
      updateData.password = await bcrypt.hash(data.password, 10)
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
    })

    return excludePassword(user)
  },

  async delete(userId: number): Promise<void> {
    await prisma.user.delete({
      where: { id: userId },
    })
  },

  async list(page: number = 1, limit: number = 20): Promise<{ users: UserResponse[]; total: number; page: number; limit: number }> {
    const skip = (page - 1) * limit

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count(),
    ])

    return {
      users: users.map(excludePassword),
      total,
      page,
      limit,
    }
  },

  verifyToken(token: string): { userId: number } | null {
    try {
      return jwt.verify(token, JWT_SECRET) as { userId: number }
    } catch {
      return null
    }
  },

  generateToken(userId: number): string {
    return jwt.sign({ userId }, JWT_SECRET as string, {
      expiresIn: JWT_EXPIRES_IN as SignOptions['expiresIn'],
    })
  },
}

export default userService
