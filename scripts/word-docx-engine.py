import base64
import json
import os
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from xml.sax.saxutils import escape as xml_escape

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
MC_NS = "http://schemas.openxmlformats.org/markup-compatibility/2006"
NS = {"w": W_NS, "mc": MC_NS}
ET.register_namespace("w", W_NS)

JUNK_RE = re.compile(r"^[\d\s\-.,;:()\[\]{}/\\|•·—–]+$")

# Exhaustive Chinese section heading map (handles bilingual headings like "教育背景 Education", "工作经历 Experience", "校内活动 Practice"!)
SECTION_PATTERNS = [
    ("基本信息", ["基本信息", "个人资料", "个人信息", "基础信息", "联系方式", "个人简介"]),
    ("教育背景", ["教育背景", "教育经历", "学习经历", "学业背景"]),
    ("工作经历", ["工作经历", "工作经验", "实习经历", "实习经验", "职业经历", "实践经历"]),
    ("项目经验", ["项目经验", "项目经历", "科研项目", "研发项目"]),
    ("校园实践", ["校园实践", "校园经历", "校内活动", "校内实践", "社团经历", "社会实践", "学生工作"]),
    ("奖项荣誉", ["奖项荣誉", "获奖情况", "荣誉奖项", "获得荣誉", "荣誉证书", "奖惩情况"]),
    ("专业技能", ["专业技能", "技能证书", "个人技能", "技能特长", "职业技能", "专业能力", "语言能力", "个人能力"]),
    ("兴趣爱好", ["兴趣爱好", "个人爱好", "特长爱好"]),
    ("自我评价", ["自我评价", "个人总结", "个人评价", "个人优势", "自我介绍"]),
    ("求职意向", ["求职意向", "应聘岗位", "目标岗位"]),
    ("自荐信", ["自荐信", "自荐书", "求职信"]),
]

DECORATIVE_TITLES = {
    "个人简历", "简历", "求职", "求职简历", "期待回复", "封面", "目录", "感谢信",
    "personalresume", "resume", "curriculumvitae", "cv", "profile",
    "education", "experience", "workexperience", "projectexperience",
    "skills", "awards", "honors", "aboutme", "contact", "summary", "practice",
    "我一直在努力", "细心从每一个小细节开始", "机会是留给有准备的人",
}

SAMPLE_LEFTOVER_RE = re.compile(
    r"(胡小豆|赵小豆|小豆|王冰冰|哆啦绿梦|湖北工业|浙江工商|武汉华硕|武汉云印|"
    r"广州科技|广州信息|广州五百丁|金恪投资|新长城|盼盼杯|绘声绘色|20XX|20xx|"
    r"XXX|1380000|1388888|1306666|135xxxx|199\s*xxxx|199\s*9999|123@123|888888@|"
    r"1234567@|Bingbing@|1777@163|市场营销|奔跑吧兄弟|时代周末|三下乡|点燃川大梦|"
    r"销售实习生|销售专员|副总监|市场及运营总监|校园大使主席|滨江区|海珠区|湖北武汉)"
)


def is_leaf_paragraph(p_elem):
    return p_elem.find(".//w:txbxContent", NS) is None and p_elem.find(".//w:p", NS) is None


def extract_paragraph_text(p_elem):
    texts = [t.text for t in p_elem.findall(".//w:t", NS) if t.text]
    return "".join(texts).replace("\u00a0", " ").strip()


def find_avatar_media(zf):
    candidates = []
    for info in zf.infolist():
        name = info.filename
        low = name.lower()
        if not low.startswith("word/media/"):
            continue
        if not (low.endswith(".png") or low.endswith(".jpg") or low.endswith(".jpeg")):
            continue
        if info.file_size >= 5000:
            candidates.append((info.file_size, name))
    if not candidates:
        return None
    candidates.sort(reverse=True)
    return candidates[0][1]


def classify_section(txt):
    # Strip English words & punctuation so "教育背景    Education" -> "教育背景" (len 4!)
    cn_only = re.sub(r"[A-Za-z0-9\s/·•\-_|：:()（）]+", "", txt)
    if 2 <= len(cn_only) <= 8:
        for canonical, kws in SECTION_PATTERNS:
            for kw in kws:
                if cn_only == kw or (len(cn_only) <= 6 and kw in cn_only):
                    return canonical
    return None


