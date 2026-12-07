# -*- coding: utf-8 -*-
"""Shared helpers for API error responses."""

from __future__ import annotations

from typing import Any

from fastapi import HTTPException
from fastapi.responses import JSONResponse


def error_body(error: str, message: str, *, detail: Any = None) -> dict[str, Any]:
    body: dict[str, Any] = {
        "error": error,
        "message": message,
    }
    if detail is not None:
        body["detail"] = detail
    return body


def api_error(status_code: int, error: str, message: str, *, detail: Any = None) -> HTTPException:
    return HTTPException(
        status_code=status_code,
        detail=error_body(error, message, detail=detail),
    )


def error_json_response(status_code: int, error: str, message: str, *, detail: Any = None) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content=error_body(error, message, detail=detail),
    )


def unsupported_market_error(code: str, message: str | None = None) -> HTTPException:
    """HTTP 400 for a mainland A-share code (``error_code`` ``unsupported_market_cn``).

    The body keeps the shared ``error``/``message`` shape and also carries
    ``error_code`` so clients can branch on it explicitly. ``message`` overrides
    the default code-based text (e.g. for a retired ``cn`` portfolio account).
    """
    from src.services.market_symbol_utils import (
        UNSUPPORTED_MARKET_CN_ERROR_CODE,
        mainland_a_share_rejection_message,
    )

    body = error_body(
        UNSUPPORTED_MARKET_CN_ERROR_CODE, message or mainland_a_share_rejection_message(code)
    )
    body["error_code"] = UNSUPPORTED_MARKET_CN_ERROR_CODE
    return HTTPException(status_code=400, detail=body)


def reject_mainland_a_share(*codes: Any) -> None:
    """Raise :func:`unsupported_market_error` for the first A-share code given."""
    from src.services.market_symbol_utils import is_mainland_a_share_code

    for code in codes:
        if isinstance(code, str) and is_mainland_a_share_code(code):
            raise unsupported_market_error(code)

