# Robustness demo — the case contradicts the app

**Input:** [testcase.md](testcase.md) (expects "Password is **mandatory**"; the app says "required") · **Raw output:** [raw.spec.ts](raw.spec.ts)

The pipeline did not bend the expectation:
- the model kept the case's wording and reported `expectation_conflict`: the wording differs from the repository's known message (`loginErrors.passwordRequired`), and it could not confirm which one the app uses because the error is not visible in the default state;
- the test failed on the live app: `Expected: "Epic sadface: Password is mandatory"` / `Received: "Epic sadface: Password is required"`;
- the pipeline **did not** start a repair round — it stopped, because changing the expectation to make the test pass would hide a wrong case or a real bug.

The file was removed from `generator/generated/` afterwards so it does not break the generated suite.

The only hand edit to `raw.spec.ts`: the first-line header path was replaced by the path of the case inside the repository (the case was originally run from a scratch folder).

There is no `run.md` here: this run was made before the script wrote per-case reports.
