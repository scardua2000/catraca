import { Pool } from "pg";

const globalPool = globalThis as typeof globalThis & { catracaPool?: Pool };
export const db = globalPool.catracaPool ?? new Pool({ connectionString: process.env.DATABASE_URL });
if (process.env.NODE_ENV !== "production") globalPool.catracaPool = db;
