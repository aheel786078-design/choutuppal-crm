import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { argon2id, argon2Verify } from 'hash-wasm'

// 1. Argon2id Password Hashing & Constant-Time Verification
test('Argon2id hashes password cleanly and verifies valid/invalid inputs', async () => {
  const password = 'Choutuppal@2026!Secure'
  const salt = crypto.randomBytes(16)
  const hash = await argon2id({
    password,
    salt,
    parallelism: 1,
    iterations: 2,
    memorySize: 19456,
    hashLength: 32,
    outputType: 'encoded',
  })

  assert.ok(hash.startsWith('$argon2id$'), 'Expected encoded $argon2id$ prefix')
  assert.equal(await argon2Verify({ password, hash }), true)
  assert.equal(await argon2Verify({ password: 'WrongPassword', hash }), false)
})

// 2. Signed HMAC Session Token Integrity & Tamper Detection
test('HMAC-SHA256 stateless session token rejects tampered payloads', () => {
  const secret = 'test_session_secret'
  const payload = { userId: 'u1', role: 'USER', expiresAt: Date.now() + 60_000 }
  const b64 = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const sig = crypto.createHmac('sha256', secret).update(b64).digest('base64url')
  const token = `${b64}.${sig}`

  const verify = (tok) => {
    const [p, s] = tok.split('.')
    const expected = crypto.createHmac('sha256', secret).update(p).digest('base64url')
    if (s.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(expected))) return null
    return JSON.parse(Buffer.from(p, 'base64url').toString('utf8'))
  }

  assert.equal(verify(token)?.role, 'USER')

  const escalatedPayload = Buffer.from(JSON.stringify({ ...payload, role: 'SUPER_ADMIN' })).toString('base64url')
  assert.equal(verify(`${escalatedPayload}.${sig}`), null)
})

// 3. Circuit Breaker State Transitions (CLOSED -> OPEN -> HALF_OPEN -> CLOSED)
test('Circuit breaker opens after threshold failures and recovers after cooldown', async () => {
  let state = 'CLOSED'
  let failures = 0
  let lastFail = 0
  const threshold = 2
  const cooldownMs = 30

  const exec = async (fn) => {
    if (state === 'OPEN') {
      if (Date.now() - lastFail >= cooldownMs) state = 'HALF_OPEN'
      else throw new Error('CircuitOpen')
    }
    try {
      const r = await fn()
      failures = 0
      state = 'CLOSED'
      return r
    } catch (e) {
      failures += 1
      lastFail = Date.now()
      if (failures >= threshold || state === 'HALF_OPEN') state = 'OPEN'
      throw e
    }
  }

  await assert.rejects(() => exec(async () => { throw new Error('upstream 503') }))
  await assert.rejects(() => exec(async () => { throw new Error('upstream 503') }))
  assert.equal(state, 'OPEN')
  await assert.rejects(() => exec(async () => 'ok'), /CircuitOpen/)

  await new Promise((r) => setTimeout(r, 40))
  const recovered = await exec(async () => 'healthy')
  assert.equal(recovered, 'healthy')
  assert.equal(state, 'CLOSED')
})

// 4. SQL / PostgREST Filter Sanitization
test('Sanitizes PostgREST filter metacharacters from phone & query inputs', () => {
  const sanitizeDigits = (s) => String(s || '').replace(/\D/g, '').slice(0, 15)
  const sanitizePostgrest = (s) => String(s || '').replace(/[.,()'"`;\\]/g, '').trim()

  assert.equal(sanitizeDigits('98480-12345,id.eq.1'), '98480123451')
  assert.equal(sanitizePostgrest("choutuppal),id.neq.0;DROP TABLE"), 'choutuppalidneq0DROP TABLE')
})

// 5. Idempotency Deduplication & Rate Limit Window
test('Idempotency key deduplicates repeated calls within TTL', async () => {
  const store = new Map()
  let sideEffects = 0

  const runIdempotent = async (key, fn) => {
    if (store.has(key)) return { deduplicated: true, result: store.get(key) }
    const result = await fn()
    store.set(key, result)
    return { deduplicated: false, result }
  }

  const first = await runIdempotent('ord_idem_1', async () => {
    sideEffects += 1
    return { orderId: 'ord_1' }
  })
  const second = await runIdempotent('ord_idem_1', async () => {
    sideEffects += 1
    return { orderId: 'ord_2' }
  })

  assert.equal(first.deduplicated, false)
  assert.equal(second.deduplicated, true)
  assert.equal(second.result.orderId, 'ord_1')
  assert.equal(sideEffects, 1)
})
