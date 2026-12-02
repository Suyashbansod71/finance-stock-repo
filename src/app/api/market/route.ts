import { handleError, ok } from '@/lib/api';
import { getMarket } from '@/lib/data/service';

export async function GET() {
  try {
    const r = await getMarket();
    const res = ok(r.data, r.meta, false);
    res.headers.set('Cache-Control', 'no-store');
    return res;
  } catch (e) {
    console.error('market', e);
    return handleError(e);
  }
}
