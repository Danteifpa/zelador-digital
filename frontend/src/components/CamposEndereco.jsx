import { useId } from 'react'

const CLASSE_CAMPO = 'w-full min-h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-base text-slate-800'

/** Rua/passarela e bairro: preenchidos pelo GPS quando há internet, sempre editáveis. */
export default function CamposEndereco({ endereco, estaOnline, grande = false }) {
  const id = useId()
  const rotulo = `block mb-1.5 font-bold text-slate-700 ${grande ? 'text-base' : 'text-sm'}`
  return (
    <div className="space-y-2">
      <div>
        <label htmlFor={`${id}-rua`} className={rotulo}>Rua ou passarela</label>
        <input id={`${id}-rua`} type="text" value={endereco.rua} onChange={(e) => endereco.setRua(e.target.value)} placeholder="Ex.: Passagem São João" maxLength={120} className={CLASSE_CAMPO} />
      </div>
      <div>
        <label htmlFor={`${id}-bairro`} className={rotulo}>Bairro</label>
        <input id={`${id}-bairro`} type="text" value={endereco.bairro} onChange={(e) => endereco.setBairro(e.target.value)} placeholder="Ex.: Icuí-Guajará, Aurá, Águas Lindas" maxLength={80} className={CLASSE_CAMPO} />
      </div>
      <p className="text-[11px] text-slate-500">
        {estaOnline ? 'Preenchido pelo GPS quando possível. Pode corrigir. Mapa © colaboradores do OpenStreetMap.' : 'Sem internet: digite se quiser.'}
      </p>
    </div>
  )
}
