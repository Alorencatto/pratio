import json
import os
import unittest
from unittest.mock import patch
import urllib.error
import orca


SECRET = 'whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw'
URL = 'https://example.invalid/hooks/demo/key'


class TestOrca(unittest.TestCase):
    def setUp(self):
        self.env = patch.dict(os.environ, ORCA_ENABLED='true', ORCA_WEBHOOK_URL=URL, ORCA_WEBHOOK_SECRET='')
        self.env.start()
        self.addCleanup(self.env.stop)

    def test_payload(self):
        corpo = orca.payload(123, 'orca-claude', '0123456789abcdef', 99)
        self.assertEqual(corpo, {
            'event': 'issue.approved',
            'repository': 'Alorencatto/pratio',
            'issue': 123,
            'executor': 'orca-claude',
            'plan_hash': '0123456789abcdef',
            'approval_comment_id': 99,
            'issue_url': 'https://github.com/Alorencatto/pratio/issues/123',
            'base_branch': 'main',
            'execution_id': orca.execution_id(123, 99, '0123456789abcdef'),
        })
        self.assertEqual(corpo['execution_id'], orca.payload(123, 'orca-claude', '0123456789abcdef', 99)['execution_id'])
        self.assertNotEqual(corpo['execution_id'], orca.execution_id(123, 100, '0123456789abcdef'))

    def test_standard_webhooks_vector(self):
        assinatura = orca.assinar(SECRET, 'msg_p5jXN8AQM9LWM0D4loKWxJek', '1614265330', b'{"test": 2432232314}')
        self.assertEqual(assinatura, 'v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=')

    def test_headers_with_secret(self):
        os.environ['ORCA_WEBHOOK_SECRET'] = SECRET
        body = b'{"event":"issue.approved"}'
        headers = orca.cabecalhos(body, 'exec-1', SECRET)
        self.assertEqual(headers['Content-Type'], 'application/json')
        self.assertEqual(headers['webhook-id'], 'exec-1')
        self.assertTrue(headers['webhook-signature'].startswith('v1,'))
        self.assertTrue(headers['webhook-timestamp'].isdigit())

    def test_disabled(self):
        os.environ['ORCA_ENABLED'] = 'false'
        self.assertIn('PRATIO_ORCA_ENABLED', orca.pendencia())

    def test_unconfigured(self):
        os.environ['ORCA_WEBHOOK_URL'] = ''
        self.assertIn('PRATIO_ORCA_WEBHOOK_URL', orca.pendencia())

    def test_invalid_signature_config(self):
        os.environ['ORCA_WEBHOOK_SECRET'] = 'github-adapter-secret'
        self.assertIn('assinatura inválida', orca.pendencia())
        os.environ['ORCA_WEBHOOK_SECRET'] = 'whsec_@@@'
        self.assertIn('assinatura inválida', orca.pendencia())

    def test_reject_http_and_query(self):
        os.environ['ORCA_WEBHOOK_URL'] = 'http://example.invalid/hook'
        self.assertIn('PRATIO_ORCA_WEBHOOK_URL inválida', orca.pendencia())
        os.environ['ORCA_WEBHOOK_URL'] = 'https://example.invalid/hook?token=abc'
        self.assertIn('PRATIO_ORCA_WEBHOOK_URL inválida', orca.pendencia())

    def _abrir(self, status=200, error=None):
        mock = patch('urllib.request.build_opener')
        opener = mock.start().return_value
        self.addCleanup(mock.stop)
        if error:
            opener.open.side_effect = error
        else:
            opener.open.return_value.__enter__.return_value.status = status
        return opener

    def test_dispatch_claude(self):
        opener = self._abrir()
        exec_id = orca.despachar(7, 'orca-claude', '0123456789abcdef', 55)
        req = opener.open.call_args.args[0]
        self.assertEqual(req.get_method(), 'POST')
        self.assertEqual(req.get_header('Content-type'), 'application/json')
        corpo = json.loads(req.data)
        self.assertEqual(corpo['executor'], 'orca-claude')
        self.assertEqual(corpo['execution_id'], exec_id)
        self.assertEqual(opener.open.call_args.kwargs.get('timeout') or opener.open.call_args[1].get('timeout'), orca.TIMEOUT_S)

    def test_dispatch_codex_signed(self):
        os.environ['ORCA_WEBHOOK_SECRET'] = SECRET
        opener = self._abrir()
        orca.despachar(8, 'orca-codex', '0123456789abcdef', 56)
        req = opener.open.call_args.args[0]
        self.assertEqual(json.loads(req.data)['executor'], 'orca-codex')
        self.assertTrue(req.get_header('Webhook-signature').startswith('v1,'))
        self.assertEqual(req.get_header('Webhook-id'), orca.execution_id(8, 56, '0123456789abcdef'))

    def test_http_error(self):
        self._abrir(error=urllib.error.HTTPError(URL, 503, 'no', hdrs=None, fp=None))
        with self.assertRaises(orca.FalhaOrca) as ctx:
            orca.despachar(7, 'orca-claude', '0123456789abcdef', 55)
        self.assertEqual(ctx.exception.codigo, 503)
        self.assertNotIn('example.invalid', str(ctx.exception))
        self.assertNotIn(URL, str(ctx.exception))

    def test_timeout(self):
        self._abrir(error=TimeoutError())
        with self.assertRaises(orca.FalhaOrca) as ctx:
            orca.despachar(7, 'orca-codex', '0123456789abcdef', 55)
        self.assertTrue(ctx.exception.incerto)

    def test_redirect(self):
        self._abrir(error=urllib.error.HTTPError(URL, 302, 'no', hdrs=None, fp=None))
        with self.assertRaises(orca.FalhaOrca) as ctx:
            orca.despachar(7, 'orca-claude', '0123456789abcdef', 55)
        self.assertTrue(ctx.exception.incerto)
        self.assertIn('redirecionamento', str(ctx.exception))

    def test_no_secret_in_success_path(self):
        os.environ['ORCA_WEBHOOK_SECRET'] = SECRET
        opener = self._abrir()
        orca.despachar(7, 'orca-claude', '0123456789abcdef', 55)
        req = opener.open.call_args.args[0]
        self.assertNotIn(SECRET, req.data.decode())
        self.assertNotIn(SECRET, json.dumps(orca.payload(7, 'orca-claude', '0123456789abcdef', 55)))


if __name__ == '__main__':
    unittest.main()
