import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

const TREZ_SEND_MESSAGE_URL =
  'https://smspanel.trez.ir/SendMessageWithCode.ashx';

@Injectable()
export class SmsService {
  private readonly username: string;
  private readonly password: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.username = this.configService.getOrThrow<string>('TREZ_SMS_USERNAME');
    this.password = this.configService.getOrThrow<string>('TREZ_SMS_PASSWORD');
  }

  async sendOtp(phone: string, otp: string): Promise<void> {
    const message = `کد تایید شما: ${otp}`;
    return this.sendSms(phone, message);
  }

  async sendSms(mobile: string, message: string): Promise<void> {
    try {
      await firstValueFrom(
        this.httpService.get(TREZ_SEND_MESSAGE_URL, {
          params: {
            Username: this.username,
            Password: this.password,
            Mobile: mobile,
            Message: message,
          },
        }),
      );
    } catch {
      throw new InternalServerErrorException(
        'Failed to send verification code',
      );
    }
  }
}
