import { PrismaClient } from '@prisma/client'

// Prevent multiple PrismaClient instances during Next.js hot reloads in dev.
// In production each worker gets exactly one client.

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined
}

const prisma: PrismaClient = global.__prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
})

if (process.env.NODE_ENV !== 'production') {
  global.__prisma = prisma
}

export default prisma
