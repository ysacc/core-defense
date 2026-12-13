import { districtSites, serviceOrigin } from '../../../backend/portal/district-sites.mjs';

const headers = {'Cache-Control':'private, no-store'};

export async function GET(request) {
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return Response.json({error:'unauthorized'},{status:401,headers});
  try {
    const response = await fetch(serviceOrigin+'/api/me',{
      headers:{authorization}, cache:'no-store', redirect:'error', signal:AbortSignal.timeout(6500),
    });
    if (response.status === 401 || response.status === 403) return Response.json({error:'unauthorized'},{status:response.status,headers});
    if (!response.ok) return Response.json({error:'identity_provider_unavailable'},{status:502,headers});
    if ((await response.json()).role !== 'admin') return Response.json({error:'forbidden'},{status:403,headers});

    const sites = await Promise.all(districtSites.map(async site=>{
      try {
        const result = await fetch(site.origin+'/',{
          method:'HEAD', redirect:'manual', next:{revalidate:60}, signal:AbortSignal.timeout(4000),
        });
        return {...site, status:result.status};
      } catch {
        return {...site, status:null};
      }
    }));
    return Response.json({sites},{headers});
  } catch {
    return Response.json({error:'identity_provider_unavailable'},{status:502,headers});
  }
}
