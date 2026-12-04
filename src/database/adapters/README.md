# Legacy frontend database adapters

This directory is not the active database integration. The adapter
implementations in `index.ts` are stubs and must not be used to connect a
browser directly to MySQL.

The React application calls the Node API. MySQL connection settings, SQL
migrations, repositories, and backfill utilities are maintained under `server/`.
See [`server/DATABASE.md`](../../../server/DATABASE.md) for the current schema
and operating instructions.

Do not place database passwords, connection strings, or privileged credentials
in Vite environment variables or frontend source.
