// Preserve the Durable Object binding and its data while all public routes are disabled.
import { DurableObject } from 'cloudflare:workers';
function retired() { return new Response(null, { status: 410 }); }
export class MomoRooms extends DurableObject {
  fetch() { return retired(); }
}
export default { fetch: retired };
