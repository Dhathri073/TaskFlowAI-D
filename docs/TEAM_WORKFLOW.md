# Team Workflow

## Clone and prepare

Clone the GitHub repository, enter the project folder, and read `PROJECT_GUIDELINES.md` and `INTEGRATION_CONTRACTS.md` before editing. Set up Python, Node.js, and (optionally) Ollama using the root README. Do not put credentials or real user data in the repository.

```powershell
git clone <repository-url>
cd TaskFlow-AI
git switch main
git pull
```

## Branch ownership

Create one working branch per member:

```powershell
git switch -c feature/ai-agent-planner
```

Suggested branches: `feature/ai-agent-planner`, `feature/task-calendar`, `feature/email-notes`, `feature/memory-reminders`, and `feature/ui-integration-testing`. Stay within the owned directories listed in `PROJECT_GUIDELINES.md`. Check with affected owners before changing shared API, database, app startup, or contracts.

## Commit, push, and review

Use small commits with conventional prefixes, for example `feat(tasks): add task schema` or `docs: clarify approval lifecycle`.

```powershell
git add <files-you-own>
git commit -m "feat(tasks): add task schema"
git push -u origin feature/task-calendar
```

Open a pull request from your feature branch to `main`. Describe behavior, tests, and contract/schema changes; request review from affected module owners. Resolve review feedback and wait for checks before merge. Do not push directly to `main`, force-push shared branches, or commit secrets/local databases.

## Integration owner

Member 5 coordinates backend entrypoint, API registration, shared DB/config, frontend integration, integration tests, and final merges. Module owners retain their own service behavior and unit tests. Merge small independent pull requests frequently; merge dependent work only after its contract is agreed and available. Validate the full demo and both approval-gated action flows before presenting.

