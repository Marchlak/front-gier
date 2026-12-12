"""Przygotuj napisy dla stron otwieranych bez API rozszerzeń, także przez file://."""
import json
from pathlib import Path


dist = Path(__file__).resolve().parents[1] / "dist"
catalog = json.loads((dist / "_locales/pl/messages.json").read_text(encoding="utf-8"))
messages = {key: entry["message"] for key, entry in catalog.items()}
output = (
    "// Plik generowany przez scripts/teksty_www.py z _locales/pl/messages.json.\n"
    "globalThis.tekstyFrontGier = " + json.dumps(messages, ensure_ascii=False, indent=2) + ";\n"
)
(dist / "wspolne/teksty-www.js").write_text(output, encoding="utf-8")
