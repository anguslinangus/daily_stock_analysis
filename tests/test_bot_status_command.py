# -*- coding: utf-8 -*-
"""Tests for bot /status command output."""

from bot.commands.status import StatusCommand
from src.config import Config


def test_status_command_reports_unified_llm_and_notification_channels():
    model_list = [
        {
            "model_name": "deepseek/deepseek-v4-flash",
            "litellm_params": {
                "model": "deepseek/deepseek-v4-flash",
                "api_key": "sk-test",
            },
        }
    ]
    config = Config(
        stock_list=["600519", "AAPL"],
        litellm_model="deepseek/deepseek-v4-flash",
        agent_litellm_model="openai/gpt-4o-mini",
        llm_channels=[
            {
                "name": "deepseek",
                "models": ["deepseek/deepseek-v4-flash"],
            }
        ],
        llm_models_source="llm_channels",
        llm_model_list=model_list,
        custom_webhook_urls=["https://example.com/webhook"],
        slack_webhook_url="https://hooks.slack.com/services/T/B/C",
        serverchan3_sendkey="SCT123",
    )
    command = StatusCommand()

    status = command._collect_status(config)
    text = command._format_status(status, "telegram")

    assert status["ai_available"] is True
    assert "主模型: deepseek/deepseek-v4-flash" in text
    assert "Agent 模型: openai/gpt-4o-mini" in text
    assert "LLM 渠道: deepseek" in text
    assert "自定义 Webhook: 已启用" in text
    assert "Slack: 已启用" in text
    assert "PushPlus/Pushover/Server酱3: 已启用" in text
    assert "系统就绪" in text


def test_status_command_warns_when_no_llm_source_configured():
    config = Config(stock_list=["600519"])
    command = StatusCommand()

    status = command._collect_status(config)
    text = command._format_status(status, "telegram")

    assert status["ai_available"] is False
    assert "主模型: 未配置" in text
    assert "AI 服务未配置" in text
    assert "LITELLM_MODEL" in text


def test_status_command_does_not_treat_managed_model_name_as_ready():
    config = Config(
        stock_list=["600519"],
        litellm_model="openai/gpt-4o-mini",
        llm_model_list=[],
    )
    command = StatusCommand()

    status = command._collect_status(config)
    text = command._format_status(status, "telegram")

    assert status["ai_available"] is False
    assert "AI 服务未配置" in text


def test_status_command_keeps_channel_mode_priority_over_legacy_keys():
    config = Config(
        stock_list=["600519"],
        litellm_model="openai/gpt-4o-mini",
        llm_channels=[
            {
                "name": "deepseek",
                "models": ["deepseek/deepseek-v4-flash"],
            }
        ],
        llm_models_source="llm_channels",
        llm_model_list=[
            {
                "model_name": "deepseek/deepseek-v4-flash",
                "litellm_params": {
                    "model": "deepseek/deepseek-v4-flash",
                    "api_key": "sk-test",
                },
            }
        ],
        openai_api_keys=["openai-legacy-key"],
    )
    command = StatusCommand()

    status = command._collect_status(config)
    text = command._format_status(status, "telegram")

    assert status["ai_available"] is False
    assert "AI 服务未配置" in text
    assert "主模型: openai/gpt-4o-mini" in text


def test_status_command_requires_primary_model_in_configured_router_models():
    config = Config(
        stock_list=["600519"],
        litellm_model="openai/gpt-4o-mini",
        llm_channels=[
            {
                "name": "deepseek",
                "models": ["deepseek/deepseek-v4-flash"],
            }
        ],
        llm_models_source="llm_channels",
        llm_model_list=[
            {
                "model_name": "deepseek/deepseek-v4-flash",
                "litellm_params": {
                    "model": "deepseek/deepseek-v4-flash",
                    "api_key": "sk-test",
                },
            }
        ],
    )
    command = StatusCommand()

    status = command._collect_status(config)
    text = command._format_status(status, "telegram")

    assert status["ai_available"] is False
    assert "AI 服务未配置" in text
    assert "系统就绪" not in text


def test_status_command_requires_primary_model_for_yaml_router_models():
    config = Config(
        stock_list=["600519"],
        litellm_model="",
        llm_models_source="litellm_config",
        llm_model_list=[
            {
                "model_name": "yaml-primary",
                "litellm_params": {
                    "model": "openai/gpt-4o-mini",
                    "api_key": "sk-test",
                },
            }
        ],
    )
    command = StatusCommand()

    status = command._collect_status(config)
    text = command._format_status(status, "telegram")

    assert status["ai_yaml"] is True
    assert status["ai_available"] is False
    assert "主模型: 未配置" in text
    assert "AI 服务未配置" in text
    assert "系统就绪" not in text


