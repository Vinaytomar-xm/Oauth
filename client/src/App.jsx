// import { useEffect, useState } from 'react';

// export default function App() {
//   const [token, setToken] = useState(() => sessionStorage.getItem('token'));
//   const [user, setUser] = useState(null);
//   const [error, setError] = useState(null);
//   const [loading, setLoading] = useState(() => {
//     const hasCode = new URLSearchParams(window.location.search).has('code');
//     return hasCode || !!sessionStorage.getItem('token');
//   });

//   // Step 1: Google se wapas aane par URL mein code hota hai. Use JWT ke liye exchange karte hain.
//   useEffect(() => {
//     const params = new URLSearchParams(window.location.search);
//     if (params.get('error')) setError('Login failed. Please try again.');

//     const code = params.get('code');
//     if (!code) return;
//     window.history.replaceState({}, '', '/');

//     fetch('/auth/exchange', {
//       method: 'POST',
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify({ code }),
//     })
//       .then((res) => (res.ok ? res.json() : Promise.reject(new Error('exchange failed'))))
//       .then((data) => {
//         sessionStorage.setItem('token', data.token);
//         setToken(data.token);
//       })
//       .catch(() => {
//         setError('Login failed. Please try again.');
//         setLoading(false);
//       });
//   }, []);

//   // Step 2: Token ho to user load karte hain.
//   useEffect(() => {
//     if (!token) {
//       setUser(null);
//       setLoading(false);
//       return;
//     }

//     fetch('/auth/me', { headers: { Authorization: `Bearer ${token}` } })
//       .then((res) => res.json())
//       .then((data) => {
//         if (data.user) {
//           setUser(data.user);
//         } else {
//           sessionStorage.removeItem('token');
//           setToken(null);
//         }
//       })
//       .catch(() => setUser(null))
//       .finally(() => setLoading(false));
//   }, [token]);

//   function logout() {
//     sessionStorage.removeItem('token');
//     setToken(null);
//     setUser(null);
//   }

//   if (loading) {
//     return (
//       <div className="card">
//         <p>Loading…</p>
//       </div>
//     );
//   }

//   return (
//     <div className="card">
//       {user ? (
//         <>
//           {user.picture && (
//             <img src={user.picture} alt="" className="avatar" referrerPolicy="no-referrer" />
//           )}
//           <h2>Welcome, {user.name}</h2>
//           <p>{user.email}</p>
//           <button className="secondary" onClick={logout}>
//             Sign out
//           </button>
//         </>
//       ) : (
//         <>
//           <h2>Welcome</h2>
//           {error && <p className="error">{error}</p>}
//           <a href="/auth/google" className="btn">
//             Sign in with Google
//           </a>
//         </>
//       )}
//     </div>
//   );
// }

import { useEffect, useState } from 'react';

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('error')) {
      setError('Login failed. Please try again.');
    }

    // Login ke baad backend token ko URL fragment (#token=...) mein bhejta hai
    const fromHash = new URLSearchParams(window.location.hash.slice(1)).get('token');
    if (fromHash) {
      sessionStorage.setItem('token', fromHash);
      window.history.replaceState({}, '', '/');
    }

    const token = sessionStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }

    fetch('/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user);
        } else {
          sessionStorage.removeItem('token');
        }
      })
      .catch(() => setError('Could not reach the server.'))
      .finally(() => setLoading(false));
  }, []);

  function logout() {
    sessionStorage.removeItem('token');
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
          {error && <p className="error">{error}</p>}
          <a href="/auth/google" className="btn">
            Sign in with Google
          </a>
        </>
      )}
    </div>
  );
}