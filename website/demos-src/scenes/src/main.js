import { mount } from '@ozsarman/clarityjs/runtime'
import { connectAgent } from '@ozsarman/clarityjs/agent'
import { defaultBackend, webgpu, describeView } from '@clarity-js/gl'
import { current } from './shared/exhibits.js'
import { Shell } from './shared/Shell.clarity'
import { prepareViewer } from './shared/viewer.js'
import './styles.css'

if (new URLSearchParams(location.search).has('gpu')) defaultBackend(webgpu)
document.title = current.name + ' · Clarity.js interactive scenes'
document.documentElement.dataset.scene = current.visual
if (!current.ownShell) mount(Shell, document.getElementById('shell'))
const pages = import.meta.glob('./*/Experience.clarity')
const key = { vapur: 'ferry', cam: 'glass', uzay: 'orbit', isik: 'lightdesk' }[current.visual] || current.visual
document.documentElement.classList.toggle('field-page', !!current.field)
document.documentElement.classList.toggle('atelier-page', !!current.atelier)
if (!current.field && !current.atelier) await prepareViewer()
const world = await pages['./' + key + '/Experience.clarity']()
mount(world.Experience, document.getElementById('stage'))
connectAgent({ view: () => {
  const scene = document.querySelector('.clarity-scene')
  return scene?.__glscene?.renderer ? describeView(scene) : null
} })
