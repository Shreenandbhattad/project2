import React, { useState } from 'react'
import MapView from './components/MapView'

export default function App() {
  const [token, setToken] = useState(null)

  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      <div style={{ width: '300px', padding: '12px', boxSizing: 'border-box', borderRight: '1px solid #ddd' }}>
        <h3>CrowdMap</h3>
        {!token ? (
          <Auth setToken={setToken} />
        ) : (
          <div>
            <p>Logged in</p>
            <button onClick={() => setToken(null)}>Logout</button>
          </div>
        )}
        <p style={{ marginTop: 12 }}>Click the map to add an issue.</p>
      </div>
      <div style={{ flex: 1 }}>
        <MapView token={token} />
      </div>
    </div>
  )
}

function Auth({ setToken }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')

  async function register() {
    const r = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:4000') + '/api/auth/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, password })
    })
    if (r.ok) alert('registered, login now')
    else {
      const data = await r.json().catch(()=>({}))
      alert(data.error || 'error')
    }
  }

  async function login() {
    const r = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:4000') + '/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password })
    })
    const data = await r.json()
    if (r.ok) setToken(data.token)
    else alert(data.error || 'login failed')
  }

  return (
    <div>
      <input placeholder="name" value={name} onChange={e => setName(e.target.value)} style={{ width: '100%', marginBottom: 6 }} />
      <input placeholder="email" value={email} onChange={e => setEmail(e.target.value)} style={{ width: '100%', marginBottom: 6 }} />
      <input placeholder="password" type="password" value={password} onChange={e => setPassword(e.target.value)} style={{ width: '100%', marginBottom: 6 }} />
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={login}>Login</button>
        <button onClick={register}>Register</button>
      </div>
    </div>
  )
}
