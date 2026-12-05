import { useEffect } from 'react'
import { matchPath, useLocation } from 'react-router-dom'
import type { PublicWebsiteSettings } from '../../../shared/publicContent'
import { usePublicContent } from '../../lib/publicApi'
import { routeDefinitions } from '../../routes/routeDefinitions'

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

const transactionalPaths = new Set(['/apply', '/register', '/volunteer', '/application-status', '/mentor-booking'])

function setMeta(selector: string, attributes: Record<string, string>): void {
  let element = document.head.querySelector<HTMLMetaElement>(selector)
  if (!element) {
    element = document.createElement('meta')
    document.head.append(element)
  }
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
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

export default function SiteSeo() {
  const { pathname } = useLocation()
  const request = usePublicContent<PublicWebsiteSettings>('/api/public/website', defaults)

  useEffect(() => {
    const website = Object.fromEntries(Object.entries(defaults).map(([key, value]) => [
      key,
      request.data[key as keyof PublicWebsiteSettings] || value,
    ])) as unknown as PublicWebsiteSettings
    const route = routeDefinitions.find((definition) => matchPath({ path: `/${definition.path}`, end: true }, pathname))
    const isHome = pathname === '/'
    const title = isHome ? website.metaTitle : route ? `${route.title} | ${website.siteName}` : `Page not found | ${website.siteName}`
    const description = isHome ? website.metaDescription : route?.description || website.metaDescription
    const keywords = [route?.title, website.keywords].filter(Boolean).join(', ')
    const canonical = `${canonicalOrigin}${pathname === '/' ? '/' : pathname.replace(/\/$/, '')}`
    const socialImage = website.socialImage || defaultSocialImage
    const noIndex = transactionalPaths.has(pathname) || !isHome && !route

    document.title = title
    setMeta('meta[name="description"]', { name: 'description', content: description })
    setMeta('meta[name="keywords"]', { name: 'keywords', content: keywords })
    setMeta('meta[name="robots"]', { name: 'robots', content: noIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large' })
    setMeta('meta[property="og:type"]', { property: 'og:type', content: 'website' })
    setMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: website.siteName })
    setMeta('meta[property="og:title"]', { property: 'og:title', content: title })
    setMeta('meta[property="og:description"]', { property: 'og:description', content: description })
    setMeta('meta[property="og:url"]', { property: 'og:url', content: canonical })
    setMeta('meta[property="og:image"]', { property: 'og:image', content: socialImage })
    setMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' })
    setMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title })
    setMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description })
    setMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: socialImage })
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
    structured.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'GovernmentOrganization',
          '@id': `${canonicalOrigin}/#organization`,
          name: website.siteName,
          url: `${canonicalOrigin}/`,
          logo: defaultSocialImage,
          address: {
            '@type': 'PostalAddress',
            streetAddress: 'Sports Complex near Grassy Ground',
            addressLocality: 'Saidu Sharif',
            addressRegion: 'Khyber Pakhtunkhwa',
            addressCountry: 'PK',
          },
          sameAs: [website.facebookUrl, website.instagramUrl].filter(Boolean),
        },
        {
          '@type': 'WebSite',
          '@id': `${canonicalOrigin}/#website`,
          url: `${canonicalOrigin}/`,
          name: website.siteName,
          publisher: { '@id': `${canonicalOrigin}/#organization` },
          inLanguage: 'en-PK',
        },
      ],
    })
  }, [pathname, request.data])

  return null
}
