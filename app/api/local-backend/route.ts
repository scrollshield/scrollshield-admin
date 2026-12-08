import { NextRequest, NextResponse } from 'next/server';
import { detectLocalLanIpv4 } from '@/lib/networkIp';
import { getProductionBackendUrl, isLocalHostname } from '@/lib/backendUrl';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const hostHeader = (request.headers.get('host') || '').split(':')[0];
  const isDeployedEnv =
    process.env.NETLIFY === 'true' ||
    process.env.VERCEL === '1' ||
    !isLocalHostname(hostHeader);

  if (isDeployedEnv) {
    const productionUrl = getProductionBackendUrl();
    return NextResponse.json(
      {
        mode: 'production',
        backendUrl: productionUrl,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const localIp = detectLocalLanIpv4();
  const port = (process.env.NEXT_PUBLIC_LOCAL_BACKEND_PORT || '5000').trim();
  const backendUrl = `http://${localIp}:${port}`;

  return NextResponse.json(
    {
      mode: 'local',
      localIp,
      port,
      backendUrl,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
