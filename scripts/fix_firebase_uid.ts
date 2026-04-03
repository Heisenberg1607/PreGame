import prisma from '../lib/prisma'

async function main() {
  console.log('Adding firebase_uid column and index if missing...')
  await prisma.$executeRawUnsafe(`
    ALTER TABLE "app_users" ADD COLUMN IF NOT EXISTS "firebase_uid" TEXT;
  `)
  await prisma.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS "app_users_firebase_uid_key"
    ON "app_users"("firebase_uid");
  `)
  console.log('Done.')
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

