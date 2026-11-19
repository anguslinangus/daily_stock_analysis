# -*- coding: utf-8 -*-
"""Decision dashboard prompts keep checklist prefixes but ask for plain free text."""

import sys
import unittest
from unittest.mock import MagicMock

try:
    import litellm  # noqa: F401
except ModuleNotFoundError:
    sys.modules["litellm"] = MagicMock()

from src.analyzer import GeminiAnalyzer
from src.market_context import get_market_role

ZH_RULE = (
    "其余自由文本字段（如 `risk_alerts`、`positive_catalysts`、`latest_news`、`sentiment_summary`、"
    "`one_sentence`）用文字说明重要程度，不得以 emoji 或装饰符号开头，也不得在文中夹带 emoji 或装饰符号"
)
EN_RULE = (
    "every other free-text field (such as `risk_alerts`, `positive_catalysts`, `latest_news`, "
    "`sentiment_summary`, `one_sentence`) states importance in words and must not start with "
    "or contain emoji or decorative symbols"
)


def _us_prompt(template: str, lang: str) -> str:
    return template.replace("{market_placeholder}", get_market_role("AAPL", lang))


class AnalyzerPromptPlainTextTestCase(unittest.TestCase):
    def test_chinese_prompts(self) -> None:
        for name in ("SYSTEM_PROMPT", "LEGACY_DEFAULT_SYSTEM_PROMPT"):
            with self.subTest(prompt=name):
                prompt = _us_prompt(getattr(GeminiAnalyzer, name), "zh")
                self.assertIn("✅/⚠️/❌ 检查项1", prompt)
                self.assertIn(ZH_RULE, prompt)
                self.assertIn("风险点按重要性从高到低排序", prompt)
                self.assertNotIn("醒目标出", prompt)

    def test_english_prompts(self) -> None:
        for name in ("SYSTEM_PROMPT_EN", "LEGACY_DEFAULT_SYSTEM_PROMPT_EN"):
            with self.subTest(prompt=name):
                prompt = _us_prompt(getattr(GeminiAnalyzer, name), "en")
                self.assertIn("✅/⚠️/❌ Check 1", prompt)
                self.assertIn(EN_RULE, prompt)
                self.assertIn("order risk points from the news by importance", prompt)
                self.assertNotIn("highlight risk points", prompt)


class AgentPromptPlainTextTestCase(unittest.TestCase):
    """The agent (問股 / multi-agent) prompts carry the same plain-text rule as the analyzer prompts."""

    def test_executor_prompts(self) -> None:
        from src.agent import executor

        for name in ("AGENT_SYSTEM_PROMPT", "LEGACY_DEFAULT_AGENT_SYSTEM_PROMPT"):
            with self.subTest(prompt=name):
                prompt = getattr(executor, name)
                self.assertIn(ZH_RULE, prompt)
                self.assertIn("风险点按重要性从高到低排序", prompt)
                self.assertNotIn("醒目标出", prompt)
                self.assertIn("✅⚠️❌", prompt)

    def test_decision_agent_prompt(self) -> None:
        from src.agent.agents.decision_agent import DecisionAgent
        from src.agent.protocols import AgentContext

        agent = DecisionAgent(tool_registry=MagicMock(), llm_adapter=MagicMock())
        prompt = " ".join(agent.system_prompt(AgentContext(query="AAPL", stock_code="AAPL")).split())
        self.assertIn(" ".join(EN_RULE.split()), prompt)
        self.assertIn("order risk alerts by importance", prompt)
        self.assertNotIn("must be prominent", prompt)


if __name__ == "__main__":
    unittest.main()
