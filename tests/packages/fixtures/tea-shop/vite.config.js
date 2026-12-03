import { defineConfig } from 'vite'
import clarity from '@ozsarman/clarityjs/vite'
export default defineConfig({ plugins: [clarity()], logLevel: 'warn' })
