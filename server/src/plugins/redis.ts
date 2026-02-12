import net from "node:net";
import fp from "fastify-plugin";
import { config } from "../config/index.js";

type RedisReply = string | number | null | RedisReply[];

export interface RedisClient {
  set(key: string, value: string, options?: { NX?: boolean; PX?: number }): Promise<string | null>;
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

function encodeCommand(parts: string[]): Buffer {
  const chunks = [`*${parts.length}\r\n`];
  for (const part of parts) {
    const value = String(part);
    chunks.push(`$${Buffer.byteLength(value)}\r\n${value}\r\n`);
  }
  return Buffer.from(chunks.join(""), "utf8");
}

function readLine(buffer: Buffer, offset: number): { line: string; next: number } | null {
  const end = buffer.indexOf("\r\n", offset);
  if (end === -1) return null;
  return {
    line: buffer.toString("utf8", offset, end),
    next: end + 2,
  };
}

function parseReply(buffer: Buffer, offset = 0): { value: RedisReply | Error; next: number } | null {
  if (offset >= buffer.length) return null;
  const type = String.fromCharCode(buffer[offset]);
  const line = readLine(buffer, offset + 1);
  if (!line) return null;

  if (type === "+") return { value: line.line, next: line.next };
  if (type === "-") return { value: new Error(line.line), next: line.next };
  if (type === ":") return { value: Number(line.line), next: line.next };

  if (type === "$") {
    const length = Number(line.line);
    if (length === -1) return { value: null, next: line.next };
    const end = line.next + length;
    if (buffer.length < end + 2) return null;
    const value = buffer.toString("utf8", line.next, end);
    return { value, next: end + 2 };
  }

  if (type === "*") {
    const count = Number(line.line);
    if (count === -1) return { value: null, next: line.next };
    const values: RedisReply[] = [];
    let cursor = line.next;
    for (let i = 0; i < count; i++) {
      const item = parseReply(buffer, cursor);
      if (!item) return null;
      values.push(item.value instanceof Error ? item.value.message : item.value);
      cursor = item.next;
    }
    return { value: values, next: cursor };
  }

  return { value: new Error(`Unsupported Redis reply type: ${type}`), next: line.next };
}

function normalizeDb(pathname: string): string {
  const stripped = pathname.replace(/^\//, "").trim();
  return stripped === "" ? "0" : stripped;
}

class SocketRedisClient implements RedisClient {
  private host: string;
  private port: number;
  private username: string | null;
  private password: string | null;
  private db: string;

  constructor(url: string) {
    const parsed = new URL(url);
    this.host = parsed.hostname;
    this.port = Number(parsed.port || "6379");
    this.username = parsed.username ? decodeURIComponent(parsed.username) : null;
    this.password = parsed.password ? decodeURIComponent(parsed.password) : null;
    this.db = normalizeDb(parsed.pathname);
  }

  async ping(): Promise<string | null> {
    const [reply] = await this.send([["PING"]]);
    return typeof reply === "string" ? reply : null;
  }

  async set(key: string, value: string, options?: { NX?: boolean; PX?: number }): Promise<string | null> {
    const command = ["SET", key, value];
    if (options?.NX) command.push("NX");
    if (options?.PX !== undefined) command.push("PX", String(options.PX));
    const [reply] = await this.send([command]);
    return typeof reply === "string" ? reply : null;
  }

  async eval(script: string, options: { keys?: string[]; arguments?: string[] }): Promise<RedisReply> {
    const keys = options.keys || [];
    const args = options.arguments || [];
    const command = ["EVAL", script, String(keys.length), ...keys, ...args];
    const [reply] = await this.send([command]);
    return reply;
  }

  private async send(commands: string[][]): Promise<RedisReply[]> {
    const startupCommands: string[][] = [];
    if (this.password) {
      if (this.username) {
        startupCommands.push(["AUTH", this.username, this.password]);
      } else {
        startupCommands.push(["AUTH", this.password]);
      }
    }
    if (this.db !== "0") {
      startupCommands.push(["SELECT", this.db]);
    }

    const all = [...startupCommands, ...commands];
    const payload = Buffer.concat(all.map((command) => encodeCommand(command)));

    return new Promise<RedisReply[]>((resolve, reject) => {
      const socket = net.createConnection({
        host: this.host,
        port: this.port,
      });

      let buffer = Buffer.alloc(0);
      let offset = 0;
      const replies: RedisReply[] = [];
      let settled = false;

      const finish = (fn: () => void) => {
        if (settled) return;
        settled = true;
        socket.end();
        fn();
      };

      socket.on("connect", () => {
        socket.write(payload);
      });

      socket.on("data", (chunk) => {
        buffer = Buffer.concat([buffer.slice(offset), chunk]);
        offset = 0;

        while (true) {
          const parsed = parseReply(buffer, offset);
          if (!parsed) break;
          offset = parsed.next;

          if (parsed.value instanceof Error) {
            finish(() => reject(parsed.value));
            return;
          }

          replies.push(parsed.value);
          if (replies.length === all.length) {
            finish(() => resolve(replies.slice(startupCommands.length)));
            return;
          }
        }
      });

      socket.on("error", (error) => {
        finish(() => reject(error));
      });

      socket.on("end", () => {
        if (!settled) {
          finish(() => reject(new Error("Redis socket closed before all replies were received")));
        }
      });
    });
  }
}

export default fp(
  async (fastify) => {
    if (config.NODE_ENV === "test") {
      fastify.decorate("redis", null);
      return;
    }

    const client = new SocketRedisClient(config.REDIS_URL);
    await client.ping();
    fastify.decorate("redis", client);
    fastify.log.info(`Redis connected (${config.REDIS_URL})`);
  },
  { name: "redis" }
);
