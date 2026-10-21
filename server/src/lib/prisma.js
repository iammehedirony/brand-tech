import pg from 'pg'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'
import { env } from '../config/env.js'
import { logger } from '../utils/logger.js'

const { Pool } = pg

const pool = new Pool({ connectionString: env.databaseUrl })
pool.on('error', (error) => logger.error('Unexpected PostgreSQL pool error.', { message: error.message }))
pool.on('connect', () => logger.info('PostgreSQL connection established.'))
const adapter = new PrismaPg(pool)

const prisma = new PrismaClient({ adapter })

export { pool }
export default prisma