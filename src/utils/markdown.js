import { createElement as h } from 'react'

const FENCE_LINE = /^ {0,3}(`{3,}|~{3,})/
const BLOCK_START = /^ {0,3}(?:#{1,6}\s|>|[-*+]\s|\d+[.)]\s|`{3,}|~{3,}|([-*_])(?:\s*\1){2,}\s*$)/

function safeUrl(raw) {
  const value = String(raw || '').trim()
  if (!value) return null
  if (/^(https?:|mailto:)/i.test(value) || value.startsWith('/')) return value
  return null
}

function renderInline(text, keyPrefix) {
  const nodes = []
  let buffer = ''
  let i = 0
  let seq = 0
  const pushText = () => {
    if (buffer) {
      nodes.push(buffer)
      buffer = ''
    }
  }
  const nextKey = (kind) => `${keyPrefix}-${kind}-${seq++}`

  while (i < text.length) {
    const ch = text[i]
    if (ch === '`') {
      let j = i
      while (text[j] === '`') j++
      const ticks = text.slice(i, j)
      const end = text.indexOf(ticks, j)
      if (end !== -1) {
        pushText()
        nodes.push(h('code', { key: nextKey('code'), className: 'rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[0.85em] text-slate-800' }, text.slice(j, end).trim()))
        i = end + ticks.length
        continue
      }
    }
    if (ch === '!' && text[i + 1] === '[') {
      const m = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/.exec(text.slice(i))
      if (m) {
        pushText()
        const url = safeUrl(m[2])
        if (url) nodes.push(h('img', { key: nextKey('img'), src: url, alt: m[1], className: 'my-2 max-h-80 max-w-full rounded-lg border border-slate-200' }))
        else buffer += m[0]
        i += m[0].length
        continue
      }
    }
    if (ch === '[') {
      const m = /^\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/.exec(text.slice(i))
      if (m) {
        pushText()
        const url = safeUrl(m[2])
        const label = renderInline(m[1], `${keyPrefix}-l${seq++}`)
        if (url) nodes.push(h('a', { key: nextKey('a'), href: url, target: '_blank', rel: 'noopener noreferrer', className: 'break-all text-sky-700 hover:underline' }, ...label))
        else nodes.push(...label)
        i += m[0].length
        continue
      }
    }
    if (text.startsWith('**', i) || text.startsWith('__', i)) {
      const delim = text.slice(i, i + 2)
      const end = text.indexOf(delim, i + 2)
      if (end > i + 2) {
        pushText()
        nodes.push(h('strong', { key: nextKey('strong') }, ...renderInline(text.slice(i + 2, end), `${keyPrefix}-s${seq++}`)))
        i = end + 2
        continue
      }
    }
    if (text.startsWith('~~', i)) {
      const end = text.indexOf('~~', i + 2)
      if (end > i + 2) {
        pushText()
        nodes.push(h('del', { key: nextKey('del') }, ...renderInline(text.slice(i + 2, end), `${keyPrefix}-d${seq++}`)))
        i = end + 2
        continue
      }
    }
    if ((ch === '*' || ch === '_') && text[i + 1] && !/\s/.test(text[i + 1])) {
      const end = text.indexOf(ch, i + 1)
      if (end > i + 1) {
        pushText()
        nodes.push(h('em', { key: nextKey('em') }, ...renderInline(text.slice(i + 1, end), `${keyPrefix}-e${seq++}`)))
        i = end + 1
        continue
      }
    }
    if ((ch === 'h' || ch === 'H') && /^https?:\/\//i.test(text.slice(i))) {
      const m = /^https?:\/\/[^\s<>()]+/i.exec(text.slice(i))
      if (m) {
        let url = m[0]
        let trailing = ''
        const tm = /[.,;:!?，。；：！？]+$/.exec(url)
        if (tm) {
          trailing = tm[0]
          url = url.slice(0, -trailing.length)
        }
        pushText()
        nodes.push(h('a', { key: nextKey('link'), href: url, target: '_blank', rel: 'noopener noreferrer', className: 'break-all text-sky-700 hover:underline' }, url))
        i += m[0].length
        buffer += trailing
        continue
      }
    }
    buffer += ch
    i++
  }
  pushText()
  return nodes
}

