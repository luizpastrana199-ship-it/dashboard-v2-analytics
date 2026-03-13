import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import './index.css'

// Layout and UI Components
import { Layout } from '@/components/layout/Layout'

// Page Components
import Dashboard from './pages/Dashboard'
import Predictions from './pages/Predictions'
import Recommendations from './pages/Recommendations'
import Comparison from './pages/Comparison'

// MCP Integration
import { MCPErrorBoundary } from './components/MCP/MCPErrorBoundary'

function App() {
  return (
    <MCPErrorBoundary
      enableRecovery={true}
      showDetails={import.meta.env.DEV}
    >
      <Router>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/predictions" element={<Predictions />} />
            <Route path="/recommendations" element={<Recommendations />} />
            <Route path="/comparison" element={<Comparison />} />
            <Route
              path="*"
              element={
                <div className="flex flex-col items-center justify-center py-12">
                  <h1 className="mb-4 text-2xl font-bold">Página não encontrada</h1>
                  <p className="text-muted-foreground mb-4">
                    A página que você está procurando não existe.
                  </p>
                  <button
                    onClick={() => window.history.back()}
                    className="rounded-md bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90"
                  >
                    Voltar
                  </button>
                </div>
              }
            />
          </Routes>
        </Layout>
      </Router>
    </MCPErrorBoundary>
  )
}

export default App