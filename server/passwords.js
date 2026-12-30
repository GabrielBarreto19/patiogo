import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const derive = promisify(scrypt)

export function validPassword(password) {
  return typeof password === 'string' && password.length > 0 && Buffer.byteLength(password) <= 256
}

export async function hashPassword(password) {
  const salt = randomBytes(16)
  const hash = await derive(password, salt, 64)
  return { salt: salt.toString('hex'), hash: hash.toString('hex') }
}

export async function verifyPassword(password, credentials) {
  if (!validPassword(password) || !/^[a-f0-9]{32}$/.test(credentials?.salt) || !/^[a-f0-9]{128}$/.test(credentials?.hash)) return false
  const hash = await derive(password, Buffer.from(credentials.salt, 'hex'), 64)
  return timingSafeEqual(hash, Buffer.from(credentials.hash, 'hex'))
}
