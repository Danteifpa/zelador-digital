import { useEffect, useMemo, useState } from 'react'
import useNetworkStatus from './useNetworkStatus'
import { buscarPrevisao, categoriaSensivelAChuva, celulaDoPonto } from './riscoChuva'
import { estaResolvido } from './status'

/**
 * Probabilidade de chuva por chamado: Map de id para % (só chamados abertos e sensíveis a chuva).
 * Consulta uma vez por área, em sequência; sem rede, usa a cópia recente ou fica vazio.
 */
export default function useRiscoChuva(itens) {
  const estaOnline = useNetworkStatus()
  const [porCelula, setPorCelula] = useState({})

  const alvos = useMemo(
    () => itens
      .filter((item) => item && !estaResolvido(item.status) && categoriaSensivelAChuva(item))
      .map((item) => ({ id: item.id, celula: celulaDoPonto(item.latitude, item.longitude) }))
      .filter((alvo) => alvo.celula),
    [itens]
  )
  const celulas = [...new Set(alvos.map((alvo) => alvo.celula))].sort().join(';')

  useEffect(() => {
    if (!celulas) return
    let cancelado = false
    ;(async () => {
      for (const celula of celulas.split(';')) {
        const [latitude, longitude] = celula.split(',').map(Number)
        const probabilidade = await buscarPrevisao(latitude, longitude)
        if (cancelado) return
        if (probabilidade !== null) setPorCelula((atual) => ({ ...atual, [celula]: probabilidade }))
      }
    })()
    return () => {
      cancelado = true
    }
  }, [celulas, estaOnline])

  return useMemo(
    () => new Map(alvos.filter((alvo) => alvo.celula in porCelula).map((alvo) => [alvo.id, porCelula[alvo.celula]])),
    [alvos, porCelula]
  )
}
