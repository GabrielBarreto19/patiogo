import { initializeApp } from 'firebase/app'
import { browserSessionPersistence, getAuth, setPersistence, signInWithCustomToken } from 'firebase/auth'
import { collection, doc, getDocFromServer, getFirestore, onSnapshot, runTransaction, updateDoc } from 'firebase/firestore'
import { restoreRecords, serializeRecords } from './records'
import { firebaseConfig } from '../config.js'

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)
const db = getFirestore(app)

export async function signInAccount(username, password) {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  if (response.status === 401) throw new Error('Usuário ou senha inválidos.')
  if (response.status === 429) throw new Error('Muitas tentativas. Aguarde alguns minutos e tente novamente.')
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.error || 'O serviço de login está indisponível. Tente novamente.')
  }
  const { token } = await response.json().catch(() => ({}))
  if (typeof token !== 'string') throw new Error('O servidor do PatioGo não retornou um token de acesso.')
  try {
    await setPersistence(auth, browserSessionPersistence)
    return await signInWithCustomToken(auth, token)
  } catch (error) {
    const messages = {
      'auth/network-request-failed': 'Confira sua conexão e tente novamente.',
      'auth/unsupported-persistence-type': 'O navegador bloqueou o armazenamento da sessão. Verifique as configurações de privacidade.',
    }
    throw new Error(messages[error.code] || 'Não foi possível entrar. Tente novamente.')
  }
}

export async function isPlatformAdmin(uid) {
  const registration = await getDocFromServer(doc(db, 'platform', 'admin'))
  return registration.data()?.uid === uid
}

export function watchCompanies(onCompanies, onError) {
  return onSnapshot(collection(db, 'businesses'), { includeMetadataChanges: true }, snapshot => {
    if (snapshot.metadata.fromCache) return
    onCompanies(snapshot.docs.map(company => ({ id: company.id, settings: company.data().settings }))
      .sort((a, b) => a.settings.name.localeCompare(b.settings.name, 'pt-BR')))
  }, onError)
}

export function watchCompany(id, onCompanies, onError) {
  return onSnapshot(doc(db, 'businesses', id), { includeMetadataChanges: true }, snapshot => {
    if (snapshot.metadata.fromCache) return
    if (!snapshot.exists()) {
      onError()
      return
    }
    onCompanies([{ id: snapshot.id, settings: snapshot.data().settings }])
  }, onError)
}

export async function createCompanyUser(companyId, username, password) {
  const token = await auth.currentUser?.getIdToken()
  if (!token) throw new Error('Entre como administrador.')
  const response = await fetch('/api/auth/company-user', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({ companyId, username, password }),
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Não foi possível cadastrar o acesso.')
  return result.username
}

export async function createCloudCompany(id, settings) {
  const company = doc(db, 'businesses', id)
  return runTransaction(db, async transaction => {
    const existing = await transaction.get(company)
    if (existing.exists()) return false
    transaction.set(company, { settings })
    return true
  })
}

export async function saveCloudSettings(id, settings) {
  await updateDoc(doc(db, 'businesses', id), { settings })
}

export function watchRecords(companyId, onRecords, onError) {
  const records = collection(db, 'businesses', companyId, 'records')
  return onSnapshot(records, { includeMetadataChanges: true }, snapshot => {
    if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return
    const documents = new Map(snapshot.docs.map(item => [item.id, item.data()]))
    try {
      onRecords({ data: restoreRecords(documents), revision: documents.get('revision')?.value ?? 0 })
    } catch {
      onError()
    }
  }, onError)
}

export async function saveRecords(companyId, current, next, revision) {
  const records = collection(db, 'businesses', companyId, 'records')
  const version = doc(records, 'revision')
  const before = serializeRecords(current)
  const after = serializeRecords(next)
  const changes = [...after].filter(([key, value]) => JSON.stringify(before.get(key)) !== JSON.stringify(value))
  const removed = [...before.keys()].filter(key => !after.has(key))
  if (!changes.length && !removed.length) return
  await runTransaction(db, async transaction => {
    const stored = await transaction.get(version)
    if ((stored.data()?.value ?? 0) !== revision) {
      throw new Error('Os dados foram atualizados em outro aparelho. Confira as alterações e tente novamente.')
    }
    for (const [key, value] of changes) transaction.set(doc(records, key), value)
    for (const key of removed) transaction.delete(doc(records, key))
    transaction.set(version, { value: revision + 1 })
  })
}
