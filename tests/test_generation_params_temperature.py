# -*- coding: utf-8 -*-
"""Temperature omission for model families that reject sampling parameters."""

import tempfile
import unittest
from pathlib import Path

from src.llm.generation_params import (
    apply_litellm_generation_params,
    resolve_litellm_temperature_directive,
)


class TemperatureOmissionTestCase(unittest.TestCase):
    def assert_omitted(self, model: str) -> None:
        directive = resolve_litellm_temperature_directive(model)
        self.assertTrue(directive.omit_temperature, model)
        self.assertEqual(directive.reason, "provider_default_temperature", model)

    def assert_kept(self, model: str) -> None:
        directive = resolve_litellm_temperature_directive(model)
        self.assertFalse(directive.omit_temperature, model)

    def test_openai_reasoning_families_omit_temperature(self) -> None:
        for model in (
            "openai/gpt-5.5",
            "openai/gpt-6.1-sol",
            "openai/gpt-6.1-terra",
            "gpt-6.1-sol",
            "openai/responses/gpt-6.1-sol",
            "o3-mini",
        ):
            self.assert_omitted(model)

    def test_other_models_keep_temperature(self) -> None:
        for model in (
            "openai/gpt-4o-mini",
            "openai/gpt-4.1",
            "gemini/gemini-3.6-flash",
            "deepseek/deepseek-v4-flash",
            "openai/qwen3.6-plus",
        ):
            self.assert_kept(model)

    def test_anthropic_sampling_removed_models_omit_temperature(self) -> None:
        for model in (
            "anthropic/claude-haiku-5-5",
            "anthropic/claude-sonnet-5-5",
            "anthropic/claude-opus-5-5",
            "anthropic/claude-opus-5",
            "anthropic/claude-sonnet-5",
            "anthropic/claude-fable-5-2",
            "anthropic/claude-mythos-5-2",
            "anthropic/claude-opus-4-8",
            "anthropic/claude-opus-4-7",
            "claude-haiku-5-5",
            "CLAUDE-HAIKU-5-5",
            "anthropic/claude-sonnet-5-5-20261001",
            "openrouter/anthropic/claude-sonnet-5.5",
            "vertex_ai/claude-sonnet-5-5@20261001",
            "bedrock/us.anthropic.claude-opus-5-5-20261001-v1:0",
            "bedrock/global.anthropic.claude-haiku-5-5",
            "anthropic.claude-opus-5-5",
            "anthropic/claude-5-sonnet",
        ):
            self.assert_omitted(model)

    def test_anthropic_models_that_accept_temperature_keep_it(self) -> None:
        for model in (
            "anthropic/claude-sonnet-4-6",
            "anthropic/claude-opus-4-6",
            "anthropic/claude-haiku-4-5",
            "anthropic/claude-sonnet-4-5-20250929",
            "anthropic/claude-opus-4-20250514",
            "anthropic/claude-4-sonnet",
            "anthropic/claude-3-7-sonnet-20250219",
            "anthropic/claude-3-5-sonnet-20241022",
            "anthropic/claude-sonnet-20250514",
            "openai/claude-like-5-proxy",
        ):
            self.assert_kept(model)

    def test_claude_5_router_alias_resolves_to_wire_model(self) -> None:
        model_list = [
            {
                "model_name": "fast-claude",
                "litellm_params": {"model": "anthropic/claude-haiku-5-5"},
            }
        ]
        kwargs = apply_litellm_generation_params(
            {"model": "fast-claude", "messages": [], "temperature": 0.7},
            "fast-claude",
            0.7,
            model_list=model_list,
        )
        self.assertNotIn("temperature", kwargs)

    def test_pre_5_claude_keeps_requested_temperature(self) -> None:
        kwargs = apply_litellm_generation_params(
            {"model": "anthropic/claude-sonnet-4-6", "messages": []},
            "anthropic/claude-sonnet-4-6",
            0.3,
        )
        self.assertEqual(kwargs["temperature"], 0.3)


class LiteLLMYamlTemperatureTestCase(unittest.TestCase):
    def test_yaml_temperature_dropped_only_for_models_that_reject_it(self) -> None:
        from src.config import Config

        yaml_text = (
            "model_list:\n"
            "  - model_name: claude5\n"
            "    litellm_params:\n"
            "      model: anthropic/claude-haiku-5-5\n"
            "      temperature: 0.4\n"
            "  - model_name: claude46\n"
            "    litellm_params:\n"
            "      model: anthropic/claude-sonnet-4-6\n"
            "      temperature: 0.4\n"
        )
        with tempfile.TemporaryDirectory() as tmp_dir:
            path = Path(tmp_dir) / "litellm.yaml"
            path.write_text(yaml_text, encoding="utf-8")
            model_list = Config._parse_litellm_yaml(str(path))

        params = {entry["model_name"]: entry["litellm_params"] for entry in model_list}
        self.assertNotIn("temperature", params["claude5"])
        self.assertEqual(params["claude46"]["temperature"], 0.4)


if __name__ == "__main__":
    unittest.main()
