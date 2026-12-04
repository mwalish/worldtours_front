import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import 'bootstrap-icons/font/bootstrap-icons.css';
import './index.css';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import { AuthProvider } from './lib/auth';
import { MotionRoot } from './lib/motion';
import { SiteProvider } from './lib/site';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <MotionRoot>
        <AuthProvider>
          <SiteProvider>
            <ErrorBoundary>
              <App />
            </ErrorBoundary>
          </SiteProvider>
        </AuthProvider>
      </MotionRoot>
    </BrowserRouter>
  </React.StrictMode>,
);
