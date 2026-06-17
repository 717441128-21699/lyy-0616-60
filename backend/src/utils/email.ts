import nodemailer, { Transporter } from 'nodemailer'
import dotenv from 'dotenv'

dotenv.config()

export interface EmailOptions {
  to: string
  subject: string
  text?: string
  html?: string
}

let transporter: Transporter | null = null
let isMockMode = false

function createTransporter(): Transporter | null {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, NODE_ENV } = process.env

  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
    if (NODE_ENV === 'development') {
      console.log('[Email] SMTP 配置不完整，使用 Mock 模式发送邮件')
      isMockMode = true
      return null
    }
    throw new Error('SMTP 配置不完整')
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: parseInt(SMTP_PORT, 10),
    secure: parseInt(SMTP_PORT, 10) === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  })
}

export async function initEmailService(): Promise<void> {
  try {
    transporter = createTransporter()
    if (transporter) {
      await transporter.verify()
      console.log('[Email] 邮件服务连接成功')
    }
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.log('[Email] 邮件服务连接失败，使用 Mock 模式:', error)
      isMockMode = true
      transporter = null
    } else {
      throw error
    }
  }
}

export async function sendEmail(options: EmailOptions): Promise<{
  success: boolean
  messageId?: string
  mockData?: EmailOptions
}> {
  if (!transporter && !isMockMode) {
    await initEmailService()
  }

  if (isMockMode) {
    console.log('[Email Mock] 发送邮件:')
    console.log('  To:', options.to)
    console.log('  Subject:', options.subject)
    if (options.text) {
      console.log('  Text:', options.text.substring(0, 100) + (options.text.length > 100 ? '...' : ''))
    }
    return {
      success: true,
      mockData: options,
    }
  }

  if (!transporter) {
    throw new Error('邮件服务未初始化')
  }

  const mailOptions = {
    from: process.env.SMTP_USER,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  }

  const info = await transporter.sendMail(mailOptions)
  return {
    success: true,
    messageId: info.messageId,
  }
}

export async function sendPriceAlertEmail(
  to: string,
  assetName: string,
  assetSymbol: string,
  currentPrice: number,
  targetPrice: number,
  condition: string
): Promise<ReturnType<typeof sendEmail>> {
  const subject = `价格提醒: ${assetName} (${assetSymbol}) 已达到目标价格`

  const text = `
价格提醒通知

${assetName} (${assetSymbol}) 当前价格: $${currentPrice.toFixed(2)}
目标价格: $${targetPrice.toFixed(2)}
条件: ${condition}

该资产已达到您设定的价格条件，请及时查看。

--
投资有风险，入市需谨慎
  `.trim()

  const html = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h2 style="color: #333;">价格提醒通知</h2>
  <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
    <p style="margin: 10px 0;"><strong>${assetName}</strong> (${assetSymbol})</p>
    <p style="margin: 10px 0;">当前价格: <span style="color: #2196f3; font-size: 24px; font-weight: bold;">$${currentPrice.toFixed(2)}</span></p>
    <p style="margin: 10px 0;">目标价格: $${targetPrice.toFixed(2)}</p>
    <p style="margin: 10px 0;">条件: ${condition}</p>
  </div>
  <p style="color: #666;">该资产已达到您设定的价格条件，请及时查看。</p>
  <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
  <p style="color: #999; font-size: 12px;">投资有风险，入市需谨慎</p>
</div>
  `.trim()

  return sendEmail({ to, subject, text, html })
}

export async function sendWelcomeEmail(
  to: string,
  username: string
): Promise<ReturnType<typeof sendEmail>> {
  const subject = `欢迎加入资产管理平台，${username}！`

  const text = `
欢迎 ${username}！

感谢您注册资产管理平台，您现在可以：
- 追踪股票和加密货币价格
- 创建投资组合
- 设置价格提醒
- 与社区讨论投资机会

祝您投资顺利！

--
资产管理平台
  `.trim()

  const html = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h1 style="color: #2196f3;">欢迎 ${username}！</h1>
  <p style="font-size: 16px; line-height: 1.6;">感谢您注册资产管理平台，您现在可以：</p>
  <ul style="line-height: 2;">
    <li>📈 追踪股票和加密货币价格</li>
    <li>💼 创建投资组合</li>
    <li>🔔 设置价格提醒</li>
    <li>💬 与社区讨论投资机会</li>
  </ul>
  <p style="font-size: 16px; margin-top: 30px;">祝您投资顺利！</p>
  <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
  <p style="color: #999;">资产管理平台</p>
</div>
  `.trim()

  return sendEmail({ to, subject, text, html })
}

export async function sendPasswordResetEmail(
  to: string,
  resetToken: string
): Promise<ReturnType<typeof sendEmail>> {
  const subject = '密码重置请求'

  const resetLink = `${process.env.CORS_ORIGIN || 'http://localhost:5173'}/reset-password?token=${resetToken}`

  const text = `
密码重置请求

您收到此邮件是因为有人请求重置您的账户密码。

请点击以下链接重置密码：
${resetLink}

该链接将在1小时后失效。

如果您没有请求重置密码，请忽略此邮件。

--
资产管理平台
  `.trim()

  const html = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <h2 style="color: #f44336;">密码重置请求</h2>
  <p style="font-size: 16px; line-height: 1.6;">您收到此邮件是因为有人请求重置您的账户密码。</p>
  <p style="margin: 30px 0;">
    <a href="${resetLink}" style="display: inline-block; padding: 12px 30px; background: #2196f3; color: white; text-decoration: none; border-radius: 4px; font-weight: bold;">
      重置密码
    </a>
  </p>
  <p style="color: #666;">该链接将在1小时后失效。</p>
  <p style="color: #666;">如果您没有请求重置密码，请忽略此邮件。</p>
  <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
  <p style="color: #999;">资产管理平台</p>
</div>
  `.trim()

  return sendEmail({ to, subject, text, html })
}
