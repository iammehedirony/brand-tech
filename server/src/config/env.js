import 'dotenv/config'

const port = Number.parseInt(process.env.PORT || '5000', 10)
const databaseUrl = process.env.DATABASE_URL
const jwtSecret = process.env.JWT_SECRET
const jwtRefreshSecret = process.env.JWT_REFRESH_SECRET
const cloudinaryCloudName = process.env.CLOUDINARY_CLOUD_NAME
const cloudinaryApiKey = process.env.CLOUDINARY_API_KEY
const cloudinaryApiSecret = process.env.CLOUDINARY_API_SECRET
const smtpHost = process.env.SMTP_HOST
const smtpPort = Number.parseInt(process.env.SMTP_PORT || '587', 10)
const smtpUser = process.env.SMTP_USER
const smtpPassword = process.env.SMTP_PASSWORD
const mailFrom = process.env.MAIL_FROM || smtpUser
const adminEmail = process.env.ADMIN_EMAIL
const smtpConfigured = [smtpHost, smtpUser, smtpPassword, process.env.MAIL_FROM]
  .some(Boolean)
const allowedOrigins = (process.env.CLIENT_ORIGINS || process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

if (Number.isNaN(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid TCP port.')
}

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required.')
}

if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters.')
}

if (!jwtRefreshSecret || jwtRefreshSecret.length < 32) {
  throw new Error('JWT_REFRESH_SECRET must be at least 32 characters.')
}

if (!cloudinaryCloudName || !cloudinaryApiKey || !cloudinaryApiSecret) {
  throw new Error('Cloudinary credentials are required.')
}

const smtpValues = [smtpHost, smtpUser, smtpPassword, mailFrom, adminEmail]
if (smtpConfigured && smtpValues.some((value) => !value)) {
  throw new Error('SMTP_HOST, SMTP_USER, SMTP_PASSWORD, MAIL_FROM, and ADMIN_EMAIL are required together.')
}

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  port,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  allowedOrigins,
  trustProxy: process.env.TRUST_PROXY === 'true',
  secureCookies: process.env.SECURE_COOKIES === 'true',
  requestBodyLimit: process.env.REQUEST_BODY_LIMIT || '1mb',
  mail: {
    enabled: smtpConfigured && smtpValues.every(Boolean),
    host: smtpHost || '',
    port: smtpPort,
    user: smtpUser || '',
    password: smtpPassword || '',
    from: mailFrom || '',
    adminEmail: adminEmail || '',
    secure: process.env.SMTP_SECURE === 'true',
  },
  manualBkashNumber: process.env.BKASH_MERCHANT_NUMBER || '',
  databaseUrl,
  jwtSecret,
  jwtRefreshSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  bcryptRounds: Number.parseInt(process.env.BCRYPT_ROUNDS || '12', 10),
  cloudinary: {
    cloudName: cloudinaryCloudName,
    apiKey: cloudinaryApiKey,
    apiSecret: cloudinaryApiSecret,
  },
})
