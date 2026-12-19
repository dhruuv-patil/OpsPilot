import dotenv from 'dotenv';

dotenv.config();

const requiredEnv = ['JWT_SECRET', 'MONGODB_URI'];

export function validateEnv() {
  const missing = requiredEnv.filter((key) => !process.env[key] || !String(process.env[key]).trim());
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. Copy server/.env.example to server/.env and configure them.`
    );
  }
  if (process.env.JWT_SECRET.length < 24 && process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be at least 24 characters in production.');
  }
}

export const env = {
  get nodeEnv() {
    return process.env.NODE_ENV || 'development';
  },
  get isProduction() {
    return (process.env.NODE_ENV || 'development') === 'production';
  },
  get port() {
    return Number(process.env.PORT) || 5001;
  },
  get clientUrl() {
    return process.env.CLIENT_URL || 'http://localhost:5173';
  },
  get mongodbUri() {
    return process.env.MONGODB_URI;
  },
  get jwtSecret() {
    return process.env.JWT_SECRET;
  },
  get jwtExpiresIn() {
    return process.env.JWT_EXPIRES_IN || '7d';
  },
  get eventIngestKey() {
    return process.env.EVENT_INGEST_KEY || '';
  },
  get cookieName() {
    return 'opspilot_token';
  },
};
