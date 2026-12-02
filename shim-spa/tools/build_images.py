import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
foods = json.loads((ROOT / "data/nutritions.json").read_text(encoding="utf-8-sig"))
codes = {food["food_code"] for food in foods}
images = {}
for path in sorted((ROOT / "foods").iterdir()):
    match = re.fullmatch(r"(\d{2}_\d{4})_\d+\.(jpg|jpeg|png|webp)", path.name, re.I)
    if match and match[1] in codes:
        images.setdefault(match[1], []).append(path.relative_to(ROOT).as_posix())
(ROOT / "data/images.json").write_text(
    json.dumps(images, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)
print(f"{len(foods)} records, {len(images)} photo groups, {sum(map(len, images.values()))} photos")
