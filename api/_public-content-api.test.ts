import assert from 'node:assert/strict'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import test from 'node:test'
import type { PaginatedResult } from '../shared/domain.js'
import type { OpportunityListQuery, PublicOpportunity } from '../shared/publicContent.js'
import type { PublicContentGateway } from './_lib/publicContent.js'
import { createApiApp } from './index.js'

interface ErrorResponseBody {
  error: { code: string; message: string }
}

function unused(name: string): never {
  throw new Error(`${name} should not be called`)
}

const empty = <T>(): PaginatedResult<T> => ({ items: [], page: 1, pageSize: 20, total: 0 })

function createGateway(overrides: Partial<PublicContentGateway> = {}): PublicContentGateway {
  return {
    async getFormOptions() { return { tehsils: [], localitiesByTehsil: {} } },
    async getHomepage() { return unused('getHomepage') },
    async getWebsite() { return unused('getWebsite') },
    async listOpportunities() { return unused('listOpportunities') },
    async findOpportunity() { return unused('findOpportunity') },
    async listPrograms() { return unused('listPrograms') },
    async findProgram() { return unused('findProgram') },
    async listEvents() { return unused('listEvents') },
    async findEvent() { return unused('findEvent') },
    async listNews() { return unused('listNews') },
    async findNewsPost() { return unused('findNewsPost') },
    async listOfficers() { return unused('listOfficers') },
    async listServices() { return unused('listServices') },
    async listProjects() { return unused('listProjects') },
    async listGalleries() { return unused('listGalleries') },
    async getOffice() { return unused('getOffice') },
    async listMentors() { return unused('listMentors') },
    async listYouthProfiles() { return unused('listYouthProfiles') },
    ...overrides,
  }
}

test('public form options expose only administrator-managed Swat location labels', async () => {
  const response = await requestApi(createGateway({
    async getFormOptions() {
      return { tehsils: ['Babuzai'], localitiesByTehsil: { Babuzai: ['Mingora', 'Saidu Sharif'] } }
    },
  }), '/api/public/form-options')
  assert.equal(response.status, 200)
  assert.deepEqual((await response.json() as { data: unknown }).data, {
    tehsils: ['Babuzai'],
    localitiesByTehsil: { Babuzai: ['Mingora', 'Saidu Sharif'] },
  })
})

test('public homepage and website settings are wired through typed gateways', async () => {
  const homepage = {
    heroEyebrow: 'A public platform for young Swat', heroTitleLineOne: 'Move your idea', heroTitleLineTwo: 'forward.',
    intro: 'Discover opportunities.', primaryActionLabel: 'Explore', primaryActionUrl: '/opportunities',
    secondaryActionLabel: 'Visit', secondaryActionUrl: '/jawan-markaz', tertiaryActionLabel: 'About', tertiaryActionUrl: '/about',
    tickerItems: ['Career guidance'], featuredEyebrow: 'From the field', featuredTitle: 'Digital skills, in practice.',
    featuredSummary: 'Skills in action.', featuredActionLabel: 'View', featuredActionUrl: '/opportunities', featuredImage: null,
    storyEyebrow: 'Youth in action', storyTitle: 'Young people are building.', storySummary: 'Learning and leadership across Swat.',
    storyImage: null, storyPrimaryActionLabel: 'Talented youth', storyPrimaryActionUrl: '/talented-youth',
    storySecondaryActionLabel: 'Emerging youth', storySecondaryActionUrl: '/emerging-youth',
    registrationOpportunityIds: [],
    leaders: [],
  }
  const website = {
    siteName: 'DYO Swat', metaTitle: 'District Youth Office Swat', metaDescription: 'Official youth services.',
    keywords: 'DYO Swat, youth opportunities', socialImage: '', googleSiteVerification: '',
    facebookUrl: 'https://www.facebook.com/dyoswat', instagramUrl: '', banner: 'Notice', bannerState: 'Visible' as const,
    bannerActionLabel: 'View current openings', bannerActionUrl: '/opportunities',
    popupState: 'Hidden' as const, popupTitle: '', popupDescription: '', popupActionLabel: '', popupActionUrl: '', popupImage: null,
  }
  const gateway = createGateway({ async getHomepage() { return homepage }, async getWebsite() { return website } })
  const homepageResponse = await requestApi(gateway, '/api/public/homepage')
  const websiteResponse = await requestApi(gateway, '/api/public/website')
  assert.deepEqual((await homepageResponse.json() as { data: unknown }).data, homepage)
  assert.deepEqual((await websiteResponse.json() as { data: unknown }).data, website)
})

async function closeServer(server: Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve())
  })
}

async function requestApi(
  gateway: PublicContentGateway,
  path: string,
  enabled = true,
): Promise<Response> {
  const app = createApiApp({ publicContent: gateway, enablePublicContent: enabled })
  const server = await new Promise<Server>((resolve) => {
    const listeningServer = app.listen(0, '127.0.0.1', () => resolve(listeningServer))
  })

  try {
    const address = server.address() as AddressInfo
    return await fetch(`http://127.0.0.1:${address.port}${path}`)
  } finally {
    await closeServer(server)
  }
}

