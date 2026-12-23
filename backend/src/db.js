import pg from "pg";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
}

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 });

// A dropped idle connection should be logged, not crash the whole API.
pool.on("error", (err) => {
  console.error("Database connection error:", err.code || err.message);
});

// Turns common Postgres failures into messages that say what to fix.
export function databaseProblem(err) {
  switch (err?.code) {
    case "ECONNREFUSED":
    case "ENOTFOUND":
    case "ETIMEDOUT":
    case "57P01":
      return "The database is not reachable. Check that PostgreSQL is running and that DATABASE_URL in backend/.env is correct.";
    case "28P01":
    case "28000":
      return "The database rejected the username or password. Check DATABASE_URL in backend/.env.";
    case "3D000":
      return "The database does not exist yet. Run sql/setup-database.sql as the Postgres superuser.";
    case "42P01":
      return "The database tables are missing. Run npm run db:migrate in backend/.";
    default:
      return null;
  }
}

export async function checkDatabase() {
  try {
    await pool.query("SELECT 1");
    console.log("Database connection OK.");
  } catch (err) {
    console.error(`WARNING: ${databaseProblem(err) ?? err.message}`);
  }
}

export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
