import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

function loginEndpoint(server) {
  server.middlewares.use('/api/auth/login', async (request, response) => {
    const { default: login } = await import('./api/auth/login.js')
    await login(request, response)
  })
  server.middlewares.use('/api/auth/company-user', async (request, response) => {
    const { default: companyUser } = await import('./api/auth/company-user.js')
    await companyUser(request, response)
  })
}

export default defineConfig(({ mode }) => {
  for (const [key, value] of Object.entries(loadEnv(mode, process.cwd(), ['PATIOGO_FIREBASE_', 'GOOGLE_APPLICATION_CREDENTIALS']))) {
    process.env[key] ??= value
  }
  return {
    plugins: [react(), { name: 'patiogo-login', configureServer: loginEndpoint, configurePreviewServer: loginEndpoint }],
  }
})
