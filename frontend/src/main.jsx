// Code map: React application entry point and cleanup of legacy browser push support.
import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { I18nProvider } from './i18n'
import './styles.css'
import 'leaflet/dist/leaflet.css'

// Unregister any service worker left by an earlier browser-push build.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(registrations => {
    registrations.forEach(async registration => {
      try {
        const subscription = await registration.pushManager?.getSubscription()
        if (subscription) await subscription.unsubscribe()
      } catch {
        // Cleanup is best-effort; the app no longer creates push subscriptions.
      }
      await registration.unregister()
    })
  }).catch(() => {})
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode><I18nProvider><BrowserRouter><App /></BrowserRouter></I18nProvider></React.StrictMode>
)
