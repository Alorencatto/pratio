"""Cliente do Hermes. Nenhuma operação de aprovação, merge ou execução."""
import argparse
import hashlib
import json
import os
import re
import sys
from urllib.request import Request, urlopen

REPO='Alorencatto/pratio'
BASE='https://api.github.com/repos/'+REPO
BOT='github-actions[bot]'
ROUTES=('cloud','cursor-local','orca-claude','orca-codex')


def fetch(path, data=None):
    token = os.getenv('PRATIO_HERMES_TOKEN')
    if not token:
        sys.exit('Configure PRATIO_HERMES_TOKEN no perfil separado do Hermes.')
    req=Request('https://api.github.com/user' if path=='/user' else BASE+path,
                None if data is None else json.dumps(data).encode(),
                {'Authorization':'Bearer '+token,'Content-Type':'application/json'})
    with urlopen(req,timeout=20) as response:
        return json.load(response)


def pages(path):
    for p in range(1,101):
        data=fetch(path+('?' if '?' not in path else '&')+'per_page=100&page='+str(p))
        yield from data
        if len(data)<100:
            return
    sys.exit('Paginação incompleta')


def current(issue,comments):
    labels={l['name'] for l in issue['labels']}
    if (issue['state']!='open' or 'pull_request' in issue or
        not {'pilar:projetos','ai:review-plan'} <= labels or
        labels & {'ai:planning','ai:blocked','ai:pause','ai:running','ai:local'}):
        sys.exit('Não há plano liberado para revisão.')
    rev=hashlib.sha256(json.dumps([issue['title'],issue['body']],ensure_ascii=False).encode()).hexdigest()[:16]
    marker='<!-- pratio-plan '+rev+' -->\n'
    plans=[c for c in comments if c['user']['login']==BOT and c['body'].startswith('<!-- pratio-plan ')]
    if not plans or not plans[-1]['body'].startswith(marker):
        sys.exit('O plano atual não corresponde à issue.')
    snap=plans[-1]['body'].rsplit('\n\n---\n',1)[0]
    return dict(plano=snap[len(marker):],versao=hashlib.sha256(snap.encode()).hexdigest()[:16],
                url=plans[-1]['html_url'])


def main():
    p=argparse.ArgumentParser()
    p.add_argument('acao',choices=['painel','plano','preparar','ajustar','converter','registrar'])
    p.add_argument('numero',type=int,nargs='?')
    p.add_argument('--executor',choices=ROUTES)
    p.add_argument('--versao')
    p.add_argument('--pilar',choices=['comercial','projetos','suporte'])
    p.add_argument('--titulo')
    a=p.parse_args()
    if fetch('/user')['id']==71663475:
        sys.exit('Use uma conta técnica separada da conta de Augusto.')
    if a.acao=='painel':
        return [dict(numero=i['number'],titulo=i['title'],url=i['html_url'],
                     tipo='PR' if 'pull_request' in i else 'issue',
                     labels=[x['name'] for x in i['labels']],atualizado=i['updated_at'])
                for i in pages('/issues?state=open')]
    if a.acao in ('ajustar','converter','registrar'):
        body=sys.stdin.read(9001).strip()
        if not 10<=len(body)<=8000 or re.search(r'(?i)(bearer\s+|postgres(?:ql)?://|github_pat_|ghp_|-----BEGIN .*PRIVATE KEY)',body):
            p.error('Envie 10 a 8000 caracteres sanitizados via entrada padrão.')
        if a.acao=='registrar':
            if not a.pilar or not a.titulo or len(a.titulo)>140:
                p.error('Informe pilar e título curto')
            return fetch('/issues',dict(title=a.titulo,body=body,labels=['pilar:'+a.pilar]))['html_url']
    if not a.numero or a.numero<1:
        p.error('Informe número da issue')
    path='/issues/'+str(a.numero)
    issue=fetch(path)
    if 'pull_request' in issue or issue['state']!='open':
        p.error('Informe issue aberta')
    if a.acao in ('converter','ajustar'):
        prefix='/projeto' if a.acao=='converter' else '/ajustar'
        return fetch(path+'/comments',dict(body=prefix+'\n'+body))['html_url']
    result=current(issue,pages(path+'/comments'))
    if a.acao=='preparar':
        if not a.executor or a.versao!=result['versao']:
            p.error('Apresente novamente a versão vigente e confirme o executor.')
        result['comentario_para_augusto']='/aprovar '+a.versao+' '+a.executor
    return result


if __name__=='__main__':
    print(json.dumps(main(),ensure_ascii=False,indent=2))
