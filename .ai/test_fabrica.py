import os
import unittest
from unittest.mock import patch
import fabrica as f


class Test(unittest.TestCase):
    def setUp(self):
        self.i = dict(number=3, title='Ficha', body='Exibir totais', state='open',
                      labels=[dict(name='pilar:projetos')])
        self.messages = []
        self.children = []
        self.pr = []
        def gh(path, data=None, method=None):
            path = path.split("?")[0]
            if path == '/issues/4':
                return dict(self.i, number=4, labels=[dict(name='pilar:projetos')],body='Resumo sem dados pessoais')
            if path == '/issues':
                self.children.append(data)
                return {'number': 4}
            if path.endswith('/comments'):
                if data:
                    self.messages.append(dict(body=data['body'], user=dict(login=f.BOT,id=41898282)))
                return self.messages
            if path.endswith('/timeline'):
                return self.pr
            if method == 'DELETE':
                self.i['labels'].remove(dict(name=path.split('/')[-1]))
            elif path.endswith('/labels'):
                for label in data['labels']:
                    if dict(name=label) not in self.i['labels']:
                        self.i['labels'].append(dict(name=label))
            return self.i
        for mock in [patch.object(f,'gh',gh),patch.dict(os.environ,PLANNER='',GROK_ID='',HERMES_ID='',OPENBOT_ID='',ENABLED='true',CURSOR_KEY='fake',
                     ORCA_ENABLED='true',ORCA_WEBHOOK_URL='https://example.invalid/hook',ORCA_WEBHOOK_SECRET=''),
                     patch.object(f,'request'), patch.object(f.orca,'despachar',return_value='exec')]:
            started = mock.start()
            self.addCleanup(mock.stop)
            if getattr(mock, 'attribute', None) == 'request':
                self.api = started
            if getattr(mock, 'attribute', None) == 'despachar':
                self.orca = started
        self.go()
        self.cmd = self.messages[-1]['body'].split(chr(96))[-2]

    def go(self, cmd=None, actor=f.OWNER):
        e = dict(issue=self.i)
        if cmd:
            e['comment'] = dict(id=123,body=cmd,user=dict(id=actor,type='User'))
        f.run(e)

    def enable(self):
        os.environ.update(GROK_ID='55',HERMES_ID='44',GROK_URL='https://example.invalid/webhook',GROK_TOKEN='mock')
        self.i['user']={'id':f.OWNER}
        mock=patch('urllib.request.build_opener')
        self.opener=mock.start().return_value
        self.addCleanup(mock.stop)
        self.opener.open.return_value.__enter__.return_value.status=200
        self.go('/ajustar\nIncluir teste de isolamento',44)
        return self.messages[-1]['body'].split()[2]

    def open_request(self):
        os.environ.update(PLANNER='openbot',OPENBOT_ID='66',GROK_ID='55',HERMES_ID='44')
        with patch('urllib.request.build_opener') as hook:
            self.go('/ajustar\nVerificar impacto nos custos',44)
            hook.assert_not_called()
        return self.messages[-1]['body'].split()[2]

    def test_openbot_flow(self):
        import openbot
        ticket=self.open_request()
        job=openbot.task(self.i,self.messages,66)
        self.assertEqual(job['ticket'],ticket)
        self.assertIn('custos',job['ajuste'])
        proposal='/proposta '+ticket+'\n'+'Preparar uma ficha com testes de custos por papel.'
        self.go(proposal,55)
        self.assertIn(dict(name='ai:planning'),self.i['labels'])
        self.go(proposal,66)
        self.assertNotIn(dict(name='ai:planning'),self.i['labels'])
        cmd=self.messages[-1]['body'].split(chr(96))[-2]
        self.go(cmd,66)
        self.api.assert_not_called()
        self.go(cmd)
        self.api.assert_called_once()

    def test_changed_provider(self):
        ticket=self.open_request()
        os.environ['PLANNER']='grokbot'
        for actor in [55,66]:
            self.go('/proposta '+ticket+'\n'+'a'*50,actor)
        self.assertIn(dict(name='ai:planning'),self.i['labels'])

    def test_openbot_duplicate(self):
        import openbot
        ticket=self.open_request()
        self.messages.append(dict(user=dict(login='planner',id=66),body='/proposta '+ticket+'\n'+'a'*60))
        self.assertIsNone(openbot.task(self.i,self.messages,66))

    def test_openbot_pause(self):
        import openbot
        self.open_request()
        self.i['labels'].append(dict(name='ai:pause'))
        self.assertIsNone(openbot.task(self.i,self.messages,66))

    def test_manual_explicit(self):
        os.environ.update(PLANNER='manual',GROK_ID='55',OPENBOT_ID='66')
        self.go('/planejar')
        self.assertTrue(self.messages[-1]['body'].startswith('<!-- pratio-plan '))

    def test_wrong_owner(self):
        os.environ.update(PLANNER='openbot',OPENBOT_ID=str(f.OWNER))
        with self.assertRaises(ValueError):
            self.go('/planejar')

    def test_webhook(self):
        import json
        from hermes.scripts import pratio
        ticket=self.enable()
        req=self.opener.open.call_args.args[0]
        self.assertEqual(json.loads(req.data),dict(repo=f.REPO,issue=3,ticket=ticket))
        self.go('/proposta '+ticket+'\n'+'Plano completo com isolamento e testes de integração.',55)
        self.messages[-1]['html_url']='https://example.invalid'
        current=pratio.current(self.i,self.messages)
        self.assertIn('isolamento',current['plano'])
        self.go('/aprovar '+current['versao']+' orca-claude')
        self.assertIn(dict(name='ai:local'),self.i['labels'])
        self.orca.assert_called_once()
        self.assertIn('encaminhada ao Orca', self.messages[-1]['body'])

    def test_late(self):
        old=self.enable()
        self.go('/ajustar\nMais detalhes',44)
        self.go('/proposta '+old+'\n'+'x'*90,55)
        self.assertIn(dict(name='ai:planning'),self.i['labels'])
        self.go(self.cmd)
        self.api.assert_not_called()

    def test_actors(self):
        key=self.enable()
        for actor in (44,55,99):
            self.go(self.cmd,actor)
        self.go('/proposta '+key+'\n'+'x'*90,44)
        self.assertIn(dict(name='ai:planning'),self.i['labels'])
        self.api.assert_not_called()

    def test_replay(self):
        key=self.enable()
        self.go('/proposta '+key+'\n'+'x'*90,55)
        count=len(self.messages)
        self.go('/proposta '+key+'\n'+'y'*90,55)
        self.assertEqual(len(self.messages),count)

    def test_bad_hook(self):
        self.enable()
        self.opener.open.side_effect=TimeoutError()
        with self.assertRaises(RuntimeError):
            self.go('/planejar')
        self.assertIn(dict(name='ai:planning'),self.i['labels'])
        self.api.assert_not_called()

    def test_local(self):
        self.go(self.cmd.replace('cloud','orca-codex'))
        self.assertIn(dict(name='ai:local'),self.i['labels'])
        self.api.assert_not_called()
        self.orca.assert_called_once()
        self.assertEqual(self.orca.call_args.args[1], 'orca-codex')
        self.assertIn('Executor: Codex', self.messages[-1]['body'])

    def test_orca_claude(self):
        self.go(self.cmd.replace('cloud','orca-claude'))
        self.orca.assert_called_once()
        self.assertEqual(self.orca.call_args.args[1], 'orca-claude')
        self.assertIn('Executor: Claude Code', self.messages[-1]['body'])
        self.assertIn('aguardando início do desenvolvimento', self.messages[-1]['body'])
        self.api.assert_not_called()

    def test_cursor_local(self):
        self.go(self.cmd.replace('cloud','cursor-local'))
        self.assertIn(dict(name='ai:local'),self.i['labels'])
        self.orca.assert_not_called()
        self.api.assert_not_called()
        self.assertIn('Não há executor nativo configurado', self.messages[-1]['body'])

    def test_orca_disabled(self):
        os.environ['ORCA_ENABLED'] = 'false'
        self.go(self.cmd.replace('cloud','orca-claude'))
        self.orca.assert_not_called()
        self.assertIn(dict(name='ai:review-plan'), self.i['labels'])
        self.assertIn('PRATIO_ORCA_ENABLED', self.messages[-1]['body'])

    def test_orca_unconfigured(self):
        os.environ['ORCA_WEBHOOK_URL'] = ''
        self.go(self.cmd.replace('cloud','orca-codex'))
        self.orca.assert_not_called()
        self.assertIn('PRATIO_ORCA_WEBHOOK_URL', self.messages[-1]['body'])

    def test_orca_http_error(self):
        self.orca.side_effect = f.orca.FalhaOrca('Webhook do Orca respondeu HTTP 500.', codigo=500)
        with self.assertRaises(f.orca.FalhaOrca):
            self.go(self.cmd.replace('cloud','orca-claude'))
        self.assertIn(dict(name='ai:blocked'), self.i['labels'])
        self.assertIn(dict(name='ai:local'), self.i['labels'])
        self.assertNotIn('example.invalid', self.messages[-1]['body'])
        self.api.assert_not_called()

    def test_orca_timeout(self):
        self.orca.side_effect = f.orca.FalhaOrca('Timeout ao acionar o webhook do Orca. Resultado incerto.', incerto=True)
        with self.assertRaises(f.orca.FalhaOrca):
            self.go(self.cmd.replace('cloud','orca-codex'))
        self.assertIn('Resultado incerto', self.messages[-1]['body'])
        self.assertIn(dict(name='ai:blocked'), self.i['labels'])

    def test_orca_duplicate(self):
        cmd = self.cmd.replace('cloud','orca-claude')
        self.go(cmd)
        self.go(cmd)
        self.orca.assert_called_once()

    def test_orca_unauthorized(self):
        self.go(self.cmd.replace('cloud','orca-claude'), 2)
        self.orca.assert_not_called()

    def test_orca_bad_hash(self):
        self.go('/aprovar 0000000000000000 orca-claude')
        self.orca.assert_not_called()

    def test_orca_stale(self):
        self.i['body'] = 'nova versão'
        self.go(self.cmd.replace('cloud','orca-claude'))
        self.orca.assert_not_called()

    def test_orca_closed(self):
        self.i['state'] = 'closed'
        self.go(self.cmd.replace('cloud','orca-claude'))
        self.orca.assert_not_called()

    def test_orca_pr(self):
        self.pr.append(dict(source=dict(issue=dict(pull_request={'url':'x'},state='open'))))
        self.go(self.cmd.replace('cloud','orca-claude'))
        self.orca.assert_not_called()

    def test_orca_bad_secret(self):
        os.environ['ORCA_WEBHOOK_SECRET'] = 'nao-e-standard-webhooks'
        self.go(self.cmd.replace('cloud','orca-claude'))
        self.orca.assert_not_called()
        self.assertIn('assinatura inválida', self.messages[-1]['body'])

    def test_unknown(self):
        self.go(self.cmd.replace('cloud','other'))
        self.api.assert_not_called()

    def test_once(self):
        self.go(self.cmd)
        self.go(self.cmd)
        self.api.assert_called_once()
        data = self.api.call_args.args[2]
        self.assertTrue(data['autoCreatePR'])
        self.assertFalse(data['workOnCurrentBranch'])
        self.assertIn('Exibir totais',data['prompt']['text'])

    def test_unauthorized(self):
        self.go(self.cmd,2)
        self.api.assert_not_called()

    def test_edit(self):
        self.i['body']='nova versão'
        self.go(self.cmd)
        self.api.assert_not_called()

    def test_revision(self):
        self.go('/plano\n' + 'Plano revisado incluindo validação de custos e testes específicos.')
        self.go(self.cmd)
        self.api.assert_not_called()

    def test_disabled(self):
        os.environ['ENABLED']='false'
        self.go(self.cmd)
        self.api.assert_not_called()

    def test_pr(self):
        self.pr.append(dict(source=dict(issue=dict(pull_request={'url':'x'},state='open'))))
        self.go(self.cmd)
        self.api.assert_not_called()

    def test_pause(self):
        self.i['labels'].append(dict(name='ai:pause'))
        self.go(self.cmd)
        self.api.assert_not_called()

    def test_error(self):
        self.api.side_effect=TimeoutError
        with self.assertRaises(TimeoutError):
            self.go(self.cmd)
        self.go(self.cmd)
        self.api.assert_called_once()
        self.assertIn(dict(name='ai:blocked'),self.i['labels'])

    def test_origin(self):
        for name in ('comercial','suporte'):
            self.i['labels']=[dict(name='pilar:'+name)]
            self.go(self.cmd)
            self.go('/projeto\nResumo sem dados pessoais')
            self.go('/projeto\nResumo sem dados pessoais')
        self.assertEqual(len(self.children),2)
        self.api.assert_not_called()


if __name__=='__main__':
    unittest.main()
