// The events of the stall, defined once. The page and the server both import this file.
import { defineEvent, text, int, number } from '@ozsarman/clarityjs/events'

// What a page may claim: "one of this, please". Not the price, not the stock, not who is asking.
export const addToCart = defineEvent('cart/add', {
  from: 'browser',
  data: { productId: text({ max: 40 }), quantity: int({ min: 1, max: 20 }) },
  needs: 'session',
  log: ['productId'],
})

// What the server tells the pages of the one who asked.
export const cartChanged = defineEvent('cart/changed', {
  from: 'server',
  data: { count: int({ min: 0 }), total: number({ min: 0 }) },
})
