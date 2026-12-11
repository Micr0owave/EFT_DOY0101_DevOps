#!/usr/bin/env bash
# Aplica reglas de proteccion en main/develop via GitHub Rulesets API.
# NO ejecutar automaticamente desde CI; requiere gh autenticado con permisos admin.
set -euo pipefail

REPO="${1:-${GITHUB_REPOSITORY:-Micr0owave/EFT_DOY0101_DevOps}}"

echo "Applying branch protection rulesets to ${REPO}"
echo "Prereq: gh auth login (admin scope) and repo admin permission."

create_ruleset() {
  local branch="$1"
  local name="protect-${branch}"
  echo "==> Creating/updating ruleset ${name} for ${branch}"
  gh api \
    --method POST \
    -H "Accept: application/vnd.github+json" \
    "/repos/${REPO}/rulesets" \
    --input - <<JSON
{
  "name": "${name}",
  "target": "branch",
  "enforcement": "active",
  "conditions": {
    "ref_name": {
      "include": ["refs/heads/${branch}"],
      "exclude": []
    }
  },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "required_linear_history" },
    {
      "type": "pull_request",
      "parameters": {
        "required_approving_review_count": 1,
        "dismiss_stale_reviews_on_push": true,
        "require_code_owner_review": true,
        "require_last_push_approval": false,
        "required_review_thread_resolution": true
      }
    },
    {
      "type": "required_status_checks",
      "parameters": {
        "strict_required_status_checks_policy": true,
        "do_not_enforce_on_create": false,
        "required_status_checks": [
          { "context": "build-test" },
          { "context": "security" },
          { "context": "docker-build" }
        ]
      }
    }
  ],
  "bypass_actors": []
}
JSON
}

for branch in main develop; do
  create_ruleset "$branch"
done

echo "Done. Verify in GitHub -> Settings -> Rules -> Rulesets."
echo "Also configure environment 'production' with required reviewers for deploy-kind."

