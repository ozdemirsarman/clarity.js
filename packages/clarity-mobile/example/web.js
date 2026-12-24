// The web page: the browser's own APIs, nothing installed. The same components, the same rules.
import { createMobile } from '@clarity-js/mobile'
import { browser } from '@clarity-js/mobile/browser'

export const mobile = createMobile({ provider: browser(), external: { hosts: ['maps.example.test'] } })
