import { initializeApp } from 'firebase/app'
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth'

// ── Firebase config ───────────────────────────────────────────────────────────
const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
}

const app  = initializeApp(firebaseConfig)
const auth = getAuth(app)

// ── Send OTP to phone ─────────────────────────────────────────────────────────
export const sendPhoneOTP = async (phone, elementId = 'recaptcha-container') => {
  const container = document.getElementById(elementId)
  if (!container) {
    throw new Error(`Element #${elementId} not found for reCAPTCHA`)
  }

  // Safely clear any previous verifier widget to prevent "already rendered" errors
  if (window.recaptchaVerifier) {
    try {
      window.recaptchaVerifier.clear()
    } catch {
      // ignore
    }
    window.recaptchaVerifier = null
  }
  container.innerHTML = ''

  const verifier = new RecaptchaVerifier(auth, container, {
    size: 'invisible',
    callback: () => {},
    'expired-callback': () => {
      if (window.recaptchaVerifier) {
        try { window.recaptchaVerifier.clear() } catch {}
        window.recaptchaVerifier = null
      }
    },
  })
  window.recaptchaVerifier = verifier

  const e164Phone = phone.startsWith('+') ? phone : `+91${phone}`
  try {
    const result = await signInWithPhoneNumber(auth, e164Phone, verifier)
    return result
  } catch (err) {
    if (window.recaptchaVerifier) {
      try { window.recaptchaVerifier.clear() } catch {}
      window.recaptchaVerifier = null
    }
    throw err
  }
}

// ── Confirm OTP + get ID token ────────────────────────────────────────────────
export const confirmPhoneOTP = async (confirmationResult, otp) => {
  if (!confirmationResult || !confirmationResult.confirm) {
    throw new Error('Please request an OTP first')
  }
  const credential = await confirmationResult.confirm(otp)
  const idToken    = await credential.user.getIdToken()
  return idToken
}

export { auth }
export default app
