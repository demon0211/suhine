import { useState } from 'react'
import TrafficDashboard from './components/TrafficDashboard'
import DocumentFormatter from './components/DocumentFormatter'
import './index.css'

function App() {
  const [activeTab, setActiveTab] = useState('traffic');

  return (
    <>
      <h1>AI Smart System</h1>

      <div style={{ marginBottom: '2rem', display: 'flex', gap: '1rem', justifyContent: 'center' }}>
        <button
          onClick={() => setActiveTab('traffic')}
          style={{
            backgroundColor: activeTab === 'traffic' ? '#2563eb' : '#1e293b',
            border: activeTab === 'traffic' ? '1px solid #60a5fa' : '1px solid transparent'
          }}
        >
          Traffic Control
        </button>
        <button
          onClick={() => setActiveTab('docs')}
          style={{
            backgroundColor: activeTab === 'docs' ? '#2563eb' : '#1e293b',
            border: activeTab === 'docs' ? '1px solid #60a5fa' : '1px solid transparent'
          }}
        >
          Doc Formatter
        </button>
      </div>

      <div className="card">
        {activeTab === 'traffic' ? <TrafficDashboard /> : <DocumentFormatter />}
      </div>
    </>
  )
}

export default App