def is_decorative_or_heading(txt):
    if classify_section(txt) is not None:
        return True
    compact = re.sub(r"[\s·•\-_/|！!。.,，:：]+", "", txt).lower()
    if compact in DECORATIVE_TITLES:
        return True
    if re.match(r"^[A-Z\s/&\-·•]{3,32}$", txt.strip()):
        return True
    return False


def strip_prefix(val):
    if not val:
        return ""
    return re.sub(
        r"^(姓\s*名|电\s*话|手\s*机|邮\s*箱|住\s*址|现\s*居|籍\s*贯|毕业院校|学\s*校|专\s*业|学\s*历|民\s*族|政治面貌|出生年月|出生日期|年\s*龄|求职意向)[:：]\s*",
        "",
        str(val).strip(),
        flags=re.I,
    ).strip()


def clean_role_for_slot(role, max_len=14):
    r = strip_prefix(role)
    # Strip noisy scraped job suffixes like "（统招学信网）**-**元" or "(2027届...)"
    r = re.sub(r"[（(][^）)]*[）)]", "", r)
    r = re.sub(r"[\*\d]+\s*[-~]\s*[\*\d]+\s*(?:元|K|k|万|\/天|\/月).*", "", r)
    r = re.sub(r"\s+", " ", r).strip()
    if len(r) > max_len:
        r = r[:max_len]
    return r


def parse_compound_basic_line(txt):
    matches = list(re.finditer(r"([\u4e00-\u9fa5A-Za-z][\u4e00-\u9fa5A-Za-z\s]{0,6}[：:])", txt))
    if len(matches) >= 2:
        fields = []
        for idx, m in enumerate(matches):
            prefix = m.group(1)
            val_start = m.end()
            val_end = matches[idx + 1].start() if idx + 1 < len(matches) else len(txt)
            val = txt[val_start:val_end].strip()
            lbl = re.sub(r"[\s：:]+", "", prefix)
            fields.append({"prefix": prefix, "label": lbl, "value": val})
        return fields
    if len(matches) == 1 and matches[0].start() == 0:
        prefix = matches[0].group(1)
        lbl = re.sub(r"[\s：:]+", "", prefix)
        val = txt[matches[0].end():].strip()
        return [{"prefix": prefix, "label": lbl, "value": val}]
    return None


def map_basic_field_value(label, profile):
    name = strip_prefix(profile.get("name", ""))
    role = clean_role_for_slot(profile.get("targetRole", ""), 14)
    phone = strip_prefix(profile.get("phone", ""))
    email = strip_prefix(profile.get("email", ""))
    city = strip_prefix(profile.get("city", ""))
    age = strip_prefix(profile.get("age", ""))
    ethnicity = strip_prefix(profile.get("ethnicity", ""))
    political = strip_prefix(profile.get("politicalStatus", ""))
    github = strip_prefix(profile.get("github", ""))
    edu = profile.get("education") or {}
    school = strip_prefix(edu.get("school", ""))
    major = strip_prefix(edu.get("major", ""))
    degree = strip_prefix(edu.get("degree", ""))

    if re.search(r"姓名|名字|name", label, re.I):
        return name
    if re.search(r"电话|手机|联系", label):
        return phone
    if re.search(r"邮箱|邮件|email", label, re.I):
        return email
    if re.search(r"求职|意向|岗位|职位", label):
        return role
    if re.search(r"出生|年龄|生日", label):
        return age
    if re.search(r"民族", label):
        return ethnicity
    if re.search(r"政治|面貌", label):
        return political
    if re.search(r"籍贯|现居|住址|地址|城市|所在", label):
        return city
    if re.search(r"院校|学校|大学", label):
        return school
    if re.search(r"专业", label):
        return major
    if re.search(r"学历|学位", label):
        return degree
    if re.search(r"主页|github|博客|网站", label, re.I):
        return github
    if re.search(r"身高|体重|婚姻|婚否|性别|邮编|微信|QQ", label, re.I):
        return ""  # Do NOT keep fake sample height/marital status
    return None


