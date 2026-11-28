import { defineConfig, searchForWorkspaceRoot } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    fs: { allow: [searchForWorkspaceRoot(process.cwd())] }
  }
});
