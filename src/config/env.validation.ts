import Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().integer().min(1).max(65535).default(3000),
  API_PREFIX: Joi.string(),
  DB_HOST: Joi.string(),
  DB_PORT: Joi.number().integer().min(1).max(65535).default(5432),
  DB_NAME: Joi.string(),
  DB_USER: Joi.string(),
  DB_PASSWORD: Joi.string(),

  OTP_EXPIRE_SECONDS: Joi.number().integer().min(30).default(120),
  OTP_MAX_ATTEMPTS: Joi.number().integer().min(1).default(5),
  OTP_RESEND_COOLDOWN_SECONDS: Joi.number().integer().min(0).default(60),

  SMS_IR_API_KEY: Joi.string().required(),
  SMS_IR_OTP_TEMPLATE_ID: Joi.number().required(),

  JWT_SECRET: Joi.string().required(),
  JWT_ACCESS_EXPIRES_IN_MIN: Joi.number().required(),
  JWT_REFRESH_EXPIRES_IN_DAY: Joi.number().required(),
}).unknown(true);
