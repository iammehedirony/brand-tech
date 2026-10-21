import nodemailer from 'nodemailer'
import { env } from './env.js'

const transporter = env.mail.enabled
  ? nodemailer.createTransport({
      host: env.mail.host,
      port: env.mail.port,
      secure: env.mail.secure,
      auth: {
        user: env.mail.user,
        pass: env.mail.password,
      },
    })
  : null

export default transporter
