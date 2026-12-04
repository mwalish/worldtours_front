import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 3000 }, // matches CORS_ALLOWED_ORIGINS=http://localhost:3000 in the backend .env
  test: { environment: 'node', globals: true },
});
