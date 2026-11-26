"""Mette i calendari della cartella "comuni" dentro l'app (app/www/comuni.js).

Uso: python prepara_app.py
Da lanciare ogni volta che si aggiunge o si corregge un file in "comuni".
Piu' anni dello stesso comune vengono uniti.
"""
import json
from pathlib import Path

base = Path(__file__).parent
comuni = {}
for f in sorted((base / "comuni").glob("*.json")):
    d = json.loads(f.read_text(encoding="utf-8"))
    c = comuni.setdefault(d["comune"], {"tipi": {}, "consigli": {}, "raccolte": {}, "anni": []})
    c["tipi"].update(d["tipi"])
    c["consigli"].update(d.get("consigli", {}))
    c["raccolte"].update(d["raccolte"])
    c["anni"].append(d["anno"])

uscita = base / "app" / "www" / "comuni.js"
uscita.write_text("window.COMUNI = " + json.dumps(comuni, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
for nome, c in comuni.items():
    print(f"{nome}: anni {c['anni']}, {len(c['raccolte'])} raccolte")
print(f"Scritto {uscita}")
