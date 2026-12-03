export const SERVER_ONLY_MARK = 'db-password-123'
export async function secret(who) { return who === 'ada' ? 3 : 0 }
