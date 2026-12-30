import { randomUUID } from 'node:crypto'
import { adminServices } from '../server/firebase-admin.js'
import { hashPassword, validPassword } from '../server/passwords.js'

async function setup() {
  // Read from stdin so the password stays out of the arguments and source code.
  let password = ''
  for await (const chunk of process.stdin) {
    password += chunk
    if (password.length > 1024) throw new Error('Senha inválida.')
  }
  password = password.replace(/\r?\n$/, '')
  if (!validPassword(password) || password.length < 10) throw new Error('Informe uma senha de pelo menos 10 caracteres.')
  const { db } = adminServices()
  const uid = 'patiogo-platform-admin'
  const version = randomUUID()
  const credentials = await hashPassword(password)
  const batch = db.batch()
  batch.set(db.doc('platform/admin'), { uid, version })
  batch.set(db.doc('platformUsers/gabriel'), { uid, username: 'gabriel', role: 'platformAdmin', version, ...credentials })
  batch.delete(db.doc('platformSecrets/admin'))
  await batch.commit()
  console.log('Administrador gabriel configurado.')
}

setup().catch(error => {
  console.error('Falha ao configurar o administrador.', error.code ?? error.message)
  process.exitCode = 1
})
