import json
import os
import re
import zipfile
import xml.etree.ElementTree as ET

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
MC_NS = "http://schemas.openxmlformats.org/markup-compatibility/2006"
WP_NS = "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
NS = {"w": W_NS, "mc": MC_NS, "wp": WP_NS}

SECTION_PATTERNS = [
    ("基本信息", ["基本信息", "个人资料", "个人信息", "基础信息", "联系方式", "个人简介"]),
    ("教育背景", ["教育背景", "教育经历", "学习经历", "学业背景", "教育培训"]),
    ("工作经历", ["工作经历", "工作经验", "实习经历", "实习经验", "实践实习", "职业经历", "实践经历", "工作履历"]),
    ("项目经验", ["项目经验", "项目经历", "科研项目", "研发项目"]),
    ("校园实践", ["校园实践", "校园经历", "校内活动", "校内实践", "校内经历", "校园活动", "校内职务", "实践活动", "社团经历", "社会实践", "学生工作"]),
    ("奖项荣誉", ["奖项荣誉", "获奖情况", "荣誉奖项", "获得荣誉", "荣誉证书", "荣誉奖励", "获奖荣誉", "所获奖励", "奖惩情况"]),
    ("专业技能", ["专业技能", "技能证书", "个人技能", "技能特长", "职业技能", "专业能力", "语言能力", "个人能力", "个人能力及特长", "工作技能", "专业证书", "个人特长"]),
    ("兴趣爱好", ["兴趣爱好", "个人爱好", "特长爱好", "补充资料"]),
    ("自我评价", ["自我评价", "个人总结", "个人评价", "个人优势", "自我介绍", "自我评估"]),
    ("求职意向", ["求职意向", "应聘岗位", "目标岗位"]),
    ("自荐信", ["自荐信", "自荐书", "求职信"]),
]

FIELD_LABEL_SET = {
    "姓名", "名字", "出生年月", "出生日期", "生日", "年龄",
    "政治面貌", "民族", "电话", "手机", "联系电话", "手机号码",
    "邮箱", "电子邮箱", "住址", "现居", "现居地", "籍贯", "地址", "所在地", "意向城市",
    "毕业院校", "毕业学校", "学校", "院校", "专业", "所学专业",
    "学历", "学位", "求职意向", "应聘岗位", "目标岗位", "意向岗位",
    "身高", "体重", "性别", "婚姻状况", "婚否", "邮编", "微信", "主页", "特长爱好", "健康状况", "联系地址", "最高学历",
}

KEEP_DECORATIVE = {
    "个人简历", "简历", "求职", "求职简历", "期待回复", "封面", "目录", "感谢信",
    "personalresume", "resume", "curriculumvitae", "cv", "profile",
    "education", "experience", "workexperience", "projectexperience",
    "skills", "awards", "honors", "aboutme", "contact", "summary", "practice",
}

JUNK_RE = re.compile(r"^[\d\s\-.,;:()\[\]{}/\\|•·—–]+$")
PHONE_RE = re.compile(r"^(?:\+?86[\s\-]?)?1[3-9Xx\d][\dXx*\s\-]{4,15}$")
EMAIL_RE = re.compile(r"^[\w.\-*X]+@[\w.\-*X]+\.[A-Za-z]{2,}$|^[A-Za-z0-9X]{3,}\.(com|cn|net)$")
DATE_ONLY_RE = re.compile(r"^(?:19|20)[0-9Xx]{2}(?:[\.\-/年][0-1]?[0-9](?:[\.\-/月][0-3]?[0-9]日?)?|\d{2})$")
ADDRESS_RE = re.compile(r"(省|市|区|县|路\d|街\d|滨江|海珠|静安|海淀|南通|武汉|广州|北京|上海|深圳|杭州)")
SAMPLE_NAME_RE = re.compile(r"^(胡小豆|赵小豆|小豆|王冰冰|张三|李四|XXX)$")
SAMPLE_ROLE_RE = re.compile(r"^(市场营销|市场专员|市场销售|用户运营|产品经理|金融分析师|软件工程师|前端开发|行政专员|运营专员|财务会计|XXX市场专员)$")
SAMPLE_EDU_RE = re.compile(r"((?<!英语)大学(?!英语)|学院|主修课程|GPA|本科|硕士|学位|专业)")
SAMPLE_SKILL_RE = re.compile(r"(大学英语|英语四|英语六|CET|普通话|计算机二级|Office|Photoshop|绘声绘色|熟练使用|熟练运用|精通|熟悉)")
COVER_LETTER_RE = re.compile(r"(尊敬的领导|尊敬的|即将面临毕业|四年的求知之旅|伴着青春的激情|我一定会尽职尽责|再次致以我最诚挚|此致|敬礼|向贵单位毛遂自荐|在师友的严格教益)")
CAMPUS_RE = re.compile(r"(班长|优秀班干|学生会|社团|创业者协会|自强社|三下乡|辩论队|志愿者)")


