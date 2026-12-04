import { useEffect, useState } from 'react'
import { buscarEndereco, chaveDoPonto } from './enderecoReverso'

const ATRASO_MS = 800

/**
 * Rua e bairro do formulário de registro: preenchidos pelo GPS quando há rede, sempre editáveis.
 * O que o morador digita vale mais que a resposta do mapa, até `limpar()` (registro enviado).
 */
export default function useEnderecoAutomatico(localizacao, estaOnline) {
  const [automatico, setAutomatico] = useState(null)
  const [digitado, setDigitado] = useState({})
  const latitude = localizacao?.latitude
  const longitude = localizacao?.longitude
  const chave = localizacao ? chaveDoPonto(latitude, longitude) : null

  useEffect(() => {
    if (!chave || !estaOnline) return
    let cancelado = false
    const temporizador = setTimeout(async () => {
      const endereco = await buscarEndereco(latitude, longitude)
      if (!cancelado && endereco) setAutomatico({ chave, ...endereco })
    }, ATRASO_MS)
    return () => {
      cancelado = true
      clearTimeout(temporizador)
    }
    // A chave já resume latitude e longitude.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, estaOnline])

  // Resposta de um ponto antigo não vale para o ponto atual.
  const doPonto = automatico?.chave === chave ? automatico : null

  return {
    rua: digitado.rua ?? doPonto?.rua ?? '',
    bairro: digitado.bairro ?? doPonto?.bairro ?? '',
    setRua: (rua) => setDigitado((atual) => ({ ...atual, rua })),
    setBairro: (bairro) => setDigitado((atual) => ({ ...atual, bairro })),
    limpar: () => setDigitado({})
  }
}
