import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { ScreenshotFrame } from './ScreenshotFrame.jsx'

export function ScreenshotGallery({ images }) {
  const [current, setCurrent] = useState(0)
  const dialogRef = useRef(null)
  const headingId = useId()
  const image = images[current]

  function move(step) {
    setCurrent(index => (index + step + images.length) % images.length)
  }

  function handleDialogKey(event) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      move(event.key === 'ArrowLeft' ? -1 : 1)
    }
    event.stopPropagation()
  }

  return (
    <div className="screenshot-gallery">
      <ScreenshotFrame image={image} onExpand={() => dialogRef.current.showModal()} />
      <div className="screenshot-gallery__choices" role="group" aria-label="Capturas deste slide">
        {images.map((item, index) => (
          <button key={item.src} type="button" aria-pressed={index === current} onClick={() => setCurrent(index)}>
            {item.label}
          </button>
        ))}
      </div>
      <dialog className="screenshot-dialog" ref={dialogRef} aria-labelledby={headingId} onKeyDown={handleDialogKey}>
        <div className="screenshot-dialog__layout">
          <header className="screenshot-dialog__header">
            <h3 id={headingId} aria-live="polite">{image.label}</h3>
            <nav aria-label="Navegação das capturas">
              <button type="button" aria-label="Captura anterior" onClick={() => move(-1)}><ChevronLeft size={22} /></button>
              <span>{current + 1} / {images.length}</span>
              <button type="button" aria-label="Próxima captura" onClick={() => move(1)}><ChevronRight size={22} /></button>
              <button type="button" aria-label="Fechar captura ampliada" onClick={() => dialogRef.current.close()}><X size={22} /></button>
            </nav>
          </header>
          <img src={image.src} alt={image.alt} />
        </div>
      </dialog>
    </div>
  )
}
