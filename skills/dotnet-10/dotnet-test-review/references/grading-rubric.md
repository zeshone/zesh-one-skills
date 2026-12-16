# Test grading rubric

Read when assigning A–F grades. Start every test at A and deduct only for issues observable in the test body or its fixtures. Do not deduct for hypothetical scenarios the production code does not demand.

## Sub-dimensions

### Assertion strength

| Grade | Pattern |
|---|---|
| A | Pins the full promised outcome (structural equality, or related observables such as returned value plus persisted state), or asserts the exact documented exception or `Result` case. |
| B | One clear assertion that verifies the behavior under test. |
| C | Only trivial checks (`Assert.NotNull`, `Assert.True(list.Any())`) or leaves part of the claimed outcome unchecked. |
| D | Tautological assertion (`Assert.Equal(x, x)`) or broad exception type (`Assert.Throws<Exception>`). |
| F | No assertions, or only always-true assertions. |

### Structure

| Grade | Pattern |
|---|---|
| A | Arrange/Act/Assert separated by blank lines, one behavior, body under ~30 lines. |
| B | One mild issue, intent still clear. |
| C | Several behaviors in one test, or interleaved phases. |
| D | Conditional logic drives assertions, or the test depends on another test's state. |
| F | Over ~60 lines covering unrelated behaviors, or shared mutable statics without reset. |

### Anti-pattern hygiene

Critical and high findings set a ceiling (take the worst); each medium finding deducts one level; the result is the worse of the two. Low findings are notes only.

- **Critical**: no assertions or swallowed exceptions (`catch { }`) → F; `Assert.Fail` inside `catch` instead of `Assert.Throws<T>` → D; commented-out assertions → D.
- **High**: `Thread.Sleep` or `Task.Delay` for synchronization → D; `DateTime.Now`/`UtcNow` or unseeded randomness → D; machine-specific paths or hosts → D; EF InMemory standing in for PostgreSQL behavior → D; broad exception assertion → C; over-mocking (more setup than behavior, or verifying call order instead of outcomes) → C; reflection on private members → C.
- **Medium**: name breaks `MethodName_Condition_ExpectedResult`; unexplained magic values; single-behavior test over ~30 lines; assertion messages that repeat the assertion; missing AAA separation in a non-trivial test.
- **Low**: leftover `Console.WriteLine`, unused setup, inconsistent naming with siblings.

## Combination

Convert A=4, B=3, C=2, D=1, F=0. Weighted score = 0.45 × Assertion + 0.30 × Anti-pattern + 0.25 × Structure.

| Score | Grade | Band |
|---|---|---|
| ≥ 3.5 | A | 90–100 |
| ≥ 2.8 | B | 80–89 |
| ≥ 2.0 | C | 70–79 |
| ≥ 1.2 | D | 60–69 |
| < 1.2 | F | 0–59 |

The overall grade is capped at the worst sub-grade: any F sub-grade makes the test F. Apply the cap after the weighted mapping. Report the letter and band.

Use `—` as the grade for Uncertain rows and name the missing evidence.

Adapted from the `dotnet/skills` test-review grading workflow (MIT, .NET Foundation and Contributors) at `39efde2d4369230af3e5f430c8c65d79e5287ea9`, rewritten for xUnit and the house testing rules.
