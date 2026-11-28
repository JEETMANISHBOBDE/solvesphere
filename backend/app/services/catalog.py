import json
from pathlib import Path

CATALOG = json.loads(
    (Path(__file__).resolve().parents[1] / "data" / "catalog.json").read_text(encoding="utf-8")
)
TOOL_BY_SLUG = {tool["slug"]: tool for tool in CATALOG}