function parseBlocks(lines, keyPrefix) {
  const blocks = []
  let i = 0
  let seq = 0
  const nextKey = (kind) => `${keyPrefix}-${kind}-${seq++}`

  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) {
      i++
      continue
    }

    const fence = FENCE_LINE.exec(line)
    if (fence) {
      const marker = fence[1][0]
      const minLen = fence[1].length
      const closing = new RegExp(`^ {0,3}${marker === '\`' ? '\`' : '~'}{${minLen},}\\s*$`)
      const code = []
      i++
      while (i < lines.length && !closing.test(lines[i])) {
        code.push(lines[i])
        i++
      }
      if (i < lines.length) i++
      blocks.push(h('pre', { key: nextKey('pre'), className: 'my-2 overflow-auto rounded-lg bg-slate-100 p-3 font-mono text-xs leading-5 text-slate-800' }, h('code', null, code.join('\n'))))
      continue
    }

    const heading = /^ {0,3}(#{1,6})\s+(.*)$/.exec(line)
    if (heading) {
      blocks.push(h(`h${heading[1].length}`, { key: nextKey('h'), className: 'mb-1 mt-3 text-sm font-semibold text-slate-900 first:mt-0' }, ...renderInline(heading[2].trim(), nextKey('hi'))))
      i++
      continue
    }

    if (/^ {0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
      blocks.push(h('hr', { key: nextKey('hr'), className: 'my-3 border-slate-200' }))
      i++
      continue
    }

    if (/^ {0,3}>/.test(line)) {
      const quoteLines = []
      while (i < lines.length && /^ {0,3}>/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^ {0,3}> ?/, ''))
        i++
      }
      blocks.push(h('blockquote', { key: nextKey('quote'), className: 'my-2 border-l-4 border-slate-300 pl-3 text-slate-600' }, parseBlocks(quoteLines, nextKey('q'))))
      continue
    }

    const ul = /^ {0,3}[-*+]\s+(.*)$/.exec(line)
    if (ul) {
      const items = []
      while (i < lines.length) {
        const m = /^ {0,3}[-*+]\s+(.*)$/.exec(lines[i])
        if (!m) break
        let itemText = m[1]
        i++
        while (i < lines.length && /^ {2,}\S/.test(lines[i])) {
          itemText += ' ' + lines[i].trim()
          i++
        }
        items.push(h('li', { key: nextKey('li') }, ...renderInline(itemText, nextKey('lii'))))
      }
      blocks.push(h('ul', { key: nextKey('ul'), className: 'my-2 list-disc space-y-1 pl-5' }, items))
      continue
    }

    const ol = /^ {0,3}(\d+)[.)]\s+(.*)$/.exec(line)
    if (ol) {
      const start = Number(ol[1])
      const items = []
      while (i < lines.length) {
        const m = /^ {0,3}(\d+)[.)]\s+(.*)$/.exec(lines[i])
        if (!m) break
        let itemText = m[2]
        i++
        while (i < lines.length && /^ {2,}\S/.test(lines[i])) {
          itemText += ' ' + lines[i].trim()
          i++
        }
        items.push(h('li', { key: nextKey('li') }, ...renderInline(itemText, nextKey('lii'))))
      }
      blocks.push(h('ol', { key: nextKey('ol'), className: 'my-2 list-decimal space-y-1 pl-5', start: start !== 1 ? start : undefined }, items))
      continue
    }

    const para = []
    while (i < lines.length && lines[i].trim() && !BLOCK_START.test(lines[i])) {
      para.push(lines[i].trim())
      i++
    }
    if (para.length === 0) {
      para.push(lines[i].trim())
      i++
    }
    blocks.push(h('p', { key: nextKey('p'), className: 'my-2 first:mt-0 last:mb-0' }, ...renderInline(para.join(' '), nextKey('p'))))
  }
  return blocks
}

export function renderMarkdown(source) {
  const text = String(source || '').replace(/\r\n?/g, '\n')
  if (!text.trim()) return null
  return parseBlocks(text.split('\n'), 'md')
}
