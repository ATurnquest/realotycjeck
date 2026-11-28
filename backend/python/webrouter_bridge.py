"""JSON-lines bridge between the TypeScript backend and open-source WebRouter."""

from __future__ import annotations

import json
import re
import sys
from typing import Any

from web_router import WebRouter


def _clean_error(value: object) -> str:
    message = str(value)
    message = re.sub(r"AIza[0-9A-Za-z_-]{20,}", "[REDACTED]", message)
    message = re.sub(r"(?i)(api[_-]?key[=: ]+)[^\s,&]+", r"\1[REDACTED]", message)
    return message[:2000]


def _search(router: WebRouter, request: dict[str, Any]) -> dict[str, Any]:
    response = router.search(
        request["query"],
        provider=request.get("provider"),
        max_results=request.get("maxResults"),
        include_domains=request.get("allowedDomains"),
        exclude_domains=request.get("excludeDomains"),
        timeout=request["timeoutSeconds"],
        data_apis=False,
    )
    return {
        "ok": True,
        "provider": response.provider,
        "requestId": response.request_id,
        "elapsedSeconds": response.elapsed_s,
        "results": [
            {
                "url": item.url,
                "title": item.title,
                "description": item.description,
                "content": item.content,
                "publishedDate": item.published_date,
            }
            for item in response.results
        ],
    }


def _extract(router: WebRouter, request: dict[str, Any]) -> dict[str, Any]:
    response = router.extract(
        request["url"],
        provider=request.get("provider"),
        format="markdown",
        timeout=request["timeoutSeconds"],
        data_apis=False,
    )
    return {
        "ok": True,
        "provider": response.provider,
        "requestId": response.request_id,
        "elapsedSeconds": response.elapsed_s,
        "documents": [
            {
                "url": item.url,
                "title": item.title,
                "content": item.content,
                "format": item.format,
                "publishedDate": item.published_date,
                "statusCode": item.status_code,
            }
            for item in response.documents
        ],
    }


def main() -> int:
    try:
        request = json.loads(sys.stdin.read())
        if not isinstance(request, dict):
            raise ValueError("Bridge input must be a JSON object")
        operation = request.get("operation")
        with WebRouter() as router:
            if operation == "search":
                result = _search(router, request)
            elif operation == "extract":
                result = _extract(router, request)
            else:
                raise ValueError("Unsupported WebRouter bridge operation")
        # ASCII escaping keeps the JSON-lines protocol independent of the
        # Windows console code page; json.loads restores the original text.
        print(json.dumps(result, separators=(",", ":"), ensure_ascii=True))
        return 0
    except Exception as error:  # The TypeScript boundary maps this to an AppError.
        print(
            json.dumps(
                {
                    "ok": False,
                    "error": {
                        "type": type(error).__name__,
                        "message": _clean_error(error),
                        "provider": getattr(error, "provider", None),
                    },
                },
                separators=(",", ":"),
            )
        )
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
