// Funções puras do Painel de Gestão: priorização GUT, distâncias, datas e protocolo.
import { estaResolvido, etapaDoEstado, normalizarEstado } from './status'
import { temRiscoClimatico } from './riscoChuva'
import { temAlertaDeQueimada } from './alertaAmbiental'

export const RAIO_RECURRENCIA_METROS = 500
export const CENTRO_ANANINDEUA = [-1.365, -48.375]

export function eResolvida(item) {
  return estaResolvido(item.status)
}

export function distanciaMetros(a, b) {
  if ([a.latitude, a.longitude, b.latitude, b.longitude].some((value) => typeof value !== 'number')) return Infinity
  const raioTerra = 6371000
  const latitudeA = (a.latitude * Math.PI) / 180
  const latitudeB = (b.latitude * Math.PI) / 180
  const deltaLatitude = ((b.latitude - a.latitude) * Math.PI) / 180
  const deltaLongitude = ((b.longitude - a.longitude) * Math.PI) / 180
  const haversine =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(latitudeA) * Math.cos(latitudeB) * Math.sin(deltaLongitude / 2) ** 2
  return 2 * raioTerra * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
}

/** 3.7 → "3,7 km" */
export function formatarKm(km) {
  return `${Number(km).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km`
}

export function formatarData(data, incluirHora = false) {
  if (!data) return 'Não informado'
  return new Date(data).toLocaleString('pt-BR', incluirHora ? undefined : { dateStyle: 'short' })
}

export function escapeCsv(valor) {
  return `"${String(valor ?? '').replaceAll('"', '""')}"`
}

export function categoriaGravidade(categoria = '') {
  const normalizada = categoria.toLowerCase()
  if (normalizada === 'incendio') return 5
  if (normalizada === 'queimada') return 4
  if (normalizada === 'terreno_seco') return 3
  if (normalizada.includes('esgoto') || normalizada.includes('saneamento') || normalizada.includes('hospitalar') || normalizada.includes('acumulado')) return 5
  if (normalizada.includes('alagamento')) return 5
  if (normalizada.includes('buraco') || normalizada.includes('via') || normalizada.includes('arvore') || normalizada.includes('sinalizacao')) return 4
  if (normalizada.includes('calcada')) return 3
  if (normalizada.includes('ilumin')) return 3
  return 2
}

export function urgenciaPorData(createdAt, status, agora = new Date()) {
  if (normalizarEstado(status) !== 'pendente' || !createdAt) return 3
  const idadeDias = Math.max(0, agora.getTime() - new Date(createdAt).getTime()) / 86400000
  if (idadeDias > 7) return 5
  if (idadeDias >= 3) return 4
  return 3
}

export function tendenciaPorContexto(item, recorrente, dataAtual = new Date()) {
  // 3 ou mais vizinhos confirmaram o problema ("Também vi"): tendência máxima.
  if ((Number(item?.total_apoios) || 0) >= 3) return 5
  const mes = dataAtual.getMonth() + 1
  const periodoChuvoso = mes >= 12 || mes <= 5
  return recorrente || periodoChuvoso ? 4 : 3
}

export function calcularPontuacaoGUT(item, ocorrencias = [], agora = new Date(), { probabilidadeChuva = null, alertaAmbiental = null } = {}) {
  const recorrente = ocorrencias.some((outro) => outro.id !== item.id && distanciaMetros(item, outro) <= RAIO_RECURRENCIA_METROS)
  const gravidade = categoriaGravidade(item.categoria)
  // Chuva prevista agrava drenagem e lixo: +1 na urgência, sem passar do teto 5 da matriz.
  const riscoClimatico = temRiscoClimatico(item, probabilidadeChuva)
  // Queimada sob fumaça ou calor seco: +2 na urgência e +1 na tendência, com o mesmo teto.
  const alertaQueimada = temAlertaDeQueimada(item, alertaAmbiental)
  const urgencia = Math.min(5, urgenciaPorData(item.created_at, item.status, agora) + (riscoClimatico ? 1 : 0) + (alertaQueimada ? 2 : 0))
  const tendencia = Math.min(5, tendenciaPorContexto(item, recorrente, agora) + (alertaQueimada ? 1 : 0))
  return {
    gravidade,
    urgencia,
    tendencia,
    pontuacao: gravidade * urgencia * tendencia,
    recorrente,
    riscoClimatico,
    probabilidadeChuva,
    alertaQueimada,
    alertaAmbiental
  }
}

export function corCriticidade(pontuacao) {
  if (pontuacao >= 60) return '#c8372d'
  if (pontuacao >= 30) return '#b45309'
  return '#2e7d4f'
}

export function rotuloCriticidade(pontuacao) {
  if (pontuacao >= 60) return 'Crítica (GUT Alta)'
  if (pontuacao >= 30) return 'Atenção (GUT Média)'
  return 'Rotina (GUT Baixa)'
}

export function protocoloCivico(id) {
  return `Protocolo ZD-${String(id).slice(0, 6).toUpperCase()}`
}

export function etapaStatus(item) {
  return etapaDoEstado(item.status)
}

export function dispararAvisoAtualizacao(titulo, corpo) {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate([20, 30, 20])
  }
  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    new Notification(titulo, { body: corpo })
  }
}
