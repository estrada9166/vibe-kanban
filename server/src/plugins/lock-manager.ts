import { randomUUID } from "node:crypto";
import fp from "fastify-plugin";
import { AppError } from "../shared/errors.js";
import type { RedisClient } from "./redis.js";

const RELEASE_SCRIPT = `
if redis.call("GET", KEYS[1]) == ARGV[1] then
  return redis.call("DEL", KEYS[1])
else
  return 0
end
`;

export interface LockOptions {
  ttlMs?: number;
  waitTimeoutMs?: number;
  retryDelayMs?: number;
}

export interface LockManager {
  withLock<T>(key: string, options: LockOptions, fn: () => Promise<T>): Promise<T>;
}

declare module "fastify" {
  interface FastifyInstance {
    lockManager: LockManager;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

class DistributedLockManager implements LockManager {
  private localLocks = new Set<string>();

  constructor(private redis: RedisClient | null) {}

  async withLock<T>(key: string, options: LockOptions, fn: () => Promise<T>): Promise<T> {
    const ttlMs = options.ttlMs ?? 5000;
    const waitTimeoutMs = options.waitTimeoutMs ?? 1500;
    const retryDelayMs = options.retryDelayMs ?? 80;
    const token = randomUUID();
    const lockKey = `lock:${key}`;

    const acquired = this.redis
      ? await this.acquireRedisLock(lockKey, token, ttlMs, waitTimeoutMs, retryDelayMs)
      : await this.acquireLocalLock(lockKey, waitTimeoutMs, retryDelayMs);

    if (!acquired) {
      throw AppError.conflict("Resource is busy, retry shortly", { key });
    }

    try {
      return await fn();
    } finally {
      if (this.redis) {
        await this.releaseRedisLock(lockKey, token);
      } else {
        this.localLocks.delete(lockKey);
      }
    }
  }

  private async acquireRedisLock(
    key: string,
    token: string,
    ttlMs: number,
    waitTimeoutMs: number,
    retryDelayMs: number
  ): Promise<boolean> {
    const deadline = Date.now() + waitTimeoutMs;

    do {
      const result = await this.redis!.set(key, token, {
        NX: true,
        PX: ttlMs,
      });
      if (result === "OK") {
        return true;
      }

      if (Date.now() >= deadline) {
        return false;
      }

      await sleep(retryDelayMs);
    } while (true);
  }

  private async releaseRedisLock(key: string, token: string): Promise<void> {
    await this.redis!.eval(RELEASE_SCRIPT, {
      keys: [key],
      arguments: [token],
    });
  }

  private async acquireLocalLock(key: string, waitTimeoutMs: number, retryDelayMs: number): Promise<boolean> {
    const deadline = Date.now() + waitTimeoutMs;

    do {
      if (!this.localLocks.has(key)) {
        this.localLocks.add(key);
        return true;
      }

      if (Date.now() >= deadline) {
        return false;
      }

      await sleep(retryDelayMs);
    } while (true);
  }
}

export default fp(
  async (fastify) => {
    fastify.decorate("lockManager", new DistributedLockManager(fastify.redis));
  },
  { name: "lock-manager", dependencies: ["redis"] }
);
