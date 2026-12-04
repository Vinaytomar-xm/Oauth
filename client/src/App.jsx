import { useEffect, useState } from 'react';

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const loginFailed = new URLSearchParams(window.location.search).get('error');

  useEffect(() => {
    fetch('/auth/me', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setUser(data?.user ?? null))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function logout() {
    await fetch('/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
      credentials: 'include',
    });
    setUser(null);
  }

  if (loading) {
    return (
      <div className="card">
        <p>Loading…</p>
      </div>
    );
  }

  return (
    <div className="card">
      {user ? (
        <>
          {user.picture && (
            <img src={user.picture} alt="" className="avatar" referrerPolicy="no-referrer" />
          )}
          <h2>Welcome, {user.name}</h2>
          <p>{user.email}</p>
          <button className="secondary" onClick={logout}>
            Sign out
          </button>
        </>
      ) : (
        <>
          <h2>Welcome</h2>
          {loginFailed && <p className="error">Login failed. Please try again.</p>}
          <a href="/auth/google" className="btn">
            Sign in with Google
          </a>
        </>
      )}
    </div>
  );
}
