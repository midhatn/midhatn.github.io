import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import '@fontsource-variable/alexandria/index.css';
import '@fontsource/aref-ruqaa/700.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/site.css';
import './styles/intl.css';
import { I18nProvider, initLocale } from './i18n';
import App from './App';

// Detect device language (query → saved → navigator.languages) before first paint.
initLocale();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>
);