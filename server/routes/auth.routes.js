const router   = require('express').Router()
const passport = require('passport')
const { protect } = require('../middleware/auth.middleware')
const {
  register, login, googleCallback,
  getMe, updateProfile, changePassword, topUpWallet,
} = require('../controllers/auth.controller')
const { verifyPhone, linkPhone, registerWithPhone } = require('../controllers/otp.controller')

// ── Standard auth ─────────────────────────────────────────────────────────────
router.post  ('/register',              register)
router.post  ('/login',                 login)
router.get   ('/me',                    protect, getMe)
router.put   ('/profile',               protect, updateProfile)
router.post  ('/change-password',       protect, changePassword)
router.patch ('/wallet',                protect, topUpWallet)

// ── Google OAuth ──────────────────────────────────────────────────────────────
// Step 1: redirect user to Google (encode client origin in state)
router.get('/google', (req, res, next) => {
  const clientOrigin = req.query.client_origin || (req.headers.referer ? new URL(req.headers.referer).origin : '')
  const state = clientOrigin ? Buffer.from(JSON.stringify({ clientOrigin })).toString('base64') : undefined

  passport.authenticate('google', {
    scope: ['profile', 'email'],
    state,
    session: false,
  })(req, res, next)
})

// Step 2: Google redirects back here with auth code
router.get('/google/callback', (req, res, next) => {
  let fallbackClient = 'http://localhost:5173'
  if (process.env.CLIENT_URL && process.env.CLIENT_URL !== '*') {
    fallbackClient = process.env.CLIENT_URL
  }
  if (req.query.state) {
    try {
      const decoded = JSON.parse(Buffer.from(req.query.state, 'base64').toString('utf8'))
      if (decoded.clientOrigin) fallbackClient = decoded.clientOrigin
    } catch (e) {
      // ignore
    }
  }

  passport.authenticate('google', {
    failureRedirect: `${fallbackClient}/login?error=oauth_failed`,
    session: false,
  })(req, res, (err) => {
    if (err) {
      console.error('[Google OAuth Failure]', err)
      return res.redirect(`${fallbackClient}/login?error=oauth_failed`)
    }
    return googleCallback(req, res, next)
  })
})

// ── Firebase Phone OTP ────────────────────────────────────────────────────────
// OTP is handled entirely on the frontend via Firebase SDK
// Backend just verifies the resulting Firebase ID token
router.post('/verify-phone',          verifyPhone)           // login with phone
router.post('/link-phone',            protect, linkPhone)    // add phone to existing account
router.post('/register-with-phone',   registerWithPhone)     // register with phone OTP

module.exports = router