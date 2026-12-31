"""Offline HTTP diagnostics; no media requests, storage access or live API."""
import io
import unittest
from contextlib import redirect_stdout
from unittest.mock import patch
from urllib.error import HTTPError

if __package__:
    from .source_http import read_source
else:
    from source_http import read_source


class SourceTest(unittest.TestCase):
    def test_bytes_and_timeout(self):
        body = io.BytesIO(b"sample")
        with patch("urllib.request.urlopen", return_value=body) as opened:
            self.assertEqual(read_source("fixture", timeout=60, operation="text"), b"sample")
            opened.assert_called_once_with("fixture", timeout=60)
        self.assertTrue(body.closed)

    def test_http_diagnostic(self):
        for code in (404, 429, 500, 599):
            with self.subTest(code=code):
                body = io.BytesIO(b"private body")
                error = HTTPError("private URL", code, "private reason", {}, body)
                log = io.StringIO()
                with patch("urllib.request.urlopen", side_effect=error), redirect_stdout(log):
                    with self.assertRaises(HTTPError) as caught:
                        read_source("fixture", timeout=90, operation="test")
                self.assertTrue(body.closed)
                self.assertEqual(caught.exception.code, code)
                self.assertIn(f"::error::test: HTTP {code}", log.getvalue())
                self.assertNotIn("private", log.getvalue() + str(caught.exception))
                caught.exception.close()

    def test_non_http_passthrough(self):
        with patch("urllib.request.urlopen", side_effect=TimeoutError("timeout")):
            with self.assertRaises(TimeoutError):
                read_source("fixture", timeout=60, operation="test")


if __name__ == "__main__":
    unittest.main()