def build_section_lines_from_profile(section, profile):
    edu = profile.get("education") or {}
    school = strip_prefix(edu.get("school", ""))
    major = strip_prefix(edu.get("major", ""))
    degree = strip_prefix(edu.get("degree", ""))
    period = strip_prefix(edu.get("period", ""))
    gpa = strip_prefix(edu.get("gpa", ""))
    honors = strip_prefix(edu.get("honors", ""))
    courses = strip_prefix(profile.get("courses", ""))
    name = strip_prefix(profile.get("name", ""))
    role = clean_role_for_slot(profile.get("targetRole", ""), 18)

    if section == "教育背景":
        lines = []
        if school or major:
            head = "  ".join(x for x in [period, school, f"{major}（{degree}）" if degree else major] if x)
            lines.append(head)
        if gpa:
            lines.append(f"GPA / 成绩：{gpa}")
        if courses:
            lines.append(f"主修课程：{courses}")
        if honors:
            lines.append(f"在校荣誉：{honors}")
        return lines

    if section == "工作经历":
        works = [
            w for w in (profile.get("workExperiences") or [])
            if (w.get("company") or "").strip() or (w.get("role") or "").strip()
        ]
        lines = []
        for w in works:
            head = "  ".join(x for x in [w.get("period", "").strip(), w.get("company", "").strip(), w.get("role", "").strip()] if x)
            if head:
                lines.append(head)
            for h in (w.get("highlights") or []):
                if h.strip():
                    lines.append(re.sub(r"^[•·●▪\-]+\s*", "", h.strip()))
        # If user has no work experience yet, place their core projects here so the resume isn't empty!
        if not lines:
            for p in (profile.get("projects") or []):
                if (p.get("name") or "").strip():
                    head = "  ".join(x for x in [p.get("period", "").strip(), p.get("name", "").strip(), p.get("role", "").strip()] if x)
                    if head:
                        lines.append(head)
                    for h in (p.get("highlights") or []):
                        if h.strip():
                            lines.append(re.sub(r"^[•·●▪\-]+\s*", "", h.strip()))
        return lines

    if section == "项目经验":
        lines = []
        for p in (profile.get("projects") or []):
            if (p.get("name") or "").strip() or any(h.strip() for h in (p.get("highlights") or [])):
                head = "  ".join(x for x in [p.get("period", "").strip(), p.get("name", "").strip(), p.get("role", "").strip()] if x)
                if head:
                    lines.append(head)
                for h in (p.get("highlights") or []):
                    if h.strip():
                        lines.append(re.sub(r"^[•·●▪\-]+\s*", "", h.strip()))
        return lines

    if section == "专业技能":
        skills = [s.strip() for s in (profile.get("skills") or []) if s.strip()]
        certs = [c.strip() for c in (profile.get("certificates") or []) if c.strip()]
        return skills + certs

    if section == "校园实践":
        return [c.strip() for c in (profile.get("campusExperiences") or []) if c.strip()]

    if section == "奖项荣誉":
        out = []
        if honors:
            out.append(honors)
        out.extend([c.strip() for c in (profile.get("certificates") or []) if c.strip()])
        return out

    if section == "自我评价":
        ev = (profile.get("selfEvaluation") or "").strip()
        return [ev] if ev else []

    if section == "求职意向":
        return [f"求职意向：{role}"] if role else []

    if section == "兴趣爱好":
        return []  # Never keep fake sample hobbies

    if section == "自荐信":
        lines = [
            "尊敬的招聘负责人：",
            f"您好！我是{name or '应聘者'}，就读于{school or '贵校合作院校'}{major or ''}专业，诚挚应聘贵司「{role or '目标岗位'}」一职。",
            f"在校期间我扎实掌握了{'、'.join((profile.get('skills') or [])[:5]) or '相关专业核心技能'}，并积极参与项目实践与团队协作，具备良好的工程落地与快速学习能力。",
            "随信附上个人简历，期待有机会与您进一步交流。祝贵司蒸蒸日上！",
            f"此致敬礼  {name}",
        ]
        return lines

    return []