def is_leaf_p(p):
    return p.find(".//w:txbxContent", NS) is None and p.find(".//w:p", NS) is None


def p_text(p):
    return "".join(t.text or "" for t in p.findall(".//w:t", NS)).replace("\u00a0", " ").strip()


def classify_section(txt):
    cn = re.sub(r"[A-Za-z0-9\s/·•\-_|：:()（）]+", "", txt)
    if 2 <= len(cn) <= 8:
        for canon, kws in SECTION_PATTERNS:
            for kw in kws:
                if cn == kw or (len(cn) <= 6 and kw in cn):
                    return canon
    return None


def is_field_label(txt):
    c = re.sub(r"[\s：:]+", "", txt)
    return c if c in FIELD_LABEL_SET else None


def is_keep_decorative(txt):
    if classify_section(txt):
        return True
    c = re.sub(r"[\s·•\-_/|！!。.,，:：]+", "", txt).lower()
    if c in KEEP_DECORATIVE:
        return True
    if re.match(r"^[A-Z\s/&\-·•]{3,32}$", txt.strip()):
        return True
    return False


def parse_kv_line(txt):
    ms = list(re.finditer(r"([\u4e00-\u9fa5A-Za-z][\u4e00-\u9fa5A-Za-z\s]{0,6}[：:])", txt))
    if not ms:
        return None
    if len(ms) == 1 and ms[0].start() > 2:
        return None
    out = []
    for i, m in enumerate(ms):
        prefix = m.group(1)
        vs = m.end()
        ve = ms[i + 1].start() if i + 1 < len(ms) else len(txt)
        lbl = re.sub(r"[\s：:]+", "", prefix)
        out.append({"prefix": prefix, "label": lbl, "orig": txt[vs:ve].strip()})
    return out


def label_to_field_key(lbl):
    if re.search(r"姓名|名字|name", lbl, re.I): return "name"
    if re.search(r"电话|手机|联系", lbl): return "phone"
    if re.search(r"邮箱|邮件|email", lbl, re.I): return "email"
    if re.search(r"求职|意向|岗位|职位", lbl): return "targetRole"
    if re.search(r"出生|年龄|生日", lbl): return "age"
    if re.search(r"民族", lbl): return "ethnicity"
    if re.search(r"政治|面貌", lbl): return "politicalStatus"
    if re.search(r"籍贯|现居|住址|地址|城市|所在", lbl): return "city"
    if re.search(r"院校|学校|大学", lbl): return "school"
    if re.search(r"专业", lbl): return "major"
    if re.search(r"学历|学位", lbl): return "degree"
    if re.search(r"主页|github|博客|网站", lbl, re.I): return "github"
    if re.search(r"身高|体重|婚姻|婚否|性别|邮编|微信|QQ", lbl, re.I): return "clear"
    return None


