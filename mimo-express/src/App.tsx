import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import AdminPage from './pages/AdminPage'
import AdminListPage from './pages/AdminListPage'
import TrackingPage from './pages/TrackingPage'
import './App.css'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/admin" replace />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/admin/pedidos" element={<AdminListPage />} />
        <Route path="/rastreamento/:orderId" element={<TrackingPage />} />
      </Routes>
    </Router>
  )
}

export default App