FIELD_LABEL_SET = {
    "姓名", "名字", "出生年月", "出生日期", "生日", "年龄",
    "政治面貌", "民族", "电话", "手机", "联系电话", "手机号码",
    "邮箱", "电子邮箱", "住址", "现居", "现居地", "籍贯", "地址", "所在地",
    "毕业院校", "毕业学校", "学校", "院校", "专业", "所学专业",
    "学历", "学位", "求职意向", "应聘岗位", "目标岗位", "意向岗位",
    "身高", "体重", "性别", "婚姻状况", "婚否", "邮编", "微信", "主页",
}


def is_standalone_field_label(txt):
    compact = re.sub(r"[\s：:]+", "", txt)
    return compact if compact in FIELD_LABEL_SET else None


def compute_full_profile_edits(docx_path, profile):
    with zipfile.ZipFile(docx_path, "r") as zf:
        xml_bytes = zf.read("word/document.xml")

    root = ET.fromstring(xml_bytes)
    fallback_ps = set()
    for fb in root.findall(".//mc:Fallback", NS):
        for fp in fb.findall(".//w:p", NS):
            fallback_ps.add(fp)

    # First pass: collect all leaf paragraphs grouped by section
    current_section = "基本信息"
    basic_unlabeled_idx = 0
    pending_table_label = None
    section_slots = {}  # section -> list of (idx, old_txt)
    basic_edits = {}    # old_txt -> new_txt

    name = strip_prefix(profile.get("name", ""))
    role = clean_role_for_slot(profile.get("targetRole", ""), 14)
    phone = strip_prefix(profile.get("phone", ""))
    email = strip_prefix(profile.get("email", ""))

    for idx, p in enumerate(root.findall(".//w:p", NS)):
        if p in fallback_ps or not is_leaf_paragraph(p):
            continue
        txt = extract_paragraph_text(p)
        if not txt:
            continue

        # Table-based templates: if previous cell was a label (e.g. "出生年月" / "电 话"),
        # ALWAYS map this value cell BEFORE JUNK_RE (because dates like "1996.05" and phones like "13500000000" are pure digits!)
        if pending_table_label:
            lbl_check = is_standalone_field_label(txt)
            if lbl_check:
                pending_table_label = lbl_check
                continue
            mapped_val = map_basic_field_value(pending_table_label, profile)
            if mapped_val is not None:
                basic_edits[txt] = mapped_val
            pending_table_label = None
            continue

        if JUNK_RE.match(txt):
            continue

        sec = classify_section(txt)
        if sec:
            current_section = sec
            pending_table_label = None
            continue

        if is_decorative_or_heading(txt):
            pending_table_label = None
            continue

        lbl_only = is_standalone_field_label(txt)
        if lbl_only:
            pending_table_label = lbl_only
            continue

        # Global direct sample-name / phone / email match regardless of floating textbox XML order!
        if re.fullmatch(r"(胡小豆|赵小豆|小豆|王冰冰|张三|李四|XXX)", txt):
            basic_edits[txt] = name
            continue
        if re.fullmatch(r"1[3-9Xx\d\s\-]{5,16}", txt) and not re.search(r"[\u4e00-\u9fa5]", txt):
            basic_edits[txt] = phone
            continue
        if ("@" in txt or re.search(r"[A-Za-z0-9X]+@[A-Za-z0-9X]+\.[A-Za-z]+|^[A-Za-z0-9X]{3,}\.(com|cn|net)$", txt)) and len(txt) <= 32 and not re.search(r"[\u4e00-\u9fa5]", txt):
            basic_edits[txt] = email
            continue

        if current_section == "基本信息":
            parsed = parse_compound_basic_line(txt)
            if parsed:
                parts = []
                any_mapped = False
                for sf in parsed:
                    mapped = map_basic_field_value(sf["label"], profile)
                    if mapped is not None:
                        any_mapped = True
                        if mapped:
                            parts.append(f"{sf['prefix']}{mapped}")
                    else:
                        if not SAMPLE_LEFTOVER_RE.search(sf["value"]):
                            parts.append(f"{sf['prefix']}{sf['value']}")
                        else:
                            any_mapped = True
                if any_mapped:
                    basic_edits[txt] = "    ".join(parts)
            else:
                # Unlabeled basic info slot (e.g. big Name, Role, Phone, Email on cover/sidebar)
                if "@" in txt:
                    basic_edits[txt] = email
                elif re.search(r"1[3-9]\d[\s\-xX*\d]{7,}", txt):
                    basic_edits[txt] = phone
                elif basic_unlabeled_idx == 0 and len(txt) <= 8:
                    basic_edits[txt] = name
                    basic_unlabeled_idx += 1
                elif basic_unlabeled_idx == 1 and len(txt) <= 18:
                    basic_edits[txt] = role
                    basic_unlabeled_idx += 1
                elif SAMPLE_LEFTOVER_RE.search(txt):
                    basic_edits[txt] = ""
        else:
            section_slots.setdefault(current_section, []).append((idx, txt))

    # Second pass: distribute user's section lines across EVERY content slot in each section
    # and GUARANTEE ZERO leftover sample text!
    old_to_new = dict(basic_edits)
    for sec, slot_entries in section_slots.items():
        # Deduplicate identical old_txt within section while preserving order
        unique_old = []
        seen = set()
        for _, t in slot_entries:
            if t not in seen:
                seen.add(t)
                unique_old.append(t)

        user_lines = build_section_lines_from_profile(sec, profile)
        n_slots = len(unique_old)
        for i, old_t in enumerate(unique_old):
            if i < len(user_lines):
                if i == n_slots - 1 and len(user_lines) > n_slots:
                    new_t = "；".join(user_lines[i:])
                else:
                    new_t = user_lines[i]
            else:
                new_t = ""  # Clear ALL leftover sample lines!
            if new_t != old_t:
                old_to_new[old_t] = new_t

    return old_to_new