def deconstruct_one_docx(docx_path):
    with zipfile.ZipFile(docx_path, "r") as zf:
        root = ET.fromstring(zf.read("word/document.xml"))

    fallback_ps = set()
    for fb in root.findall(".//mc:Fallback", NS):
        for fp in fb.findall(".//w:p", NS):
            fallback_ps.add(fp)

    # Sort floating textboxes by their REAL physical visual Y coordinate (wp:positionV/wp:posOffset)
    # so "实习经历" (higher Y) ALWAYS comes before "校园经历" (lower Y) even when created out of order in Word!
    txbx_map = {}
    anchor_y = {}
    for anchor in root.findall(".//wp:anchor", NS):
        y_el = anchor.find("wp:positionV/wp:posOffset", NS)
        try:
            y_val = int(y_el.text) if y_el is not None and y_el.text else 0
        except ValueError:
            y_val = 0
        for txbx in anchor.findall(".//w:txbxContent", NS):
            anchor_y[id(txbx)] = y_val
            for p in txbx.findall(".//w:p", NS):
                if p not in fallback_ps and is_leaf_p(p):
                    txbx_map[p] = txbx

    containers = []
    cur_key = None
    cur_list = []
    for doc_pos, p in enumerate(root.findall(".//w:p", NS)):
        if p in fallback_ps or not is_leaf_p(p):
            continue
        key = id(txbx_map[p]) if p in txbx_map else "body"
        if key != cur_key:
            if cur_list:
                y_sort = anchor_y.get(cur_key, doc_pos * 100000)
                containers.append((y_sort, cur_key, cur_list))
            cur_key = key
            cur_list = [p]
        else:
            cur_list.append(p)
    if cur_list:
        y_sort = anchor_y.get(cur_key, 999999999)
        containers.append((y_sort, cur_key, cur_list))

    containers.sort(key=lambda c: c[0])
    containers = [(c[1], c[2]) for c in containers]

    # Build explicit slot rules keyed by exact original paragraph text
    # Each rule: {"orig": txt, "kind": "field"|"kv"|"section"|"clear", ...}
    rules = {}
    section_counters = {}

    for ctype, ps in containers:
        # Check if this container starts with or contains a section heading
        cur_sec = None
        pending_lbl = None

        for p in ps:
            txt = p_text(p)
            if not txt:
                continue

            # If previous cell in same container was a standalone field label (e.g. "出生年月" -> "1996.05")
            if pending_lbl:
                sec_chk = classify_section(txt)
                if sec_chk:
                    cur_sec = sec_chk
                    pending_lbl = None
                    continue
                chk = is_field_label(txt)
                if chk:
                    pending_lbl = chk
                    continue
                fk = label_to_field_key(pending_lbl)
                if fk:
                    rules[txt] = {"kind": "clear"} if fk == "clear" else {"kind": "field", "field": fk}
                pending_lbl = None
                continue

            sec = classify_section(txt)
            if sec:
                cur_sec = sec
                continue

            if is_keep_decorative(txt):
                continue

            lbl_only = is_field_label(txt)
            if lbl_only:
                pending_lbl = lbl_only
                continue

            # Explicit semantic pattern matching (works even inside isolated icon-only sidebars!)
            if SAMPLE_NAME_RE.match(txt):
                rules[txt] = {"kind": "field", "field": "name"}
                continue
            if PHONE_RE.match(txt):
                rules[txt] = {"kind": "field", "field": "phone"}
                continue
            if EMAIL_RE.match(txt):
                rules[txt] = {"kind": "field", "field": "email"}
                continue
            if DATE_ONLY_RE.match(txt):
                rules[txt] = {"kind": "field", "field": "age"}
                continue
            if SAMPLE_ROLE_RE.match(txt):
                rules[txt] = {"kind": "field", "field": "targetRole"}
                continue

            # Multi-item basic info strip on a single line (e.g. "20XX.02   广东省珠海市   159 0000 0000   0000@xx.com")
            if ("@" in txt and re.search(r"1[3-9\dX]{2}[\dXx\s]{4,}", txt)) and len(txt) <= 90:
                rules[txt] = {"kind": "basic_strip"}
                continue

            # Key-Value lines like "姓 名：胡小豆" or "出生：20XX年1月  现居：北京"
            kv = parse_kv_line(txt)
            if kv:
                mapped_kv = []
                any_known = False
                for item in kv:
                    fk = label_to_field_key(item["label"])
                    if fk:
                        any_known = True
                    mapped_kv.append({"prefix": item["prefix"], "field": fk or "clear"})
                if any_known:
                    rules[txt] = {"kind": "kv", "parts": mapped_kv}
                    continue

            # Pure address line (no section or basic section, short)
            if (cur_sec in (None, "基本信息")) and len(txt) <= 28 and ADDRESS_RE.search(txt) and not SAMPLE_EDU_RE.search(txt):
                rules[txt] = {"kind": "field", "field": "city"}
                continue

            # Skip pure decorative numbers/punctuation
            if JUNK_RE.match(txt):
                continue

            # Assign to container's section (or override obvious cover-letter / misplaced cross-section lines!)
            target_sec = cur_sec
            if COVER_LETTER_RE.search(txt):
                target_sec = "自荐信"
            elif re.match(r"^20[Xx\d]{2}.*(大学|学院)", txt):
                target_sec = "教育背景"
            elif target_sec == "自我评价" and CAMPUS_RE.search(txt):
                target_sec = "校园实践"
            elif target_sec in (None, "基本信息"):
                if len(txt) <= 18 and re.search(r"(努力|细节|位置|座右铭|目标|求职|意向)", txt):
                    rules[txt] = {"kind": "field", "field": "targetRole"}
                    continue
                elif SAMPLE_SKILL_RE.search(txt):
                    target_sec = "专业技能"
                elif CAMPUS_RE.search(txt):
                    target_sec = "校园实践"
                elif SAMPLE_EDU_RE.search(txt) and len(txt) <= 80:
                    target_sec = "教育背景"
                elif re.search(r"(有限公司|控股集团|科技公司|俱乐部|实习生|专员|总监|负责|制定|协助)", txt):
                    target_sec = "工作经历"
                elif re.search(r"(阅读|旅行|跑步|羽毛球|爬山|烹饪|篮球|音乐|摄影)", txt) and len(txt) <= 35:
                    target_sec = "兴趣爱好"
                elif len(txt) >= 55:
                    target_sec = "自我评价"
                elif len(re.sub(r"[A-Za-z\s]+", "", txt)) <= 5 and not re.search(r"\d", txt):
                    # Short Chinese-only label/heading inside a ribbon — preserve it!
                    continue
                else:
                    rules[txt] = {"kind": "clear"}
                    continue

            if txt not in rules:
                idx_in_sec = section_counters.get(target_sec, 0)
                section_counters[target_sec] = idx_in_sec + 1
                rules[txt] = {"kind": "section", "section": target_sec, "order": idx_in_sec}

    return {
        "rules": rules,
        "sectionCounts": section_counters,
    }


