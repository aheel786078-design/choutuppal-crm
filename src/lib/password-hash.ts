import crypto from 'crypto'
import { argon2id, argon2Verify } from 'hash-wasm'

// OWASP Argon2id baseline parameters (memory-hard, resistant to GPU/ASIC cracking)
const ARGON2_MEMORY_KB = 19456 // 19 MiB
const ARGON2_ITERATIONS = 2
const ARGON2_PARALLELISM = 1
const ARGON2_HASH_LENGTH = 32

export async function hashPasswordArgon2id(password: string): Promise<string> {
  const salt = crypto.randomBytes(16)
  return argon2id({
    password,
    salt,
    parallelism: ARGON2_PARALLELISM,
    iterations: ARGON2_ITERATIONS,
    memorySize: ARGON2_MEMORY_KB,
    hashLength: ARGON2_HASH_LENGTH,
    outputType: 'encoded',
  })
}

export async function verifyPasswordArgon2id(password: string, encodedHash: string): Promise<boolean> {
  if (!password || !encodedHash || !encodedHash.startsWith('$argon2')) return false
  try {
    return await argon2Verify({ password, hash: encodedHash })
  } catch {
    return false
  }
}
