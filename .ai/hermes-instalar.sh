#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
dest="${HERMES_HOME:-$HOME/.hermes}/skills/pratio-fabrica"
if [ -e "$dest" ]; then echo "Skill existente em $dest. Confira antes de atualizar."; exit 1; fi
mkdir -p "$dest/scripts"
cp hermes/SKILL.md "$dest/"
cp hermes/scripts/pratio.py "$dest/scripts/"
echo "Skill instalada em $dest. Configure PRATIO_HERMES_TOKEN no perfil e abra uma sessão nova."
