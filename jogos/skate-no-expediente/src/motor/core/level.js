// The three rooms. Each is plain data: solids to ride, edges to grind, basins to drop into, and the light it stands in.
import { buildLevel as bathroom } from './bathroom.js';
import { buildLevel as desk } from './desk.js';
import { buildLevel as kitchen } from './kitchen.js';
export const LEVELS = { bathroom, desk, kitchen };
export const buildLevel = (id) => (LEVELS[id] || bathroom)();
/** edges that throw sparks and sing under the trucks, and basins that ring when he lands in them */
export const HARD = /^(counter edge|back shelf|bath edge|sink|bath|cove|left sink|right sink|wok|stapler)$/, BELL = /sink|^bath$|^wok$/;
/** things too soft for a smear of urethane to stick to */
export const CLOTH = /towel|cloth|paper|dough|cheese|keys/;
