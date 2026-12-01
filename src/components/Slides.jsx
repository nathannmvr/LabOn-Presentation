import { ArrowRight, Check, ExternalLink, GitBranch } from 'lucide-react'
import { ScreenshotFrame } from './ScreenshotFrame.jsx'
import { ScreenshotGallery } from './ScreenshotGallery.jsx'
import { BusinessTable, FlowDiagram } from './BusinessVisuals.jsx'

function EvidencePanel({ evidence }) {
  return (
    <div className="evidence-panel">
      <div className="evidence-panel__topline">
        <span>{evidence.badge}</span>
        {evidence.href && (
          <a href={evidence.href} target="_blank" rel="noreferrer" aria-label={`Abrir evidência: ${evidence.badge}`}>
            Ver no GitHub <ExternalLink size={14} />
          </a>
        )}
      </div>
      <div className="evidence-panel__metric">
        <strong>{evidence.headline}</strong>
        <span>{evidence.subheadline}</span>
      </div>
      <div className="evidence-panel__items">
        {evidence.items.map((item) => (
          <div key={item.label}>
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </div>
        ))}
      </div>
      <p>{evidence.footer}</p>
    </div>
  )
}

export function CoverSlide({ report }) {
  return (
    <article className="slide slide--cover">
      <div className="cover-copy">
        <h1>{report.title.split('\n').map((line) => <span key={line}>{line}</span>)}</h1>
      </div>
      <div className="cover-stats">
        {report.stats.map((stat) => {
          const metric = stat.value.split(' ')[0]
          return (
            <div className="cover-stat" key={stat.label}>
              <strong style={{ '--metric-size': `${230 / metric.length}cqw` }}>{metric}</strong>
              <span>{stat.value.includes('E2E') ? 'testes E2E' : stat.value.split(' ').slice(1).join(' ') || stat.label}</span>
              <small>{stat.detail}</small>
            </div>
          )
        })}
      </div>
      <p className="cover-period">{report.id === '2026-09-30' ? '16 – 30 setembro 2026' : report.period}</p>
      <p className="cover-summary">{report.summary}</p>
    </article>
  )
}

export function DetailSlide({ slide }) {
  const Icon = slide.icon
  return (
    <article className={`slide slide--detail accent-${slide.accent}${slide.flow || slide.table ? ' slide--business' : ''}${slide.gallery ? ' slide--gallery' : ''}`}>
      <div className="slide-copy">
        <div className="slide-kicker">
          <span className="slide-index">{slide.index}</span>
          <span>{slide.section}</span>
        </div>
        <span className="feature-icon"><Icon size={25} strokeWidth={1.8} /></span>
        <h2>{slide.title}</h2>
        <p className="slide-description">{slide.description}</p>

        {slide.metric && (
          <div className="metric-flow">
            <span>{slide.metric.before}</span>
            <ArrowRight size={25} />
            <strong>{slide.metric.after}</strong>
            <small>{slide.metric.label}</small>
          </div>
        )}

        <ul className="point-list">
          {slide.points.map((point) => <li key={point}><Check size={15} />{point}</li>)}
        </ul>

        {slide.automation && (
          <div className="automation-note">
            <span><GitBranch size={17} /></span>
            <div><strong>{slide.automation.label}</strong><p>{slide.automation.text}</p></div>
          </div>
        )}
      </div>
      <div className="slide-visual">
        {slide.gallery ? <ScreenshotGallery images={slide.gallery} /> : slide.flow ? <FlowDiagram flow={slide.flow} /> : slide.table ? <BusinessTable table={slide.table} /> : slide.evidence ? <EvidencePanel evidence={slide.evidence} /> : slide.images ? (
          <div className={`screenshot-comparison${slide.balancedImages ? ' screenshot-comparison--balanced' : ''}`}>
            {slide.images.map((image) => (
              <figure key={image.src}>
                <ScreenshotFrame image={image} />
                <figcaption>{image.label}</figcaption>
              </figure>
            ))}
          </div>
        ) : <ScreenshotFrame image={slide.image} />}
        <span className="visual-caption"><i /> {slide.caption ?? 'Evidência verificável da entrega'}</span>
        {!slide.evidence && !slide.flow && !slide.table && <span className="screenshot-hint">{slide.gallery ? 'Clique no print para ampliar neste slide' : 'Toque ou clique na captura para ampliar'}</span>}
        {slide.source && <a className="evidence-source" href={slide.source.href} target="_blank" rel="noreferrer">{slide.source.label} <ExternalLink size={14} /></a>}
      </div>
    </article>
  )
}

export function ClosingSlide({ report }) {
  return (
    <article className="slide slide--closing">
      <div className="closing-message">
        <h2>{report.closing.title}</h2>
        <span className="closing-rule" />
        {report.closing.text && <p className="closing-description">{report.closing.text}</p>}
      </div>
      <div className="closing-footer"><span>LAB</span><strong>ON</strong><i /></div>
    </article>
  )
}