MANIFEST_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "resume-template-manifests.json")


def get_profile_field(field_key, profile):
    edu = profile.get("education") or {}
    mapping = {
        "name": strip_prefix(profile.get("name", "")),
        "targetRole": clean_role_for_slot(profile.get("targetRole", ""), 14),
        "phone": strip_prefix(profile.get("phone", "")),
        "email": strip_prefix(profile.get("email", "")),
        "city": strip_prefix(profile.get("city", "")),
        "age": strip_prefix(profile.get("age", "")),
        "ethnicity": strip_prefix(profile.get("ethnicity", "")),
        "politicalStatus": strip_prefix(profile.get("politicalStatus", "")),
        "github": strip_prefix(profile.get("github", "")),
        "school": strip_prefix(edu.get("school", "")),
        "major": strip_prefix(edu.get("major", "")),
        "degree": strip_prefix(edu.get("degree", "")),
        "clear": "",
    }
    return mapping.get(field_key, "")


def compute_edits_from_manifest(docx_path, profile):
    stem = os.path.splitext(os.path.basename(docx_path))[0]
    if not os.path.exists(MANIFEST_PATH):
        return None
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        all_manifests = json.load(f)
    manifest = all_manifests.get(stem)
    if not manifest:
        return None

    rules = manifest.get("rules") or {}
    section_counts = manifest.get("sectionCounts") or {}
    section_lines_cache = {}
    old_to_new = {}

    for orig_txt, rule in rules.items():
        kind = rule.get("kind")
        if kind == "clear":
            old_to_new[orig_txt] = ""
        elif kind == "field":
            old_to_new[orig_txt] = get_profile_field(rule.get("field", ""), profile)
        elif kind == "basic_strip":
            parts = [
                get_profile_field("age", profile),
                get_profile_field("city", profile),
                get_profile_field("phone", profile),
                get_profile_field("email", profile),
            ]
            old_to_new[orig_txt] = "    ".join(p for p in parts if p)
        elif kind == "kv":
            parts = []
            for p in rule.get("parts") or []:
                fk = p.get("field", "clear")
                val = get_profile_field(fk, profile)
                if val:
                    parts.append(f"{p.get('prefix', '')}{val}")
            old_to_new[orig_txt] = "    ".join(parts)
        elif kind == "section":
            sec = rule.get("section", "")
            order = int(rule.get("order", 0))
            if sec not in section_lines_cache:
                section_lines_cache[sec] = build_section_lines_from_profile(sec, profile)
            user_lines = section_lines_cache[sec]
            n_slots = max(1, int(section_counts.get(sec, 1)))
            if order < len(user_lines):
                if order == n_slots - 1 and len(user_lines) > n_slots:
                    old_to_new[orig_txt] = "；".join(user_lines[order:])
                else:
                    old_to_new[orig_txt] = user_lines[order]
            else:
                old_to_new[orig_txt] = ""

    return old_to_new


