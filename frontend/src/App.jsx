import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { StatusProvider } from './StatusContext'
import Sidebar from './components/layout/Sidebar'
import TopBar from './components/layout/TopBar'
import Encode from './pages/Encode'
import Decode from './pages/Decode'
import Analyze from './pages/Analyze'
import Performance from './pages/Performance'

export default function App() {
  return (
    <BrowserRouter>
      <StatusProvider>
        <div className="flex h-screen overflow-hidden bg-bg-base">
          <Sidebar />
          <div className="flex flex-col flex-1 min-w-0">
            <TopBar />
            <main className="flex-1 overflow-y-auto px-4 md:px-6 py-6">
              <Routes>
                <Route path="/encode" element={<Encode />} />
                <Route path="/decode" element={<Decode />} />
                <Route path="/analyze" element={<Analyze />} />
                <Route path="/performance" element={<Performance />} />
                <Route path="*" element={<Navigate to="/encode" replace />} />
              </Routes>
            </main>
          </div>
        </div>
      </StatusProvider>
    </BrowserRouter>
  )
}