def test_status_command_does_not_treat_invalid_yaml_path_as_active():
    config = Config(
        stock_list=["600519"],
        litellm_config_path="missing.yaml",
        llm_models_source="legacy_env",
        llm_model_list=[],
    )
    command = StatusCommand()

    status = command._collect_status(config)
    text = command._format_status(status, "telegram")

    assert status["ai_yaml"] is False
    assert status["ai_available"] is False
    assert "LiteLLM YAML: 未启用" in text
    assert "AI 服务未配置" in text


def test_status_command_treats_direct_env_provider_model_as_ready():
    config = Config(
        stock_list=["600519"],
        litellm_model="cohere/command-r-plus",
        llm_model_list=[],
    )
    command = StatusCommand()

    status = command._collect_status(config)
    text = command._format_status(status, "telegram")

    assert status["ai_available"] is True
    assert "系统就绪" in text


def test_status_command_supports_legacy_key_compatibility_without_explicit_litellm_model(monkeypatch, tmp_path):
    # When only legacy OpenAI-compatible keys are configured and LITELLM_MODEL is unset,
    # runtime still infers a usable model path. /status should reflect this compatibility
    # path instead of reporting hard failure.
    env_file = tmp_path / ".env"
    env_file.write_text("", encoding="utf-8")
    monkeypatch.setenv("ENV_FILE", str(env_file))
    for key in (
        "GEMINI_API_KEYS",
        "GEMINI_API_KEY",
        "ANTHROPIC_API_KEYS",
        "ANTHROPIC_API_KEY",
        "DEEPSEEK_API_KEYS",
        "DEEPSEEK_API_KEY",
        "OPENAI_API_KEYS",
        "AIHUBMIX_KEY",
        "LITELLM_MODEL",
        "LLM_CHANNELS",
        "LITELLM_CONFIG",
    ):
        monkeypatch.delenv(key, raising=False)

    monkeypatch.setenv("OPENAI_API_KEY", "sk-legacy-test-key")
    monkeypatch.setenv("OPENAI_MODEL", "gpt-4o-mini")

    Config.reset_instance()
    try:
        config = Config.get_instance()
        command = StatusCommand()

        status = command._collect_status(config)
        text = command._format_status(status, "telegram")

        assert status["ai_available"] is True
        assert "主模型: openai/gpt-4o-mini" in text
        assert "AI 服务未配置" not in text
    finally:
        Config.reset_instance()


# --- Bot replies carry no emoji (project-native-marks) ---------------------

def _plain_message():
    from bot.models import BotMessage, ChatType

    return BotMessage(
        platform="feishu",
        message_id="m1",
        user_id="u1",
        user_name="tester",
        chat_id="c1",
        chat_type=ChatType.PRIVATE,
        content="",
    )


def test_status_reply_uses_words_and_no_emoji_when_one_channel_disabled():
    from src.report_marks import EMOJI_RE

    config = Config(
        stock_list=["600519"],
        litellm_model="deepseek/deepseek-v4-flash",
        llm_models_source="llm_channels",
        llm_model_list=[
            {
                "model_name": "deepseek/deepseek-v4-flash",
                "litellm_params": {"model": "deepseek/deepseek-v4-flash", "api_key": "sk-test"},
            }
        ],
        slack_webhook_url="https://hooks.slack.com/services/T/B/C",
    )
    command = StatusCommand()

    status = command._collect_status(config)
    status["notify_discord"] = False
    text = command._format_status(status, "telegram")

    assert status["ai_available"] is True
    assert "AI 服务: 已启用" in text
    assert "Discord: 未启用" in text
    assert "**AI 分析服务**" in text
    assert EMOJI_RE.search(text) is None


def test_error_response_text_starts_with_word():
    from bot.models import BotResponse

    assert BotResponse.error_response("参数缺失").text == "错误：参数缺失"


def test_strategies_reply_marks_active_with_text():
    from types import SimpleNamespace
    from unittest import mock

    from bot.commands.strategies import StrategiesCommand
    from src.report_marks import EMOJI_RE

    skills = [
        SimpleNamespace(name="ma_trend", display_name="均线趋势", description="d1", category="trend", source="builtin"),
        SimpleNamespace(name="box", display_name="箱体", description="d2", category="pattern", source="builtin"),
    ]
    manager = SimpleNamespace(list_skills=lambda: skills)
    config = SimpleNamespace(agent_skills=["ma_trend"])

    with mock.patch("src.agent.factory.get_skill_manager", return_value=manager), \
            mock.patch("src.config.get_config", return_value=config):
        text = StrategiesCommand().execute(_plain_message(), []).text

    assert "`ma_trend` — 均线趋势（启用中）" in text
    assert "`box` — 箱体\n" in text
    assert "**趋势类**" in text
    assert EMOJI_RE.search(text) is None


