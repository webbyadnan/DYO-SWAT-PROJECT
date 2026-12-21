export type SocialPlatform = 'facebook' | 'x' | 'instagram' | 'tiktok'

export interface ContactLink {
  label: string
  href: string
  external?: boolean
  icon?: SocialPlatform
}

export interface InfoCardData {
  id: string
  label: string
  title: string
  lines: string[]
  link?: ContactLink
  links?: ContactLink[]
}

export const SOCIAL_PROFILE_URLS = {
  facebook: 'https://www.facebook.com/dyoswat',
  x: 'https://x.com/dyaswat',
  instagram: 'https://www.instagram.com/dyaswat',
  tiktok: 'https://www.tiktok.com/@dyaswat',
} as const

export function socialContactLinks(facebookUrl: string = SOCIAL_PROFILE_URLS.facebook): ContactLink[] {
  return [
    {
      label: 'facebook.com/dyoswat',
      href: facebookUrl || SOCIAL_PROFILE_URLS.facebook,
      external: true,
      icon: 'facebook',
    },
    {
      label: 'x.com/dyaswat',
      href: SOCIAL_PROFILE_URLS.x,
      external: true,
      icon: 'x',
    },
    {
      label: 'instagram.com/dyaswat',
      href: SOCIAL_PROFILE_URLS.instagram,
      external: true,
      icon: 'instagram',
    },
    {
      label: 'tiktok.com/@dyaswat',
      href: SOCIAL_PROFILE_URLS.tiktok,
      external: true,
      icon: 'tiktok',
    },
  ]
}

export const contactCards: InfoCardData[] = [
  {
    id: 'visit',
    label: 'Visit',
    title: 'District Youth Office Swat',
    lines: ['Sports Complex near Grassy Ground', 'Saidu Sharif, Swat'],
  },
  {
    id: 'email',
    label: 'Email',
    title: 'Public inquiries',
    lines: [],
    link: {
      label: 'youthofficeswat@gmail.com',
      href: 'https://mail.google.com/mail/?view=cm&fs=1&to=youthofficeswat%40gmail.com',
      external: true,
    },
  },
  {
    id: 'social',
    label: 'Social',
    title: 'Official social page',
    lines: [],
    links: socialContactLinks(),
  },
  {
    id: 'phone',
    label: 'Phone',
    title: '0336-5842012',
    lines: ['Contact on this number.'],
  },
  {
    id: 'timings',
    label: 'Office timings',
    title: 'Office hours',
    lines: ['Contact the office for current timings and holiday notices.'],
  },
  {
    id: 'directions',
    label: 'Directions',
    title: 'Office directions',
    lines: ['Sports Complex near Grassy Ground, Saidu Sharif, Swat.'],
  },
]

export const jawanMarkazVisitCards: InfoCardData[] = [
  {
    id: 'location',
    label: 'Location',
    title: 'DYO Swat',
    lines: ['Sports Complex near Grassy Ground, Saidu Sharif, Swat.'],
  },
  {
    id: 'office-timings',
    label: 'Office timings',
    title: 'Managed by admin',
    lines: ['Current public timings and holiday notices will be displayed here after confirmation.'],
  },
  {
    id: 'directions',
    label: 'Directions',
    title: 'Map and landmarks',
    lines: ['The live version will include a verified map pin, route link and accessibility notes.'],
  },
]
