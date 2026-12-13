import { useEffect } from 'react'

function prepareImage(image: HTMLImageElement): void {
  const markReady = () => { image.dataset.imageState = 'ready' }
  const markError = () => { image.dataset.imageState = 'error' }

  image.dataset.imageState = image.complete && image.naturalWidth > 0 ? 'ready' : 'loading'
  image.addEventListener('load', markReady, { once: true })
  image.addEventListener('error', markError, { once: true })
}

export default function PublicImageLoading() {
  useEffect(() => {
    const root = document.getElementById('root')
    if (!root) return

    root.querySelectorAll<HTMLImageElement>('img').forEach(prepareImage)
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'attributes' && mutation.target instanceof HTMLImageElement) {
          prepareImage(mutation.target)
          continue
        }
        mutation.addedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return
          if (node instanceof HTMLImageElement) prepareImage(node)
          node.querySelectorAll<HTMLImageElement>('img').forEach(prepareImage)
        })
      }
    })
    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'srcset'] })
    return () => observer.disconnect()
  }, [])

  return null
}
