import os
import unittest
from unittest.mock import patch
import fabrica as f
import mac


class Local(unittest.TestCase):
    def setUp(self):
        self.i = dict(title='Teste',body='Descrever',state='open',labels=[dict(name='ai:local'),dict(name='pilar:projetos')])
        snap = '<!-- pratio-plan '+f.revision(self.i)+' -->\nPlano'
        key = f.hashlib.sha256(snap.encode()).hexdigest()[:16]
        bot = dict(login=f.BOT,id=1)
        user = dict(login='Alorencatto',id=f.OWNER,type='User')
        self.c = [dict(user=bot,body=snap+'\n\n---\nAjuda'),
                  dict(user=user,id=7,created_at=1,updated_at=1,body=f'/aprovar {key} cursor-local'),
                  dict(user=bot,body=f'<!-- pratio-local 7 {key} cursor-local -->\nTexto')]

    def test_ok(self):
        self.assertEqual(mac.validate(self.i,self.c),('cursor-local','Plano','7'))

    def test_edited(self):
        self.c[1]['updated_at']=2
        self.assertIsNone(mac.validate(self.i,self.c))

    def test_stale(self):
        self.i['body']='Mudou'
        self.assertIsNone(mac.validate(self.i,self.c))

    def test_spoof(self):
        self.c[1]['user']['id']=999
        self.assertIsNone(mac.validate(self.i,self.c))

    def test_swap(self):
        self.c[-1]['body']=self.c[-1]['body'].replace('cursor-local','orca-claude')
        self.assertIsNone(mac.validate(self.i,self.c))

    @patch.dict(os.environ,ORCA_REPO_ID='123',PRATIO_MODEL='teste',PRATIO_CLI='agent')
    def test_commands(self):
        for route in f.LOCAL:
            args=mac.command(3,route,'texto')
            if route.startswith('orca'):
                self.assertEqual(args[args.index('--agent')+1],route[5:])
                self.assertIn('id:123',args)
            else:
                self.assertEqual(args[-2:],['--model','teste'])


if __name__=='__main__':
    unittest.main()
