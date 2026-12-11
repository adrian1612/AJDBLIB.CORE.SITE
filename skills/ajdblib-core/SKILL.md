---
name: ajdblib-core
description: Use when writing, reviewing, or troubleshooting C#/.NET applications that use AJDBLIB.CORE, its ADO.NET database providers, DependencyInjection integration, or FileDB. Provides verified SQL-first usage guidance, API selection, connection ownership, transactions, paging, bulk insert, and provider boundaries.
---

# AJDBLIB CORE Skill

Use this skill when generating or modifying application code that uses AJDBLIB.CORE.

## First principles

- AJDBLIB.CORE is a lightweight, SQL-first micro-ORM built on provider-neutral ADO.NET.
- Developers write SQL. AJDBLIB handles parameter binding, command execution, result mapping, connection-open scope, and selected convenience operations.
- It is not an entity-tracking ORM, LINQ provider, migration tool, or repository framework.
- Keep business rules in the application layer. Prefer the narrowest existing public API.
- Never invent APIs, overloads, options, provider support, or behavior. If exact signatures are uncertain, consult the current package documentation and generated API reference.

## Packages and frameworks

The package family includes:

- `AJDBLib.Core`: core SQL execution, mapping, CRUD helpers, paging, transactions, and portable batched bulk insert.
- `AJDBLib.Core.DependencyInjection`: scoped connection and `DbClient` registration abstractions.
- `AJDBLib.Core.SqlServer`: SQL Server-specific helpers and native bulk insert.
- `AJDBLib.Core.PostgreSql`: PostgreSQL-specific helpers and native binary COPY bulk insert.
- `AJDBLib.Core.MySql`: MySQL-specific helpers, native bulk insert, and DI integration.
- `AJDBLib.Core.SQLite`: SQLite-specific helpers and DI integration.
- `AJDBLib.FileDB`: JSON/JSON Lines file storage and rotating file logging.

The library targets .NET 8, .NET 9, .NET 10, and .NET 11. NuGet selects the matching target asset. Always check the installed package version and its framework compatibility before giving installation advice.

Install only the packages required by the application. Core does not select or instantiate the concrete ADO.NET provider.

## Client and connection ownership

Create the concrete ADO.NET connection in the application and pass it to `DbClient`:

```csharp
using AJDBLib.Core;
using Microsoft.Data.SqlClient;

using var connection = new SqlConnection(connectionString);
var db = new DbClient(connection, DbClientOptions.SqlServer);
```

- The application owns and disposes the supplied connection. `DbClient` borrows it and does not dispose it.
- If the connection is closed when an operation starts, AJDBLIB opens it for that operation and closes it afterward.
- If the connection is already open, AJDBLIB leaves it open after the operation.
- Dispose the connection at the application-owned lifetime boundary.
- Do not assume one `DbConnection` supports concurrent operations. Use separate connections for concurrent work.
- A transaction can keep the connection open for its lifetime. Follow the transaction wrapper's disposal semantics and preserve caller ownership.

## SQL and parameters

- Write SQL explicitly and use named parameters for values.
- Never concatenate or interpolate untrusted values into SQL.
- Parameters represent values, not table names, column names, sort directions, or SQL keywords. For dynamic identifiers, use a strict allowlist and quote them for the selected provider.
- Use the parameter marker expected by the selected database provider.
- Do not assume AJDBLIB translates raw SQL between database dialects.
- Do not use AJDBLIB-reserved paging parameter names `__ajdb_offset` and `__ajdb_pageSize`.

Example:

```csharp
var people = await db.QueryAsync<Person>(
    "SELECT Id, Name FROM dbo.People WHERE IsActive = @IsActive",
    new { IsActive = true },
    cancellationToken: cancellationToken);
```

## Choose the appropriate API

Use the existing public `DbClient` methods that match the task:

- Multiple mapped rows: `Query<T>` / `QueryAsync<T>`.
- First row or default: `QueryFirstOrDefault<T>` and its async counterpart.
- At most one row or default: `QuerySingleOrDefault<T>` and its async counterpart.
- Non-query command: `Execute` / `ExecuteAsync`.
- Scalar result: `ExecuteScalar<T>` / `ExecuteScalarAsync<T>`.
- Dynamic or tabular results: `QueryDynamic`, `QueryDataTable`, and their async counterparts.
- Paged SELECT: `QueryPaged<T>` / `QueryPagedAsync<T>`.
- Manual transaction: `BeginTransaction` / `BeginTransactionAsync`.
- Callback-managed transaction: `ExecuteInTransaction` / `ExecuteInTransactionAsync`.
- Batch insert: `BulkInsert` / `BulkInsertAsync`, or a matching provider-native adapter.

