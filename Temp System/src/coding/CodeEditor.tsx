import { useMemo, useRef, useState } from 'react'

const KEYWORDS = new Set(
  'const let var function return if else for while do of in new class extends break continue switch case default try catch finally throw typeof instanceof await async yield import export from this null undefined true false'.split(' '),
)

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Small JavaScript highlighter: comments, strings, numbers, keywords, calls. Good enough for a contest editor. */
export function highlight(code: string) {
  const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\.|[^`\\])*`?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)/g
  let out = ''
  let last = 0
  for (let m = re.exec(code); m; m = re.exec(code)) {
    out += esc(code.slice(last, m.index))
    const [t, comment, str, numb, call, word] = m
    if (comment) out += `<span class="tk-c">${esc(t)}</span>`
    else if (str) out += `<span class="tk-s">${esc(t)}</span>`
    else if (numb) out += `<span class="tk-n">${t}</span>`
    else if (call) out += KEYWORDS.has(call) ? `<span class="tk-k">${t}</span>` : `<span class="tk-f">${t}</span>`
    else if (word) out += KEYWORDS.has(word) ? `<span class="tk-k">${t}</span>` : esc(t)
    last = m.index + t.length
  }
  return out + esc(code.slice(last)) + '\n'
}

interface Props {
  value: string
  onChange: (v: string) => void
  onRun?: () => void
  onSubmit?: () => void
}

/** Code editor: highlighted layer under a transparent textarea, line numbers, tab and auto indent, shortcuts. */
export function CodeEditor({ value, onChange, onRun, onSubmit }: Props) {
  const ta = useRef<HTMLTextAreaElement>(null)
  const layer = useRef<HTMLPreElement>(null)
  const gutter = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ line: 1, col: 1 })
  const lines = value.split('\n').length
  const html = useMemo(() => highlight(value), [value])

  const sync = () => {
    const el = ta.current
    if (!el) return
    if (layer.current) {
      layer.current.scrollTop = el.scrollTop
      layer.current.scrollLeft = el.scrollLeft
    }
    if (gutter.current) gutter.current.scrollTop = el.scrollTop
    const before = el.value.slice(0, el.selectionStart).split('\n')
    setPos({ line: before.length, col: before[before.length - 1].length + 1 })
  }

  const insert = (text: string, e: React.KeyboardEvent<HTMLTextAreaElement>, back = 0) => {
    e.preventDefault()
    const el = e.currentTarget
    const { selectionStart: a, selectionEnd: b } = el
    onChange(value.slice(0, a) + text + value.slice(b))
    requestAnimationFrame(() => {
      el.selectionStart = el.selectionEnd = a + text.length - back
      sync()
    })
  }

  return (
    <div className="editor glass">
      <div className="editor-gutter" ref={gutter} aria-hidden="true">
        {Array.from({ length: lines }, (_, i) => (
          <span key={i} className={i + 1 === pos.line ? 'is-on' : undefined}>
            {i + 1}
          </span>
        ))}
      </div>
      <div className="editor-stack">
        <pre ref={layer} className="editor-layer" aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />
        <textarea
          ref={ta}
          className="editor-text"
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          value={value}
          aria-label="Code editor. Press Control or Command with Enter to run the examples."
          onScroll={sync}
          onSelect={sync}
          onKeyUp={sync}
          onClick={sync}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            const mod = e.metaKey || e.ctrlKey
            if (mod && e.key === 'Enter') {
              e.preventDefault()
              if (e.shiftKey) onSubmit?.()
              else onRun?.()
              return
            }
            if (e.key === 'Tab' && !e.shiftKey) insert('  ', e)
            if (e.key === 'Enter') {
              const before = value.slice(0, e.currentTarget.selectionStart)
              const after = value.slice(e.currentTarget.selectionEnd)
              const line = before.split('\n').pop() ?? ''
              const indent = line.match(/^\s*/)?.[0] ?? ''
              const opens = /[{([]\s*$/.test(line)
              // Between a pair like {} put the closer on its own line.
              if (opens && /^\s*[})\]]/.test(after)) insert('\n' + indent + '  \n' + indent, e, indent.length + 1)
              else insert('\n' + indent + (opens ? '  ' : ''), e)
            }
            const pairs: Record<string, string> = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`' }
            if (pairs[e.key] && e.currentTarget.selectionStart === e.currentTarget.selectionEnd) insert(e.key + pairs[e.key], e, 1)
            if ([')', ']', '}', '"', "'", '`'].includes(e.key) && value[e.currentTarget.selectionStart] === e.key) {
              e.preventDefault()
              const el = e.currentTarget
              el.selectionStart = el.selectionEnd = el.selectionStart + 1
              sync()
            }
          }}
        />
      </div>
      <div className="editor-status" aria-hidden="true">
        <span>JavaScript</span>
        <span className="tabular">
          Ln {pos.line}, Col {pos.col}
        </span>
      </div>
    </div>
  )
}
