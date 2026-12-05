import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import LoginTx from '../models/LoginTx.js';
import ExchangeCode from '../models/ExchangeCode.js';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const base64url = (buf) => buf.toString('base64url');

// 1. Start login: state, nonce and PKCE verifier MongoDB mein store hote hain, cookie mein nahi.
export async function startGoogleLogin(req, res) {
  const state = base64url(crypto.randomBytes(16));
  const nonce = base64url(crypto.randomBytes(16));
  const verifier = base64url(crypto.randomBytes(48));
  const challenge = base64url(crypto.createHash('sha256').update(verifier).digest());

  await LoginTx.create({ state, nonce, verifier });

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: process.env.GOOGLE_REDIRECT_URI,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });

  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
}

// 2. Callback: Google ko verify karke user save karte hain, phir browser ko one-time code ke saath frontend par bhejte hain.
export async function handleGoogleCallback(req, res) {
  const failRedirect = () => res.redirect(`${CLIENT_URL}/?error=login_failed`);

  try {
    const { code, state, error } = req.query;
    if (error || typeof code !== 'string' || typeof state !== 'string') return failRedirect();

    const tx = await LoginTx.findOneAndDelete({ state });
    if (!tx) return failRedirect();

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: process.env.GOOGLE_REDIRECT_URI,
        grant_type: 'authorization_code',
        code_verifier: tx.verifier,
      }),
    });
    if (!tokenRes.ok) {
      console.error('Token exchange failed:', tokenRes.status, await tokenRes.text());
      return failRedirect();
    }
    const { id_token } = await tokenRes.json();

    const ticket = await googleClient.verifyIdToken({
      idToken: id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const profile = ticket.getPayload();
    if (profile.nonce !== tx.nonce || !profile.email_verified) return failRedirect();

    const user = await User.findOneAndUpdate(
      { googleId: profile.sub },
      { email: profile.email, name: profile.name, picture: profile.picture },
      { upsert: true, new: true }
    );

    const exchangeCode = base64url(crypto.randomBytes(32));
    await ExchangeCode.create({ code: exchangeCode, userId: user._id });

    res.redirect(`${CLIENT_URL}/?code=${exchangeCode}`);
  } catch (err) {
    console.error('Google callback error:', err.message);
    failRedirect();
  }
}

// 3. Frontend one-time code bhejta hai, badle mein JWT milta hai. Code ek hi baar chalta hai.
export async function exchangeCode(req, res) {
  const { code } = req.body ?? {};
  if (typeof code !== 'string') return res.status(400).json({ error: 'Missing code' });

  const record = await ExchangeCode.findOneAndDelete({ code });
  if (!record) return res.status(401).json({ error: 'Invalid or expired code' });

  const token = jwt.sign({ sub: record.userId.toString() }, process.env.JWT_SECRET, { expiresIn: '2h' });
  res.json({ token });
}

// 4. Session check: Authorization header se token padhte hain. Logged out ho to user: null.
export async function getSession(req, res) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.json({ user: null });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    const user = await User.findById(payload.sub);
    if (!user) return res.json({ user: null });
    res.json({ user: { name: user.name, email: user.email, picture: user.picture } });
  } catch {
    res.json({ user: null });
  }
}