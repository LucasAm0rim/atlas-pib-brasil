import raw from './snapshot.json';
import { parseSnapshot } from './schema.ts';

/** The IBGE snapshot, validated once at startup. */
export const snapshot = parseSnapshot(raw);
