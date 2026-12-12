import re

TS_PATH = "src/data/real-resume-templates.ts"

# Short, crisp, memorable names grouped by color/style tone (50 unique names)
SINGLE_NAMES = [
    "曜石极简", "素雅白灰", "晴空简约蓝", "深海商务蓝", "清风极简白",
    "墨韵单栏黑", "晨光清爽蓝", "云雾极简灰", "松石清新绿", "静谧商务灰",
    "极光科技蓝", "星夜极简黑", "苍穹双栏蓝", "青瓷清爽蓝", "琥珀暖雅棕",
    "绯红典雅风", "冰川双栏蓝", "月白极简风", "翠竹清新绿", "靛青商务蓝",
    "玄黑高密单栏", "琉璃双栏蓝",
]
TWO_NAMES = [
    "晴空两页蓝", "墨蓝双页风", "深海极简蓝", "清雅商务蓝", "雾蓝清爽风",
    "曜石双页黑", "青灰质感双页",
]
THREE_NAMES = [
    "雅灰自荐三页", "深蓝自荐三页", "素白自荐三页", "清蓝三页风",
    "暖灰三页风", "星蓝三页风", "青瓷三页风", "墨韵三页风",
    "冰蓝三页风", "典雅三页灰", "极简三页蓝", "商务三页青", "清雅三页绿",
]
FOUR_NAMES = [
    "晴蓝全套四页", "墨灰全套四页", "深海全套四页", "清雅全套四页",
    "雅蓝封面四页", "暖金封面四页", "青灰封面四页", "极简封面四页",
    "商务封面四页",
]

with open(TS_PATH, "r", encoding="utf-8") as f:
    text = f.read()

counters = {"single": 0, "two": 0, "three": 0, "four": 0}
renamed = 0


def repl(m):
    global renamed
    block = m.group(0)
    id_m = re.search(r'"id":\s*"([^"]+)"', block)
    if not id_m:
        return block
    tpl_id = id_m.group(1)

    if tpl_id.startswith("single-"):
        pool = SINGLE_NAMES
        k = "single"
    elif tpl_id.startswith("two-"):
        pool = TWO_NAMES
        k = "two"
    elif tpl_id.startswith("three-"):
        pool = THREE_NAMES
        k = "three"
    else:
        pool = FOUR_NAMES
        k = "four"

    idx = counters[k]
    counters[k] += 1
    new_name = pool[idx] if idx < len(pool) else f"精选风尚{idx + 1}"
    new_block = re.sub(r'"title":\s*"[^"]+"', f'"title": "{new_name}"', block, count=1)
    if new_block != block:
        renamed += 1
    return new_block


new_text = re.sub(r'\{\s*"id":\s*"[^"]+"[\s\S]*?"title":\s*"[^"]+"', repl, text)
with open(TS_PATH, "w", encoding="utf-8") as f:
    f.write(new_text)

print(f"RENAMED_TEMPLATES: {renamed}", counters)
