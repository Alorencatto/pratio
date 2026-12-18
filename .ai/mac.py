"""LEGADO: consumidor local por polling. O fluxo Orca usa o webhook em .ai/orca.py.

Mantenha este arquivo só por compatibilidade com cursor-local e com aprovações
antigas em ai:local. Não é necessário executá-lo para as rotas orca-claude e
orca-codex. Não substitua este polling por outro monitoramento periódico.
"""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import time
import fabrica as f


def cli(*args):
    return subprocess.check_output(args, text=True).strip()


def validate(issue, comments):
    labels = {x['name'] for x in issue['labels']}
    if (issue['state'] != 'open' or 'pull_request' in issue or 'ai:local' not in labels
            or labels & f.PILLARS != {'pilar:projetos'}
            or labels & {'ai:running','ai:pause','ai:blocked'}):
        return
    plan = result = None
    owners = {}
    for c in comments:
        if c['user']['id'] == f.OWNER and c['user']['type'] == 'User':
            if c['created_at'] == c['updated_at']:
                owners[str(c['id'])] = c['body'].strip()
        if c['user']['login'] != f.BOT:
            continue
        body = c['body']
        if body.startswith('<!-- pratio-plan '):
            plan = body.rsplit('\n\n---\n', 1)[0]
            result = None
            owners.clear()
        m = re.match(r'<!-- pratio-local (\d+) ([a-f0-9]{16}) ([a-z-]+) -->\n',body)
        if not m or not plan:
            continue
        cid,key,route = m.groups()
        marker = '<!-- pratio-plan ' + f.revision(issue) + ' -->\n'
        if (route in f.LOCAL and owners.get(cid) == f'/aprovar {key} {route}'
                and plan.startswith(marker) and hashlib.sha256(plan.encode()).hexdigest()[:16] == key):
            result = route,plan[len(marker):],cid
    return result


def command(n,route,plan):
    prompt = f.instructions(n,plan) + (
        '\nUse a branch de trabalho já criada, valide a base main, faça push dessa branch '
        'e abra um PR com gh pr create --base main incluindo Closes #' + str(n) + '.')
    name = 'pratio-issue-' + str(n)
    if route == 'cursor-local':
        exe = os.getenv('PRATIO_CLI','agent')
        if exe not in ('agent','cursor-agent','grok'):
            raise ValueError('PRATIO_CLI inválido')
        model = os.getenv('PRATIO_MODEL')
        return [exe,'-p',prompt] + (['--model',model] if model else [])
    repo = os.environ['ORCA_REPO_ID']
    if not repo or route not in f.LOCAL:
        raise ValueError('Confira ORCA_REPO_ID e o executor')
    return ['orca','worktree','create','--repo','id:'+repo,'--name',name,
            '--agent',route.split('-')[1],'--prompt',prompt,'--setup','skip','--json']


def tick(active):
    ids = json.loads(cli('gh','issue','list','-R',f.REPO,'--label','ai:local','--json','number'))
    for item in ids:
        n = int(item['number'])
        path = f'/issues/{n}'
        comments = list(f.pages(path + '/comments'))
        job = validate(f.gh(path),comments)
        if not job:
            print('Pendente ou aprovação inválida',n)
            continue
        route,plan,cid = job
        print('Issue',n,route,flush=True)
        if not active:
            continue
        args = command(n,route,plan)
        if not shutil.which(args[0]):
            raise RuntimeError('CLI indisponível: '+args[0])
        root = Path.home()/'.pratio-fabrica'
        root.mkdir(mode=0o700,exist_ok=True)
        lock = root / ('reserva-'+str(n))
        if lock.exists():
            continue
        with lock.open('x') as out:
            out.write(cid)
        f.gh(path+'/labels',{'labels':['ai:running']})
        f.gh(path+'/labels/ai:local',method='DELETE')
        try:
            cwd = None
            if route == 'cursor-local':
                cwd = root / ('issue-'+str(n))
                cli('git','fetch','origin','main')
                cli('git','worktree','add','-b','feat/pratio-issue-'+str(n),str(cwd),'FETCH_HEAD')
                if os.getenv('PRATIO_OPEN_EDITOR') == '1':
                    cli('cursor',str(cwd))
            env = {k:v for k,v in os.environ.items() if k not in ('GH_TOKEN','GITHUB_TOKEN','CURSOR_KEY','CURSOR_API_KEY')}
            if subprocess.run(args,cwd=cwd,env=env).returncode:
                raise RuntimeError('Falha no executor')
            f.gh(path+'/comments',{'body':f'{route} recebeu a tarefa no Mac. Verifique a sessão e o PR. Entrega ainda não validada.'})
        except Exception:
            f.gh(path+'/labels',{'labels':['ai:blocked']})
            raise
        break


if __name__ == '__main__':
    os.chdir(Path(__file__).resolve().parents[1])
    if cli('gh','repo','view','--json','nameWithOwner','--jq','.nameWithOwner').lower()!=f.REPO.lower():
        sys.exit('Execute no clone do Pratio')
    if cli('git','remote','get-url','origin').lower().removesuffix('.git') not in (
            'https://github.com/alorencatto/pratio','git@github.com:alorencatto/pratio'):
        sys.exit('Confira o origin do Pratio')
    active = sys.argv[1:] == ['--executar']
    while True:
        os.environ['GH_TOKEN'] = cli('gh','auth','token')
        tick(active)
        if not active:
            break
        time.sleep(60)
