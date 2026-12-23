import { app } from "../backend/src/index.js";
import { migrate } from "../backend/src/migrate.js";
import { databaseProblem } from "../backend/src/db.js";

try {
  await migrate();
} catch (err) {
  console.error("Migration:", databaseProblem(err) ?? err.message);
}

export default app;
