import { useEffect, useMemo, useState } from 'react'
import { Search, UsersRound } from 'lucide-react'
import type { PublicPage } from '../../lib/publicContentAdapters'
import type { PublicYouthProfile } from '../../../shared/publicContent'
import { youthProfileFromApi } from '../../lib/publicContentAdapters'
import { usePublicContent } from '../../lib/publicApi'
import { talentCategoryOptions } from '../../data/formsData'
import PublicDataState from '../content/PublicDataState'
import { ProfileGrid } from './YouthPageParts'
import './YouthDirectory.css'

const pageSize = 12

export default function YouthDirectory() {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState<'newest' | 'name'>('newest')
  const [page, setPage] = useState(1)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250)
    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => setPage(1), [debouncedSearch, category, sort])

  const path = useMemo(() => {
    const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize), sort })
    if (debouncedSearch) query.set('search', debouncedSearch)
    if (category) query.set('category', category)
    return `/api/public/youth-profiles?${query.toString()}`
  }, [category, debouncedSearch, page, sort])

  const request = usePublicContent<PublicPage<PublicYouthProfile> | null>(path, null)
  const profiles = request.data?.items.map((profile, index) => youthProfileFromApi(profile, ((page - 1) * pageSize) + index)) ?? []
  const total = request.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  return (
    <section className="content-shell youth-directory" aria-labelledby="youth-directory-title">
      <div className="youth-directory__heading">
        <div>
          <p className="eyebrow">Approved public profiles</p>
          <h2 id="youth-directory-title">Youth talent across Swat</h2>
          <p>Profiles appear only after DYO review and publication consent. Results are not ranked.</p>
        </div>
        <span className="youth-directory__count"><UsersRound aria-hidden="true" /> {total} published</span>
      </div>

      <div className="youth-directory__filters" role="search">
        <label className="youth-directory__search">
          <span>Search profiles</span>
          <span><Search aria-hidden="true" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by public name" /></span>
        </label>
        <label>
          <span>Talent area</span>
          <select className="field-control field-select" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All talent areas</option>
            {talentCategoryOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <label>
          <span>Order</span>
          <select className="field-control field-select" value={sort} onChange={(event) => setSort(event.target.value as 'newest' | 'name')}>
            <option value="newest">Newest profiles</option>
            <option value="name">Name A–Z</option>
          </select>
        </label>
      </div>

      <PublicDataState error={request.error} isLoading={request.isLoading} />
      {!request.isLoading && profiles.length > 0 ? <ProfileGrid profiles={profiles} /> : null}
      {!request.isLoading && profiles.length === 0 ? <p className="youth-directory__empty" role="status">No approved profiles match these filters yet.</p> : null}

      {totalPages > 1 ? (
        <nav className="youth-directory__pagination" aria-label="Youth profile pages">
          <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1}>Previous</button>
          <span>Page <strong>{page}</strong> of {totalPages}</span>
          <button type="button" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page === totalPages}>Next</button>
        </nav>
      ) : null}
    </section>
  )
}
