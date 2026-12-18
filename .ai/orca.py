"""Integração nativa com o webhook do Orca. Sem polling e sem credencial no código."""
import base64
import hashlib
import hmac
import json
import os
import time
import uuid
from urllib.parse import urlsplit
import urllib.error
import urllib.request

REPO = 'Alorencatto/pratio'
EVENTO = 'issue.approved'
BASE_BRANCH = 'main'
TIMEOUT_S = 20
ROTAS = {
    'orca-claude': ('claude', 'Claude Code'),
    'orca-codex': ('codex', 'Codex'),
}
CAMPOS = (
    'event', 'repository', 'issue', 'executor', 'plan_hash',
    'approval_comment_id', 'issue_url', 'base_branch', 'execution_id',
)


class FalhaOrca(RuntimeError):
    """Falha sanitizada. Nunca carrega URL, chave ou corpo da resposta."""

    def __init__(self, mensagem, incerto=False, codigo=None):
        super().__init__(mensagem)
        self.incerto = incerto
        self.codigo = codigo


class SemRedirecionamento(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def agente(rota):
    if rota not in ROTAS:
        raise FalhaOrca('Executor Orca desconhecido.')
    return ROTAS[rota]


def execution_id(issue, comentario, plano):
    return str(uuid.uuid5(
        uuid.NAMESPACE_URL,
        f'https://github.com/{REPO}/issues/{int(issue)}/approvals/{int(comentario)}/{plano}',
    ))


def payload(issue, executor, plan_hash, approval_comment_id):
    n = int(issue)
    cid = int(approval_comment_id)
    if n < 1 or cid < 1:
        raise FalhaOrca('Identificadores da aprovação inválidos.')
    if executor not in ROTAS:
        raise FalhaOrca('Executor Orca desconhecido.')
    if not isinstance(plan_hash, str) or len(plan_hash) != 16 or any(c not in '0123456789abcdef' for c in plan_hash):
        raise FalhaOrca('Hash do plano inválido.')
    corpo = {
        'event': EVENTO,
        'repository': REPO,
        'issue': n,
        'executor': executor,
        'plan_hash': plan_hash,
        'approval_comment_id': cid,
        'issue_url': f'https://github.com/{REPO}/issues/{n}',
        'base_branch': BASE_BRANCH,
        'execution_id': execution_id(n, cid, plan_hash),
    }
    if tuple(corpo) != CAMPOS:
        raise FalhaOrca('Contrato do payload incompleto.')
    return corpo


def pendencia():
    if os.getenv('ORCA_ENABLED') != 'true':
        return ('Orca desabilitado. Defina a variável de Actions PRATIO_ORCA_ENABLED como true '
                'depois de configurar o webhook.')
    url = (os.getenv('ORCA_WEBHOOK_URL') or '').strip()
    if not url:
        return ('Webhook do Orca não configurado. Defina o secret PRATIO_ORCA_WEBHOOK_URL '
                'com a URL copiada em Copy URL no cartão da automação.')
    try:
        _url(url)
        _segredo(os.getenv('ORCA_WEBHOOK_SECRET') or '')
    except FalhaOrca as err:
        return str(err)
    return None


def _url(url):
    partes = urlsplit(url)
    if (partes.scheme != 'https' or not partes.hostname or partes.username or partes.password
            or partes.query or partes.fragment or ' ' in url):
        raise FalhaOrca(
            'PRATIO_ORCA_WEBHOOK_URL inválida. Use a URL HTTPS copiada em Copy URL, '
            'com a chave no caminho e sem query string.')
    return url


def _segredo(secret):
    secret = secret.strip()
    if not secret:
        return ''
    if not secret.startswith('whsec_'):
        raise FalhaOrca(
            'Configuração de assinatura inválida. O Orca deve usar Sender Standard Webhooks '
            'e PRATIO_ORCA_WEBHOOK_SECRET no formato whsec_. Outros adapters não são suportados.')
    try:
        chave = base64.b64decode(secret[6:], validate=True)
    except Exception:
        raise FalhaOrca('Configuração de assinatura inválida. O secret Standard Webhooks não é Base64 válido.') from None
    if not 24 <= len(chave) <= 64:
        raise FalhaOrca('Configuração de assinatura inválida. O secret Standard Webhooks tem tamanho inesperado.')
    return secret


def assinar(secret, msg_id, timestamp, body):
    chave = base64.b64decode(_segredo(secret)[6:], validate=True)
    mensagem = f'{msg_id}.{timestamp}.'.encode() + body
    digest = hmac.new(chave, mensagem, hashlib.sha256).digest()
    return 'v1,' + base64.b64encode(digest).decode()


def cabecalhos(corpo_bytes, exec_id, secret):
    headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'webhook-id': exec_id,
    }
    if secret:
        ts = str(int(time.time()))
        headers['webhook-timestamp'] = ts
        headers['webhook-signature'] = assinar(secret, exec_id, ts, corpo_bytes)
    return headers


