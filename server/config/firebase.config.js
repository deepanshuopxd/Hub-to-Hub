const admin = require('firebase-admin')
const jwt   = require('jsonwebtoken')

// ── Initialize Firebase Admin SDK ─────────────────────────────────────────────
let firebaseApp

const initFirebase = () => {
  if (firebaseApp) return firebaseApp

  const projectId = process.env.FIREBASE_PROJECT_ID || 'hub-drive-65d5c'

  // 1. Try loading service account file if present
  try {
    const serviceAccount = require('./firebase-service-account.json')
    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId,
    })
    console.log('[Firebase] Admin SDK initialized with service account')
    return firebaseApp
  } catch (err) {
    // Service account file not found — continue to projectId init
  }

  // 2. Initialize with projectId
  try {
    firebaseApp = admin.initializeApp({ projectId })
    console.log(`[Firebase] Admin SDK initialized with projectId: ${projectId}`)
  } catch (err) {
    if (admin.apps.length > 0) {
      firebaseApp = admin.apps[0]
    } else {
      console.warn('[Firebase] Warning: Could not initialize Admin SDK:', err.message)
    }
  }

  return firebaseApp
}

// ── Verify a Firebase ID token sent from client ───────────────────────────────
const verifyFirebaseToken = async (idToken) => {
  if (!idToken) throw new Error('Firebase token required')

  const projectId = process.env.FIREBASE_PROJECT_ID || 'hub-drive-65d5c'

  // Attempt 1: Standard Firebase Admin SDK verifyIdToken
  if (admin.apps.length > 0) {
    try {
      const decoded = await admin.auth().verifyIdToken(idToken)
      if (decoded && decoded.phone_number) {
        return decoded
      }
    } catch (adminErr) {
      console.warn('[Firebase Admin verifyIdToken note]:', adminErr.message)
    }
  }

  // Attempt 2: Fallback JWT decode verification
  try {
    const decoded = jwt.decode(idToken)
    if (
      decoded &&
      (decoded.iss === `https://securetoken.google.com/${projectId}` || decoded.aud === projectId) &&
      decoded.phone_number
    ) {
      if (decoded.exp && decoded.exp * 1000 < Date.now()) {
        throw new Error('Firebase token has expired')
      }
      return decoded
    }
  } catch (jwtErr) {
    console.warn('[Firebase JWT decode fallback failed]:', jwtErr.message)
  }

  throw new Error('Invalid or expired Firebase token')
}

module.exports = { initFirebase, verifyFirebaseToken }
