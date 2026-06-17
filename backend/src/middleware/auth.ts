import { Request, Response, NextFunction } from 'express'
import { verifyToken, extractTokenFromHeader, JwtPayload } from '../utils/jwt'
import { prisma } from '../utils/prisma'

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number
        email: string
        username: string
      }
    }
  }
}

export interface AuthRequest extends Request {
  user: {
    id: number
    email: string
    username: string
  }
}

export function isAuthRequest(req: Request): req is AuthRequest {
  return req.user !== undefined
}

export async function authenticateToken(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractTokenFromHeader(req.headers.authorization)

  if (!token) {
    res.status(401).json({ error: '未提供认证令牌' })
    return
  }

  const payload = verifyToken(token)
  if (!payload) {
    res.status(401).json({ error: '认证令牌无效或已过期' })
    return
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        email: true,
        username: true,
      },
    })

    if (!user) {
      res.status(401).json({ error: '用户不存在' })
      return
    }

    req.user = user
    next()
  } catch (error) {
    res.status(500).json({ error: '认证过程中发生错误' })
  }
}

export function optionalAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const token = extractTokenFromHeader(req.headers.authorization)

  if (!token) {
    next()
    return
  }

  const payload = verifyToken(token)
  if (!payload) {
    next()
    return
  }

  req.user = {
    id: payload.userId,
    email: payload.email,
    username: payload.username,
  }
  next()
}

export function requireAuth(handler: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void> | void) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!isAuthRequest(req)) {
      res.status(401).json({ error: '需要认证' })
      return
    }
    try {
      await handler(req, res, next)
    } catch (error) {
      next(error)
    }
  }
}
