#!/usr/bin/env bash
set -euo pipefail
repo=Alorencatto/pratio
mode="${1:-}"
case "$mode" in
  openbot|grokbot) ;;
  manual) gh variable set PRATIO_PLANNER -R "$repo" --body manual; exit 0;;
  *) echo "Uso: bash .ai/conectar.sh openbot|grokbot|manual"; exit 2;;
esac
read -rp "Login GitHub técnico de $mode: " grok
read -rp 'Login GitHub técnico do Hermes: ' hermes
for login in "$grok" "$hermes"; do
  [[ "$login" =~ ^[a-zA-Z0-9-]+(\[bot\])?$ ]] || exit 1
done
gid="$(gh api "users/$grok" --jq .id)"
hid="$(gh api "users/$hermes" --jq .id)"
[[ "$gid" =~ ^[0-9]+$ && "$hid" =~ ^[0-9]+$ && "$gid" != "$hid" && "$gid" != 71663475 && "$hid" != 71663475 ]] || { echo 'Use duas identidades técnicas distintas, sem o proprietário.'; exit 1; }
gh variable set PRATIO_HERMES_ID -R "$repo" --body "$hid"
if [[ "$mode" == openbot ]]; then
  gh variable set PRATIO_OPENBOT_ID -R "$repo" --body "$gid"
else
echo 'Cole a URL HTTPS da rotina Grok Bot no prompt oculto'
gh secret set PRATIO_GROK_URL -R "$repo"
echo 'Cole somente a chave do webhook sem Bearer'
gh secret set PRATIO_GROK_TOKEN -R "$repo"
gh variable set PRATIO_GROK_ID -R "$repo" --body "$gid"
fi
gh variable set PRATIO_PLANNER -R "$repo" --body "$mode"
