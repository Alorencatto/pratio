#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
repo=Alorencatto/pratio
owner=Alorencatto
name='Pratio — Fábrica'
existing="$(gh label list -R "$repo" --limit 1000 --json name --jq '.[].name')"
while read -r label color; do
  if ! grep -Fxq "$label" <<< "$existing"; then
    gh label create "$label" --color "$color" -R "$repo"
  fi
done < <(python3 -c 'import json; [print(k,v) for k,v in json.load(open(".ai/labels.json")).items()]')
p="$(gh project list --owner "$owner" --limit 500 --format json --jq '.projects[] | select(.title == "Pratio — Fábrica") | .number')"
if [[ -z "$p" ]]; then
  p="$(gh project create --owner "$owner" --title "$name" --format json --jq .number)"
fi
[[ "$p" =~ ^[0-9]+$ ]] || { echo 'Projeto ambíguo'; exit 1; }
gh project link "$p" --owner "$owner" --repo "$repo"
fields="$(gh project field-list "$p" --owner "$owner" --format json --jq '.fields[].name')"
field(){
  if ! grep -Fxq "$1" <<< "$fields"; then
    gh project field-create "$p" --owner "$owner" --name "$1" --data-type SINGLE_SELECT --single-select-options "$2"
  fi
}
field Pilar 'Comercial,Projetos,Suporte'
field Etapa 'Prospecção,Diagnóstico,Proposta,Follow-up,Triagem,Análise,Plano,Revisão humana,Desenvolvimento,Validação,Bloqueado,Concluído'
field Prioridade 'P0,P1,P2,P3'
field Risco 'Baixo,Médio,Alto,Crítico'
field Executor 'Cursor,Humano'
gh issue list -R "$repo" --state open --limit 500 --json url --jq '.[].url' > "$PWD/.git/fabrica-urls"
while read -r url; do
  gh project item-add "$p" --owner "$owner" --url "$url"
done < "$PWD/.git/fabrica-urls"
echo "https://github.com/users/$owner/projects/$p"
