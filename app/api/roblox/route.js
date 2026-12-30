import { publicRoblox } from '../../../backend/roblox-public.mjs';
export async function GET() {
  try { return Response.json(await publicRoblox(),{headers:{'Cache-Control':'public, s-maxage=300, stale-while-revalidate=600'}}); }
  catch { return Response.json({error:'roblox_unavailable'},{status:503}); }
}

