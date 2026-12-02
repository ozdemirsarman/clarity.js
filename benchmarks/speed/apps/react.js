import { createElement as h, memo, useReducer } from 'react'
import { createRoot } from 'react-dom/client'
import { buildData } from './data.js'
import { BUTTONS } from './buttons.js'

function reduce(state, action) {
  const { rows } = state
  switch (action.type) {
    case 'run': return { rows: buildData(1000), selected: 0 }
    case 'runlots': return { rows: buildData(10000), selected: 0 }
    case 'add': return { ...state, rows: [...rows, ...buildData(1000)] }
    case 'update': {
      const next = rows.slice()
      for (let i = 0; i < next.length; i += 10) next[i] = { id: next[i].id, label: next[i].label + ' !!!' }
      return { ...state, rows: next }
    }
    case 'clear': return { rows: [], selected: 0 }
    case 'swaprows': {
      if (rows.length <= 998) return state
      const next = rows.slice(); const a = next[1]; next[1] = next[998]; next[998] = a
      return { ...state, rows: next }
    }
    case 'remove': return { ...state, rows: rows.filter((r) => r.id !== action.id) }
    case 'select': return { ...state, selected: action.id }
    default: return state
  }
}

const Row = memo(function Row({ row, selected, dispatch }) {
  return h('tr', { className: selected ? 'danger' : '' },
    h('td', { className: 'col-md-1' }, row.id),
    h('td', { className: 'col-md-4' }, h('a', { className: 'lbl', onClick: () => dispatch({ type: 'select', id: row.id }) }, row.label)),
    h('td', { className: 'col-md-1' }, h('a', { className: 'remove', onClick: () => dispatch({ type: 'remove', id: row.id }) }, h('span', { className: 'glyph' }, '×'))),
    h('td', { className: 'col-md-6' }))
})

function Table() {
  const [state, dispatch] = useReducer(reduce, { rows: [], selected: 0 })
  return h('div', { id: 'main' },
    h('div', { className: 'jumbotron' }, BUTTONS.map(([id, text]) => h('button', { key: id, id, type: 'button', onClick: () => dispatch({ type: id }) }, text))),
    h('table', { className: 'table' }, h('tbody', { id: 'tbody' }, state.rows.map((row) => h(Row, { key: row.id, row, selected: state.selected === row.id, dispatch })))))
}
createRoot(document.getElementById('app')).render(h(Table))
