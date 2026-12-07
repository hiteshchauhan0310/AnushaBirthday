import { useState, type CSSProperties } from 'react'

interface Props {
  src?: string
  alt: string
  className?: string
  focus?: string
  style?: CSSProperties
  eager?: boolean
  label?: string
}

/** An image that never shows a broken icon: missing files become a composed placeholder. */
export function MediaImage({ src, alt, className = '', focus, style, eager, label }: Props) {
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>(src ? 'loading' : 'missing')
  if (state === 'missing' || !src) return <MissingMedia className={className} label={label ?? alt} style={style} />
  return (
    <img
      src={src}
      alt={alt}
      className={`media-img ${className}`}
      data-state={state}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      style={{ objectPosition: focus, ...style }}
      onLoad={() => setState('ready')}
      onError={() => setState('missing')}
    />
  )
}

export function MissingMedia({ className = '', label, style }: { className?: string; label?: string; style?: CSSProperties }) {
  return (
    <div className={`media-missing ${className}`} style={style} role="img" aria-label={label ? `${label} (media not added yet)` : 'Media not added yet'}>
      <span className="mm-mark">A</span>
      <span className="mm-text">Photograph coming soon</span>
    </div>
  )
}
