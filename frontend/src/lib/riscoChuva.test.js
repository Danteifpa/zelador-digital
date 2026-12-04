import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buscarPrevisao, categoriaSensivelAChuva, limparCacheDeChuva, maiorProbabilidade, temRiscoClimatico } from './riscoChuva'

const AGORA = new Date('2026-12-04T22:30:00Z')
const hora = (h) => AGORA.getTime() / 1000 - 1800 + h * 3600

beforeEach(() => limparCacheDeChuva())

describe('risco de chuva (Open-Meteo)', () => {
  it('olha só as próximas 24 horas', () => {
    const dados = { hourly: { time: [hora(-3), hora(0), hora(5), hora(30)], precipitation_probability: [99, 20, 70, 100] } }
    expect(maiorProbabilidade(dados, AGORA)).toBe(70)
    expect(maiorProbabilidade({}, AGORA)).toBeNull()
  })

  it('vale para drenagem, alagamento, bueiro e lixo', () => {
    for (const categoria of ['alagamento', 'esgoto', 'lixo']) expect(categoriaSensivelAChuva({ categoria })).toBe(true)
    expect(categoriaSensivelAChuva({ categoria: 'buraco', descricao: 'Bueiro sem tampa' })).toBe(true)
    expect(categoriaSensivelAChuva({ categoria: 'iluminacao', descricao: 'Poste apagado' })).toBe(false)
  })

  it('exige mais de 60% e chamado ainda aberto', () => {
    expect(temRiscoClimatico({ categoria: 'lixo' }, 61)).toBe(true)
    expect(temRiscoClimatico({ categoria: 'lixo' }, 60)).toBe(false)
    expect(temRiscoClimatico({ categoria: 'lixo', status: 'resolvido' }, 90)).toBe(false)
    expect(temRiscoClimatico({ categoria: 'iluminacao' }, 90)).toBe(false)
    expect(temRiscoClimatico({ categoria: 'lixo' }, null)).toBe(false)
  })

  it('reaproveita a previsão de pontos vizinhos e falha em silêncio', async () => {
    const buscar = vi.fn(async () => ({ ok: true, json: async () => ({ hourly: { time: [hora(1)], precipitation_probability: [80] } }) }))
    expect(await buscarPrevisao(-1.361, -48.391, { buscar, agora: AGORA })).toBe(80)
    expect(await buscarPrevisao(-1.362, -48.392, { buscar, agora: AGORA })).toBe(80)
    expect(buscar).toHaveBeenCalledTimes(1)
    const semRede = vi.fn(async () => { throw new TypeError('Failed to fetch') })
    expect(await buscarPrevisao(-1.9, -48.9, { buscar: semRede, agora: AGORA })).toBeNull()
  })
})
