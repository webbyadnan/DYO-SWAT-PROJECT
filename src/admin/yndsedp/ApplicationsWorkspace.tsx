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
    <div className="space-y-4">
      <div className="ops-main" style={{ paddingBottom: 0 }}>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('submissions')}
            className={`ops-button ${activeTab === 'submissions' ? 'ops-button--primary' : 'ops-button--ghost'}`}
          >
            <FileCheck2 size={15} /> Submissions
          </button>
          {programs.map((program) => (
            <button
              key={program.slug}
              type="button"
              onClick={() => setActiveTab(program.slug)}
              className={`ops-button ${activeTab === program.slug ? 'ops-button--primary' : 'ops-button--ghost'}`}
            >
              <GraduationCap size={15} />
              {program.slug === YNDSEDP_PROGRAM_SLUG ? 'YNDSEDP Program' : program.title}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'submissions' || !selectedProgram ? (
        submissionsView
      ) : (
        <YndsedpAdminPage
          key={selectedProgram.slug}
          programSlug={selectedProgram.slug}
          programTitle={selectedProgram.title}
        />
      )}
    </div>
  )
}
