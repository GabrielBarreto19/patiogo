import { initializeApp } from 'firebase/app'
import { browserSessionPersistence, getAuth, setPersistence, signInWithCustomToken } from 'firebase/auth'
import { collection, doc, getDocFromServer, getFirestore, onSnapshot, runTransaction, updateDoc } from 'firebase/firestore'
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
      'auth/configuration-not-found': 'O Firebase Authentication ainda não foi inicializado neste projeto.',
      'auth/operation-not-allowed': 'O projeto Firebase ainda não aceita login por token personalizado.',
      'auth/invalid-api-key': 'A chave Web do Firebase está inválida ou bloqueada para este endereço.',
      'auth/custom-token-mismatch': 'A chave do servidor e a configuração Web pertencem a projetos Firebase diferentes.',
      'auth/network-request-failed': 'O navegador não conseguiu alcançar o Firebase. Confira a conexão.',
      'auth/unsupported-persistence-type': 'O navegador bloqueou o armazenamento da sessão. Verifique as configurações de privacidade.',
    }
    throw new Error(messages[error.code] || 'O Firebase recusou o login (' + (error.code ?? 'erro sem código') + ').')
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
