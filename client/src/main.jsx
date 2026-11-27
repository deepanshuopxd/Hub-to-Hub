import React from 'react'
import ReactDOM from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { store } from './store/store'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
        <Toaster
          position="bottom-right"
          gutter={8}
          toastOptions={{
            duration: 3500,
            className: 'toast-routex',
            success: {
              iconTheme: { primary: '#2EE6C7', secondary: '#05080C' },
            },
            error: {
              iconTheme: { primary: '#E24B6A', secondary: '#E6F0F3' },
            },
          }}
        />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
)