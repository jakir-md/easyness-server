import dotenv from "dotenv";
dotenv.config();

interface EnvConfig {
  PORT: string;
  NODE_ENV: string;
  DATABASE_URL: string;
  FRONTEND_URL: string;
  ALLOWED_ORIGINS: string;

  JWT_ACCESS_TOKEN_SECRET: string;
  JWT_REFRESH_TOKEN_SECRET: string;
  JWT_ACCESS_TOKEN_EXPIRES: string;
  JWT_REFRESH_TOKEN_EXPIRES: string;
  BCRYPT_SALT_ROUND: number;

  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GOOGLE_REDIRECT_URI: string;

  SMTP_HOST: string;
  SMTP_PORT: string;
  SMTP_USER: string;
  SMTP_PASS: string;
  SMTP_FROM: string;

  SSL_STORE_ID: string;
  SSL_STORE_PASS: string;
  SSL_PAYMENT_API: string;
  SSL_VALIDATION_API: string;
  SSL_ORDER_SUCCESS_BACKEND_URL: string;
  SSL_ORDER_FAIL_BACKEND_URL: string;
  SSL_ORDER_CANCEL_BACKEND_URL: string;
  SSL_IPN_URL: string;
  SSL_ORDER_SUCCESS_FRONTEND_URL: string;
  SSL_ORDER_FAIL_FRONTEND_URL: string;
  SSL_ORDER_CANCEL_FRONTEND_URL: string;

  S3_BUCKET_NAME: string;
  AWS_REGION: string;
  AWS_ACCESS_KEY_ID: string;
  AWS_SECRET_ACCESS_KEY: string;
  S3_ENDPOINT: string;
  FORCE_PATH_STYLE: string;
  R2_PUBLIC_URL: string;

  ADMIN_EMAIL: string;
  ADMIN_PASSWORD: string;
}

function getEnv(key: string, fallback = ""): string {
  return process.env[key] ?? fallback;
}

export const EnvVars: EnvConfig = {
  PORT: getEnv("PORT", "5000"),
  NODE_ENV: getEnv("NODE_ENV", "development"),
  DATABASE_URL: getEnv("DATABASE_URL"),
  FRONTEND_URL: getEnv("FRONTEND_URL", "http://localhost:3000"),
  ALLOWED_ORIGINS: getEnv("ALLOWED_ORIGINS", "http://localhost:3000"),

  JWT_ACCESS_TOKEN_SECRET: getEnv(
    "JWT_ACCESS_TOKEN_SECRET",
    "dev-access-secret-change-in-prod",
  ),
  JWT_REFRESH_TOKEN_SECRET: getEnv(
    "JWT_REFRESH_TOKEN_SECRET",
    "dev-refresh-secret-change-in-prod",
  ),
  JWT_ACCESS_TOKEN_EXPIRES: getEnv("JWT_ACCESS_TOKEN_EXPIRES", "30m"),
  JWT_REFRESH_TOKEN_EXPIRES: getEnv("JWT_REFRESH_TOKEN_EXPIRES", "7d"),
  BCRYPT_SALT_ROUND: Number(getEnv("BCRYPT_SALT_ROUND", "10")),

  GOOGLE_CLIENT_ID: getEnv("GOOGLE_CLIENT_ID"),
  GOOGLE_CLIENT_SECRET: getEnv("GOOGLE_CLIENT_SECRET"),
  GOOGLE_REDIRECT_URI: getEnv("GOOGLE_REDIRECT_URI"),

  SMTP_HOST: getEnv("SMTP_HOST"),
  SMTP_PORT: getEnv("SMTP_PORT", "587"),
  SMTP_USER: getEnv("SMTP_USER"),
  SMTP_PASS: getEnv("SMTP_PASS"),
  SMTP_FROM: getEnv("SMTP_FROM"),

  SSL_STORE_ID: getEnv("SSL_STORE_ID"),
  SSL_STORE_PASS: getEnv("SSL_STORE_PASS"),
  SSL_PAYMENT_API: getEnv(
    "SSL_PAYMENT_API",
    "https://sandbox.sslcommerz.com/gwprocess/v3/api.php",
  ),
  SSL_VALIDATION_API: getEnv(
    "SSL_VALIDATION_API",
    "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php",
  ),
  SSL_ORDER_SUCCESS_BACKEND_URL: getEnv(
    "SSL_ORDER_SUCCESS_BACKEND_URL",
    "http://localhost:5000/api/v1/order-payment/ssl/success",
  ),
  SSL_ORDER_FAIL_BACKEND_URL: getEnv(
    "SSL_ORDER_FAIL_BACKEND_URL",
    "http://localhost:5000/api/v1/order-payment/ssl/fail",
  ),
  SSL_ORDER_CANCEL_BACKEND_URL: getEnv(
    "SSL_ORDER_CANCEL_BACKEND_URL",
    "http://localhost:5000/api/v1/order-payment/ssl/cancel",
  ),
  SSL_IPN_URL: getEnv(
    "SSL_IPN_URL",
    "http://localhost:5000/api/v1/order-payment/ssl/ipn",
  ),
  SSL_ORDER_SUCCESS_FRONTEND_URL: getEnv(
    "SSL_ORDER_SUCCESS_FRONTEND_URL",
    "http://localhost:3000/payment/success",
  ),
  SSL_ORDER_FAIL_FRONTEND_URL: getEnv(
    "SSL_ORDER_FAIL_FRONTEND_URL",
    "http://localhost:3000/payment/fail",
  ),
  SSL_ORDER_CANCEL_FRONTEND_URL: getEnv(
    "SSL_ORDER_CANCEL_FRONTEND_URL",
    "http://localhost:3000/payment/cancel",
  ),

  S3_BUCKET_NAME: getEnv("S3_BUCKET_NAME"),
  AWS_REGION: getEnv("AWS_REGION", "auto"),
  AWS_ACCESS_KEY_ID: getEnv("AWS_ACCESS_KEY_ID"),
  AWS_SECRET_ACCESS_KEY: getEnv("AWS_SECRET_ACCESS_KEY"),
  S3_ENDPOINT: getEnv("S3_ENDPOINT"),
  FORCE_PATH_STYLE: getEnv("FORCE_PATH_STYLE", "false"),
  R2_PUBLIC_URL: getEnv("R2_PUBLIC_URL"),

  ADMIN_EMAIL: getEnv("ADMIN_EMAIL", "admin@easyness.store"),
  ADMIN_PASSWORD: getEnv("ADMIN_PASSWORD", "Password123!"),
};
