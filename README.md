# MERN Google OAuth Login

Simple full-stack app: MongoDB + Express + React + Node.

## 1. Google Cloud setup
1. Go to Google Cloud Console > APIs & Services > Credentials.
2. Create an OAuth client ID (type: Web application).
3. Authorized JavaScript origin: `http://localhost:5173`
4. Authorized redirect URI: `http://localhost:5000/auth/google/callback`
5. Copy the client ID and secret.

## 2. Backend
```
cd server
npm install
cp .env.example .env     # fill in values
npm run dev
```

## 3. Frontend
```
cd client
npm install
npm run dev
```

Open http://localhost:5173 and click "Sign in with Google".

Make sure MongoDB is running locally (`mongodb://127.0.0.1:27017`) or set `MONGO_URI` to an Atlas connection string.
