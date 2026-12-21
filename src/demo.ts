import type { DemoSetup } from './state/AppContext';
// Native apps never load demo data.
export async function loadDemo(): Promise<DemoSetup | null> { return null; }
