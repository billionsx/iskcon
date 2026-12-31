"""Read public source material with a safe HTTP diagnostic; caller owns retries."""
from http.client import responses
from urllib.error import HTTPError
import urllib.request


def read_source(request, *, timeout, operation):
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return response.read()
    except HTTPError as exc:
        # No raw URLs, response payloads or untrusted reason strings in Actions.
        # A status description is enough for public GETs (there is no SQL).
        detail = responses.get(exc.code, "Unknown HTTP status")
        print(f"::error::{operation}: HTTP {exc.code} {detail}")
        exc.close()
        raise HTTPError("", exc.code, detail, {}, None) from None
