# -*- coding: utf-8 -*-
"""Repository emoji governance guard (project-native-marks).

Everything the project ships outside the web app -- backend text, bot replies,
command-line output, prompts, templates, the desktop app, product docs,
repository-root files, ``.agents/`` skills and GitHub workflow messages -- carries no emoji. Legacy emoji that parsers must
still accept are written as escape sequences (``"\\U0001F680"``), which this
guard does not report because it only scans literal characters.

The web app has its own guard in ``apps/dsa-web/tests/ui_governance.test.ts``.
``tests/`` is out of scope: compatibility tests must feed legacy emoji.
"""

import subprocess
from pathlib import Path
from typing import Dict, Iterable, List

from src.report_marks import EMOJI_RE

REPO_ROOT = Path(__file__).resolve().parents[1]

SCOPE_DIRS = (
    "src/",
    "bot/",
    "api/",
    "data_provider/",
    "templates/",
    "scripts/",
    "strategies/",
    "apps/dsa-desktop/",
    "docs/",
    ".github/",
    ".agents/",
)
EXCLUDED_PREFIXES = ("docs/spectra/",)
EXCLUDED_PATHS = {"docs/CHANGELOG.md"}
EXCLUDED_NAMES = {"package-lock.json"}

# path -> reason. Adding an exception requires editing this test and justifying it.
ALLOWLIST: Dict[str, str] = {}


def in_scope(path: str) -> bool:
    if path in EXCLUDED_PATHS or path.startswith(EXCLUDED_PREFIXES):
        return False
    if Path(path).name in EXCLUDED_NAMES:
        return False
    if "/" not in path:
        # Every repository-root file (README.md, AGENTS.md, SKILL.md, pyproject.toml, .env.example, ...).
        return True
    return path.startswith(SCOPE_DIRS)


def tracked_files() -> List[str]:
    # --others --exclude-standard also covers new files that are not committed yet.
    out = subprocess.run(
        ["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"],
        cwd=REPO_ROOT,
        capture_output=True,
        check=True,
    ).stdout.decode("utf-8")
    return [path for path in out.split("\0") if path]


def read_text(path: Path):
    """Return the file text, or None for binary or non-UTF-8 files."""
    data = path.read_bytes()
    if b"\0" in data:
        return None
    try:
        return data.decode("utf-8")
    except UnicodeDecodeError:
        return None


def find_emoji(root: Path, paths: Iterable[str]) -> List[str]:
    """Return ``path:line character`` for every literal emoji in the given files."""
    hits: List[str] = []
    for rel in paths:
        if rel in ALLOWLIST:
            continue
        file_path = root / rel
        if not file_path.is_file():
            continue
        text = read_text(file_path)
        if text is None:
            continue
        for line_no, line in enumerate(text.splitlines(), start=1):
            for match in EMOJI_RE.finditer(line):
                hits.append(f"{rel}:{line_no} {match.group(0)}")
    return hits


def test_repository_has_no_literal_emoji_in_scope():
    hits = find_emoji(REPO_ROOT, [p for p in tracked_files() if in_scope(p)])
    assert hits == [], "emoji found (replace with words or native marks, or escape legacy codes):\n" + "\n".join(hits)


def test_allowlist_is_empty():
    assert ALLOWLIST == {}


def test_scope_rules():
    assert in_scope("bot/commands/example.py")
    assert in_scope("main.py")
    assert in_scope("README.md")
    assert in_scope("docs/notifications.md")
    assert in_scope(".github/workflows/ci.yml")
    assert not in_scope("docs/CHANGELOG.md")
    assert not in_scope("docs/spectra/specs/x/spec.md")
    assert not in_scope("apps/dsa-desktop/package-lock.json")
    assert in_scope("AGENTS.md")
    assert in_scope(".env.example")
    assert in_scope(".agents/skills/spectra-archive/SKILL.md")
    assert not in_scope(".claude/skills/spectra-archive/SKILL.md")
    assert not in_scope("tests/test_report_marks.py")
    assert not in_scope("apps/dsa-web/src/App.tsx")


def test_literal_emoji_in_a_bot_command_is_reported(tmp_path):
    target = tmp_path / "bot" / "commands" / "example.py"
    target.parent.mkdir(parents=True)
    target.write_text('import os\nreply = "\U0001F680 started"\n', encoding="utf-8")
    assert find_emoji(tmp_path, ["bot/commands/example.py"]) == ["bot/commands/example.py:2 \U0001F680"]


def test_escaped_legacy_emoji_and_text_symbols_are_not_reported(tmp_path):
    target = tmp_path / "src" / "report_marks_sample.py"
    target.parent.mkdir(parents=True)
    target.write_text(
        'LEGACY = {"\\u2705": "pass", "\\U0001F680": "rocket"}\n'
        'MARKS = "■ □ ◆"\n'
        'NOTE = "© 2026 → next • item · dot"\n',
        encoding="utf-8",
    )
    assert find_emoji(tmp_path, ["src/report_marks_sample.py"]) == []
