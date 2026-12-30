import { readFileSync } from 'node:fs'
import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { firebaseConfig } from '../config.js'

export function adminServices() {
  const projectId = firebaseConfig.projectId
  const clientEmail = process.env.PATIOGO_FIREBASE_CLIENT_EMAIL
  const privateKey = process.env.PATIOGO_FIREBASE_PRIVATE_KEY
  if (Boolean(clientEmail) !== Boolean(privateKey)) throw new Error('Configuração incompleta da conta de serviço.')

  const existing = getApps().find(app => app.name === 'patiogo-server')
  if (existing) return { db: getFirestore(existing), auth: getAuth(existing) }

  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS
  const keyFile = !clientEmail && keyPath ? JSON.parse(readFileSync(keyPath, 'utf8')) : null
  if (keyFile?.type === 'service_account' && keyFile.project_id !== projectId) {
    throw Object.assign(new Error('A chave pertence a outro projeto Firebase.'), { code: 'patiogo/wrong-project' })
  }
  const credential = clientEmail
    ? cert({ projectId, clientEmail, privateKey: privateKey.replace(/\\n/g, '\n') })
    : keyFile?.type === 'service_account' ? cert(keyFile) : applicationDefault()
  const app = initializeApp({ projectId, credential }, 'patiogo-server')
  return { db: getFirestore(app), auth: getAuth(app) }
}
