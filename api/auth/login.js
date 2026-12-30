import { createHash } from 'node:crypto'
import { adminServices } from '../../server/firebase-admin.js'
import { validPassword, verifyPassword } from '../../server/passwords.js'
import { readBody, respond } from '../../server/http.js'
import { normalizeUsername } from '../../server/username.js'

async function reserveAttempt(db, request) {
  const address = (process.env.VERCEL && request.headers['x-vercel-forwarded-for']) || request.socket.remoteAddress || 'unknown'
  const key = createHash('sha256').update(String(address)).digest('hex')
  const reference = db.collection('platformLoginLimits').doc(key)
  const now = Date.now()
  return db.runTransaction(async transaction => {
    const data = (await transaction.get(reference)).data()
    const current = data?.until > now ? data : { count: 0, until: now + 10 * 60_000 }
    if (current.count >= 10) return false
    transaction.set(reference, { count: current.count + 1, until: current.until, expireAt: new Date(current.until) })
    return true
  })
}

export default async function login(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST')
    return respond(response, 405, { error: 'Método inválido.' })
  }

  let input
  try {
    input = await readBody(request)
  } catch {
    return respond(response, 400, { error: 'Solicitação inválida.' })
  }

  const username = normalizeUsername(input?.username)
  if (!username || !validPassword(input?.password)) {
    return respond(response, 400, { error: 'Credenciais inválidas.' })
  }

  let stage = 'credenciais do servidor'
  try {
    const { auth, db } = adminServices()
    stage = 'acesso ao Firestore'
    if (!await reserveAttempt(db, request)) return respond(response, 429, { error: 'Muitas tentativas.' })
    let credentials = (await db.doc('platformUsers/' + username).get()).data()
    if (!credentials && username === 'gabriel') {
      const legacy = (await db.doc('platformSecrets/admin').get()).data()
      if (legacy) credentials = { ...legacy, role: 'platformAdmin' }
    }
    const passwordMatches = await verifyPassword(input.password, credentials)
    if (!passwordMatches || credentials.username !== username) {
      return respond(response, 401, { error: 'Usuário ou senha inválidos.' })
    }
    const claims = credentials.role === 'platformAdmin'
      ? { patioGoRole: 'platformAdmin', patioGoAdminVersion: credentials.version }
      : { patioGoRole: 'company', patioGoCompany: credentials.companyId, patioGoUsername: username, patioGoCompanyVersion: credentials.version }
    stage = 'emissão do token'
    const token = await auth.createCustomToken(credentials.uid, claims)
    return respond(response, 200, { token })
  } catch (failure) {
    const code = failure.code ?? failure.errorInfo?.code
    console.error('[PatioGo] Falha no login em ' + stage, code ?? 'erro sem código')
    let error = 'Falha no login durante ' + stage + '. Consulte o terminal do servidor.'
    if (code === 'ENOENT') error = 'O servidor não encontrou o arquivo da chave do Firebase.'
    if (code === 'patiogo/wrong-project') error = 'A chave do servidor pertence a outro projeto Firebase.'
    return respond(response, 503, { error })
  }
}
