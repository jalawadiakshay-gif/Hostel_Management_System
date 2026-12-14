import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './index.css';

// After a new deployment the old build's page files no longer exist. If one
// fails to load, reload once to pick up the new build (at most every 30 s).
window.addEventListener('vite:preloadError', (event) => {
  const key = 'kle-portal-reloaded-at';
  const last = Number(sessionStorage.getItem(key) || 0);
  if (Date.now() - last > 30000) {
    sessionStorage.setItem(key, String(Date.now()));
    event.preventDefault();
    window.location.reload();
  }
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
