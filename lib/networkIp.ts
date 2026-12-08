import os from 'os';

/**
 * Detects the current machine's best active IPv4 LAN address (e.g. Wi-Fi / Ethernet 192.168.x.x),
 * ignoring loopback and virtual adapters (WSL, Hyper-V, Docker, VPN).
 * Falls back to 127.0.0.1 only if offline (never returns 'localhost').
 */
export function detectLocalLanIpv4(): string {
  const interfaces = os.networkInterfaces();
  const candidates: Array<{ address: string; score: number }> = [];

  for (const [name, entries] of Object.entries(interfaces)) {
    if (!entries) continue;
    const lowerName = name.toLowerCase();

    for (const entry of entries) {
      const family = String(entry.family);
      if (family !== 'IPv4' && family !== '4') continue;
      if (entry.internal) continue;
      if (!entry.address || entry.address.startsWith('169.254.')) continue;

      let score = 0;

      if (/(wi-?fi|wlan|wireless|ethernet|en0|en1|eth0)/i.test(lowerName)) {
        score += 50;
      }
      if (
        /(vethernet|wsl|docker|virtual|vmware|vbox|hyper-v|loopback|tailscale|zerotier|hamachi|bluetooth|vpn|tun|tap)/i.test(
          lowerName,
        )
      ) {
        score -= 100;
      }

      if (entry.address.startsWith('192.168.')) {
        score += 30;
      } else if (entry.address.startsWith('10.')) {
        score += 20;
      } else if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(entry.address)) {
        score += 15;
      }

      candidates.push({ address: entry.address, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0]?.address || '127.0.0.1';
}
