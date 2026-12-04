// Endereço (rua/passarela e bairro) a partir do GPS, pelo Nominatim do OpenStreetMap.
//
// Regras de uso do servidor público (https://operations.osmfoundation.org/policies/nominatim/):
// no máximo 1 consulta por segundo, respostas guardadas e identificação do app. No navegador o
// cabeçalho User-Agent não pode ser definido de forma confiável; a identificação vai no Referer,
// que o navegador envia sozinho. Para outro servidor (próprio ou pago), use VITE_NOMINATIM_URL.
//
// Qualquer falha (sem rede, limite, resposta estranha) devolve null: o morador digita à mão.

const URL_PADRAO = 'https://nominatim.openstreetmap.org/reverse'
const CHAVE_CACHE = 'cache_enderecos'
const MAXIMO_NO_CACHE = 100
const INTERVALO_MS = 1100
const TEMPO_LIMITE_MS = 6000

let memoria = null
let fila = Promise.resolve()
let ultimaConsulta = 0

/** Pontos a poucos metros um do outro (4 casas, ~11 m) usam a mesma resposta. */
export const chaveDoPonto = (latitude, longitude) => `${Number(latitude).toFixed(4)},${Number(longitude).toFixed(4)}`

function cache() {
  if (memoria) return memoria
  try {
    memoria = new Map(JSON.parse(localStorage.getItem(CHAVE_CACHE) || '[]'))
  } catch {
    memoria = new Map()
  }
  return memoria
}

function guardar(chave, endereco) {
  cache().set(chave, endereco)
  try {
    localStorage.setItem(CHAVE_CACHE, JSON.stringify([...cache()].slice(-MAXIMO_NO_CACHE)))
  } catch {
    /* sem espaço: fica só na memória */
  }
}

export function limparCacheDeEnderecos() {
  memoria = null
  ultimaConsulta = 0
  try {
    localStorage.removeItem(CHAVE_CACHE)
  } catch {
    /* armazenamento indisponível */
  }
}

export function extrairEndereco(dados) {
  const a = dados?.address
  if (!a) return null
  const rua = a.road || a.pedestrian || a.footway || a.path || a.residential || ''
  const bairro = a.suburb || a.neighbourhood || a.quarter || a.city_district || ''
  return rua || bairro ? { rua, bairro } : null
}

function naVez(tarefa, intervaloMs) {
  const resultado = fila.then(async () => {
    const espera = ultimaConsulta + intervaloMs - Date.now()
    if (espera > 0) await new Promise((resolver) => setTimeout(resolver, espera))
    ultimaConsulta = Date.now()
    return tarefa()
  })
  fila = resultado.catch(() => {})
  return resultado
}

export async function buscarEndereco(latitude, longitude, { buscar = globalThis.fetch, intervaloMs = INTERVALO_MS } = {}) {
  const chave = chaveDoPonto(latitude, longitude)
  if (cache().has(chave)) return cache().get(chave)
  try {
    return await naVez(async () => {
      if (cache().has(chave)) return cache().get(chave)
      const url = new URL(import.meta.env?.VITE_NOMINATIM_URL || URL_PADRAO)
      const parametros = { format: 'json', lat: latitude, lon: longitude, addressdetails: 1, 'accept-language': 'pt-BR' }
      Object.entries(parametros).forEach(([nome, valor]) => url.searchParams.set(nome, valor))
      const resposta = await buscar(url.toString(), { signal: AbortSignal.timeout(TEMPO_LIMITE_MS) })
      if (!resposta.ok) return null
      const endereco = extrairEndereco(await resposta.json())
      if (endereco) guardar(chave, endereco)
      return endereco
    }, intervaloMs)
  } catch {
    return null
  }
}

/** Descrição gravada na ocorrência: o ponto de referência do morador mais o endereço, se houver. */
export function montarDescricao(referencia, endereco, padrao) {
  const base = referencia?.trim() || padrao
  const local = [endereco?.rua, endereco?.bairro].map((parte) => parte?.trim()).filter(Boolean).join(', ')
  return local ? `${base} — Local: ${local}` : base
}
