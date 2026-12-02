<script>
  import { buildData } from './data.js'
  let rows = $state.raw([])
  let selected = $state(0)
  const run = () => { rows = buildData(1000); selected = 0 }
  const runLots = () => { rows = buildData(10000); selected = 0 }
  const add = () => { rows = [...rows, ...buildData(1000)] }
  const update = () => {
    const next = rows.slice()
    for (let i = 0; i < next.length; i += 10) next[i] = { id: next[i].id, label: next[i].label + ' !!!' }
    rows = next
  }
  const clear = () => { rows = []; selected = 0 }
  const swapRows = () => {
    if (rows.length > 998) { const next = rows.slice(); const a = next[1]; next[1] = next[998]; next[998] = a; rows = next }
  }
  const remove = (id) => { rows = rows.filter((r) => r.id !== id) }
</script>

<div id="main">
  <div class="jumbotron">
    <button id="run" type="button" onclick={run}>Create 1,000 rows</button>
    <button id="runlots" type="button" onclick={runLots}>Create 10,000 rows</button>
    <button id="add" type="button" onclick={add}>Append 1,000 rows</button>
    <button id="update" type="button" onclick={update}>Update every 10th row</button>
    <button id="clear" type="button" onclick={clear}>Clear</button>
    <button id="swaprows" type="button" onclick={swapRows}>Swap rows</button>
  </div>
  <table class="table">
    <tbody id="tbody">
      {#each rows as row (row.id)}
        <tr class={selected === row.id ? 'danger' : ''}>
          <td class="col-md-1">{row.id}</td>
          <td class="col-md-4"><a class="lbl" onclick={() => (selected = row.id)}>{row.label}</a></td>
          <td class="col-md-1"><a class="remove" onclick={() => remove(row.id)}><span class="glyph">×</span></a></td>
          <td class="col-md-6"></td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>
