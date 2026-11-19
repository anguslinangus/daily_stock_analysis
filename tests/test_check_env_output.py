from types import SimpleNamespace
from unittest import mock

from scripts.check_env import check_config
from src.report_marks import EMOJI_RE


def _issue(severity, message):
    return SimpleNamespace(severity=severity, message=message)


def test_check_config_prints_plain_text_status(capsys):
    config = SimpleNamespace(
        stock_list=["600519"],
        database_path="./data/test.db",
        max_workers=3,
        debug=False,
        tushare_token="abcdefgh12345678",
        gemini_api_key="",
        gemini_model="gemini-test",
        gemini_model_fallback="gemini-fallback",
        wechat_webhook_url="",
        validate_structured=lambda: [
            _issue("error", "缺少 LLM 配置"),
            _issue("warning", "未配置通知渠道"),
            _issue("info", "使用默认数据源"),
        ],
    )

    with mock.patch("src.config.get_config", return_value=config):
        assert check_config() is True

    out = capsys.readouterr().out
    assert "Tushare Token: 已配置" in out
    assert "Gemini API Key: 未配置" in out
    assert "错误：缺少 LLM 配置" in out
    assert "警告：未配置通知渠道" in out
    assert "信息：使用默认数据源" in out
    assert EMOJI_RE.search(out) is None
