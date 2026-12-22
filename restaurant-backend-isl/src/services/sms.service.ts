import { envConfig } from '../config/env.js';
import { log } from '../shared/index.js';

type SmsSendResult = {
  provider: string;
  messageId?: string;
};

class SmsService {
  async sendOtp(phone: string, otp: string): Promise<SmsSendResult> {
    if (envConfig.SMS_PROVIDER !== 'godspeed') {
      log.info('SMS provider disabled; skipping OTP SMS', { phone: this.maskPhone(phone) });
      return { provider: 'none' };
    }

    return this.sendGodspeedOtp(phone, otp);
  }

  private async sendGodspeedOtp(phone: string, otp: string): Promise<SmsSendResult> {
    const token = envConfig.GODSPEED_SMS_TOKEN;
    const sender = envConfig.GODSPEED_SMS_SENDER;
    const templateId = envConfig.GODSPEED_SMS_TEMPLATE_ID;
    if (!token || !sender || !templateId) {
      throw new Error('Godspeed SMS token, sender, or template ID is not configured');
    }

    const number = phone.replace(/^\+91/, '').replace(/\D/g, '');
    if (!/^\d{10}$/.test(number)) {
      throw new Error('Godspeed SMS requires a valid 10 digit Indian phone number');
    }

    const message = this.buildOtpMessage(otp);
    const url = new URL('/httpapi/httpapi', envConfig.GODSPEED_SMS_BASE_URL);
    url.searchParams.set('token', token);
    url.searchParams.set('sender', sender);
    url.searchParams.set('number', number);
    url.searchParams.set('route', envConfig.GODSPEED_SMS_ROUTE);
    url.searchParams.set('type', envConfig.GODSPEED_SMS_TYPE);
    url.searchParams.set('sms', message);
    url.searchParams.set('templateid', templateId);

    const response = await fetch(url);
    const body = (await response.text()).trim();
    if (!response.ok) {
      throw new Error(`Godspeed SMS request failed with HTTP ${response.status}`);
    }

    const errorCodes: Record<string, string> = {
      '101': 'Invalid user',
      '102': 'Invalid sender ID',
      '103': 'Invalid contact',
      '104': 'Invalid SMS route',
      '105': 'Invalid message type',
      '106': 'Message content missing',
      '107': 'Spam blocked',
      '108': 'Low credits',
      '109': 'No SMSC',
      '110': 'Promotional route time blocked',
      '111': 'Connection error',
      '112': 'All numbers are DND',
      '113': 'Invalid template ID',
    };
    const errorCode = body.match(/^(\d{3})\b/)?.[1];
    if (errorCode && errorCodes[errorCode]) {
      throw new Error(`Godspeed SMS error ${body}: ${errorCodes[errorCode]}`);
    }

    log.info('Godspeed OTP SMS sent', { phone: this.maskPhone(phone), messageId: body });
    return { provider: 'godspeed', messageId: body };
  }

  private maskPhone(phone: string): string {
    return phone.replace(/(\+?\d{2})(\d+)(\d{4})/, '$1****$3');
  }

  private buildOtpMessage(otp: string): string {
    const template = envConfig.GODSPEED_SMS_MESSAGE_TEMPLATE;
    if (template) {
      return template
        .replaceAll('{otp}', otp)
        .replaceAll('{{otp}}', otp)
        .replaceAll('{#var#}', otp);
    }

    return `Your verification code is ${otp} Use this OTP to complete your login. Do not share this code with anyone. ${envConfig.GODSPEED_SMS_SIGNATURE}`;
  }
}

export const smsService = new SmsService();