def main():
    docx_dir = os.path.join("public", "resume-templates", "docx")
    manifests = {}
    files = sorted(f for f in os.listdir(docx_dir) if f.endswith(".docx"))
    for fn in files:
        stem = os.path.splitext(fn)[0]
        manifests[stem] = deconstruct_one_docx(os.path.join(docx_dir, fn))

    out_path = os.path.join("scripts", "resume-template-manifests.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(manifests, f, ensure_ascii=False, indent=2)

    # Summary stats
    total_rules = sum(len(m["rules"]) for m in manifests.values())
    with_name = sum(1 for m in manifests.values() if any(
        r.get("field") == "name" or (r.get("kind") == "kv" and any(p.get("field") == "name" for p in r.get("parts", [])))
        for r in m["rules"].values()
    ))
    with_phone = sum(1 for m in manifests.values() if any(
        r.get("field") == "phone" or (r.get("kind") == "kv" and any(p.get("field") == "phone" for p in r.get("parts", [])))
        for r in m["rules"].values()
    ))
    with_edu = sum(1 for m in manifests.values() if m["sectionCounts"].get("教育背景", 0) > 0)
    print(f"MANIFESTS_BUILT: {len(manifests)} templates | total_rules={total_rules} | name={with_name}/50 | phone={with_phone}/50 | edu={with_edu}/50")


if __name__ == "__main__":
    main()
