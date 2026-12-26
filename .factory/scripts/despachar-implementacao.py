#!/usr/bin/env python3
"""Despacha issue.approved ao Orca no piloto fabrica:* — reutiliza .ai/orca.py sem alterá-lo."""
from __future__ import annotations

import hashlib
import json
import os
import re
import sys
import urllib.error
import urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, os.path.join(ROOT, '.ai'))
import orca  # noqa: E402

REPO = 'Alorencatto/pratio'
OWNER_ID = 71663475
MARCADOR = re.compile(r'<!--\s*fabrica-plan\s+([0-9a-f]{16})\s*-->', re.I)
EXECUTOR_COMENTARIO = re.compile(
    r'(?im)^\s*executor\s*:\s*(orca-claude|orca-codex)\s*$'
)
API = 'https://api.github.com'


class Falha(RuntimeError):
    pass


def env(nome: str) -> str:
    valor = (os.getenv(nome) or '').strip()
    if not valor:
        raise Falha(f'Variável {nome} ausente.')
    return valor


def gh(path: str, method: str = 'GET', body: dict | None = None) -> object:
    token = env('GH_TOKEN')
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(
        f'{API}{path}',
        data=data,
        method=method,
        headers={
            'Accept': 'application/vnd.github+json',
            'Authorization': f'Bearer {token}',
            'X-GitHub-Api-Version': '2022-11-28',
            'User-Agent': 'pratio-fabrica-pessoal',
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            bruto = resp.read()
            return json.loads(bruto.decode()) if bruto else None
    except urllib.error.HTTPError as err:
        raise Falha(f'GitHub HTTP {err.code} em {path}.') from None


def comentar(issue: int, texto: str) -> None:
    gh(f'/repos/{REPO}/issues/{issue}/comments', 'POST', {'body': texto})


def comentarios(issue: int) -> list[dict]:
    itens: list[dict] = []
    page = 1
    while True:
        lote = gh(f'/repos/{REPO}/issues/{issue}/comments?per_page=100&page={page}')
        if not isinstance(lote, list) or not lote:
            break
        itens.extend(lote)
        if len(lote) < 100:
            break
        page += 1
    return itens


def plano_vigente(issue: int) -> tuple[str, int]:
    achados: list[tuple[str, int]] = []
    for c in comentarios(issue):
        corpo = c.get('body') or ''
        m = MARCADOR.search(corpo)
        if m:
            achados.append((m.group(1).lower(), int(c['id'])))
    if not achados:
        raise Falha(
            'Nenhum comentário <!-- fabrica-plan HASH --> encontrado. '
            'Publique o plano na etapa spec antes de aplicar fabrica:implementando.'
        )
    return achados[-1]


def executor_escolhido(issue: int) -> str:
    escolhido = 'orca-claude'
    for c in comentarios(issue):
        user = (c.get('user') or {}).get('id')
        if user != OWNER_ID:
            continue
        m = EXECUTOR_COMENTARIO.search(c.get('body') or '')
        if m:
            escolhido = m.group(1).lower()
    return escolhido


def ja_despachado(issue: int, exec_id: str) -> bool:
    marca = f'<!-- fabrica-orca {exec_id} -->'
    return any(marca in (c.get('body') or '') for c in comentarios(issue))


def main() -> int:
    issue = int(env('ISSUE_NUMBER'))
    actor_id = int(env('ACTOR_ID'))
    label = env('LABEL_NAME')

    if label != 'fabrica:implementando':
        print(f'Ignorado: label {label!r}.')
        return 0
    if actor_id != OWNER_ID:
        print('Ignorado: ator não é o proprietário.')
        return 0

    falta = orca.pendencia()
    if falta:
        comentar(issue, f'{falta} Mantida a label fabrica:implementando; reaprove após configurar.')
        return 1

    try:
        plan_hash, comment_id = plano_vigente(issue)
        executor = executor_escolhido(issue)
        if len(plan_hash) != 16 or any(c not in '0123456789abcdef' for c in plan_hash):
            # reforço; o marcador já exige 16 hex
            plan_hash = hashlib.sha256(plan_hash.encode()).hexdigest()[:16]
        exec_id = orca.execution_id(issue, comment_id, plan_hash)
        if ja_despachado(issue, exec_id):
            comentar(
                issue,
                f'Execução Orca já registrada para este plano (`{plan_hash}`). '
                'Não reenvio. Confira worktree/PR antes de nova tentativa.',
            )
            return 0
        comentar(
            issue,
            f'<!-- fabrica-orca {exec_id} -->\n'
            f'Demanda do piloto encaminhada ao Orca.\n\n'
            f'Executor: {executor}\n'
            f'Plano: `{plan_hash}`\n'
            'Status: aguardando início no bot Pratio Developer.',
        )
        orca.despachar(issue, executor, plan_hash, comment_id)
        comentar(issue, orca.mensagem_sucesso(executor, plan_hash))
        return 0
    except Falha as err:
        comentar(issue, f'Falha no despacho da Fábrica Pessoal ({err}).')
        return 1
    except orca.FalhaOrca as err:
        comentar(issue, orca.mensagem_falha(err))
        return 1


if __name__ == '__main__':
    sys.exit(main())
