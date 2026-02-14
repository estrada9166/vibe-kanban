import fp from "fastify-plugin";

export interface RequestMetrics {
  totalRequests: number;
  totalErrors: number;
  statusCounts: Record<string, number>;
  routeLatencies: Map<string, { count: number; totalMs: number; maxMs: number }>;
  recentErrors: { timestamp: string; method: string; url: string; statusCode: number; message: string }[];
  startedAt: string;
}

declare module "fastify" {
  interface FastifyInstance {
    metrics: RequestMetrics;
  }
}

const MAX_RECENT_ERRORS = 50;

export default fp(
  async (fastify) => {
    const metrics: RequestMetrics = {
      totalRequests: 0,
      totalErrors: 0,
      statusCounts: {},
      routeLatencies: new Map(),
      recentErrors: [],
      startedAt: new Date().toISOString(),
    };

    fastify.decorate("metrics", metrics);

    // Track request latency and status codes
    fastify.addHook("onResponse", async (request, reply) => {
      metrics.totalRequests++;

      const statusCode = reply.statusCode;
      const statusGroup = `${Math.floor(statusCode / 100)}xx`;
      metrics.statusCounts[statusGroup] = (metrics.statusCounts[statusGroup] || 0) + 1;

      if (statusCode >= 400) {
        metrics.totalErrors++;
      }

      if (statusCode >= 500) {
        metrics.recentErrors.push({
          timestamp: new Date().toISOString(),
          method: request.method,
          url: request.url,
          statusCode,
          message: `${statusCode} response`,
        });
        if (metrics.recentErrors.length > MAX_RECENT_ERRORS) {
          metrics.recentErrors.shift();
        }
      }

      // Track per-route latency
      const routeKey = `${request.method} ${request.routeOptions?.url || request.url}`;
      const elapsedMs = reply.elapsedTime;
      const existing = metrics.routeLatencies.get(routeKey);
      if (existing) {
        existing.count++;
        existing.totalMs += elapsedMs;
        existing.maxMs = Math.max(existing.maxMs, elapsedMs);
      } else {
        metrics.routeLatencies.set(routeKey, {
          count: 1,
          totalMs: elapsedMs,
          maxMs: elapsedMs,
        });
      }

      // Log slow requests (> 1000ms)
      if (elapsedMs > 1000) {
        request.log.warn(
          { method: request.method, url: request.url, elapsedMs: Math.round(elapsedMs) },
          "Slow request detected"
        );
      }
    });
  },
  { name: "metrics" }
);
