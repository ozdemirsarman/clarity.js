import { createSignal, createSelector, batch, For } from 'solid-js'
import { render } from 'solid-js/web'
import { buildData } from './data.js'

function Table() {
  const [rows, setRows] = createSignal([])
  const [selected, setSelected] = createSignal(0)
  const isSelected = createSelector(selected)
  const run = () => batch(() => { setRows(buildData(1000)); setSelected(0) })
  const runLots = () => batch(() => { setRows(buildData(10000)); setSelected(0) })
  const add = () => setRows([...rows(), ...buildData(1000)])
  const update = () => {
    const next = rows().slice()
    for (let i = 0; i < next.length; i += 10) next[i] = { id: next[i].id, label: next[i].label + ' !!!' }
    setRows(next)
  }
  const clear = () => batch(() => { setRows([]); setSelected(0) })
  const swapRows = () => {
    const list = rows()
    if (list.length > 998) { const next = list.slice(); const a = next[1]; next[1] = next[998]; next[998] = a; setRows(next) }
  }
  const remove = (id) => setRows(rows().filter((r) => r.id !== id))
  return (
    <div id="main">
      <div class="jumbotron">
        <button id="run" type="button" onClick={run}>Create 1,000 rows</button>
        <button id="runlots" type="button" onClick={runLots}>Create 10,000 rows</button>
        <button id="add" type="button" onClick={add}>Append 1,000 rows</button>
        <button id="update" type="button" onClick={update}>Update every 10th row</button>
        <button id="clear" type="button" onClick={clear}>Clear</button>
        <button id="swaprows" type="button" onClick={swapRows}>Swap rows</button>
      </div>
      <table class="table">
        <tbody id="tbody">
          <For each={rows()}>{(row) => (
            <tr class={isSelected(row.id) ? 'danger' : ''}>
              <td class="col-md-1">{row.id}</td>
              <td class="col-md-4"><a class="lbl" onClick={() => setSelected(row.id)}>{row.label}</a></td>
              <td class="col-md-1"><a class="remove" onClick={() => remove(row.id)}><span class="glyph">×</span></a></td>
              <td class="col-md-6"></td>
            </tr>
          )}</For>
        </tbody>
      </table>
    </div>
  )
}
render(() => <Table />, document.getElementById('app'))
