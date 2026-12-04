import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buscarEndereco, extrairEndereco, limparCacheDeEnderecos, montarDescricao } from './enderecoReverso'

const resposta = (address) => ({ ok: true, json: async () => ({ address }) })

beforeEach(() => limparCacheDeEnderecos())

describe('endereço pelo GPS (Nominatim)', () => {
  it('lê rua ou passarela e bairro', () => {
    expect(extrairEndereco({ address: { road: 'Passagem São João', suburb: 'Icuí-Guajará' } }))
      .toEqual({ rua: 'Passagem São João', bairro: 'Icuí-Guajará' })
    expect(extrairEndereco({ address: { footway: 'Passarela Aurá', neighbourhood: 'Aurá' } }))
      .toEqual({ rua: 'Passarela Aurá', bairro: 'Aurá' })
    expect(extrairEndereco({})).toBeNull()
  })

  it('consulta uma vez por ponto e usa a cópia depois', async () => {
    const buscar = vi.fn(async () => resposta({ road: 'Rua A', suburb: 'Cidade Nova' }))
    const opcoes = { buscar, intervaloMs: 0 }
    await buscarEndereco(-1.36001, -48.39001, opcoes)
    expect(await buscarEndereco(-1.36002, -48.39002, opcoes)).toEqual({ rua: 'Rua A', bairro: 'Cidade Nova' })
    expect(buscar).toHaveBeenCalledTimes(1)
    expect(buscar.mock.calls[0][0]).toContain('addressdetails=1')
  })

  it('respeita o intervalo entre consultas', async () => {
    const horarios = []
    const buscar = vi.fn(async () => {
      horarios.push(Date.now())
      return resposta({ road: 'Rua A' })
    })
    await Promise.all([
      buscarEndereco(-1.31, -48.39, { buscar, intervaloMs: 60 }),
      buscarEndereco(-1.32, -48.39, { buscar, intervaloMs: 60 })
    ])
    expect(horarios[1] - horarios[0]).toBeGreaterThanOrEqual(55)
  })

  it('falha em silêncio', async () => {
    const semRede = vi.fn(async () => { throw new TypeError('Failed to fetch') })
    expect(await buscarEndereco(-1.33, -48.39, { buscar: semRede, intervaloMs: 0 })).toBeNull()
    const limitado = vi.fn(async () => ({ ok: false, status: 429 }))
    expect(await buscarEndereco(-1.34, -48.39, { buscar: limitado, intervaloMs: 0 })).toBeNull()
  })

  it('junta o endereço à descrição sem perder o ponto de referência', () => {
    expect(montarDescricao('Em frente à padaria', { rua: 'Rua A', bairro: 'Aurá' }, 'Padrão'))
      .toBe('Em frente à padaria — Local: Rua A, Aurá')
    expect(montarDescricao('  ', { rua: '', bairro: 'Aurá' }, 'Padrão')).toBe('Padrão — Local: Aurá')
    expect(montarDescricao('', { rua: '', bairro: '' }, 'Padrão')).toBe('Padrão')
  })
})
