import { useState } from 'react'

const API = 'http://localhost:8000'

const TOOLS = [
  { id: 'summarize',  label: 'Summarize',  icon: '◈', desc: 'Condense long text into key points' },
  { id: 'sentiment',  label: 'Sentiment',  icon: '◉', desc: 'Detect positive or negative tone' },
  { id: 'classify',   label: 'Classify',   icon: '◇', desc: 'Identify the topic category' },
  { id: 'translate',  label: 'Translate',  icon: '◎', desc: 'Convert English text to Hindi' },
  { id: 'ner',        label: 'Entities',   icon: '◆', desc: 'Highlight people, places & orgs' },
]

const ENTITY_COLORS = {
  PER: '#ff6b6b',
  ORG: '#4ecdc4',
  LOC: '#ffe66d',
  MISC: '#a78bfa',
}

function NERResult({ data }) {
  const { text, entities } = data
  if (!entities.length) return <p className="no-result">No entities found.</p>

  let result = []
  let cursor = 0
  const sorted = [...entities].sort((a, b) => a.start - b.start)

  sorted.forEach((ent, i) => {
    if (ent.start > cursor) result.push(<span key={`t${i}`}>{text.slice(cursor, ent.start)}</span>)
    const color = ENTITY_COLORS[ent.entity] || '#94a3b8'
    result.push(
      <mark key={`e${i}`} className="ner-mark" style={{ '--ner-color': color }}>
        {text.slice(ent.start, ent.end)}
        <sup>{ent.entity}</sup>
      </mark>
    )
    cursor = ent.end
  })
  if (cursor < text.length) result.push(<span key="tail">{text.slice(cursor)}</span>)

  return (
    <div className="ner-result">
      <p className="ner-text">{result}</p>
      <div className="ner-legend">
        {Object.entries(ENTITY_COLORS).map(([k, c]) => (
          <span key={k} className="legend-item">
            <span className="legend-dot" style={{ background: c }}></span>{k}
          </span>
        ))}
      </div>
    </div>
  )
}

function ClassifyResult({ data }) {
  const top5 = data.labels.slice(0, 5)
  const scores = data.scores.slice(0, 5)
  return (
    <div className="classify-result">
      {top5.map((label, i) => (
        <div key={label} className="bar-row">
          <span className="bar-label">{label}</span>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${scores[i]}%`, animationDelay: `${i * 80}ms` }}></div>
          </div>
          <span className="bar-score">{scores[i]}%</span>
        </div>
      ))}
    </div>
  )
}

function SentimentResult({ data }) {
  const pos = data.label === 'POSITIVE'
  return (
    <div className={`sentiment-result ${pos ? 'positive' : 'negative'}`}>
      <div className="sentiment-icon">{pos ? '↑' : '↓'}</div>
      <div className="sentiment-label">{data.label}</div>
      <div className="sentiment-score">{data.score}% confidence</div>
      <div className="sentiment-bar-track">
        <div className="sentiment-bar-fill" style={{ width: `${data.score}%` }}></div>
      </div>
    </div>
  )
}

export default function App() {
  const [tool, setTool] = useState('summarize')
  const [text, setText] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [history, setHistory] = useState([])

  const currentTool = TOOLS.find(t => t.id === tool)

  async function run() {
    if (!text.trim()) return
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const body = tool === 'classify'
        ? { text, labels: ['Technology', 'Politics', 'Sports', 'Science', 'Business', 'Entertainment', 'Health'] }
        : { text }

      const res = await fetch(`${API}/${tool}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.detail || 'Request failed')
      }
      const data = await res.json()
      setResult(data)
      setHistory(h => [{ tool, text: text.slice(0, 60) + (text.length > 60 ? '…' : ''), data, ts: Date.now() }, ...h].slice(0, 5))
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  function renderResult() {
    if (!result) return null
    if (tool === 'summarize') return <p className="summary-text">{result.summary}</p>
    if (tool === 'sentiment') return <SentimentResult data={result} />
    if (tool === 'classify') return <ClassifyResult data={result} />
    if (tool === 'translate') return <p className="translated-text">{result.translated}</p>
    if (tool === 'ner') return <NERResult data={result} />
  }

  return (
    <div className="app">
      <div className="noise"></div>

      <header className="header">
        <div className="logo">
          <span className="logo-glyph">✦</span>
          <span className="logo-text">Studio<em>AI</em></span>
        </div>
        <p className="tagline">Five AI tools. One canvas.</p>
      </header>

      <main className="main">
        <div className="left-panel">
          <nav className="tool-nav">
            {TOOLS.map(t => (
              <button
                key={t.id}
                className={`tool-btn ${tool === t.id ? 'active' : ''}`}
                onClick={() => { setTool(t.id); setResult(null); setError(null) }}
              >
                <span className="tool-icon">{t.icon}</span>
                <span className="tool-info">
                  <span className="tool-name">{t.label}</span>
                  <span className="tool-desc">{t.desc}</span>
                </span>
              </button>
            ))}
          </nav>

          {history.length > 0 && (
            <div className="history">
              <h3 className="history-title">Recent</h3>
              {history.map((h, i) => (
                <button key={h.ts} className="history-item" onClick={() => { setTool(h.tool); setText(h.text.replace('…','')); setResult(h.data); setError(null) }}>
                  <span className="history-tool">{TOOLS.find(t => t.id === h.tool)?.label}</span>
                  <span className="history-text">{h.text}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="center-panel">
          <div className="input-area">
            <div className="input-header">
              <span className="active-tool-label">{currentTool.icon} {currentTool.label}</span>
              <span className="char-count">{text.length} chars</span>
            </div>
            <textarea
              className="text-input"
              placeholder={`Paste or type your text here…\n\nThis will be processed by the ${currentTool.label} model.`}
              value={text}
              onChange={e => setText(e.target.value)}
            />
            <div className="input-footer">
              <button className="clear-btn" onClick={() => { setText(''); setResult(null); setError(null) }}>Clear</button>
              <button className="run-btn" onClick={run} disabled={loading || !text.trim()}>
                {loading ? <span className="spinner"></span> : `Run ${currentTool.label}`}
              </button>
            </div>
          </div>

          <div className="result-area">
            {!result && !error && !loading && (
              <div className="empty-state">
                <span className="empty-glyph">{currentTool.icon}</span>
                <p>Results appear here</p>
              </div>
            )}
            {loading && (
              <div className="loading-state">
                <div className="pulse-ring"></div>
                <p>Processing with AI…</p>
                <span className="loading-note">First run loads the model (~30s)</span>
              </div>
            )}
            {error && (
              <div className="error-state">
                <span className="error-icon">⚠</span>
                <p>{error}</p>
              </div>
            )}
            {result && !loading && (
              <div className="result-content">
                <div className="result-header">
                  <span>{currentTool.label} Result</span>
                </div>
                {renderResult()}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
