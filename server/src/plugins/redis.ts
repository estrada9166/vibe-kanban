import Redis from "ioredis";
import fp from "fastify-plugin";
import { config } from "../config/index.js";

type RedisReply = string | number | null | RedisReply[];

export interface RedisClient {
  set(key: string, value: string, options?: { NX?: boolean; PX?: number }): Promise<string | null>;
  get(key: string): Promise<string | null>;
  scan(cursor: string, options?: { match?: string; count?: number }): Promise<{ cursor: string; keys: string[] }>;
  eval(
    script: string,
    options: { keys?: string[]; arguments?: string[] }
  ): Promise<RedisReply>;
  ping(): Promise<string | null>;
}

declare module "fastify" {
  interface FastifyInstance {
    redis: RedisClient | null;
  }
}

class IoRedisClientAdapter implements RedisClient {
  constructor(private client: Redis) {}

  async ping(): Promise<string | null> {
    const reply = await this.client.ping();
    return reply === "PONG" ? reply : null;
  }

  async set(key: string, value: string, options?: { NX?: boolean; PX?: number }): Promise<string | null> {
    if (options?.NX && options?.PX !== undefined) {
      const reply = await this.client.set(key, value, "PX", options.PX, "NX");
      return reply;
    } else if (options?.NX) {
      const reply = await this.client.set(key, value, "NX");
      return reply;
    } else if (options?.PX !== undefined) {
      const reply = await this.client.set(key, value, "PX", options.PX);
      return reply;
    }
    const reply = await this.client.set(key, value);
    return reply;
  }

  async get(key: string): Promise<string | null> {
    return await this.client.get(key);
  }

  async scan(cursor: string, options?: { match?: string; count?: number }): Promise<{ cursor: string; keys: string[] }> {
    let result: [string, string[]];
    if (options?.match && options?.count !== undefined) {
      result = await this.client.scan(cursor, "MATCH", options.match, "COUNT", options.count);
    } else if (options?.match) {
      result = await this.client.scan(cursor, "MATCH", options.match);
    } else if (options?.count !== undefined) {
      result = await this.client.scan(cursor, "COUNT", options.count);
    } else {
      result = await this.client.scan(cursor);
    }
    const [newCursor, keys] = result;
    return { cursor: newCursor, keys };
  }

  async eval(script: string, options: { keys?: string[]; arguments?: string[] }): Promise<RedisReply> {
    const keys = options.keys || [];
    const args = options.arguments || [];
    const reply = await this.client.eval(script, keys.length, ...keys, ...args);
    return reply as RedisReply;
  }
}

export default fp(
  async (fastify) => {
    if (config.NODE_ENV === "test") {
      fastify.decorate("redis", null);
      return;
    }

    const client = new Redis(config.REDIS_URL, {
      maxRetriesPerRequest: null,
      enableReadyCheck: true,
      retryStrategy(times: number) {
        const delay = Math.min(times * 50, 2000);
        fastify.log.warn(`Redis reconnect attempt ${times}, waiting ${delay}ms`);
        return delay;
      },
      reconnectOnError(err: Error) {
        const targetError = "READONLY";
        if (err.message.includes(targetError)) {
          return true;
        }
        return false;
      },
    });

    client.on("connect", () => {
      fastify.log.info("Redis connecting...");
    });

    client.on("ready", () => {
      fastify.log.info(`Redis connected and ready (${config.REDIS_URL})`);
    });

    client.on("error", (err: Error) => {
      fastify.log.error({ err }, "Redis error");
    });

    client.on("close", () => {
      fastify.log.warn("Redis connection closed");
    });

    client.on("reconnecting", () => {
      fastify.log.info("Redis reconnecting...");
    });

    await client.ping();

    const adapter = new IoRedisClientAdapter(client);
    fastify.decorate("redis", adapter);

    fastify.addHook("onClose", async () => {
      fastify.log.info("Draining Redis pool...");
      await client.quit();
      fastify.log.info("Redis pool drained");
    });
  },
  { name: "redis" }
);
