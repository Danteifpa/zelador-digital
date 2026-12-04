import { useMemo } from 'react'
import { Flame, ThermometerSun, Wind } from 'lucide-react'
import useAlertaAmbiental from '../lib/useAlertaAmbiental'

const numero = (valor) => Math.round(valor).toLocaleString('pt-BR')

function descreverAlerta({ fumaca, calorSeco, pm25, temperatura, umidade }) {
  return [
    fumaca && `fumaça: PM2.5 em ${numero(pm25)} µg/m³`,
    calorSeco && `calor seco: ${numero(temperatura)} °C e umidade de ${numero(umidade)}%`
  ].filter(Boolean).join(' · ')
}

function resumirLeituras({ fumaca, calorSeco, pm25, temperatura, umidade }) {
  return [fumaca && `PM2.5 ${numero(pm25)}`, calorSeco && `${numero(temperatura)} °C, umidade ${numero(umidade)}%`].filter(Boolean).join(' · ')
}

/** Selo do Painel de Gestão: chamado de queimada com prioridade elevada pelas condições do local. */
export function SeloAlertaQueimada({ alerta }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-red-300 bg-red-50 px-2 py-0.5 text-[10px] font-black text-red-800"
      title={`${descreverAlerta(alerta)}. Fonte: Open-Meteo.com`}
    >
      <Flame size={11} strokeWidth={2.5} aria-hidden="true" /> Alerta Queimada / El Niño
    </span>
  )
}

/** Indicador discreto das condições do local (formulário, card e detalhe). */
export function SeloCondicoes({ alerta }) {
  const Icone = alerta.fumaca ? Wind : ThermometerSun
  const rotulo = [alerta.fumaca && 'Alerta de fumaça', alerta.calorSeco && 'Calor seco (El Niño)'].filter(Boolean).join(' · ')
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-orange-300 bg-orange-50 px-2 py-0.5 text-[10px] font-black text-orange-800"
      title={`${descreverAlerta(alerta)}. Fonte: Open-Meteo.com`}
    >
      <Icone size={11} strokeWidth={2.5} aria-hidden="true" /> {rotulo}
    </span>
  )
}

/** Indicador para um único ponto: consulta as condições e só aparece sob alerta. */
export default function AlertaAmbiental({ ocorrencia }) {
  const { id = 'formulario', status, latitude, longitude } = ocorrencia
  const itens = useMemo(() => [{ id, status, latitude, longitude }], [id, status, latitude, longitude])
  const alerta = useAlertaAmbiental(itens).get(id)
  if (!alerta) return null
  return (
    <p role="status" className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
      <SeloCondicoes alerta={alerta} />
      <span className="text-[10px] text-slate-500">{resumirLeituras(alerta)} · Open-Meteo.com</span>
    </p>
  )
}
