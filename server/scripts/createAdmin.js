import 'dotenv/config'
import bcrypt from 'bcrypt'
import prisma, { pool } from '../src/lib/prisma.js'
import { env } from '../src/config/env.js'

const promoteOnly = process.argv.slice(2).every((argument) => argument === '--promote')
const unknownArguments = process.argv
  .slice(2)
  .filter((argument) => argument !== '--promote')

if (unknownArguments.length > 0 || process.argv.slice(2).filter((argument) => argument === '--promote').length > 1) {
  throw new Error('Usage: npm run admin:create -- [--promote]')
}

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
const password = process.env.ADMIN_PASSWORD
const name = process.env.ADMIN_NAME?.trim()

if (!email || !password || !name) {
  throw new Error('ADMIN_EMAIL, ADMIN_PASSWORD and ADMIN_NAME are required.')
}

async function createAdmin() {
  const existingUser = await prisma.user.findUnique({ where: { email } })

  if (existingUser) {
    if (!promoteOnly) {
      console.log(`No changes made: a user with ${email} already exists.`)
      return
    }

    if (existingUser.role !== 'ADMIN') {
      await prisma.user.update({
        where: { id: existingUser.id },
        data: { role: 'ADMIN', tokenVersion: { increment: 1 } },
      })
      console.log(`Promoted ${email} to ADMIN.`)
      return
    }

    console.log(`No changes made: ${email} is already an ADMIN.`)
    return
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds)
  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: 'ADMIN',
    },
  })

  console.log(`Created ADMIN user ${email}.`)
}

try {
  await createAdmin()
} catch (error) {
  console.error(`Admin bootstrap failed: ${error.message}`)
  process.exitCode = 1
} finally {
  await prisma.$disconnect()
  await pool.end()
}
