import { useEffect, useState, type ReactNode } from 'react'
import { FileCheck2, GraduationCap } from 'lucide-react'
import { getAdminAccessToken } from '../../lib/adminSession'
import { YNDSEDP_PROGRAM_SLUG, YNDSEDP_PROGRAM_TITLE } from '../../../shared/yndsedp'
import YndsedpAdminPage from './YndsedpAdminPage'

interface ProgramTab {
  id: string
  slug: string
  title: string
}

export default function ApplicationsWorkspace({
  submissionsView,
}: {
  submissionsView: ReactNode
}) {
  const [programs, setPrograms] = useState<ProgramTab[]>([
    {
      id: YNDSEDP_PROGRAM_SLUG,
      slug: YNDSEDP_PROGRAM_SLUG,
      title: YNDSEDP_PROGRAM_TITLE,
    },
  ])
  const [activeTab, setActiveTab] = useState<string>('submissions')

  useEffect(() => {
    let active = true
    async function loadPrograms() {
      try {
        const token = await getAdminAccessToken()
        const res = await fetch('/api/programs/list-admin', {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) return
        const data = (await res.json()) as { programs?: ProgramTab[] }
        if (active && Array.isArray(data.programs) && data.programs.length > 0) {
          setPrograms(data.programs)
        }
      } catch {
        // Keep default YNDSEDP tab if network request fails
      }
    }
    void loadPrograms()
    return () => {
      active = false
    }
  }, [])

  const selectedProgram = programs.find((p) => p.slug === activeTab)

  return (
    <div className="ops-main">
      <div
        className="mb-5 grid gap-2.5 border-b border-slate-200 pb-4"
        style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))' }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('submissions')}
          className={`ops-button justify-start ${activeTab === 'submissions' ? 'ops-button--primary' : 'ops-button--ghost'}`}
        >
          <FileCheck2 size={15} /> Submissions
        </button>
        {programs
          .filter((program) => {
            if (program.slug === YNDSEDP_PROGRAM_SLUG) return true
            const title = program.title.trim().toLowerCase().replace(/\s+/g, ' ')
            return !(title.includes('youth nexgen') || title.includes('youthnex'))
          })
          .map((program) => (
          <button
            key={program.slug}
            type="button"
            onClick={() => setActiveTab(program.slug)}
            title={program.title}
            className={`ops-button justify-start truncate ${activeTab === program.slug ? 'ops-button--primary' : 'ops-button--ghost'}`}
          >
            <GraduationCap size={15} className="shrink-0" />
            <span className="truncate">
              {program.slug === YNDSEDP_PROGRAM_SLUG ? 'YNDSEDP Program' : program.title}
            </span>
          </button>
        ))}
      </div>

      {activeTab === 'submissions' || !selectedProgram ? (
        <div className="apps-workspace-submissions">
          <style>{`
            .apps-workspace-submissions .ops-main {
              margin-left: 0 !important;
              padding: 0 !important;
              min-height: 0 !important;
            }
          `}</style>
          {submissionsView}
        </div>
      ) : (
        <YndsedpAdminPage
          key={selectedProgram.slug}
          programSlug={selectedProgram.slug}
          programTitle={selectedProgram.title}
          embedded
        />
      )}
    </div>
  )
}
