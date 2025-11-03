import React, { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet'

const defaultCenter = [20.0, 78.0]

function ClickHandler({ onClick }) {
  useMapEvents({ click: (e) => onClick(e.latlng) })
  return null
}

export default function MapView({ token }) {
  const [issues, setIssues] = useState([])
  const [adding, setAdding] = useState(null)
  const [form, setForm] = useState({ title: '', description: '', type: '' })

  useEffect(() => { load() }, [])
  async function load() {
    const res = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:4000') + '/api/issues')
    const data = await res.json()
    setIssues(data)
  }

  function onMapClick(latlng) {
    setAdding(latlng)
    setForm({ title: '', description: '', type: '' })
  }

  async function submit(e) {
    e.preventDefault()
    if (!token) return alert('login first')
    const fd = new FormData()
    fd.append('title', form.title)
    fd.append('description', form.description)
    fd.append('type', form.type)
    fd.append('lat', adding.lat)
    fd.append('lng', adding.lng)
    const res = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:4000') + '/api/issues', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd })
    if (res.ok) { setAdding(null); load() }
    else {
      const data = await res.json().catch(()=>({}))
      alert(data.error || 'error')
    }
  }

  return (
    <MapContainer center={defaultCenter} zoom={5} style={{ height: '100%', width: '100%' }}>
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <ClickHandler onClick={onMapClick} />
      {issues.map(i => (
        <Marker key={i.id} position={[i.lat, i.lng]}>
          <Popup>
            <div style={{ minWidth: 200 }}>
              <h4>{i.title}</h4>
              <p>{i.description}</p>
              <p>Type: {i.type} - Status: {i.status}</p>
              <p>Upvotes: {i.upvotes}</p>
            </div>
          </Popup>
        </Marker>
      ))}

      {adding && (
        <Marker position={[adding.lat, adding.lng]}>
          <Popup>
            <form onSubmit={submit}>
              <input placeholder="title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              <textarea placeholder="description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              <input placeholder="type" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} />
              <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                <button type="submit">Submit</button>
                <button type="button" onClick={() => setAdding(null)}>Cancel</button>
              </div>
            </form>
          </Popup>
        </Marker>
      )}
    </MapContainer>
  )
}
