import { PhoneCall } from 'lucide-react'

/** Registro no app não aciona socorro: com fogo ativo, o morador precisa ligar para os Bombeiros. */
export default function AvisoBombeiros({ categoria }) {
  if (categoria !== 'incendio' && categoria !== 'queimada') return null
  return (
    <p className="flex items-center gap-2 rounded-2xl border border-red-300 bg-red-50 p-3 text-xs font-bold text-red-800">
      <PhoneCall size={16} strokeWidth={2.5} className="shrink-0" aria-hidden="true" />
      <span>Fogo se espalhando ou pessoas em risco? Ligue <a href="tel:193" className="underline">193 (Bombeiros)</a>. O registro no app não aciona o socorro.</span>
    </p>
  )
}