const opportunity: PublicOpportunity = {
  id: '11111111-1111-4111-8111-111111111111',
  slug: 'digital-ai-skills-lab',
  title: 'Digital and AI Skills Lab',
  summary: 'Published opportunity.',
  description: 'Published description.',
  category: 'Digital skills',
  organizer: 'District Youth Office Swat',
  eligibility: 'Youth aged 15 to 29.',
  genderRequirement: 'any',
  minimumAge: 15,
  maximumAge: 29,
  location: 'Swat',
  totalSeats: 30,
  applicationOpensAt: '2026-11-01T00:00:00.000Z',
  applicationDeadline: '2026-12-01T00:00:00.000Z',
  status: 'open',
  applicationFields: [],
  officialSourceUrl: null,
  cover: null,
  publishedAt: '2026-11-01T00:00:00.000Z',
}

test('public content routes are concealed while their release switch is disabled', async () => {
  const response = await requestApi(createGateway(), '/api/public/opportunities', false)
  const body = await response.json() as ErrorResponseBody

  assert.equal(response.status, 404)
  assert.equal(body.error.code, 'not_found')
})

test('opportunity list parses pagination and filters and prevents stale shared caching', async () => {
  let captured: OpportunityListQuery | undefined
  const gateway = createGateway({
    async listOpportunities(query) {
      captured = query
      return { items: [opportunity], page: query.page, pageSize: query.pageSize, total: 1 }
    },
  })
  const response = await requestApi(
    gateway,
    '/api/public/opportunities?page=2&pageSize=10&search=Digital&category=Digital%20skills&status=open',
  )
  const body = await response.json() as { data: PaginatedResult<PublicOpportunity> }

  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store, max-age=0')
  assert.deepEqual(captured, {
    page: 2,
    pageSize: 10,
    search: 'Digital',
    category: 'Digital skills',
    status: 'open',
  })
  assert.equal(body.data.items[0]?.slug, opportunity.slug)
})

test('invalid pagination is rejected before gateway access', async () => {
  const response = await requestApi(createGateway(), '/api/public/opportunities?page=0&pageSize=500')
  const body = await response.json() as ErrorResponseBody

  assert.equal(response.status, 400)
  assert.equal(body.error.code, 'validation_failed')
  assert.equal(response.headers.get('cache-control'), null)
})

test('published opportunity details are returned by safe slug', async () => {
  const gateway = createGateway({ async findOpportunity(slug) { return slug === opportunity.slug ? opportunity : null } })
  const response = await requestApi(gateway, `/api/public/opportunities/${opportunity.slug}`)
  const body = await response.json() as { data: PublicOpportunity }

  assert.equal(response.status, 200)
  assert.deepEqual(body.data, opportunity)
})

test('dynamic sitemap lists published managed detail pages', async () => {
  const response = await requestApi(createGateway({
    async listOpportunities(query) {
      return { items: [opportunity], page: query.page, pageSize: query.pageSize, total: 1 }
    },
    async listPrograms(query) {
      return { items: [], page: query.page, pageSize: query.pageSize, total: 0 }
    },
    async listEvents(query) {
      return { items: [], page: query.page, pageSize: query.pageSize, total: 0 }
    },
  }), '/api/public/sitemap.xml')
  const body = await response.text()

  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type') ?? '', /application\/xml/)
  assert.match(body, /<urlset/)
  assert.match(body, new RegExp(`<loc>https://youthaffairsswat\\.com/opportunities/${opportunity.slug}</loc>`))
  assert.match(body, /<lastmod>2026-11-01<\/lastmod>/)
})

test('invalid content slugs are rejected', async () => {
  const response = await requestApi(createGateway(), '/api/public/programs/Invalid%20Slug')
  const body = await response.json() as ErrorResponseBody

  assert.equal(response.status, 400)
  assert.equal(body.error.code, 'validation_failed')
})

test('unpublished or missing detail records share a public not-found response', async () => {
  const gateway = createGateway({ async findEvent() { return null } })
  const response = await requestApi(gateway, '/api/public/events/unpublished-event')
  const body = await response.json() as ErrorResponseBody

  assert.equal(response.status, 404)
  assert.equal(body.error.code, 'content_not_found')
})

test('remaining public list routes are wired through typed gateways', async () => {
  const called: string[] = []
  const gateway = createGateway({
    async listPrograms() { called.push('programs'); return empty() },
    async listEvents() { called.push('events'); return empty() },
    async listNews() { called.push('news'); return empty() },
    async listOfficers() { called.push('officers'); return empty() },
    async listServices() { called.push('services'); return empty() },
    async listProjects() { called.push('projects'); return empty() },
    async listGalleries() { called.push('galleries'); return empty() },
    async listMentors() { called.push('mentors'); return empty() },
    async listYouthProfiles() { called.push('youth-profiles'); return empty() },
  })

  for (const route of ['programs', 'events', 'news', 'officers', 'services', 'projects', 'galleries', 'mentors', 'youth-profiles']) {
    const response = await requestApi(gateway, `/api/public/${route}`)
    assert.equal(response.status, 200)
  }

  assert.deepEqual(called, ['programs', 'events', 'news', 'officers', 'services', 'projects', 'galleries', 'mentors', 'youth-profiles'])
})

test('public office settings are wired through the typed gateway', async () => {
  const office = {
    officeName: 'District Youth Office Swat', address: 'Saidu Sharif', phone: '0946-728395',
    email: 'youthofficeswat@gmail.com', facebookUrl: 'https://www.facebook.com/dyoswat',
    officeHours: 'Monday to Friday, 9:00 AM to 5:00 PM', directions: 'Near Grassy Ground', mapUrl: '',
  }
  const response = await requestApi(createGateway({ async getOffice() { return office } }), '/api/public/office')
  assert.equal(response.status, 200)
  assert.deepEqual((await response.json() as { data: unknown }).data, office)
})
