// Express (and Connect): app.use(clarity({ routes, document: { clientScript: '/assets/app.js' } }))
// Paths the app does not know go on to the next middleware; a parsed req.body is passed on to API routes.
import { createHandler } from './handler.js'
import { toNodeHandler } from './node.js'

export function createExpressMiddleware(options = {}) {
  const { trustProxy = false, ...rest } = options
  return toNodeHandler(createHandler({ passthrough: true, ...rest }), { trustProxy })
}
export default createExpressMiddleware
