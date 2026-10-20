import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL;

// কানেকশন পুল এবং প্রিজমা অ্যাডাপ্টার সেটআপ
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);

// প্রিজমা ক্লায়েন্ট ইনিশিয়ালাইজ
const prisma = new PrismaClient({ adapter });

export default prisma;