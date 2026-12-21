// Saves the app's data (settings and notes) as one JSON file in the app's private documents folder.
import { File, Paths } from 'expo-file-system';

const file = () => new File(Paths.document, 'saywell.json');

export async function readData(): Promise<string | null> {
  try {
    const f = file();
    return f.exists ? await f.text() : null;
  } catch {
    return null;
  }
}

let queue: Promise<void> = Promise.resolve();

export function writeData(json: string): Promise<void> {
  // Serialize writes so a slow write never lands after a newer one.
  queue = queue.then(async () => {
    try {
      const f = file();
      if (!f.exists) f.create({ intermediates: true });
      await f.write(json);
    } catch (e) {
      console.warn('save failed', e);
    }
  });
  return queue;
}
