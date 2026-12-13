import { useEffect, useMemo, useState } from 'react'
import { matchPath, useLocation } from 'react-router-dom'
import type {
  PublicEvent,
  PublicMedia,
  PublicOpportunity,
  PublicProgram,
  PublicWebsiteSettings,
} from '../../../shared/publicContent'
import { usePublicContent } from '../../lib/publicApi'
import { routeDefinitions } from '../../routes/routeDefinitions'
import { isAdminPath } from '../../admin/adminPaths'

const canonicalOrigin = 'https://youthaffairsswat.com'
const defaultSocialImage = 'https://ik.imagekit.io/DYOSWAT/email/dyo-swat-logo.png'
const defaults: PublicWebsiteSettings = {
  siteName: 'District Youth Office Swat',
  metaTitle: 'District Youth Office Swat | Youth Opportunities, Training & Services',
  metaDescription: 'Official District Youth Office Swat platform for youth opportunities, training programs, events, Jawan Markaz services, mentorship and applications.',
  keywords: 'District Youth Office Swat, DYO Swat, youth opportunities Swat, youth training Swat, Jawan Markaz Swat, scholarships Swat, internships Swat, youth events Swat, Khyber Pakhtunkhwa youth affairs',
  socialImage: defaultSocialImage,
  googleSiteVerification: '',
  facebookUrl: 'https://www.facebook.com/dyoswat',
  instagramUrl: '',
  banner: 'Confirm dates and seats before applying.',
  bannerState: 'Visible',
  bannerActionLabel: 'View current openings',
  bannerActionUrl: '/opportunities',
  popupState: 'Hidden',
  popupTitle: '',
  popupDescription: '',
  popupActionLabel: '',
  popupActionUrl: '',
  popupImage: null,
}

const privatePathPrefixes = [
  '/apply', '/register', '/volunteer', '/application-status', '/mentor-booking',
  '/dyo-admin', '/admin-password-reset', '/interviewer', '/interview-desk',
]

type DetailContent = PublicOpportunity | PublicProgram | PublicEvent

interface DetailSeo {
  title: string
  description: string
  image: PublicMedia | null
  event: PublicEvent | null
}

function setMeta(selector: string, attributes: Record<string, string>): void {
  let element = document.head.querySelector<HTMLMetaElement>(selector)
  if (!element) {
    element = document.createElement('meta')
    document.head.append(element)
  }
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
}

function removeMeta(selector: string): void {
  document.head.querySelector(selector)?.remove()
}

function setCanonical(href: string): void {
  let element = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!element) {
    element = document.createElement('link')
    element.rel = 'canonical'
    document.head.append(element)
  }
  element.href = href
}

function normalizePathname(pathname: string): string {
  if (pathname === '/') return '/'
  return pathname.replace(/\/+$/, '') || '/'
}

function isPrivatePath(pathname: string): boolean {
  return privatePathPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
}

function detailRequestPath(pathname: string): string | null {
  const opportunity = matchPath('/opportunities/:slug', pathname)
  if (opportunity?.params.slug) return `/api/public/opportunities/${encodeURIComponent(opportunity.params.slug)}`
  const program = matchPath('/programs/:slug', pathname)
  if (program?.params.slug) return `/api/public/programs/${encodeURIComponent(program.params.slug)}`
  const event = matchPath('/events/:slug', pathname)
  if (event?.params.slug) return `/api/public/events/${encodeURIComponent(event.params.slug)}`
  return null
}

function detailSeo(content: DetailContent | null, pathname: string): DetailSeo | null {
  if (!content) return null
  const description = content.summary
  return {
    title: content.title,
    description: description || content.description,
    image: content.cover,
    event: pathname.startsWith('/events/') ? content as PublicEvent : null,
  }
}