def test_strategies_without_configured_skills_marks_the_analysis_default():
    """No AGENT_SKILLS configured: the listing marks the same default an analysis run activates."""
    from types import SimpleNamespace
    from unittest import mock

    from bot.commands.strategies import StrategiesCommand
    from src.agent.factory import get_skill_manager
    from src.agent.skills.defaults import get_default_active_skill_ids

    config = SimpleNamespace(agent_skills=[], agent_skill_dir=None)
    catalog = list(get_skill_manager(config).list_skills())
    expected_default = get_default_active_skill_ids(catalog)
    assert expected_default, "builtin strategies should provide a default skill"

    with mock.patch("src.config.get_config", return_value=config):
        text = StrategiesCommand().execute(_plain_message(), []).text

    assert not text.startswith("获取策略列表失败"), text
    assert f"`{expected_default[0]}` — " in text
    assert text.count("（启用中）") == len(expected_default)
    assert f"已激活 {len(expected_default)} 个" in text


def test_strategies_active_filter_expands_all():
    from types import SimpleNamespace
    from unittest import mock

    from bot.commands.strategies import StrategiesCommand

    skills = [
        SimpleNamespace(name="ma_trend", display_name="均线趋势", description="d1", category="trend", source="builtin"),
        SimpleNamespace(name="box", display_name="箱体", description="d2", category="pattern", source="builtin"),
    ]
    manager = SimpleNamespace(list_skills=lambda: skills)
    config = SimpleNamespace(agent_skills=["all"])

    with mock.patch("src.agent.factory.get_skill_manager", return_value=manager), \
            mock.patch("src.config.get_config", return_value=config):
        text = StrategiesCommand().execute(_plain_message(), ["active"]).text

    assert "`ma_trend` — 均线趋势（启用中）" in text
    assert "`box` — 箱体（启用中）" in text
    assert "已激活 2 个" in text


def test_history_detail_uses_role_words():
    from unittest import mock

    from bot.commands.history import HistoryCommand
    from src.report_marks import EMOJI_RE

    db = mock.Mock()
    db.get_conversation_messages.return_value = [
        {"role": "user", "content": "茅台怎么样", "created_at": "2026-01-01 10:00:00"},
        {"role": "assistant", "content": "✅ 多头排列", "created_at": "2026-01-01 10:00:05"},
    ]
    with mock.patch("src.storage.get_db", return_value=db):
        text = HistoryCommand().execute(_plain_message(), ["feishu_u1:chat"]).text

    assert "**用户** 2026-01-01 10:00" in text
    assert "**助手** 2026-01-01 10:00" in text
    assert "多头排列" in text and "■" not in text  # chat prose gets no invented verdict
    assert EMOJI_RE.search(text) is None


def test_embedded_report_checklist_uses_native_marks():
    from bot.report_text import to_plain_reply_text
    from src.report_marks import EMOJI_RE

    report = (
        "## \U0001F4CA 分析\n"
        "- ✅ 检查项1：多头排列\n"
        "- ❌ 乖离率过高\n"
        "⚠️ 注意量能"
    )
    text = to_plain_reply_text(report, "zh")

    assert "## 分析" in text
    assert "- ■ 通过 多头排列" in text
    assert "- 乖离率过高" in text  # unnumbered, outside a checklist block: emoji dropped only
    assert "\n注意量能" in text
    assert EMOJI_RE.search(text) is None


def test_embedded_prose_lines_only_lose_their_emoji():
    from bot.report_text import to_plain_reply_text

    assert to_plain_reply_text("✅ 分析完成", "zh") == "分析完成"
    assert to_plain_reply_text("🚨 重大利空", "zh") == "重大利空"


def test_embedded_checklist_block_items_get_native_marks():
    from bot.report_text import to_plain_reply_text

    text = "**检查清单**\n\n- ❌ 量能不足\n- ✅ 趋势向上\n\n**风险**\n- ⚠️ 诉讼进展"
    assert to_plain_reply_text(text, "zh") == (
        "**检查清单**\n\n- ◆ 不符 量能不足\n- ■ 通过 趋势向上\n\n**风险**\n- 诉讼进展"
    )
