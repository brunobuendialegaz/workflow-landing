#!/bin/sh
# Instala las skills del proyecto desde un commit fijado, en .agents/skills (fuera de git).
# Solo copia texto: no ejecuta nada de los repos descargados.
# Antes de cambiar un commit: escanear con skillspector y pedir visto bueno.
set -eu
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# fetch_skill <nombre> <repo> <commit> <carpeta en el repo> <elementos a copiar...>
fetch_skill() {
  name=$1 repo=$2 commit=$3 path=$4
  shift 4
  git init -q "$tmp/$name"
  git -C "$tmp/$name" fetch -q --depth 1 "https://github.com/$repo" "$commit"
  git -C "$tmp/$name" -c core.hooksPath=/dev/null checkout -q FETCH_HEAD
  rm -rf ".agents/skills/$name"
  mkdir -p ".agents/skills/$name"
  for item in "$@"; do
    cp -R "$tmp/$name/$path/$item" ".agents/skills/$name/"
  done
  # Claude Code busca en .claude/skills; Antigravity y OpenCode, en .agents/skills.
  mkdir -p .claude/skills
  ln -sfn "../../.agents/skills/$name" ".claude/skills/$name"
  echo "instalada: $name@$commit"
}

# Sin scripts/: su motor es un binario que se descarga y corre sin aislamiento.
fetch_skill impeccable pbakaus/impeccable \
  814eac1833422d0d17069e36d81cffcf32acd73e \
  .claude/skills/impeccable SKILL.md reference

fetch_skill web-design-guidelines vercel-labs/agent-skills \
  18e8440f8e9eebe072fe1617bf19af957e942a97 \
  skills/web-design-guidelines SKILL.md references