Verify exact overloads, optional arguments, cancellation support, and return semantics against the installed version before emitting code. Do not guess method signatures.

## Synchronous and asynchronous code

- Use async APIs in asynchronous application flows and pass cancellation tokens where supported.
- Do not implement synchronous behavior by blocking on async calls.
- Do not claim every provider implements every async operation efficiently; verify the concrete provider and driver.

## Provider boundaries and CRUD profiles

- Keep Core free of concrete provider dependencies.
- Use the matching provider package for provider-native functionality.
- `DbClientOptions.SqlServer`, `MySql`, `PostgreSql`, `SQLite`, and `Oracle` configure generated CRUD SQL conventions such as identifier quoting and parameter prefixes.
- These profiles do not translate raw SQL and do not guarantee full SQL-dialect compatibility.
- Keep provider-specific SQL, ADO.NET types, and native bulk APIs in the matching provider package.
- Verify package IDs, driver versions, extension methods, and provider limitations against current package documentation.

## Transactions

Use callback-managed transactions when the work naturally fits one callback. Use manual transactions when the caller needs explicit lifecycle control.

- Pass the same transaction explicitly to every command that must participate.
- A command that omits the transaction argument does not automatically join the transaction.
- Do not create a second transaction for work that should participate in an existing transaction.
- Let failures escape a callback when rollback is required. If the callback catches an exception and returns normally, the helper can treat the callback as successful.
- Preserve provider exceptions; do not silently swallow failures.
- Use async transaction and command APIs in asynchronous flows.

## Paging

- Automatic paging is intended for supported ordinary SELECT statements with a deterministic top-level `ORDER BY`.
- Include a unique tie-breaker in ordering so rows do not move unpredictably between pages.
- It is not a general SQL parser. For unsupported query shapes, use the advanced overload with caller-written page SQL and count SQL, or write application-owned SQL.
- Keep filter parameters consistent between page and count statements.
- Do not use reserved parameter names `__ajdb_offset` or `__ajdb_pageSize`.
- Stored procedures own their paging behavior; do not assume automatic SELECT paging applies.
- Configure the paging dialect explicitly for custom or unrecognized providers.
- A page query and count query sharing a connection-open scope does not itself guarantee a transactionally consistent snapshot.

## Bulk insert

- Use Core's portable parameterized multi-row bulk insert for ordinary portable batch ingestion.
- Use a provider-native adapter when its provider-specific performance or behavior is needed.
- Native adapters are explicit provider-specific alternatives; do not assume silent fallback to portable SQL.
- Preserve caller ownership of connections and optional transactions.
- Check provider-specific mapping requirements and limitations before generating code.

## Dependency injection

- Use `AJDBLib.Core.DependencyInjection` together with the matching provider package when using the provided DI registrations.
- Provider registration methods such as `UseSqlServer`, `UsePostgreSql`, `UseMySql`, and `UseSqlite` are supplied by their respective provider packages.
- The documented registration uses scoped connection and `DbClient` lifetimes. The DI container owns and disposes the connection; `DbClient` does not.
- Verify the exact registration API and package references for the installed version.

## Avoid these mistakes

- Do not introduce LINQ translation, entity tracking, migrations, or repository abstractions as if they were built-in AJDBLIB features.
- Do not add repositories solely to wrap each `DbClient` method.
- Do not put provider-specific dependencies or SQL APIs into Core.
- Do not assume raw SQL is rewritten for another provider.
- Do not concatenate untrusted values into SQL.
- Do not assume a borrowed connection is disposed by `DbClient`.
- Do not assume all query shapes support automatic paging.
- Do not claim unsupported behavior or tests that were not verified.

## Source-of-truth and version checks

When information conflicts, use this order:

1. Public API and implementation for the exact package version in use.
2. Tests that exercise that behavior.
3. Current package README and official documentation.
4. This skill.

This skill is a usage guide, not a substitute for version-specific API reference. Confirm exact signatures and behavior against the version installed by the application.

Official documentation: https://adrian1612.github.io/AJDBLIB.CORE.SITE/
Core NuGet package: https://www.nuget.org/packages/AJDBLib.Core/
