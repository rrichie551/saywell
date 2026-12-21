// Web preview: localStorage. The demo URL parameter starts from sample data instead.
const KEY = 'saywell.data';
export async function readData(): Promise<string | null> {
  try { return globalThis.localStorage?.getItem(KEY) ?? null; } catch { return null; }
}
export async function writeData(json: string): Promise<void> {
  try { globalThis.localStorage?.setItem(KEY, json); } catch { /* private mode */ }
}