function useDetailSeo(pathname: string): DetailSeo | null {
  const requestPath = useMemo(() => detailRequestPath(pathname), [pathname])
  const [content, setContent] = useState<DetailContent | null>(null)

  useEffect(() => {
    let active = true
    setContent(null)
    if (!requestPath) return () => { active = false }

    void fetch(requestPath, { cache: 'no-store', headers: { accept: 'application/json' } })
      .then(async (response) => {
        if (!response.ok) return null
        const body = await response.json() as { data?: DetailContent }
        return body.data ?? null
      })
      .then((data) => { if (active) setContent(data) })
      .catch(() => { if (active) setContent(null) })

    return () => { active = false }
  }, [requestPath])

  return detailSeo(content, pathname)
}

function breadcrumbGraph(pathname: string, pageTitle: string) {
  if (pathname === '/') return null
  return {
    '@type': 'BreadcrumbList',
    '@id': `${canonicalOrigin}${pathname}#breadcrumb`,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${canonicalOrigin}/` },
      { '@type': 'ListItem', position: 2, name: pageTitle, item: `${canonicalOrigin}${pathname}` },
    ],
  }
}

function eventGraph(event: PublicEvent | null, canonical: string) {
  if (!event?.startsAt || !event.venue) return null
  return {
    '@type': 'Event',
    '@id': `${canonical}#event`,
    name: event.title,
    description: event.summary || event.description,
    startDate: event.startsAt,
    ...(event.endsAt ? { endDate: event.endsAt } : {}),
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    location: {
      '@type': 'Place',
      name: event.venue,
      address: {
        '@type': 'PostalAddress', addressLocality: 'Swat',
        addressRegion: 'Khyber Pakhtunkhwa', addressCountry: 'PK',
      },
    },
    ...(event.cover?.url ? { image: [event.cover.url] } : {}),
    organizer: { '@id': `${canonicalOrigin}/#organization` },
  }
}