def despachar(issue, executor, plan_hash, approval_comment_id):
    falta = pendencia()
    if falta:
        raise FalhaOrca(falta)
    url = _url(os.environ['ORCA_WEBHOOK_URL'].strip())
    secret = _segredo(os.getenv('ORCA_WEBHOOK_SECRET') or '')
    corpo = payload(issue, executor, plan_hash, approval_comment_id)
    bruto = json.dumps(corpo, ensure_ascii=False, separators=(',', ':')).encode()
    req = urllib.request.Request(url, bruto, cabecalhos(bruto, corpo['execution_id'], secret), method='POST')
    try:
        with urllib.request.build_opener(SemRedirecionamento).open(req, timeout=TIMEOUT_S) as resp:
            status = getattr(resp, 'status', None) or resp.getcode()
            if 300 <= status < 400:
                raise FalhaOrca('Webhook do Orca recusou redirecionamento.', incerto=True, codigo=status)
            if not 200 <= status < 300:
                raise FalhaOrca(f'Webhook do Orca respondeu HTTP {status}.', codigo=status)
    except FalhaOrca:
        raise
    except urllib.error.HTTPError as err:
        codigo = err.code
        if 300 <= codigo < 400:
            raise FalhaOrca('Webhook do Orca recusou redirecionamento.', incerto=True, codigo=codigo) from None
        raise FalhaOrca(f'Webhook do Orca respondeu HTTP {codigo}.', codigo=codigo) from None
    except TimeoutError:
        raise FalhaOrca('Timeout ao acionar o webhook do Orca. Resultado incerto.', incerto=True) from None
    except urllib.error.URLError as err:
        if isinstance(err.reason, TimeoutError) or 'timed out' in str(err.reason).lower():
            raise FalhaOrca('Timeout ao acionar o webhook do Orca. Resultado incerto.', incerto=True) from None
        raise FalhaOrca('Falha de conexão com o webhook do Orca. Resultado incerto.', incerto=True) from None
    except Exception:
        raise FalhaOrca('Falha ao acionar o webhook do Orca. Resultado incerto.', incerto=True) from None
    return corpo['execution_id']


def mensagem_sucesso(executor, plan_hash):
    _, nome = agente(executor)
    return (
        'Demanda aprovada e encaminhada ao Orca.\n\n'
        f'Executor: {nome}\n'
        f'Plano aprovado: {plan_hash}\n'
        'Status: aguardando início do desenvolvimento.'
    )


def mensagem_falha(err):
    detalhe = str(err) if isinstance(err, FalhaOrca) else 'falha de conexão'
    incerto = isinstance(err, FalhaOrca) and err.incerto
    extra = (' O resultado é incerto: confira as chamadas do webhook e uma eventual execução no Orca '
             'antes de qualquer nova tentativa.') if incerto else (
             ' Confira a configuração e o estado no Orca antes de retirar as travas.')
    return f'Falha ao encaminhar a demanda ao Orca ({detalhe}).{extra} Nenhum outro executor foi iniciado.'
