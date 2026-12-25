import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ConfirmProvider } from './lib/confirm';
import './styles.css';
import { moveOldKeys } from './lib/renameKeys';

// Saved data from when the app was called OG Lessons.
moveOldKeys();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfirmProvider>
      <App />
    </ConfirmProvider>
  </React.StrictMode>,
);

// Works offline once opened, when served from its own web address (not inside another page).
if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window.self) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* not allowed here: the app still works online */
    });
  });
}
