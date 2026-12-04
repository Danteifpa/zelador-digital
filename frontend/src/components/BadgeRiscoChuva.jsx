import { useMemo } from 'react'
import { CloudRain } from 'lucide-react'
import useRiscoChuva from '../lib/useRiscoChuva'
import { LIMIAR_CHUVA } from '../lib/riscoChuva'

export function SeloRiscoChuva({ probabilidade }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-sky-300 bg-sky-50 px-2 py-0.5 text-[10px] font-black text-sky-800"
      title={`Probabilidade de chuva de até ${probabilidade}% nas próximas 24 horas. Previsão: Open-Meteo.com`}
    >
      <CloudRain size={11} strokeWidth={2.5} aria-hidden="true" /> Risco Climático (Chuva Prevista)
    </span>
  )
}

/** Selo para um único ponto (formulário e detalhe): consulta a previsão e só aparece com risco. */
export default function BadgeRiscoChuva({ ocorrencia }) {
  const { id = 'formulario', categoria, descricao, status, latitude, longitude } = ocorrencia
  const probabilidade = useRiscoDeUm(id, categoria, descricao, status, latitude, longitude)
  if (!(probabilidade > LIMIAR_CHUVA)) return null
  return (
    <p>
      <SeloRiscoChuva probabilidade={probabilidade} />
      <span className="ml-1.5 text-[10px] text-slate-500">até {probabilidade}% · Open-Meteo.com</span>
    </p>
  )
}

function useRiscoDeUm(id, categoria, descricao, status, latitude, longitude) {
  const itens = useMemo(() => [{ id, categoria, descricao, status, latitude, longitude }], [id, categoria, descricao, status, latitude, longitude])
  return useRiscoChuva(itens).get(id) ?? null
}