def replace_paragraph_runs_in_xml(p_xml_str, new_text, orig_len):
    # If this paragraph is a single "Label：Value" line with multiple <w:t> runs,
    # preserve the original label runs (which often have custom <w:spacing> for Chinese alignment!)
    # and ONLY replace the value run(s) after the first colon!
    if new_text and re.search(r"[：:]", new_text) and len(re.findall(r"[：:]", new_text)) == 1:
        t_matches = list(re.finditer(r"(<w:t(?:\s+[^>]*)?>)([\s\S]*?)</w:t>", p_xml_str))
        if len(t_matches) >= 2:
            # Find which <w:t> contains the colon (end of label)
            colon_idx = -1
            for idx, m in enumerate(t_matches):
                if "：" in m.group(2) or ":" in m.group(2):
                    colon_idx = idx
                    break
            if colon_idx != -1 and colon_idx < len(t_matches) - 1:
                new_val = re.split(r"[：:]", new_text, maxsplit=1)[1].strip()
                # Compact excessive spaces inside label runs when value is longer (prevents line-wrap pushing address onto next ribbon!)
                need_compact = len(new_text) > orig_len
                parts = []
                last_pos = 0
                for idx, m in enumerate(t_matches):
                    parts.append(p_xml_str[last_pos:m.start()])
                    open_tag, inner = m.group(1), m.group(2)
                    if idx < colon_idx:
                        if need_compact:
                            inner = re.sub(r"\s{2,}", " ", inner)
                            parts.append(open_tag + inner + "</w:t>")
                        else:
                            parts.append(m.group(0))
                    elif idx == colon_idx:
                        cpos = max(inner.find("："), inner.find(":"))
                        kept = inner[: cpos + 1]
                        if need_compact:
                            kept = re.sub(r"\s{2,}", " ", kept)
                        parts.append(open_tag + kept + "</w:t>")
                    elif idx == colon_idx + 1:
                        if 'xml:space="preserve"' not in open_tag:
                            open_tag = open_tag[:-1] + ' xml:space="preserve">'
                        parts.append(open_tag + xml_escape(new_val) + "</w:t>")
                    else:
                        parts.append(open_tag + "</w:t>")
                    last_pos = m.end()
                parts.append(p_xml_str[last_pos:])
                return "".join(parts)

    replaced_first = [False]

    def _sub_t(m):
        open_tag = m.group(1)
        if not replaced_first[0]:
            replaced_first[0] = True
            if 'xml:space="preserve"' not in open_tag:
                open_tag = open_tag[:-1] + ' xml:space="preserve">'
            return open_tag + xml_escape(new_text) + "</w:t>"
        return open_tag + "</w:t>"

    updated = re.sub(r"(<w:t(?:\s+[^>]*)?>)([\s\S]*?)</w:t>", _sub_t, p_xml_str)

    # When clearing an empty slot, strip <w:numPr>...</w:numPr> so Word NEVER renders dangling empty bullet dots!
    if not new_text.strip():
        updated = re.sub(r"<w:numPr>[\s\S]*?</w:numPr>", "", updated)
        return updated

    # Preserve 100% original Word template font sizes so adjacent lines are always uniform!
    return updated


