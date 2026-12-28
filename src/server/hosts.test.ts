import { describe, expect, it } from 'vitest'
import { isHostAllowed, parseHosts } from './hosts'

describe('parseHosts', () => {
  it('lit une liste, sans tenir compte des espaces ni des majuscules', () => {
    expect(parseHosts(' Repas.example.com, 192.0.2.10 ,,')).toEqual(['repas.example.com', '192.0.2.10'])
    expect(parseHosts('')).toEqual([])
    expect(parseHosts(undefined)).toEqual([])
  })
})

describe('isHostAllowed', () => {
  const hosts = parseHosts('repas.example.com,192.0.2.10')

  it('accepte les noms de la liste, quel que soit le port', () => {
    expect(isHostAllowed('https://repas.example.com/stock', hosts)).toBe(true)
    expect(isHostAllowed('http://REPAS.example.com:3000/', hosts)).toBe(true)
    expect(isHostAllowed('http://192.0.2.10:3000/', hosts)).toBe(true)
  })

  it('refuse les autres noms, même proches', () => {
    for (const host of ['autre.example', 'x.repas.example.com', 'repas.example.com.autre.example', 'localhost'])
      expect(isHostAllowed(`http://${host}:3000/_serverFn/abc`, hosts), host).toBe(false)
  })

  it('laisse passer les sondes, et elles seules', () => {
    expect(isHostAllowed('http://10.0.0.5:3000/api/health', hosts)).toBe(true)
    expect(isHostAllowed('http://10.0.0.5:3000/api/ready', hosts)).toBe(true)
    expect(isHostAllowed('http://10.0.0.5:3000/api/health/x', hosts)).toBe(false)
  })

  it('accepte tous les noms sans liste', () => {
    expect(isHostAllowed('http://autre.example/', [])).toBe(true)
  })
})
