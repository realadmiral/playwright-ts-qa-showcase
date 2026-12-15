# Docs match code

Applies to every change to `README.md`, `AI_WORKLOG.md`, `CLAUDE.md`, `generator/README.md`, configs and comments that state a fact about the repository. A stale sentence costs more than a missing one: a reviewer finds it in minutes.

1. **Numbers and names are copied, not remembered:** test counts and titles from `npx playwright test --list`, skill and agent counts from `ls .claude/skills .claude/agents`, commands from `package.json`, projects from `playwright.config.ts`.
2. **After deleting or renaming anything, grep the old name** across `README.md`, `AI_WORKLOG.md`, `CLAUDE.md`, `generator/` and comments. A removal described in the worklog ("unused members removed") is checked by searching for what should be gone.
3. **Claims about how a test starts or ends are checked in the test.** "Login and logout tests start without a session" is true only if each of them calls `test.use(loggedOut)`.
4. **Every claim has a source.** "The requirements say X" needs a quoted source; otherwise rewrite it as a decision of this repository ("two projects, so login is a worker fixture, not a `setup` project").
5. **A bug section matches its test**: the report's Preconditions and Steps, the test's setup and assertions, and the line "Test: …" describe the same scenario.
6. **Before finishing:** run the checks above for each file touched and say in the report which claims were re-verified.
