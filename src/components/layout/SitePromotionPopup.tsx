import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { PublicWebsiteSettings } from '../../../shared/publicContent'
import { YNDSEDP_PROGRAM_SLUG } from '../../../shared/yndsedp'
import { readPendingConfirmation } from '../../lib/yndsedpAdmissionFlow'
import './SitePromotionPopup.css'

type Promotion = Pick<PublicWebsiteSettings,
  'popupState' | 'popupTitle' | 'popupDescription' | 'popupActionLabel' | 'popupActionUrl' | 'popupImage'>

export default function SitePromotionPopup({ promotion }: { promotion: Promotion }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [dismissed, setDismissed] = useState(false)
  const storageKey = useMemo(() => `dyo-promotion:${promotion.popupTitle}:${promotion.popupActionUrl}`, [promotion])
  const isReady = promotion.popupState === 'Visible' && Boolean(promotion.popupTitle.trim())

  useEffect(() => {
    if (!isReady || dismissed || window.sessionStorage.getItem(storageKey) === 'dismissed') return
    // Keep the YNDSEDP confirmation the only dialog on a pending page load.
    if (readPendingConfirmation(YNDSEDP_PROGRAM_SLUG)) return
    const timer = window.setTimeout(() => dialogRef.current?.showModal(), 550)
    return () => window.clearTimeout(timer)
  }, [dismissed, isReady, storageKey])

  const close = () => {
    window.sessionStorage.setItem(storageKey, 'dismissed')
    setDismissed(true)
    dialogRef.current?.close()
  }

  if (!isReady) return null
  const isExternal = /^https?:\/\//i.test(promotion.popupActionUrl)

  return (
    <dialog ref={dialogRef} className="site-promotion" onCancel={close} aria-labelledby="site-promotion-title">
      <button className="site-promotion__close" type="button" onClick={close} aria-label="Close promotion">
        <X aria-hidden="true" />
      </button>
      {promotion.popupImage ? (
        <figure className="site-promotion__media">
          <img src={promotion.popupImage.url} alt={promotion.popupImage.altText} style={promotion.popupImage.objectPosition ? { objectPosition: promotion.popupImage.objectPosition } : undefined} />
        </figure>
      ) : null}
      <div className="site-promotion__body">
        <p className="site-promotion__eyebrow">DYO Swat update</p>
        <h2 id="site-promotion-title">{promotion.popupTitle}</h2>
        {promotion.popupDescription ? <p>{promotion.popupDescription}</p> : null}
        {promotion.popupActionLabel && promotion.popupActionUrl ? (
          isExternal ? (
            <a className="site-promotion__action" href={promotion.popupActionUrl} target="_blank" rel="noreferrer" onClick={close}>
              {promotion.popupActionLabel}<ArrowRight aria-hidden="true" />
            </a>
          ) : (
            <Link className="site-promotion__action" to={promotion.popupActionUrl} onClick={close}>
              {promotion.popupActionLabel}<ArrowRight aria-hidden="true" />
            </Link>
          )
        ) : null}
      </div>
    </dialog>
  )
}
