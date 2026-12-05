// The stall's server: the prices and the stock live here and nowhere else.
import { createEventLine } from '@ozsarman/clarityjs/events-server'
import { addToCart, cartChanged } from './events.js'

export function createStall({ secret = 'the-stall' } = {}) {
  const goods = new Map([['fig-jam', { price: 4.5, stock: 5 }], ['rye-loaf', { price: 3.2, stock: 1 }], ['sea-salt', { price: 2, stock: 50 }]])
  const baskets = new Map()
  const line = createEventLine({
    secret,
    // who is asking: this stall knows its visitors by a cookie. A real app reads its own session here.
    session: (request) => { const user = /(?:^|; )user=(\w+)/.exec(request.headers.get('cookie') ?? '')?.[1]; return user ? { userId: user } : null },
  })
  line.on(addToCart, (event, ctx) => {
    const item = goods.get(event.data.productId)
    if (!item) return ctx.reject('no_such_item')
    if (item.stock < event.data.quantity) return ctx.reject('out_of_stock')
    item.stock -= event.data.quantity
    const basket = baskets.get(ctx.session.userId) ?? { count: 0, total: 0 }
    basket.count += event.data.quantity
    basket.total = Math.round((basket.total + item.price * event.data.quantity) * 100) / 100
    baskets.set(ctx.session.userId, basket)
    line.emit(cartChanged, basket, { user: ctx.session.userId })       // every page this visitor has open
  })
  return { line, goods, baskets }
}
