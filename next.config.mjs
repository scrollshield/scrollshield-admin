import os from 'os';

function detectLocalLanIpv4() {
  const interfaces = os.networkInterfaces();
  const candidates = [];

  for (const [name, entries] of Object.entries(interfaces)) {
    if (!entries) continue;
    const lowerName = name.toLowerCase();

    for (const entry of entries) {
      const family = String(entry.family);
      if (family !== 'IPv4' && family !== '4') continue;
      if (entry.internal) continue;
      if (!entry.address || entry.address.startsWith('169.254.')) continue;

      let score = 0;
      if (/(wi-?fi|wlan|wireless|ethernet|en0|en1|eth0)/i.test(lowerName)) score += 50;
      if (/(vethernet|wsl|docker|virtual|vmware|vbox|hyper-v|loopback|tailscale|zerotier|hamachi|bluetooth|vpn|tun|tap)/i.test(lowerName)) {
        score -= 100;
      }
      if (entry.address.startsWith('192.168.')) score += 30;
      else if (entry.address.startsWith('10.')) score += 20;
      else if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(entry.address)) score += 15;

      candidates.push({ address: entry.address, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0]?.address || '127.0.0.1';
}

const isRemoteBuild =
  process.env.NETLIFY === 'true' ||
  process.env.VERCEL === '1' ||
  process.env.CI === 'true' ||
  process.env.NODE_ENV === 'production';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_LOCAL_LAN_IP: isRemoteBuild ? '' : detectLocalLanIpv4(),
  },
};

export default nextConfig;
