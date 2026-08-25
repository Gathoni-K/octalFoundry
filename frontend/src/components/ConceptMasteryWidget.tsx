import { AlertTriangle } from 'lucide-react'

interface Concept {
  id: number | string
  name: string
  mastery: number
}

interface Props {
  concepts: Concept[]
  warningText?: string
}

const getBarColor = (mastery: number) => {
  if (mastery >= 75) return 'bg-orange-500'
  if (mastery >= 50) return 'bg-teal-500'
  return 'bg-gray-400'
}

function ConceptMasteryWidget({ concepts, warningText }: Props) {
  const lowest = concepts.length > 0 ? concepts.reduce((min, c) => (c.mastery < min.mastery ? c : min), concepts[0]) : null
  const hasWarning = lowest && lowest.mastery < 50

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-6 w-full shadow-[var(--card-shadow)] hover:-translate-y-1 hover:shadow-primary/20 transition-all duration-300">
      <h3 className="text-orange-600 font-bold text-base mb-5">Concept Mastery</h3>

      <div className="space-y-4">
        {concepts.map((concept) => (
          <div key={concept.id}>
            <div className="flex justify-between items-baseline mb-1.5">
              <span className="text-sm font-medium text-[var(--text-app)]">{concept.name}</span>
              <span className="text-xs font-bold text-[var(--text-app)]/50">{concept.mastery}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div
                className={`h-1.5 rounded-full ${getBarColor(concept.mastery)}`}
                style={{ width: `${concept.mastery}%` }}
              ></div>
            </div>
          </div>
        ))}
      </div>

      {hasWarning && (
        <div className="mt-5 flex items-start gap-2 bg-orange-50 border border-orange-200 rounded-lg p-3">
          <AlertTriangle size={14} className="text-orange-500 mt-0.5 shrink-0" />
          <p className="text-xs text-orange-600 leading-snug">
            {warningText || `${lowest.name} requires immediate sync attention before next plan.`}
          </p>
        </div>
      )}
    </div>
  )
}

export default ConceptMasteryWidget