const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransporter({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  // 发送邮件
  async sendEmail(options) {
    try {
      const mailOptions = {
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      };

      const result = await this.transporter.sendMail(mailOptions);
      logger.info(`Email sent to ${options.to}: ${result.messageId}`);
      return result;
    } catch (error) {
      logger.error('Failed to send email:', error);
      throw error;
    }
  }

  // 发送支付成功邮件
  async sendPaymentSuccessEmail(user, order, product) {
    const html = `
      <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif;">
        <h2 style="color: #52c41a;">支付成功！</h2>
        <p>尊敬的 ${user.username}，</p>
        <p>您的订单已成功支付。</p>
        <hr style="margin: 20px 0;">
        <h3>订单详情</h3>
        <p><strong>订单号：</strong>${order.id}</p>
        <p><strong>产品：</strong>${product.name}</p>
        <p><strong>金额：</strong>¥${order.amount}</p>
        <p><strong>支付时间：</strong>${new Date(order.updated_at).toLocaleString()}</p>
        <hr style="margin: 20px 0;">
        <h3>已到账积分</h3>
        <p><strong>积分数量：</strong>${product.credits} 次</p>
        <p><strong>有效期限：</strong>${this.calculateExpiryDate()}</p>
        <hr style="margin: 20px 0;">
        <p>如有任何问题，请联系客服。</p>
        <p>祝您使用愉快！</p>
      </div>
    `;

    return await this.sendEmail({
      to: user.email,
      subject: `支付成功 - 订单 #${order.id}`,
      html,
      text: `支付成功！您的订单 #${order.id} 已完成支付，已获得 ${product.credits} 次使用机会。`,
    });
  }

  // 发送支付失败邮件
  async sendPaymentFailedEmail(user, order) {
    const html = `
      <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif;">
        <h2 style="color: #ff4d4f;">支付失败</h2>
        <p>尊敬的 ${user.username}，</p>
        <p>您的订单支付失败，请检查支付信息后重试。</p>
        <hr style="margin: 20px 0;">
        <h3>订单详情</h3>
        <p><strong>订单号：</strong>${order.id}</p>
        <p><strong>产品：</strong>${order.Product?.name || '产品名称'}</p>
        <p><strong>金额：</strong>¥${order.amount}</p>
        <p><strong>支付时间：</strong>${new Date(order.updated_at).toLocaleString()}</p>
        <hr style="margin: 20px 0;">
        <h3>可能的原因</h3>
        <ul>
          <li>银行卡余额不足</li>
          <li>银行卡信息错误</li>
          <li>银行系统维护中</li>
          <li>网络连接问题</li>
        </ul>
        <hr style="margin: 20px 0;">
        <p>如有任何疑问，请联系客服。</p>
      </div>
    `;

    return await this.sendEmail({
      to: user.email,
      subject: `支付失败 - 订单 #${order.id}`,
      html,
      text: `支付失败！您的订单 #${order.id} 支付失败，请重试支付。`,
    });
  }

  // 发送余额不足提醒邮件
  async sendLowBalanceEmail(user) {
    const html = `
      <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif;">
        <h2 style="color: #fa8c16;">余额不足提醒</h2>
        <p>尊敬的 ${user.username}，</p>
        <p>您的账户余额不足，请及时充值。</p>
        <hr style="margin: 20px 0;">
        <h3>当前余额</h3>
        <p><strong>剩余次数：</strong>${user.credits || 0} 次</p>
        <hr style="margin: 20px 0;">
        <h3>充值方式</h3>
        <p>点击以下链接前往充值页面：</p>
        <p><a href="${process.env.FRONTEND_URL}/purchase" style="background-color: #1890ff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">立即充值</a></p>
        <hr style="margin: 20px 0;">
        <p>如有任何疑问，请联系客服。</p>
      </div>
    `;

    return await this.sendEmail({
      to: user.email,
      subject: '余额不足提醒',
      html,
      text: '您的账户余额不足，请及时充值。',
    });
  }

  // 发送欢迎邮件
  async sendWelcomeEmail(user) {
    const html = `
      <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif;">
        <h2 style="color: #1890ff;">欢迎使用 Google Stitch Shell</h2>
        <p>尊敬的 ${user.username}，</p>
        <p>感谢您注册我们的服务！</p>
        <hr style="margin: 20px 0;">
        <h3>您的账户信息</h3>
        <p><strong>用户名：</strong>${user.username}</p>
        <p><strong>邮箱：</strong>${user.email}</p>
        <p><strong>免费体验：</strong>新用户可获得 10 次免费使用机会</p>
        <hr style="margin: 20px 0;">
        <h3>功能介绍</h3>
        <ul>
          <li>一键使用 Google Stitch</li>
          <li>多账号轮换使用</li>
          <li>使用统计和记录</li>
          <li>优先使用通道</li>
        </ul>
        <hr style="margin: 20px 0;">
        <p>如有任何问题，请联系客服。</p>
        <p>祝您使用愉快！</p>
      </div>
    `;

    return await this.sendEmail({
      to: user.email,
      subject: '欢迎使用 Google Stitch Shell',
      html,
      text: '感谢您注册我们的服务！',
    });
  }

  // 发送系统公告邮件
  async sendSystemAnnouncementEmail(user, announcement) {
    const html = `
      <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif;">
        <h2 style="color: #1890ff;">系统公告</h2>
        <p>尊敬的 ${user.username}，</p>
        <p>${announcement.content}</p>
        <hr style="margin: 20px 0;">
        <p>如有任何疑问，请联系客服。</p>
      </div>
    `;

    return await this.sendEmail({
      to: user.email,
      subject: announcement.title,
      html,
      text: announcement.content,
    });
  }

  // 计算过期日期
  calculateExpiryDate() {
    const now = new Date();
    const expiryDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30天后
    return expiryDate.toLocaleDateString('zh-CN');
  }

  // 发送密码重置邮件
  async sendPasswordResetEmail(user, resetToken) {
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;

    const html = `
      <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif;">
        <h2 style="color: #1890ff;">密码重置请求</h2>
        <p>尊敬的 ${user.username}，</p>
        <p>您请求重置密码。请点击以下链接重置密码：</p>
        <a href="${resetUrl}" style="background-color: #1890ff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; display: inline-block;">重置密码</a>
        <p style="margin-top: 20px; color: #ff4d4f;">此链接将在 1 小时后过期。</p>
        <hr style="margin: 20px 0;">
        <p>如果这不是您本人的操作，请忽略此邮件。</p>
      </div>
    `;

    return await this.sendEmail({
      to: user.email,
      subject: '密码重置请求',
      html,
      text: `请点击以下链接重置密码：${resetUrl}`,
    });
  }
}

module.exports = new EmailService();