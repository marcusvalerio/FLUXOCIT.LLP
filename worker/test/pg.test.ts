import { describe, expect, it } from 'vitest'
import { toPostgres } from '../src/pg'

describe('toPostgres', () => {
  it('troca ?N por $N e remove COLLATE NOCASE', () => {
    expect(toPostgres('SELECT * FROM users WHERE email = ?1 COLLATE NOCASE')).toBe('SELECT * FROM users WHERE email = $1')
    expect(toPostgres('UPDATE t SET a = ?1, b = COALESCE(?12, b) WHERE id = ?2')).toBe('UPDATE t SET a = $1, b = COALESCE($12, b) WHERE id = $2')
  })
})
