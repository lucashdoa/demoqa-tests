/**
 * DemoQA rejects usernames/passwords already used by another account (409)
 * and enforces password complexity (upper, lower, digit, special char, 8+
 * chars). A random suffix keeps every test run isolated and collision-free.
 */
export function uniqueUsername(prefix = 'automation'): string {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1_000_000)}`;
}

export function validPassword(): string {
  return `P@ssw0rd_${Math.floor(Math.random() * 1_000_000)}`;
}
