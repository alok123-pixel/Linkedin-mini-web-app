import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import { NotificationProvider } from './context/NotificationContext.jsx'
import ErrorBoundary from './components/common/ErrorBoundary.jsx'

createRoot(document.getElementById('root')).render(
    <ErrorBoundary>
    <BrowserRouter>
    <AuthProvider>
       <NotificationProvider>
          <App />
       </NotificationProvider>
    </AuthProvider>
    </BrowserRouter>
    </ErrorBoundary>,
)
