import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/jersey-10'
import '@fontsource/jersey-20'
import '@fontsource/jersey-25'
import './styles/storybook.css'
import { App } from './App.js'

const rootEl = document.getElementById('root')
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  )
}
