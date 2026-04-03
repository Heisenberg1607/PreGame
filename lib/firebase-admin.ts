import admin from 'firebase-admin'

function initAdmin() {
  if (admin.apps.length) return admin

  const projectId = process.env.FIREBASE_PROJECT_ID
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
  const privateKeyRaw = process.env.FIREBASE_PRIVATE_KEY

  if (!projectId || !clientEmail || !privateKeyRaw) {
    throw new Error('Missing Firebase Admin env vars (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY)')
  }

  // .env usually stores newlines as \\n
  const privateKey = privateKeyRaw.replace(/\\n/g, '\n')

  admin.initializeApp({
    credential: admin.credential.cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  })

  return admin
}

let cached: typeof admin | null = null

export function getFirebaseAdmin() {
  cached = cached ?? initAdmin()
  return cached
}

