// Fumaça (qualidade do ar) e calor seco no ponto do chamado, para queimadas e cenário de El Niño.
// Fontes: Open-Meteo Air Quality e Open-Meteo Weather (dados CC BY 4.0).
//
// A API gratuita é só para uso não comercial (https://open-meteo.com/en/terms). Para uso
// comercial, aponte VITE_AR_URL e VITE_CLIMA_URL para os endereços do plano pago.
//
// A última leitura fica no IndexedDB. Sem rede ou com erro, usa a cópia de poucas horas
// atrás; sem cópia, devolve null e nenhum alerta aparece.

import { gravarCache, lerCache } from './armazenamento'
import { celulaDoPonto } from './riscoChuva'
import { estaResolvido } from './status'

const FONTES = {
  ar: {
    url: () => import.meta.env?.VITE_AR_URL || 'https://air-quality-api.open-meteo.com/v1/air-quality',
    campos: 'pm2_5,pm10,us_aqi',
    extrair: (atual) => ({ pm25: atual.pm2_5, pm10: atual.pm10, aqi: atual.us_aqi })
  },
  tempo: {
    url: () => import.meta.env?.VITE_CLIMA_URL || 'https://api.open-meteo.com/v1/forecast',
    campos: 'temperature_2m,relative_humidity_2m',
    extrair: (atual) => ({ temperatura: atual.temperature_2m, umidade: atual.relative_humidity_2m })
  }
}

const VALIDADE_MS = 60 * 60 * 1000
// São condições "de agora": depois disto a cópia já não vale, nem sem rede.
const VALIDADE_SEM_REDE_MS = 6 * 60 * 60 * 1000
const TEMPO_LIMITE_MS = 6000

export const LIMIAR_PM25 = 25
export const LIMIAR_TEMPERATURA = 34
export const LIMIAR_UMIDADE = 45
export const CATEGORIAS_DE_QUEIMADA = ['queimada', 'incendio', 'terreno_seco']

export function categoriaDeQueimada(item) {
  return CATEGORIAS_DE_QUEIMADA.includes(String(item?.categoria ?? '').trim().toLowerCase())
}

/** Transforma as leituras em alerta; null quando não há dado suficiente para avaliar. */
export function avaliarAlerta(leituras) {
  const { pm25 = null, temperatura = null, umidade = null } = leituras ?? {}
  const temAr = Number.isFinite(pm25)
  const temTempo = Number.isFinite(temperatura) && Number.isFinite(umidade)
  if (!temAr && !temTempo) return null
  return {
    fumaca: temAr && pm25 > LIMIAR_PM25,
    calorSeco: temTempo && temperatura >= LIMIAR_TEMPERATURA && umidade <= LIMIAR_UMIDADE,
    pm25,
    temperatura: temTempo ? temperatura : null,
    umidade: temTempo ? umidade : null
  }
}

export function temAlerta(alerta) {
  return Boolean(alerta?.fumaca || alerta?.calorSeco)
}

export function temAlertaDeQueimada(item, alerta) {
  return temAlerta(alerta) && categoriaDeQueimada(item) && !estaResolvido(item?.status)
}

const emAndamento = new Map()

async function consultarRede(fonte, celula, buscar) {
  const [latitude, longitude] = celula.split(',')
  const url = new URL(fonte.url())
  Object.entries({ latitude, longitude, current: fonte.campos }).forEach(([nome, valor]) => url.searchParams.set(nome, valor))
  const resposta = await buscar(url.toString(), { signal: AbortSignal.timeout(TEMPO_LIMITE_MS) })
  if (!resposta.ok) throw new Error(`Open-Meteo respondeu ${resposta.status}`)
  const { current } = await resposta.json()
  return fonte.extrair(current)
}

async function lerFonte(nome, celula, { buscar, agora, ler, gravar }) {
  const chave = `ambiente:${nome}:${celula}`
  let guardado = null
  try {
    guardado = await ler(chave)
  } catch {
    /* IndexedDB indisponível: segue só com a rede */
  }
  const idade = guardado ? agora.getTime() - guardado.em : Infinity
  if (idade < VALIDADE_MS) return guardado.leituras
  try {
    if (!emAndamento.has(chave)) {
      emAndamento.set(chave, consultarRede(FONTES[nome], celula, buscar).finally(() => emAndamento.delete(chave)))
    }
    const leituras = await emAndamento.get(chave)
    try {
      await gravar(chave, { em: agora.getTime(), leituras })
    } catch {
      /* sem espaço: consulta de novo na próxima vez */
    }
    return leituras
  } catch {
    return idade < VALIDADE_SEM_REDE_MS ? guardado.leituras : null
  }
}

export async function buscarCondicoes(latitude, longitude, { buscar = globalThis.fetch, agora = new Date(), ler = lerCache, gravar = gravarCache } = {}) {
  const celula = celulaDoPonto(latitude, longitude)
  if (!celula) return null
  const opcoes = { buscar, agora, ler, gravar }
  const [ar, tempo] = await Promise.all([lerFonte('ar', celula, opcoes), lerFonte('tempo', celula, opcoes)])
  return avaliarAlerta({ ...ar, ...tempo })
}
