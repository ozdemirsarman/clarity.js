// Fastify: await app.register(clarity, { routes, document: { … } })
// Registers a catch-all route; anything Fastify already routes is not touched.
import { createHandler } from './handler.js'
import { toRequest, sendResponse } from './node.js'

export async function clarityFastify(fastify, options = {}) {
  const { trustProxy = false, prefix: _prefix, ...rest } = options
  const handler = createHandler(rest)
  fastify.route({
    method: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    url: '/*',
    async handler(request, reply) {
      const req = request.raw
      if (request.body !== undefined) req.body = request.body
      const response = await handler(toRequest(req, { trustProxy, res: reply.raw }), { request, reply })
      reply.hijack()
      await sendResponse(reply.raw, response)
    },
  })
}
// Fastify reads this to skip encapsulation, so the route is added to the app that registers the plugin
clarityFastify[Symbol.for('skip-override')] = true
export const createFastifyPlugin = (options) => async (fastify) => clarityFastify(fastify, options)
export default clarityFastify
