import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const isProd = process.env.NODE_ENV === 'production';
const cookieBase = { httpOnly: true, sameSite: 'lax', secure: isProd, path: '/' };
const base64url = (buf) => buf.toString('base64url');

// Start login: create state, nonce and PKCE verifier, store them in a signed short-lived cookie, then redirect to Google.
export function startGoogleLogin(req, res) {
    const state = base64url(crypto.randomBytes(16));
    const nonce = base64url(crypto.randomBytes(16));
    const verifier = base64url(crypto.randomBytes(48));
    const challenge = base64url(crypto.createHash('sha256').update(verifier).digest());

    const txToken = jwt.sign({ state, nonce, verifier }, process.env.JWT_SECRET, { expiresIn: '5m' });
    res.cookie('oauth_tx', txToken, { ...cookieBase, maxAge: 5 * 60 * 1000 });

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

// Callback: check state, exchange code, verify ID token, save user, set app session cookie.
export async function handleGoogleCallback(req, res) {
    const failRedirect = () => res.redirect(`${CLIENT_URL}/?error=login_failed`);
    res.clearCookie('oauth_tx', cookieBase);

    try {
        const tx = jwt.verify(req.cookies.oauth_tx ?? '', process.env.JWT_SECRET, { algorithms: ['HS256'] });
        const { code, state, error } = req.query;
        if (error || typeof code !== 'string' || state !== tx.state) return failRedirect();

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
        if (!tokenRes.ok) return failRedirect();
        const { id_token } = await tokenRes.json();

        // Verifies signature, issuer, audience and expiry.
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

        const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: '2h' });
        res.cookie('token', token, { ...cookieBase, maxAge: 2 * 60 * 60 * 1000 });
        res.redirect(CLIENT_URL);
    } catch (err) {
        console.error('Google callback error:', err.message);
        failRedirect();
    }
}

// Return the logged-in user (requireAuth has already set req.user).
export function getCurrentUser(req, res) {
    const { name, email, picture } = req.user;
    res.json({ user: { name, email, picture } });
}

// Clear the session cookie. Requires a JSON content type, which blocks cross-site form posts.
export function logout(req, res) {
    if (!req.is('application/json')) return res.status(415).end();
    res.clearCookie('token', cookieBase);
    res.json({ ok: true });
}