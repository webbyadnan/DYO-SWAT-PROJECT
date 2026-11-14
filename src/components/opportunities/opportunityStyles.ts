import type { OpportunityStatus, OpportunityTone } from '../../data/opportunitiesData'

export const opportunityStatusClassNames: Record<OpportunityStatus, string> = {
  open: 'status-label',
  closing: 'status-label status-label--closing',
  sample: 'status-label status-label--sample',
  closed: 'status-label status-label--closed',
}

export const opportunityToneClassName = (tone: OpportunityTone): string =>
  tone === 'default' ? '' : ` opportunity-card--${tone}`
