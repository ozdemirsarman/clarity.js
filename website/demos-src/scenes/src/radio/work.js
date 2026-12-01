import { createRadioAudio } from './audio.js'
import { tuner, receiver } from './model.js'
export { receiver }
export const work={...tuner,makeAudio:()=>createRadioAudio(receiver)}
