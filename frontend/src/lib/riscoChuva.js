// Chuva prevista nas próximas 24 horas no ponto do chamado (Open-Meteo, dados CC BY 4.0).
//
// A API gratuita é só para uso não comercial (https://open-meteo.com/en/terms). Para uso
// comercial, aponte VITE_CLIMA_URL para o endereço do plano pago (a chave pode ir na própria
// URL, em ?apikey=...).
//
// Sem rede ou com erro, devolve null e nenhum alerta aparece.

import { estaResolvido } from './status'

const URL_PADRAO = 'https://api.open-meteo.com/v1/forecast'
const CHAVE_CACHE = 'cache_chuva'
const VALIDADE_MS = 60 * 60 * 1000
const TEMPO_LIMITE_MS = 6000
const MAXIMO_NO_CACHE = 60
// A previsão cobre áreas de vários quilômetros: pontos na mesma célula de ~5 km dividem a consulta.
const CELULA_GRAUS = 0.05

export const LIMIAR_CHUVA = 60
const CATEGORIAS_SENSIVEIS = ['alagamento', 'esgoto', 'lixo', 'drenagem', 'bueiro']
const PALAVRAS_SENSIVEIS = /bueiro|drenagem|alaga|boca de lobo/i

export function categoriaSensivelAChuva(item) {
  const categoria = String(item?.categoria ?? '').toLowerCase()
  return CATEGORIAS_SENSIVEIS.includes(categoria) || PALAVRAS_SENSIVEIS.test(item?.descricao ?? '')
}

export function temRiscoClimatico(item, probabilidade) {
  return typeof probabilidade === 'number' && probabilidade > LIMIAR_CHUVA && !estaResolvido(item?.status) && categoriaSensivelAChuva(item)
}

export function celulaDoPonto(latitude, longitude) {
  if (![latitude, longitude].every((valor) => Number.isFinite(valor))) return null
  return [latitude, longitude].map((valor) => (Math.round(valor / CELULA_GRAUS) * CELULA_GRAUS).toFixed(2)).join(',')
}

/** Maior probabilidade de chuva (%) entre a hora atual e as 24 seguintes; null sem dados. */
export function maiorProbabilidade(dados, agora = new Date()) {
  const horas = dados?.hourly?.time ?? []
  const inicio = agora.getTime() / 1000 - 3600
  const fim = agora.getTime() / 1000 + 24 * 3600
  const valores = horas
    .map((hora, i) => (hora > inicio && hora < fim ? dados.hourly.precipitation_probability?.[i] : null))
    .filter((valor) => typeof valor === 'number')
  return valores.length ? Math.max(...valores) : null
}

const emAndamento = new Map()

function lerCache() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_CACHE) || '{}')
  } catch {
    return {}
  }
}

function guardar(celula, dados, agora) {
  try {
    const entradas = Object.entries({ ...lerCache(), [celula]: { em: agora.getTime(), dados } })
      .sort((a, b) => a[1].em - b[1].em)
      .slice(-MAXIMO_NO_CACHE)
    localStorage.setItem(CHAVE_CACHE, JSON.stringify(Object.fromEntries(entradas)))
  } catch {
    /* sem espaço: consulta de novo na próxima vez */
  }
}

export function limparCacheDeChuva() {
  emAndamento.clear()
  try {
    localStorage.removeItem(CHAVE_CACHE)
  } catch {
    /* armazenamento indisponível */
  }
}

async function consultar(celula, buscar, agora) {
  const [latitude, longitude] = celula.split(',')
  const url = new URL(import.meta.env?.VITE_CLIMA_URL || URL_PADRAO)
  // forecast_days=2: com 1 dia a resposta acaba à meia-noite e não cobre as próximas 24 horas.
  const parametros = { latitude, longitude, hourly: 'precipitation_probability,precipitation', forecast_days: 2, timeformat: 'unixtime' }
  Object.entries(parametros).forEach(([nome, valor]) => url.searchParams.set(nome, valor))
  const resposta = await buscar(url.toString(), { signal: AbortSignal.timeout(TEMPO_LIMITE_MS) })
  if (!resposta.ok) return null
  const { hourly } = await resposta.json()
  const dados = { hourly: { time: hourly.time, precipitation_probability: hourly.precipitation_probability } }
  guardar(celula, dados, agora)
  return dados
}

export async function buscarPrevisao(latitude, longitude, { buscar = globalThis.fetch, agora = new Date() } = {}) {
  const celula = celulaDoPonto(latitude, longitude)
  if (!celula) return null
  const guardado = lerCache()[celula]
  if (guardado && agora.getTime() - guardado.em < VALIDADE_MS) return maiorProbabilidade(guardado.dados, agora)
  try {
    if (!emAndamento.has(celula)) {
      emAndamento.set(celula, consultar(celula, buscar, agora).finally(() => emAndamento.delete(celula)))
    }
    return maiorProbabilidade(await emAndamento.get(celula), agora)
  } catch {
    return null
  }
}
