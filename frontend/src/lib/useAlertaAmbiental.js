import { useEffect, useMemo, useState } from 'react'
import useNetworkStatus from './useNetworkStatus'
import { buscarCondicoes, temAlerta } from './alertaAmbiental'
import { celulaDoPonto } from './riscoChuva'
import { estaResolvido } from './status'

/**
 * Alerta de fumaça ou calor seco por chamado aberto: Map de id para o alerta (só quem está sob alerta).
 * Consulta uma vez por área, em sequência; sem rede, usa a cópia do celular ou fica vazio.
 */
export default function useAlertaAmbiental(itens) {
  const estaOnline = useNetworkStatus()
  const [porCelula, setPorCelula] = useState({})

  const alvos = useMemo(
    () => itens
      .filter((item) => item && !estaResolvido(item.status))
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
        const alerta = await buscarCondicoes(latitude, longitude)
        if (cancelado) return
        setPorCelula((atual) => ({ ...atual, [celula]: alerta }))
      }
    })()
    return () => {
      cancelado = true
    }
  }, [celulas, estaOnline])

  return useMemo(
    () => new Map(alvos.filter((alvo) => temAlerta(porCelula[alvo.celula])).map((alvo) => [alvo.id, porCelula[alvo.celula]])),
    [alvos, porCelula]
  )
}
