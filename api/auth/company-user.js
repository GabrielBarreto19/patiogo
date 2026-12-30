import { randomUUID } from 'node:crypto'
import { adminServices } from '../../server/firebase-admin.js'
import { readBody, respond } from '../../server/http.js'
import { hashPassword, validPassword } from '../../server/passwords.js'
import { normalizeUsername } from '../../server/username.js'

export default async function companyUser(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST')
    return respond(response, 405, { error: 'Método inválido.' })
  }

  const token = request.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1]
  if (!token) return respond(response, 401, { error: 'Entre como administrador.' })

  let input
  try {
    input = await readBody(request)
  } catch {
    return respond(response, 400, { error: 'Solicitação inválida.' })
  }
  const username = normalizeUsername(input?.username)
  const { companyId, password } = input ?? {}
  if (!username || username === 'gabriel' || typeof companyId !== 'string' || !/^\d{14}$/.test(companyId)
    || !validPassword(password) || password.length < 10) {
    return respond(response, 400, { error: 'Informe um usuário válido e uma senha com pelo menos 10 caracteres.' })
  }

  try {
    const { auth, db } = adminServices()
    const session = await auth.verifyIdToken(token).catch(() => null)
    if (session?.firebase?.sign_in_provider !== 'custom' || session.patioGoRole !== 'platformAdmin') {
      return respond(response, 403, { error: 'Somente o administrador pode cadastrar acessos.' })
    }
    const adminRef = db.doc('platform/admin')
    const companyRef = db.doc('businesses/' + companyId)
    const userRef = db.doc('platformUsers/' + username)
    const authorized = admin => admin?.uid === session.uid && admin.version === session.patioGoAdminVersion
    if (!authorized((await adminRef.get()).data())) {
      return respond(response, 403, { error: 'Entre novamente como administrador.' })
    }
    const credentials = await hashPassword(password)
    const result = await db.runTransaction(async transaction => {
      const [admin, company, user] = await transaction.getAll(adminRef, companyRef, userRef)
      if (!authorized(admin.data())) return 403
      if (!company.exists) return 404
      if (user.exists) return 409
      transaction.create(userRef, { uid: randomUUID(), username, role: 'company', companyId, version: randomUUID(), ...credentials })
      return 201
    })
    if (result === 403) return respond(response, result, { error: 'Entre novamente como administrador.' })
    if (result === 404) return respond(response, result, { error: 'Empresa não encontrada.' })
    if (result === 409) return respond(response, result, { error: 'Esse nome de usuário já está em uso.' })
    return respond(response, result, { username })
  } catch {
    return respond(response, 503, { error: 'Não foi possível cadastrar o acesso. Tente novamente.' })
  }
}
