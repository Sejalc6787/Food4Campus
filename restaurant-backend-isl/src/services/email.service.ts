import nodemailer from 'nodemailer';
import { log } from '../shared/index.js';

class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env['SMTP_HOST'] || 'smtp.sendgrid.net',
      port: Number(process.env['SMTP_PORT']) || 587,
      auth: {
        user: process.env['SMTP_USER'] || 'apikey',
        pass: process.env['SMTP_PASS'] || 'dummy_password', // Replace with SendGrid/Mailgun password in prod
      },
    });
  }

  async sendOrderReceipt(userEmail: string, userName: string, orderNumber: string, total: number) {
    if (!userEmail) return;

    try {
      const info = await this.transporter.sendMail({
        from: '"Food4Campus Orders" <noreply@dharfar.com>',
        to: userEmail,
        subject: `Order Receipt - ${orderNumber}`,
        html: `
          <h1>Thank you for your order, ${userName}!</h1>
          <p>Your order <strong>#${orderNumber}</strong> has been successfully placed and paid.</p>
          <p>Total: ₹${total}</p>
          <p>You can track your order status in the app.</p>
        `,
      });
      log.info(`Receipt email sent to ${userEmail} for order ${orderNumber}`, { messageId: info.messageId });
    } catch (error) {
      log.error('Failed to send order receipt email. Ensure SMTP credentials are valid.', error);
    }
  }

  async sendOrderCancelled(userEmail: string, userName: string, orderNumber: string, reason: string) {
    if (!userEmail) return;

    try {
      const info = await this.transporter.sendMail({
        from: '"Food4Campus Orders" <noreply@dharfar.com>',
        to: userEmail,
        subject: `Order Cancelled - ${orderNumber}`,
        html: `
          <h1>Hi ${userName},</h1>
          <p>We're sorry, but your order <strong>#${orderNumber}</strong> has been cancelled.</p>
          <p><strong>Reason:</strong> ${reason}</p>
          <p>If you paid online, your refund will be processed shortly.</p>
        `,
      });
      log.info(`Cancellation email sent to ${userEmail} for order ${orderNumber}`, { messageId: info.messageId });
    } catch (error) {
      log.error('Failed to send order cancellation email. Ensure SMTP credentials are valid.', error);
    }
  }
}

export const emailService = new EmailService();