export default function SiteSeo() {
  const { pathname } = useLocation()
  const normalizedPath = normalizePathname(pathname)
  const request = usePublicContent<PublicWebsiteSettings>('/api/public/website', defaults)
  const detail = useDetailSeo(normalizedPath)

  useEffect(() => {
    // Protected admin screens set their own tab titles and are never public SEO
    // routes, so the public metadata effect must not label them "Page not found".
    // Keep them out of search indexes without touching the title.
    if (isAdminPath(normalizedPath)) {
      setMeta('meta[name="robots"]', { name: 'robots', content: 'noindex, nofollow, noarchive' })
      setMeta('meta[name="googlebot"]', { name: 'googlebot', content: 'noindex, nofollow, noarchive' })
      return
    }

    const website = Object.fromEntries(Object.entries(defaults).map(([key, value]) => [
      key, request.data[key as keyof PublicWebsiteSettings] || value,
    ])) as unknown as PublicWebsiteSettings
    const route = routeDefinitions.find((definition) => matchPath({ path: `/${definition.path}`, end: true }, normalizedPath))
    const isHome = normalizedPath === '/'
    const pageTitle = detail?.title || route?.title || 'Page not found'
    const title = isHome ? website.metaTitle : `${pageTitle} | ${website.siteName}`
    const description = isHome ? website.metaDescription : detail?.description || route?.description || website.metaDescription
    const keywords = [detail?.title, route?.title, website.keywords].filter(Boolean).join(', ')
    const canonical = `${canonicalOrigin}${normalizedPath}`
    const image = detail?.image
    const socialImage = image?.url || website.socialImage || defaultSocialImage
    const socialImageAlt = image?.altText || `${website.siteName} official website`
    const noIndex = isPrivatePath(normalizedPath) || (!isHome && !route)

    document.title = title
    document.documentElement.lang = 'en-PK'
    setMeta('meta[name="description"]', { name: 'description', content: description })
    setMeta('meta[name="keywords"]', { name: 'keywords', content: keywords })
    setMeta('meta[name="robots"]', { name: 'robots', content: noIndex ? 'noindex, nofollow, noarchive' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1' })
    setMeta('meta[name="googlebot"]', { name: 'googlebot', content: noIndex ? 'noindex, nofollow, noarchive' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1' })
    setMeta('meta[name="author"]', { name: 'author', content: website.siteName })
    setMeta('meta[name="geo.region"]', { name: 'geo.region', content: 'PK-KP' })
    setMeta('meta[name="geo.placename"]', { name: 'geo.placename', content: 'Swat, Khyber Pakhtunkhwa' })
    setMeta('meta[name="theme-color"]', { name: 'theme-color', content: '#432a58' })
    setMeta('meta[property="og:type"]', { property: 'og:type', content: detail ? 'article' : 'website' })
    setMeta('meta[property="og:locale"]', { property: 'og:locale', content: 'en_PK' })
    setMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: website.siteName })
    setMeta('meta[property="og:title"]', { property: 'og:title', content: title })
    setMeta('meta[property="og:description"]', { property: 'og:description', content: description })
    setMeta('meta[property="og:url"]', { property: 'og:url', content: canonical })
    setMeta('meta[property="og:image"]', { property: 'og:image', content: socialImage })
    setMeta('meta[property="og:image:alt"]', { property: 'og:image:alt', content: socialImageAlt })
    if (image?.width) setMeta('meta[property="og:image:width"]', { property: 'og:image:width', content: String(image.width) })
    else removeMeta('meta[property="og:image:width"]')
    if (image?.height) setMeta('meta[property="og:image:height"]', { property: 'og:image:height', content: String(image.height) })
    else removeMeta('meta[property="og:image:height"]')
    setMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' })
    setMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title })
    setMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description })
    setMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: socialImage })
    setMeta('meta[name="twitter:image:alt"]', { name: 'twitter:image:alt', content: socialImageAlt })
    setCanonical(canonical)

    const verification = website.googleSiteVerification || import.meta.env.VITE_GOOGLE_SITE_VERIFICATION?.trim()
    const existingVerification = document.head.querySelector<HTMLMetaElement>('meta[name="google-site-verification"]')
    if (verification) setMeta('meta[name="google-site-verification"]', { name: 'google-site-verification', content: verification })
    else existingVerification?.remove()

    let structured = document.head.querySelector<HTMLScriptElement>('#dyo-structured-data')
    if (!structured) {
      structured = document.createElement('script')
      structured.id = 'dyo-structured-data'
      structured.type = 'application/ld+json'
      document.head.append(structured)
    }

    const graph = [
      {
        '@type': 'GovernmentOrganization', '@id': `${canonicalOrigin}/#organization`,
        name: website.siteName, alternateName: 'DYO Swat', description: website.metaDescription,
        url: `${canonicalOrigin}/`, logo: { '@type': 'ImageObject', url: defaultSocialImage },
        email: 'youthofficeswat@gmail.com',
        address: {
          '@type': 'PostalAddress', streetAddress: 'Sports Complex near Grassy Ground',
          addressLocality: 'Saidu Sharif', addressRegion: 'Khyber Pakhtunkhwa', addressCountry: 'PK',
        },
        sameAs: [website.facebookUrl, website.instagramUrl].filter(Boolean),
      },
      {
        '@type': 'WebSite', '@id': `${canonicalOrigin}/#website`, url: `${canonicalOrigin}/`,
        name: website.siteName, description: website.metaDescription,
        publisher: { '@id': `${canonicalOrigin}/#organization` }, inLanguage: 'en-PK',
      },
      {
        '@type': 'WebPage', '@id': `${canonical}#webpage`, url: canonical, name: title, description,
        isPartOf: { '@id': `${canonicalOrigin}/#website` },
        about: { '@id': `${canonicalOrigin}/#organization` },
        primaryImageOfPage: { '@type': 'ImageObject', url: socialImage }, inLanguage: 'en-PK',
      },
      breadcrumbGraph(normalizedPath, pageTitle),
      eventGraph(detail?.event ?? null, canonical),
    ].filter(Boolean)

    structured.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })
  }, [detail, normalizedPath, request.data])

  return null
}
