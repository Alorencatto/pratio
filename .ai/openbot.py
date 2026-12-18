"""Fila GitHub para Openbot. A credencial é da identidade técnica do planejador."""
import argparse
import json
import os
import re
import sys
from urllib.request import Request, urlopen
import fabrica as f


def task(i, comments, identity):
    labels={x['name'] for x in i['labels']}
    if ('pull_request' in i or i['state']!='open' or labels & f.PILLARS != {'pilar:projetos'}
        or 'ai:planning' not in labels or labels & {'ai:pause','ai:running','ai:blocked','ai:local'}):
        return
    pending=[c['body'] for c in comments if c['user']['login']==f.BOT
             and c['body'].startswith(('<!-- pratio-openbot ', '<!-- pratio-grok '))]
    if not pending:
        return
    m=re.match(r'<!-- pratio-openbot ([0-9a-f]{16}-[0-9a-f]{12}) -->\n', pending[-1])
    if not m or not m[1].startswith(f.revision(i)+'-'):
        return
    if any(c['user']['id']==identity and c['body'].startswith('/proposta '+m[1]+'\n') for c in comments):
        return
    plans=[c['body'] for c in comments if c['user']['login']==f.BOT and c['body'].startswith('<!-- pratio-plan ')]
    return dict(issue=i['number'],ticket=m[1],titulo=i['title'],descricao=i['body'],
                ajuste=pending[-1].split('\n',2)[-1],anterior=plans[-1].rsplit('\n\n---\n',1)[0] if plans else None)


def main():
    p=argparse.ArgumentParser()
    p.add_argument('acao',choices=['fila','enviar'])
    p.add_argument('numero',nargs='?',type=int)
    p.add_argument('ticket',nargs='?')
    a=p.parse_args()
    token=os.environ['PRATIO_OPENBOT_TOKEN']
    with urlopen(Request('https://api.github.com/user',headers={'Authorization':'Bearer '+token}),timeout=20) as r:
        identity=json.load(r)['id']
    if identity==f.OWNER or str(identity)!=os.environ['PRATIO_OPENBOT_ID']:
        sys.exit('Token não corresponde à conta técnica.')
    os.environ['GH_TOKEN']=token
    if a.acao=='fila':
        issues=f.pages('/issues')
        for i in issues:
            if 'ai:planning' not in {x['name'] for x in i['labels']}:
                continue
            result=task(i,list(f.pages('/issues/%d/comments'%i['number'])),identity)
            if result:
                print(json.dumps(result,ensure_ascii=False))
        return
    if not a.numero or a.numero < 1 or not a.ticket:
        p.error('Informe número e ticket')
    body=sys.stdin.read(18001).strip()
    if not 40 <= len(body) <= 18000:
        p.error('O plano deve ter de 40 a 18000 caracteres')
    path='/issues/'+str(a.numero)
    result=task(f.gh(path),list(f.pages(path+'/comments')),identity)
    if not result or result['ticket']!=a.ticket:
        sys.exit('Pedido substituído, pausado ou já respondido.')
    print(f.gh(path+'/comments',dict(body='/proposta '+a.ticket+'\n'+body))['html_url'])


if __name__=='__main__':
    main()
