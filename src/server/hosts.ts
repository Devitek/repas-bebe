// Noms sous lesquels l'instance accepte de répondre (ALLOWED_HOSTS, sans port,
// séparés par des virgules). Liste vide : tous les noms.
export function parseHosts(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean)
}

// Sondes : appelées par adresse IP (Docker, Kubernetes)
const PROBES = ['/api/health', '/api/ready']

export function isHostAllowed(url: string, hosts: string[]): boolean {
  const { hostname, pathname } = new URL(url)
  return hosts.length === 0 || hosts.includes(hostname) || PROBES.includes(pathname)
}
