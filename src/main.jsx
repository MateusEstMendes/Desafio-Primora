import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource-variable/plus-jakarta-sans';
import './components/componentsCSS/tokens.css';
import App from './App';
import { applyThemeTokens } from './utils/themeTokens';

let initialTheme = 'light';
try { initialTheme = localStorage.getItem('color-scheme') || 'light'; } catch {}
applyThemeTokens(initialTheme);

if (import.meta.env.DEV && !import.meta.env.VITEST) {
  import('@axe-core/react')
    .then((axe) => axe.default(React, ReactDOM, 1000))
    .catch(() => {});
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
