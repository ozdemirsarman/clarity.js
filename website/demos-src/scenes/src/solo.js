// The page of a scene that brings its whole screen with it (`solo` in shared/exhibits.js): no shell, no shared
// styles, one component mounted on the page. main.js is the page of the others.
import { mount } from '@ozsarman/clarityjs/runtime'
import { connectAgent } from '@ozsarman/clarityjs/agent'
import { defaultBackend, webgpu, describeView } from '@clarity-js/gl'
import { current } from './shared/exhibits.js'

if (new URLSearchParams(location.search).has('gpu')) defaultBackend(webgpu)
document.title = current.name + ' · Clarity.js interactive scenes'
document.documentElement.dataset.scene = current.visual
const pages = import.meta.glob('./*/Experience.clarity')
const world = await pages['./' + current.visual + '/Experience.clarity']()
mount(world.Experience, document.getElementById('experience'))
connectAgent({ view: () => {
  const scene = document.querySelector('.clarity-scene')
  return scene?.__glscene?.renderer ? describeView(scene) : null
} })
