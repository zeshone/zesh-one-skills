# Characterization and snapshot tests

Read this before refactoring, retargeting (.NET 8 to 10) or replacing code whose behavior consumers depend on. Snapshot tests here are a **characterization/contract tool**; unit tests keep native `Assert` (Rule 15 in `../SKILL.md`).

## 1. Characterization workflow

1. **Pin first.** Before touching the code, write tests that pin the CURRENT behavior and approve today's output even if it looks wrong. The snapshot records what consumers receive now, not what the code should do.
2. **Log, do not fix.** Record suspected bugs separately (issue or notes file) and leave the behavior as is; fixing a bug in the same change as a refactor makes a snapshot diff unreadable.
3. **Refactor with the snapshots unchanged.** Run the suite on the untouched code (green), then change code. Any `*.received.*` file that appears is a behavior change.
4. **A snapshot change is a behavior change.** Accept it only with explicit approval for that specific diff (for example a contract change the owner approved), in its own commit, never as a bulk "accept all".
5. Characterize at the boundary consumers see (HTTP endpoint, CLI output, file written), not at private methods, and cover the input variants the code actually branches on.

## 2. Verify with xUnit

- Packages: `Verify.XunitV3` for xUnit v3 (listed in the Verify readme) and `Verify.Xunit` for xUnit v2 (published on NuGet). This skill's baseline is xUnit 2.9.x, so use the v2 package unless the test project is already on v3. Pin the exact versions in `Directory.Packages.props`; confirm the supported xUnit range on the package's NuGet page.
- **Approval first.** Packages are installed only with explicit user approval. Verify is open source, but its readme states that versions released after 1 September 2026 carry an Open Source Maintenance Fee for revenue-generating organizations and government agencies: read the `Open Source Maintenance Fee` section and `docs/maintenance-fee.md` in the Verify repository and have the owner confirm the license position before adding it. If they decline, characterize with a hand-written golden file and `Assert.Equal` on the raw string instead.
- Usage: `await Verify(value);` in a normal `[Fact]`; the snapshot lives beside the test as `<Class>.<Method>.verified.txt`.
- Commit `*.verified.*`; add `*.received.*` to `.gitignore`. Review every `*.verified.*` diff in the pull request like source code.
- Non-interactive runs (agents, services, scripted runs): Verify launches a diff tool on mismatch. Set the environment variable `DiffEngine_Disabled=true` (or `DiffRunner.Disabled = true` in code) as documented by DiffEngine, so a failing test fails fast without opening a window.
- Static settings (scrubbers, plugins) go in one `[ModuleInitializer]` method in the test project, e.g. `VerifierSettings.AddScrubber(...)`.

## 3. Byte-identical HTTP contract snapshots

Run the real pipeline: `WebApplicationFactory<Program>` plus the existing Testcontainers PostgreSQL collection fixture (Rules 2, 4, 8, 9 in `../SKILL.md`). Never use EF InMemory and never call `MigrateAsync()` at startup; apply the schema through the fixture.

Snapshot exactly these three things:

1. the **status code**;
2. the **headers** that are part of the contract (for example `Content-Type`, `Location`, `ETag`, `Cache-Control`), not every transport header;
3. the **RAW response body string** from `ReadAsStringAsync()`.

Snapshot the raw string, not a deserialized-then-re-serialized object: re-serializing hides property order, casing, null handling and number formatting changes that break a byte-identical contract.

```csharp
[Collection(nameof(PostgresCollection))]
public class OrdersContractTests(PostgresFixture db, ApiFactory factory)
{
    [Fact]
    public async Task GetOrder_KnownId_MatchesContractSnapshot()
    {
        var client = factory.WithDatabase(db.ConnectionString).CreateClient();
        await db.SeedAsync("orders-baseline.sql");

        using var response = await client.GetAsync("/orders/1001");
        var body = await response.Content.ReadAsStringAsync();

        // Scrubbers in this test: ScrubReplace(traceId) only. Update this line when adding one.
        var traceId = response.Headers.GetValues("X-Trace-Id").Single(); // header exposed by this API
        var settings = new VerifySettings();
        settings.ScrubReplace(traceId, "{trace-id}");

        await Verify($"{(int)response.StatusCode}\n{response.Content.Headers.ContentType}\n\n{body}", settings);
    }
}
```

(`ApiFactory`, `PostgresFixture` and `WithDatabase` are the project's existing fixtures; this skill does not authorize adding a server or database.)

### Scrubbing rules

- Scrub only values proven volatile and documented as such: timestamps, generated ids, trace ids. Everything else stays in the snapshot.
- Use the narrowest scrubber (`ScrubReplace` for one known value over a pattern over a whole-line scrubber) and scope it to the one test.
- Always list every scrubber in the test (comment or a named helper), so a reviewer sees what is hidden from the contract.
- Prefer controlling the source (`FakeTimeProvider`, seeded deterministic ids) over scrubbing it.
- Verify sanitizes Guids and dates by default in serialized data (documented in `guids.md` and `dates.md` in the Verify docs); on raw text, confirm what is replaced by reading the first `*.received.*` file. Never let a default hide a value the consumer parses.

## 4. Relation to the OpenAPI diff

These snapshots are the **consumer contract** tests: they pin the bytes an existing consumer gets. They complement, and do not replace, the build-to-build OpenAPI breaking-change diff in [`../../api-rest-minimal-apis/references/contract-diff.md`](../../api-rest-minimal-apis/references/contract-diff.md), which compares schemas but not serialization details or values. Run both for a contract that must stay byte-identical.

## Sources

- Verify: https://github.com/VerifyTests/Verify (readme, scrubbers, guids, dates, maintenance fee docs)
- DiffEngine (disable the diff tool): https://github.com/VerifyTests/DiffEngine
- Adapted from: [codewithmukesh/dotnet-agent-kit testing](https://github.com/codewithmukesh/dotnet-agent-kit/tree/8a45240877e59bba6420a6d03992f5893d52ccfd/skills/testing) (MIT)
