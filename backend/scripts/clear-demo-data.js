
import "dotenv/config";
import { Client } from "pg";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

const PRESERVED_TABLES = ["User", "_prisma_migrations"];
const EXPECTED_DATABASE = "pharmacy_db";
const ALLOWED_HOSTS = ["localhost", "127.0.0.1", "::1"];
const CONFIRMATION = "CLEAR LOCAL PHARMACY DATA";

async function main() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is missing from your backend .env file.");
  }

  let databaseUrl;

  try {
    databaseUrl = new URL(connectionString);
  } catch {
    throw new Error(
      "DATABASE_URL is invalid. Check that special characters in the password are URL-encoded."
    );
  }

  const databaseName = decodeURIComponent(
    databaseUrl.pathname.replace(/^\/+/, "")
  );

  if (!ALLOWED_HOSTS.includes(databaseUrl.hostname)) {
    throw new Error(
      `Safety check failed: refusing to clear database on host "${databaseUrl.hostname}".`
    );
  }

  if (databaseName !== EXPECTED_DATABASE) {
    throw new Error(
      `Safety check failed: expected "${EXPECTED_DATABASE}", found "${databaseName}".`
    );
  }

  console.log("\nLOCAL PHARMACY DATABASE CLEANUP");
  console.log("--------------------------------");
  console.log(`Database: ${databaseName}`);
  console.log(`Host:     ${databaseUrl.hostname}`);
  console.log("\nThe following will be preserved:");
  console.log('- All records in "User"');
  console.log('- All records in "_prisma_migrations"');
  console.log("\nAll other tables in the public schema will be cleared.");
  console.log("This includes website asset records and active sessions.");
  console.log("\nThis action cannot be undone.");

  const readline = createInterface({ input: stdin, output: stdout });
  const answer = await readline.question(
    `\nType "${CONFIRMATION}" to continue: `
  );
  readline.close();

  if (answer.trim() !== CONFIRMATION) {
    console.log("\nCleanup cancelled. No records were changed.");
    return;
  }

  const client = new Client({ connectionString });

  try {
    await client.connect();
    await client.query("BEGIN");

    // Count protected user records before cleanup.
    const beforeResult = await client.query(
      'SELECT COUNT(*)::text AS count FROM public."User"'
    );

    const usersBefore = beforeResult.rows[0].count;

    // Find every public table except the protected tables.
    const tablesResult = await client.query(
      `
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
          AND tablename <> ALL($1::text[])
        ORDER BY tablename
      `,
      [PRESERVED_TABLES]
    );

    const tables = tablesResult.rows.map((row) => row.tablename);

    if (tables.length === 0) {
      throw new Error("No tables were found to clean.");
    }

    // Quote table names safely.
    const quotedTables = tables
      .map((table) => `"${table.replace(/"/g, '""')}"`)
      .map((table) => `public.${table}`)
      .join(", ");

    console.log(`\nClearing ${tables.length} tables...`);

    // Intentionally NO CASCADE.
    // If a protected or unexpected table references a target table,
    // PostgreSQL will reject the operation and the transaction rolls back.
    await client.query(
      `TRUNCATE TABLE ${quotedTables} RESTART IDENTITY`
    );

    // Verify that the protected user count is unchanged.
    const afterResult = await client.query(
      'SELECT COUNT(*)::text AS count FROM public."User"'
    );

    const usersAfter = afterResult.rows[0].count;

    if (usersBefore !== usersAfter) {
      throw new Error(
        "User count changed unexpectedly. Rolling back the cleanup."
      );
    }

    await client.query("COMMIT");

    console.log("\nCleanup completed successfully!");
    console.log(`Tables cleared: ${tables.length}`);
    console.log(`User records preserved: ${usersAfter}`);
    console.log('Prisma migration history preserved.');
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error("\nCleanup failed:", error.message);
  process.exitCode = 1;
});
