export function resolveServiceAccount(value?: string) {
  return value || process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON;
}

export function parseServiceAccount(value: string | object) {
  return typeof value === "string" ? JSON.parse(value) : value;
}
