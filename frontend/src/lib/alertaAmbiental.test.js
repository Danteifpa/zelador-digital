import { describe, expect, it, vi } from 'vitest'
import { avaliarAlerta, buscarCondicoes, categoriaDeQueimada } from './alertaAmbiental'

const AGORA = new Date('2026-08-15T15:00:00Z')
const HORA = 3600 * 1000

function memoria(inicial = {}) {
  const dados = new Map(Object.entries(inicial))
  return {
    dados,
    ler: async (chave) => dados.get(chave),
    gravar: async (chave, valor) => { dados.set(chave, valor) }
  }
}

const responder = (url) => Promise.resolve({
  ok: true,
  json: async () => ({
    current: String(url).includes('air-quality')
      ? { pm2_5: 40, pm10: 60, us_aqi: 110 }
      : { temperature_2m: 35, relative_humidity_2m: 40 }
  })
})

describe('regras do alerta ambiental', () => {
  it('alerta fumaça só com PM2.5 acima de 25', () => {
    expect(avaliarAlerta({ pm25: 25 }).fumaca).toBe(false)
    expect(avaliarAlerta({ pm25: 25.1 }).fumaca).toBe(true)
  })

  it('alerta calor seco só com 34 °C ou mais e umidade até 45%', () => {
    expect(avaliarAlerta({ temperatura: 34, umidade: 45 }).calorSeco).toBe(true)
    expect(avaliarAlerta({ temperatura: 33.9, umidade: 45 }).calorSeco).toBe(false)
    expect(avaliarAlerta({ temperatura: 34, umidade: 46 }).calorSeco).toBe(false)
  })

  it('não alerta sem dados', () => {
    expect(avaliarAlerta(null)).toBeNull()
    expect(avaliarAlerta({})).toBeNull()
    expect(avaliarAlerta({ pm25: null, temperatura: 36, umidade: null })).toBeNull()
  })

  it('reconhece as três categorias de queimada', () => {
    expect(['queimada', 'incendio', 'terreno_seco'].every((categoria) => categoriaDeQueimada({ categoria }))).toBe(true)
    expect(categoriaDeQueimada({ categoria: 'lixo' })).toBe(false)
  })
})

describe('consulta das condições', () => {
  it('junta ar e tempo e guarda no armazenamento do celular', async () => {
    const cofre = memoria()
    const buscar = vi.fn(responder)
    const alerta = await buscarCondicoes(-1.365, -48.375, { buscar, agora: AGORA, ...cofre })
    expect(alerta).toMatchObject({ fumaca: true, calorSeco: true, pm25: 40, temperatura: 35, umidade: 40 })
    const urls = buscar.mock.calls.map(([url]) => decodeURIComponent(url)).join(' ')
    expect(urls).toContain('current=pm2_5,pm10,us_aqi')
    expect(urls).toContain('current=temperature_2m,relative_humidity_2m')
    expect(cofre.dados.size).toBe(2)
  })

  it('reaproveita a cópia recente sem ir à rede', async () => {
    const cofre = memoria()
    await buscarCondicoes(-1.365, -48.375, { buscar: responder, agora: AGORA, ...cofre })
    const buscar = vi.fn()
    const alerta = await buscarCondicoes(-1.365, -48.375, { buscar, agora: new Date(AGORA.getTime() + HORA / 2), ...cofre })
    expect(alerta.fumaca).toBe(true)
    expect(buscar).not.toHaveBeenCalled()
  })

  it('sem rede, usa a cópia de poucas horas atrás e descarta a antiga', async () => {
    const cofre = memoria()
    await buscarCondicoes(-1.365, -48.375, { buscar: responder, agora: AGORA, ...cofre })
    const semRede = () => Promise.reject(new TypeError('Failed to fetch'))
    const depois = (horas) => buscarCondicoes(-1.365, -48.375, { buscar: semRede, agora: new Date(AGORA.getTime() + horas * HORA), ...cofre })
    expect((await depois(3)).fumaca).toBe(true)
    expect(await depois(7)).toBeNull()
  })

  it('devolve null em silêncio sem rede e sem IndexedDB', async () => {
    const quebrado = () => Promise.reject(new Error('indisponível'))
    await expect(buscarCondicoes(-1.4, -48.4, { buscar: quebrado, ler: quebrado, gravar: quebrado, agora: AGORA })).resolves.toBeNull()
  })

  it('aproveita o ar quando só o tempo falha', async () => {
    const buscar = (url) => (String(url).includes('air-quality') ? responder(url) : Promise.resolve({ ok: false }))
    const alerta = await buscarCondicoes(-1.5, -48.5, { buscar, agora: AGORA, ...memoria() })
    expect(alerta).toMatchObject({ fumaca: true, calorSeco: false, temperatura: null })
  })

  it('ignora coordenadas inválidas', async () => {
    await expect(buscarCondicoes(undefined, null, { buscar: vi.fn(), ...memoria() })).resolves.toBeNull()
  })
})
