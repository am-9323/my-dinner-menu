export function newId(): string {
  // randomUUID は HTTPS でない配信や iOS 15.4 未満では未定義
  return crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}
