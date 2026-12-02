import { fail, handleError, ok } from '@/lib/api';
import { search } from '@/lib/data/service';

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get('q') ?? '').trim();
  if (q.length < 2 || q.length > 40 || !/^[\w\s&.\-]+$/.test(q)) return fail(400, 'bad_query', 'Type at least 2 letters.');
  try {
    const r = await search(q);
    return ok(r.data, r.meta);
  } catch (e) {
    return handleError(e);
  }
}
