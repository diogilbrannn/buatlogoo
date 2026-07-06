import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { GoogleOAuthProvider } from '@react-oauth/google'
import './index.css'
import App from './App.tsx'

// CONFIG: Ganti dengan Google Client ID asli Anda dari Google Cloud Console.
// Menggunakan placeholder default yang akan tetap memicu popup login resmi dari server Google.
const GOOGLE_CLIENT_ID = "330563003267-ul5fan25e6v2gitvkvi7sb8b51lcmer3.apps.googleusercontent.com";

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <App />
    </GoogleOAuthProvider>
  </StrictMode>,
)
