/** PIN 잠금 유틸 — PIN 원문 대신 salt+SHA-256 해시만 저장한다 */

export function makeSalt(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function hashPin(pin: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${pin}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function verifyPin(pin: string, lock: { salt: string; hash: string }): Promise<boolean> {
  return (await hashPin(pin, lock.salt)) === lock.hash
}
