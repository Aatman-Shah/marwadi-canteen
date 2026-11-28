import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { NotificationProvider } from './context/NotificationContext.jsx'
import { CartProvider } from './context/CartContext.jsx'
import ToastStack from './components/ToastStack.jsx'
import ThemeToggle from './components/ThemeToggle.jsx'
import LiquidBackdrop from './components/LiquidBackdrop.jsx'
import { initLiquidGlass } from './lib/liquidGlass.js'
import { initTheme } from './lib/theme.js'
import './styles/app.css'
import './styles/glass.css'

initTheme()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <LiquidBackdrop />
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider>
          <CartProvider>
            <App />
          </CartProvider>
          <ToastStack />
          <ThemeToggle />
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)

initLiquidGlass()
