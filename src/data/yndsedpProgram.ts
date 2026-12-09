import type { Program } from './programsData'
import { YNDSEDP_PROGRAM_SLUG, YNDSEDP_PROGRAM_TITLE } from '../../shared/yndsedp'

export const yndsedpProgramSummary =
  'A free one-month digital skills and entrepreneurship program for the youth and entrepreneurs of District Swat, delivered by District Youth Affairs Swat with GFix Digital.'

export const yndsedpProgram: Program = {
  id: YNDSEDP_PROGRAM_SLUG,
  number: '01',
  title: YNDSEDP_PROGRAM_TITLE,
  summary: yndsedpProgramSummary,
}