def apply_xml_replacements(src_docx, out_docx, old_to_new, photo_b64="", profile=None):
    profile = profile or {}
    with zipfile.ZipFile(src_docx, "r") as zin:
        xml_bytes = zin.read("word/document.xml")
        xml_str = xml_bytes.decode("utf-8")
        avatar_media = find_avatar_media(zin)

        def _sub_leaf_p(m):
            p_block = m.group(0)
            raw_texts = re.findall(r"<w:t(?:\s+[^>]*)?>([\s\S]*?)</w:t>", p_block)
            if not raw_texts:
                return p_block
            cur_txt = (
                "".join(raw_texts)
                .replace("&amp;", "&")
                .replace("&lt;", "<")
                .replace("&gt;", ">")
                .replace("&quot;", '"')
                .replace("&apos;", "'")
                .replace("\u00a0", " ")
                .strip()
            )
            if cur_txt in old_to_new:
                return replace_paragraph_runs_in_xml(p_block, old_to_new[cur_txt], len(cur_txt))
            # Final safety net: NEVER let obvious template sample placeholders, fake QQ numbers, or lone bullet dots survive!
            if (
                (SAMPLE_LEFTOVER_RE.search(cur_txt) and not is_decorative_or_heading(cur_txt))
                or re.fullmatch(r"[•·●▪■◦]+", cur_txt)
                or (re.fullmatch(r"\d{7,11}", cur_txt) and cur_txt != strip_prefix(profile.get("phone", "")))
            ):
                return replace_paragraph_runs_in_xml(p_block, "", len(cur_txt))
            return p_block

        xml_str = re.sub(
            r"<w:p(?:\s+[^>]*)?>(?:(?!<w:p(?:\s|>))[\s\S])*?</w:p>",
            _sub_leaf_p,
            xml_str,
        )
        new_xml = xml_str.encode("utf-8")

        replacement_img_bytes = None
        if photo_b64 and avatar_media:
            if "," in photo_b64:
                photo_b64 = photo_b64.split(",", 1)[1]
            replacement_img_bytes = base64.b64decode(photo_b64)

        os.makedirs(os.path.dirname(out_docx), exist_ok=True)
        with zipfile.ZipFile(out_docx, "w", zipfile.ZIP_DEFLATED) as zout:
            for item in zin.infolist():
                if item.filename == "word/document.xml":
                    zout.writestr(item, new_xml)
                elif replacement_img_bytes is not None and item.filename == avatar_media:
                    zout.writestr(item, replacement_img_bytes)
                else:
                    zout.writestr(item, zin.read(item.filename))
    return {"ok": True, "replacedCount": len(old_to_new)}


WP_NS = "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
NS_FULL = {"w": W_NS, "mc": MC_NS, "wp": WP_NS}


def get_visual_slots(docx_path):
    """Extract every leaf paragraph sorted by real visual top-to-bottom (Y, X) position!"""
    with zipfile.ZipFile(docx_path, "r") as zf:
        root = ET.fromstring(zf.read("word/document.xml"))

    fallback_ps = set()
    for fb in root.findall(".//mc:Fallback", NS):
        for fp in fb.findall(".//w:p", NS):
            fallback_ps.add(fp)

    all_p = root.findall(".//w:p", NS)
    p_to_idx = {p: i for i, p in enumerate(all_p)}

    # Map each paragraph inside a floating <wp:anchor> to its physical (Y, X) EMU coordinates
    p_coords = {}
    for anchor in root.findall(".//wp:anchor", NS_FULL):
        y_el = anchor.find("wp:positionV/wp:posOffset", NS_FULL)
        x_el = anchor.find("wp:positionH/wp:posOffset", NS_FULL)
        try:
            y_val = int(y_el.text) if y_el is not None and y_el.text else 0
            x_val = int(x_el.text) if x_el is not None and x_el.text else 0
        except ValueError:
            y_val, x_val = 0, 0
        for sub_i, p in enumerate(anchor.findall(".//w:p", NS)):
            if p not in fallback_ps and is_leaf_paragraph(p):
                p_coords[p] = (y_val, x_val, sub_i)

    items = []
    seen_txt = set()
    for i, p in enumerate(all_p):
        if p in fallback_ps or not is_leaf_paragraph(p):
            continue
        txt = extract_paragraph_text(p)
        if not txt or len(txt) < 1 or JUNK_RE.match(txt):
            continue
        if txt in seen_txt:
            continue
        seen_txt.add(txt)
        y_val, x_val, sub_i = p_coords.get(p, (i * 200000, 0, 0))
        items.append({
            "slotIndex": i,
            "y": round(y_val / 9525),  # pixels approx
            "x": round(x_val / 9525),
            "sub": sub_i,
            "text": txt,
        })

    items.sort(key=lambda it: (it["y"], it["x"], it["sub"], it["slotIndex"]))
    return [{"slotIndex": it["slotIndex"], "y": it["y"], "text": it["text"]} for it in items[:110]]


