# -*- coding: utf-8 -*-
"""Keep the Web UI localization snapshots in sync with the backend.

The Web UI (apps/dsa-web) localizes backend-provided settings copy by stable ids:
select option values, field keys / help keys, doc link labels and setup-check
``message_code`` / ``next_step_code`` templates. Two JSON snapshots generated
here let vitest assert that every id has a zh and en entry and that every zh
setup-check template, filled with ``message_params``, reproduces the backend
``message`` exactly:

- apps/dsa-web/tests/fixtures/configRegistrySnapshot.json
- apps/dsa-web/tests/fixtures/setupCheckSnapshot.json

The tests below FAIL when a committed snapshot is stale. Regenerate with:

    UPDATE_WEB_I18N_SNAPSHOTS=1 python -m pytest tests/test_web_i18n_snapshots.py -q
"""

import json
import os
from pathlib import Path
from typing import Any, Dict, List, Optional
from unittest.mock import patch

import tests.test_system_config_service as system_config_tests
from src.core.config_registry import WEB_SETTINGS_HIDDEN_FROM_UI, build_schema_response

REPO_ROOT = Path(__file__).resolve().parents[1]
FIXTURE_DIR = REPO_ROOT / "apps" / "dsa-web" / "tests" / "fixtures"
REGISTRY_SNAPSHOT = FIXTURE_DIR / "configRegistrySnapshot.json"
SETUP_CHECK_SNAPSHOT = FIXTURE_DIR / "setupCheckSnapshot.json"
TMP_PLACEHOLDER = "<tmp>"


def _render(payload: Any) -> str:
    return json.dumps(payload, ensure_ascii=False, indent=2, sort_keys=True) + "\n"


def _check_snapshot(path: Path, payload: Any) -> None:
    expected = _render(payload)
    if os.environ.get("UPDATE_WEB_I18N_SNAPSHOTS") == "1":
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(expected, encoding="utf-8")
        return
    current = path.read_text(encoding="utf-8") if path.exists() else ""
    assert current == expected, (
        f"{path.relative_to(REPO_ROOT)} is stale. Regenerate it with "
        "UPDATE_WEB_I18N_SNAPSHOTS=1 python -m pytest tests/test_web_i18n_snapshots.py -q "
        "and add the missing zh/en entries in apps/dsa-web."
    )


def _registry_payload() -> Dict[str, Any]:
    fields: List[Dict[str, Any]] = []
    for category in build_schema_response()["categories"]:
        for field in category["fields"]:
            options = []
            for option in field.get("options") or []:
                if isinstance(option, str):
                    options.append({"value": option, "label": None})
                else:
                    options.append({"value": option.get("value"), "label": option.get("label")})
            fields.append({
                "key": field["key"],
                "help_key": field.get("help_key"),
                "ui_control": field.get("ui_control"),
                "description": field.get("description") or "",
                "options": options,
                "doc_labels": [doc.get("label") for doc in field.get("docs") or []],
                "hidden_from_ui": field["key"] in WEB_SETTINGS_HIDDEN_FROM_UI,
            })
    fields.sort(key=lambda item: item["key"])
    return {"fields": fields}


def _scrub(value: Any, tmp: str) -> Any:
    if isinstance(value, str):
        return value.replace(tmp, TMP_PLACEHOLDER)
    if isinstance(value, dict):
        return {key: _scrub(item, tmp) for key, item in value.items()}
    return value


def _setup_check_payload() -> Dict[str, Any]:
    """Run every reachable setup-check branch of the real SystemConfigService."""
    case = system_config_tests.SystemConfigServiceTestCase(
        "test_get_setup_status_check_codes_cover_each_branch_and_keep_legacy_text"
    )
    case.setUp()
    try:
        tmp = case.temp_dir.name
        # Resolve symlinks too (macOS /var -> /private/var) so paths scrub either way.
        tmp_variants = sorted({tmp, str(Path(tmp).resolve())}, key=len, reverse=True)
        runs: List[Dict[str, Any]] = [
            {"env": scenario["env"], "which": scenario.get("which"), "key": scenario["key"], "access": None}
            for scenario in case._setup_code_scenarios()
        ]
        runs.append({
            "env": (f"DATABASE_PATH={Path(tmp) / 'stock_analysis.db'}",),
            "which": None,
            "key": "storage",
            "access": False,
        })
        checks: Dict[str, Dict[str, Any]] = {}
        for run in runs:
            access_patch = (
                patch("src.services.system_config_service.os.access", return_value=run["access"])
                if run["access"] is not None
                else None
            )
            if access_patch:
                access_patch.start()
            try:
                check = case._setup_checks_for(*run["env"], which=run["which"])[run["key"]]
            finally:
                if access_patch:
                    access_patch.stop()
            entry: Dict[str, Optional[Any]] = {
                "key": check["key"],
                "title": check["title"],
                "message_code": check["message_code"],
                "message_params": check["message_params"],
                "message": check["message"],
                "next_step_code": check["next_step_code"],
                "next_step": check["next_step"],
            }
            for variant in tmp_variants:
                entry = _scrub(entry, variant)
            checks[check["message_code"]] = entry
    finally:
        case.tearDown()
    return {"checks": [checks[code] for code in sorted(checks)]}


def test_config_registry_snapshot_is_current() -> None:
    _check_snapshot(REGISTRY_SNAPSHOT, _registry_payload())


def test_setup_check_snapshot_is_current() -> None:
    payload = _setup_check_payload()
    # 27 scenario branches + storage.not_writable.
    assert len(payload["checks"]) == 28
    _check_snapshot(SETUP_CHECK_SNAPSHOT, payload)
