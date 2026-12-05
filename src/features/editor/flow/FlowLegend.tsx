import { FLOW_CONNECTION_STYLE, FLOW_CONNECTION_TYPE_LABELS, type FlowConnectionType } from '../../../types/flow'

/** Legenda dos tipos de conexão em uso — a cor e o traço passam a dizer algo legível. */
export function FlowLegend({ types }: { types: FlowConnectionType[] }) {
  return (
    <div className="glass pointer-events-none absolute bottom-3 left-3 rounded-lg px-3 py-2 text-xs text-text-secondary" aria-label="Legenda das conexões">
      <p className="mb-1 font-semibold text-text-primary">Conexões</p>
      <ul className="space-y-1">
        {types.map((t) => {
          const st = FLOW_CONNECTION_STYLE[t]
          return (
            <li key={t} className="flex items-center gap-2">
              <svg width="28" height="8" aria-hidden="true">
                <line x1="1" y1="4" x2="27" y2="4" stroke={st.stroke} strokeWidth={st.strokeWidth} strokeDasharray={st.dash?.join(' ')} strokeLinecap="round" />
              </svg>
              {FLOW_CONNECTION_TYPE_LABELS[t]}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
