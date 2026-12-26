import { DurableObject } from "cloudflare:workers";

export interface Env {
  COUNTER: DurableObjectNamespace<Counter>;
}

// Durable Object: ตัวนับที่เก็บค่าถาวรใน SQLite storage ของตัวเอง
export class Counter extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS counter (id INTEGER PRIMARY KEY CHECK (id = 1), value INTEGER NOT NULL)"
    );
    this.ctx.storage.sql.exec(
      "INSERT OR IGNORE INTO counter (id, value) VALUES (1, 0)"
    );
  }

  async getCounterValue(): Promise<number> {
    const row = this.ctx.storage.sql
      .exec<{ value: number }>("SELECT value FROM counter WHERE id = 1")
      .one();
    return Number(row.value);
  }

  async increment(amount = 1): Promise<number> {
    const row = this.ctx.storage.sql
      .exec<{ value: number }>(
        "UPDATE counter SET value = value + ? WHERE id = 1 RETURNING value",
        amount
      )
      .one();
    return Number(row.value);
  }

  async decrement(amount = 1): Promise<number> {
    return this.increment(-amount);
  }

  async reset(): Promise<number> {
    this.ctx.storage.sql.exec("UPDATE counter SET value = 0 WHERE id = 1");
    return 0;
  }
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    const name = url.searchParams.get("name") || "default";
    const stub = env.COUNTER.getByName(name);

    let count: number;
    switch (url.pathname) {
      case "/":
        count = await stub.getCounterValue();
        break;
      case "/increment":
        count = await stub.increment();
        break;
      case "/decrement":
        count = await stub.decrement();
        break;
      case "/reset":
        count = await stub.reset();
        break;
      default:
        return new Response("Not found", { status: 404 });
    }

    return new Response(`Durable Object '${name}' count: ${count}\n`);
  },
} satisfies ExportedHandler<Env>;
