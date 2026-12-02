<script setup>
import { shallowRef, ref } from 'vue'
import { buildData } from './data.js'

const rows = shallowRef([])
const selected = ref(0)
const run = () => { rows.value = buildData(1000); selected.value = 0 }
const runLots = () => { rows.value = buildData(10000); selected.value = 0 }
const add = () => { rows.value = [...rows.value, ...buildData(1000)] }
const update = () => {
  const next = rows.value.slice()
  for (let i = 0; i < next.length; i += 10) next[i] = { id: next[i].id, label: next[i].label + ' !!!' }
  rows.value = next
}
const clear = () => { rows.value = []; selected.value = 0 }
const swapRows = () => {
  if (rows.value.length > 998) { const next = rows.value.slice(); const a = next[1]; next[1] = next[998]; next[998] = a; rows.value = next }
}
const remove = (id) => { rows.value = rows.value.filter((r) => r.id !== id) }
</script>

<template>
  <div id="main">
    <div class="jumbotron">
      <button id="run" type="button" @click="run">Create 1,000 rows</button>
      <button id="runlots" type="button" @click="runLots">Create 10,000 rows</button>
      <button id="add" type="button" @click="add">Append 1,000 rows</button>
      <button id="update" type="button" @click="update">Update every 10th row</button>
      <button id="clear" type="button" @click="clear">Clear</button>
      <button id="swaprows" type="button" @click="swapRows">Swap rows</button>
    </div>
    <table class="table">
      <tbody id="tbody">
        <tr v-for="row in rows" :key="row.id" :class="selected === row.id ? 'danger' : ''">
          <td class="col-md-1">{{ row.id }}</td>
          <td class="col-md-4"><a class="lbl" @click="selected = row.id">{{ row.label }}</a></td>
          <td class="col-md-1"><a class="remove" @click="remove(row.id)"><span class="glyph">×</span></a></td>
          <td class="col-md-6"></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