def inspect_docx(docx_path):
    with zipfile.ZipFile(docx_path, "r") as zf:
        xml_bytes = zf.read("word/document.xml")
        avatar_media = find_avatar_media(zf)
        avatar_preview = None
        if avatar_media:
            raw_img = zf.read(avatar_media)
            ext = "png" if avatar_media.lower().endswith(".png") else "jpeg"
            avatar_preview = f"data:image/{ext};base64," + base64.b64encode(raw_img).decode("ascii")

    root = ET.fromstring(xml_bytes)
    fallback_ps = set()
    for fb in root.findall(".//mc:Fallback", NS):
        for fp in fb.findall(".//w:p", NS):
            fallback_ps.add(fp)

    slots = []
    seen = set()
    current_section = "基本信息"
    for idx, p in enumerate(root.findall(".//w:p", NS)):
        if p in fallback_ps or not is_leaf_paragraph(p):
            continue
        txt = extract_paragraph_text(p)
        if not txt or len(txt) < 2 or JUNK_RE.match(txt) or txt in seen:
            continue
        seen.add(txt)
        sec = classify_section(txt)
        if sec:
            current_section = sec
            continue
        if is_decorative_or_heading(txt):
            continue
        slots.append({
            "slotIndex": idx,
            "section": current_section,
            "text": txt,
        })
    return {
        "slots": slots[:95],
        "hasPhoto": bool(avatar_media),
        "photoPreview": avatar_preview,
    }


if __name__ == "__main__":
    action = sys.argv[1]
    if action == "inspect":
        print(json.dumps(inspect_docx(sys.argv[2]), ensure_ascii=False))
    elif action == "inspect_visual":
        print(json.dumps({"slots": get_visual_slots(sys.argv[2])}, ensure_ascii=False))
    elif action == "fill_profile":
        src = sys.argv[2]
        out = sys.argv[3]
        payload_file = sys.argv[4]
        with open(payload_file, "r", encoding="utf-8") as f:
            payload = json.load(f)
        profile = payload.get("profile") or {}
        photo_b64 = payload.get("photoBase64") or profile.get("avatarDataUrl") or ""
        old_to_new = compute_edits_from_manifest(src, profile)
        if old_to_new is None:
            old_to_new = compute_full_profile_edits(src, profile)
        res = apply_xml_replacements(src, out, old_to_new, photo_b64, profile)
        print(json.dumps(res, ensure_ascii=False))
    elif action == "apply":
        src = sys.argv[2]
        out = sys.argv[3]
        payload_file = sys.argv[4]
        with open(payload_file, "r", encoding="utf-8") as f:
            payload = json.load(f)
        edits_map = payload.get("edits") or {}
        photo_b64 = payload.get("photoBase64") or ""
        with zipfile.ZipFile(src, "r") as zin:
            root = ET.fromstring(zin.read("word/document.xml"))
            all_p = root.findall(".//w:p", NS)
            old_to_new = {}
            for k, new_val in edits_map.items():
                try:
                    idx = int(k)
                except ValueError:
                    continue
                if 0 <= idx < len(all_p):
                    old_txt = extract_paragraph_text(all_p[idx])
                    if old_txt and old_txt != new_val:
                        old_to_new[old_txt] = new_val
        res = apply_xml_replacements(src, out, old_to_new, photo_b64, profile)
        print(json.dumps(res, ensure_ascii=False))
