// @clarity-js/agent — the agent as a job of a pipeline: files for GitHub Actions and GitLab CI that run one task
// headless and leave what it changed as a pull request (a merge request), never on the main branch.
//
//   clarity agent ci github [--schedule "0 6 * * 1" --task "…"] [--write]     .github/workflows/clarity-agent.yml
//   clarity agent ci gitlab [--schedule …] [--write]                          .clarity/agent/gitlab-ci.yml (to include)
//
// The provider's key is a secret of the repository, read from the environment; it is in no file. What somebody
// wrote in an issue comment reaches the agent through an environment variable, never as text of the script.

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;

/** A workflow for GitHub Actions. keyEnv: the secret's name (ANTHROPIC_API_KEY). */
export function githubWorkflow({ schedule = null, task = '', model = '', keyEnv = 'ANTHROPIC_API_KEY', allow = ['npm test'], node = 22 } = {}) {
  const allows = allow.map((a) => ` --allow ${JSON.stringify(a)}`).join('');
  return `# Clarity Agent as a job: run it by hand (Actions → Clarity Agent → Run workflow), by a comment that starts
# with "/clarity " on an issue (from somebody who may write to the repository)${schedule ? ', and at set times' : ''}.
# It works on a branch of its own and opens a pull request; it cannot push to the default branch from here.
name: Clarity Agent
on:
  workflow_dispatch:
    inputs:
      task:
        description: What to do
        required: true
  issue_comment:
    types: [created]${schedule ? `\n  schedule:\n    - cron: ${q(schedule)}` : ''}

permissions:
  contents: write
  pull-requests: write
  issues: write

concurrency:
  group: clarity-agent-\${{ github.event.issue.number || github.run_id }}
  cancel-in-progress: false

jobs:
  agent:
    if: >-
      github.event_name != 'issue_comment' ||
      (startsWith(github.event.comment.body, '/clarity ') &&
       contains(fromJSON('["OWNER","MEMBER","COLLABORATOR"]'), github.event.comment.author_association))
    runs-on: ubuntu-latest
    timeout-minutes: 45
    env:
      ${keyEnv}: \${{ secrets.${keyEnv} }}${model ? `\n      CLARITY_MODEL: ${q(model)}` : ''}
      # what was asked, as data: never pasted into a script
      TASK_INPUT: \${{ inputs.task }}
      TASK_COMMENT: \${{ github.event.comment.body }}
      TASK_SCHEDULED: ${q(task)}
      ISSUE: \${{ github.event.issue.number }}
      GH_TOKEN: \${{ github.token }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: ${node}
          cache: npm
      - run: npm ci
      - name: The task
        run: |
          if [ -n "$TASK_INPUT" ]; then printf '%s' "$TASK_INPUT" > "$RUNNER_TEMP/task.txt"
          elif [ -n "$TASK_COMMENT" ]; then printf '%s' "\${TASK_COMMENT#/clarity }" > "$RUNNER_TEMP/task.txt"
          else printf '%s' "$TASK_SCHEDULED" > "$RUNNER_TEMP/task.txt"; fi
          test -s "$RUNNER_TEMP/task.txt"
      - name: Clarity Agent
        id: agent
        run: npx clarity agent --headless --mode auto${allows} --summary "$RUNNER_TEMP/summary.md" --task-file "$RUNNER_TEMP/task.txt"
      - name: A pull request with what it changed
        if: always() && steps.agent.outcome != 'skipped'
        run: |
          cat "$RUNNER_TEMP/summary.md" >> "$GITHUB_STEP_SUMMARY" 2>/dev/null || true
          # (its own notes, .clarity/agent, stay out of the pull request)
          if [ -z "$(git status --porcelain -- . ':(exclude).clarity/agent')" ]; then echo "Nothing changed."; exit 0; fi
          branch="clarity-agent/run-$GITHUB_RUN_ID"
          git config user.name "clarity-agent"
          git config user.email "clarity-agent@users.noreply.github.com"
          git checkout -b "$branch"
          git add -A -- . ':(exclude).clarity/agent'
          git commit -m "Clarity Agent: $(head -c 60 "$RUNNER_TEMP/task.txt" | tr '\\n' ' ')"
          git push origin "$branch"
          gh pr create --head "$branch" --title "Clarity Agent: $(head -c 60 "$RUNNER_TEMP/task.txt" | tr '\\n' ' ')" --body-file "$RUNNER_TEMP/summary.md"
          if [ -n "$ISSUE" ]; then gh issue comment "$ISSUE" --body "Done on branch \\\`$branch\\\`; a pull request is open."; fi
`;
}

/** A job for GitLab CI: run from "Run pipeline" with CLARITY_TASK, from a pipeline schedule, or by a trigger. */
export function gitlabJob({ task = '', model = '', keyEnv = 'ANTHROPIC_API_KEY', allow = ['npm test'], node = 22 } = {}) {
  const allows = allow.map((a) => ` --allow ${JSON.stringify(a)}`).join('');
  return `# Clarity Agent as a job. Add to .gitlab-ci.yml:   include: { local: .clarity/agent/gitlab-ci.yml }
# Run it from Build → Pipelines → Run pipeline with the variable CLARITY_TASK, or from a pipeline schedule
# (Build → Pipeline schedules) that sets CLARITY_TASK. Settings → CI/CD → Variables, masked: ${keyEnv} (the
# provider's key) and CLARITY_PUSH_TOKEN (a project access token that may write to the repository).
# It works on a branch of its own and opens a merge request; it does not push to the default branch.
clarity-agent:
  image: node:${node}
  rules:
    - if: '$CLARITY_TASK && ($CI_PIPELINE_SOURCE == "web" || $CI_PIPELINE_SOURCE == "schedule" || $CI_PIPELINE_SOURCE == "trigger" || $CI_PIPELINE_SOURCE == "api")'
  variables:
    GIT_DEPTH: "0"${model ? `\n    CLARITY_MODEL: ${q(model)}` : ''}${task ? `\n    CLARITY_TASK: ${q(task)}` : ''}
  script:
    - npm ci
    - printf '%s' "$CLARITY_TASK" > /tmp/task.txt
    - npx clarity agent --headless --mode auto${allows} --summary /tmp/summary.md --task-file /tmp/task.txt
  after_script:
    - cat /tmp/summary.md || true
    - if [ -z "$(git status --porcelain -- . ':(exclude).clarity/agent')" ]; then echo "Nothing changed."; exit 0; fi
    - git config user.name "clarity-agent"
    - git config user.email "clarity-agent@noreply.gitlab.com"
    - git checkout -b "clarity-agent/run-$CI_PIPELINE_ID"
    - git add -A -- . ':(exclude).clarity/agent'
    - git commit -m "Clarity Agent, pipeline $CI_PIPELINE_ID"
    - git push -o merge_request.create -o merge_request.title="Clarity Agent, pipeline $CI_PIPELINE_ID" "https://clarity-agent:$CLARITY_PUSH_TOKEN@$CI_SERVER_HOST/$CI_PROJECT_PATH.git" "clarity-agent/run-$CI_PIPELINE_ID"
  artifacts:
    when: always
    paths: [ .clarity/agent/ ]
    expire_in: 1 week
`;
}

export const CI_FILES = { github: '.github/workflows/clarity-agent.yml', gitlab: '.clarity/agent/gitlab-ci.yml' };
