import 'dotenv/config';

const required = (key, fallback) => {
  const value = process.env[key] || fallback;
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
};

export const env = {
  port: Number(process.env.PORT || 5000),
  postgresUrl: required('POSTGRES_URL'),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '30d',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  clientOrigins: (() => {
    const configured = (process.env.CLIENT_ORIGINS || '*').split(',').map((item) => item.trim()).filter(Boolean);
    if (configured.includes('*')) return configured;
    return [...new Set([...configured, 'https://jyochat.vercel.app'])];
  })(),
  maxImageBytes: Number(process.env.MAX_IMAGE_BYTES || 8 * 1024 * 1024),
};
