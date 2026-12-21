import raw from './snapshot.json';
import { parseSnapshot } from './schema.ts';

/** O snapshot do IBGE, validado uma vez na inicialização. */
export const snapshot = parseSnapshot(raw);
