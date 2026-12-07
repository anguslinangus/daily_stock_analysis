# -*- coding: utf-8 -*-
"""Tushare permission-error helpers for the legacy CN screening sources.

Moved out of the deleted ``data_provider/tushare_fetcher.py`` (mainland A-share
data sources were removed). Only ``screening/daily.py`` and
``screening/snapshot.py`` still use these helpers; both CN paths are scheduled
for removal in batch 3 of ``remove-a-share-market``, after which this module
can be deleted.
"""

import hashlib
from typing import Optional, Tuple
from urllib.parse import urlsplit

from data_provider.base import DataFetchError, RateLimitError


_DEFAULT_TUSHARE_PRO_URL = "http://api.tushare.pro"
TUSHARE_PERMISSION_COOLDOWN_SECONDS = 6 * 3600

# Frequency / rate-limit phrases MUST be checked before permission phrases,
# because Tushare's rate-limit message ("抱歉，您每分钟最多访问该接口80次，权限的具体详情访问...")
# also contains the substring "权限".
_RATE_LIMIT_PATTERNS = (
    "每分钟最多访问",
    "每天最多访问",
    "每小时最多访问",
    "每秒最多访问",
    "访问频次",
    "访问频率",
    "调用频次",
    "调用频率",
    "请求过于频繁",
    "超过限制",
    "too many requests",
    "rate limit",
    "rate_limit",
    "quota",
    "配额",
)

_PERMISSION_DENIED_PATTERNS = (
    "没有访问该接口的权限",
    "没有接口访问权限",
    "无接口访问权限",
    "没有该接口的访问权限",
    "暂无访问权限",
    "无访问权限",
    "没有访问权限",
    "权限不足",
    "没有权限",
    "积分不足",
    "所需积分",
    "请先积累积分",
    "您的token不对",
    "无效的token",
    "token无效",
    "token不对",
    "permission denied",
    "insufficient points",
    "unauthorized api",
    "invalid token",
)

_PERMISSION_DENIED_CODES = frozenset({40101, 40203})

class TusharePermissionError(DataFetchError):
    """Raised when a Tushare Pro endpoint is unauthorized or lacks required points."""

    def __init__(
        self,
        api_name: str,
        raw_message: str,
        *,
        code: Optional[int] = None,
    ) -> None:
        self.api_name = str(api_name or "").strip() or "unknown"
        self.raw_message = " ".join(str(raw_message or "").split())
        self.tushare_code = code
        super().__init__(
            f"Tushare 接口 [{self.api_name}] 无访问权限或积分不足: {self.raw_message}"
        )


def is_tushare_permission_message(message: str, *, code: Optional[int] = None) -> bool:
    """Return True when a Tushare response indicates missing endpoint permission or points."""
    text = str(message or "").strip()
    if text and any(pattern in text.lower() for pattern in _RATE_LIMIT_PATTERNS):
        return False
    if code in _PERMISSION_DENIED_CODES:
        return True
    lowered = text.lower()
    if not lowered:
        return False
    return any(pattern in lowered for pattern in _PERMISSION_DENIED_PATTERNS)


def is_tushare_permission_error(exc: BaseException) -> bool:
    """Return True when ``exc`` represents a non-retryable Tushare permission/points error."""
    if isinstance(exc, TusharePermissionError):
        return True
    if isinstance(exc, RateLimitError):
        return False
    code = getattr(exc, "tushare_code", None)
    return is_tushare_permission_message(str(exc), code=code)


def _build_tushare_token_scope(
    token: Optional[str],
    api_url: Optional[str] = None,
) -> Optional[Tuple[str, str]]:
    """Build a non-sensitive ``(normalized_url, token_hash_prefix)`` scope key."""
    cleaned_token = str(token or "").strip()
    if not cleaned_token:
        return None
    normalized_url = (api_url or _DEFAULT_TUSHARE_PRO_URL).strip()
    try:
        url_parts = urlsplit(normalized_url)
    except ValueError:
        # Scope lookup must not block fallback on malformed gateway addresses.
        # Keep an opaque key and let the request path report the invalid URL.
        pass
    else:
        # Only scheme/host are case-insensitive; gateway routes and credentials are not.
        userinfo, separator, host_port = url_parts.netloc.rpartition("@")
        normalized_url = url_parts._replace(
            scheme=url_parts.scheme.lower(),
            netloc=f"{userinfo}{separator}{host_port.lower()}",
        ).geturl()
    digest = hashlib.sha256(cleaned_token.encode("utf-8")).hexdigest()[:16]
    return (normalized_url, digest)
