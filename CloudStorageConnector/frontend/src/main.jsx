import React from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'
import App from './App'

import { GoogleOAuthProvider } from '@react-oauth/google'

const container = document.getElementById('root')
const root = createRoot(container)
const googleClientId = '1017643194098-b80s9okub9v9qf1165r492is5qob419l.apps.googleusercontent.com'

root.render(
    <React.StrictMode>
        <GoogleOAuthProvider clientId={googleClientId}>
            <App/>
        </GoogleOAuthProvider>
    </React.StrictMode>
)
