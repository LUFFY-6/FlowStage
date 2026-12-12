#!/usr/bin/env python3
"""
Offline PPTX Blueprint Pre-Analyzer for FlowStage.
Parses every real .pptx template in public/ppt-templates/files/ directly from OOXML
and generates scripts/ppt-template-blueprints.json containing:
  - Exact visual-sorted text slots (shapePath, shapeName, topPct, leftPct, fontSizePt, safeMaxChars, roleHint)
  - Per-slide semantic role (cover / toc / divider / content / closing)
  - Recommended 8-10 slide golden defense skeleton (recommendedSlideIndices) so LLM trims bloated sample decks cleanly.
"""

import json
import math
import os
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

NS = {
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
    "rel": "http://schemas.openxmlformats.org/package/2006/relationships",
}

SHAPE_TAGS = {
    f"{{{NS['p']}}}sp",
    f"{{{NS['p']}}}pic",
    f"{{{NS['p']}}}grpSp",
    f"{{{NS['p']}}}graphicFrame",
    f"{{{NS['p']}}}cxnSp",
}

CLOSING_RE = re.compile(r"(感谢聆听|谢谢观看|谢谢聆听|感谢各位|敬请批评|答辩完毕|THANK\s*YOU|THANKS|Q\s*&\s*A)", re.I)
TOC_RE = re.compile(r"(目\s*录|CONTENTS|CATALOG|CONTENT)", re.I)
DIVIDER_RE = re.compile(r"(PART\s*0?[1-9]|第[一二三四五六]章|0[1-6]\b|章节过渡)", re.I)
NUM_ONLY_RE = re.compile(r"^(0?[1-9]|PART\s*0?[1-9]|P?0?[1-9]|[一二三四五六])$", re.I)
META_RE = re.compile(r"(答辩人|汇报人|指导老师|导师|班级|学号|专业|时间|日期|20\d\d|XX大学|旗舰店)", re.I)


def get_ordered_slide_paths(zf: zipfile.ZipFile):
    """Return list of internal zip paths for slides in exact presentation order + slide (cx, cy)."""
    cx, cy = 12192000, 6858000
    try:
        pres_xml = ET.fromstring(zf.read("ppt/presentation.xml"))
    except Exception:
        return [], cx, cy

    sld_sz = pres_xml.find("p:sldSz", NS)
    if sld_sz is not None:
        try:
            cx = int(sld_sz.attrib.get("cx", cx))
            cy = int(sld_sz.attrib.get("cy", cy))
        except ValueError:
            pass

    rels_map = {}
    try:
        rels_xml = ET.fromstring(zf.read("ppt/_rels/presentation.xml.rels"))
        for rel in rels_xml.findall("rel:Relationship", NS):
            rid = rel.attrib.get("Id", "")
            target = rel.attrib.get("Target", "")
            if rid and target:
                norm = target.lstrip("/")
                if not norm.startswith("ppt/"):
                    norm = "ppt/" + norm
                rels_map[rid] = norm
    except Exception:
        pass

    slide_paths = []
    sld_id_lst = pres_xml.find("p:sldIdLst", NS)
    if sld_id_lst is not None:
        for sld_id in sld_id_lst.findall("p:sldId", NS):
            rid = sld_id.attrib.get(f"{{{NS['r']}}}id", "")
            if rid in rels_map and rels_map[rid] in zf.namelist():
                slide_paths.append(rels_map[rid])

    if not slide_paths:
        # Fallback numeric sort
        found = [n for n in zf.namelist() if re.match(r"^ppt/slides/slide\d+\.xml$", n)]
        found.sort(key=lambda s: int(re.search(r"slide(\d+)\.xml$", s).group(1)))
        slide_paths = found

    return slide_paths, max(cx, 1), max(cy, 1)


def extract_text_and_font(sp_elem: ET.Element):
    tx_body = sp_elem.find("p:txBody", NS)
    if tx_body is None:
        return "", 0.0

    paras = []
    max_sz = 0.0
    for p in tx_body.findall("a:p", NS):
        runs = []
        for r in p.findall("a:r", NS):
            t = r.find("a:t", NS)
            if t is not None and t.text:
                runs.append(t.text)
            rpr = r.find("a:rPr", NS)
            if rpr is not None and "sz" in rpr.attrib:
                try:
                    max_sz = max(max_sz, int(rpr.attrib["sz"]) / 100.0)
                except ValueError:
                    pass
        # Also check field elements <a:fld>
        for fld in p.findall("a:fld", NS):
            t = fld.find("a:t", NS)
            if t is not None and t.text:
                runs.append(t.text)
        line = "".join(runs).strip()
        if line:
            paras.append(line)

    text = "\n".join(paras).strip()
    if max_sz == 0.0:
        # Check paragraph defRPr or listStyle
        for def_rpr in tx_body.findall(".//a:defRPr", NS):
            if "sz" in def_rpr.attrib:
                try:
                    max_sz = max(max_sz, int(def_rpr.attrib["sz"]) / 100.0)
                except ValueError:
                    pass
    return text, round(max_sz, 1)


def extract_xfrm(elem: ET.Element):
    sp_pr = elem.find("p:spPr", NS)
    if sp_pr is None:
        sp_pr = elem.find("p:grpSpPr", NS)
    if sp_pr is None:
        return 0, 0, 0, 0
    xfrm = sp_pr.find("a:xfrm", NS)
    if xfrm is None:
        return 0, 0, 0, 0
    off = xfrm.find("a:off", NS)
    ext = xfrm.find("a:ext", NS)
    x = int(off.attrib.get("x", 0)) if off is not None else 0
    y = int(off.attrib.get("y", 0)) if off is not None else 0
    w = int(ext.attrib.get("cx", 0)) if ext is not None else 0
    h = int(ext.attrib.get("cy", 0)) if ext is not None else 0
    return x, y, w, h


def collect_shapes(parent: ET.Element, slide_w: int, slide_h: int, prefix="", out=None):
    if out is None:
        out = []
    com_idx = 0
    for child in parent:
        if child.tag not in SHAPE_TAGS:
            continue
        com_idx += 1
        shape_path = f"{prefix}.{com_idx}" if prefix else str(com_idx)

        if child.tag == f"{{{NS['p']}}}grpSp":
            collect_shapes(child, slide_w, slide_h, prefix=shape_path, out=out)
        elif child.tag == f"{{{NS['p']}}}sp":
            text, font_pt = extract_text_and_font(child)
            if not text:
                continue
            nv_pr = child.find("p:nvSpPr/p:cNvPr", NS)
            shape_name = nv_pr.attrib.get("name", "") if nv_pr is not None else ""
            x, y, w, h = extract_xfrm(child)
            left_pct = round(max(0.0, min(100.0, x / slide_w * 100.0)), 1)
            top_pct = round(max(0.0, min(100.0, y / slide_h * 100.0)), 1)
            width_pct = round(max(0.0, min(100.0, w / slide_w * 100.0)), 1)
            height_pct = round(max(0.0, min(100.0, h / slide_h * 100.0)), 1)

            clean_len = len(text.replace("\n", ""))
            # Scientific safeMaxChars: honor original text footprint closely to avoid overflow
            if clean_len <= 6:
                safe_max = max(8, clean_len + 4)
            elif clean_len <= 20:
                safe_max = max(16, math.ceil(clean_len * 1.25))
            else:
                safe_max = min(180, math.ceil(clean_len * 1.2))

            # Role hint for LLM Content Director
            if NUM_ONLY_RE.match(text.strip()):
                role_hint = "decor_num"
            elif META_RE.search(text) and clean_len <= 36:
                role_hint = "meta"
            elif font_pt >= 24 or (top_pct <= 22 and clean_len <= 28):
                role_hint = "title"
            elif clean_len <= 24:
                role_hint = "subtitle"
            else:
                role_hint = "body"

            out.append({
                "shapePath": shape_path,
                "shapeName": shape_name,
                "text": text[:240],
                "fontSize": font_pt,
                "maxChars": safe_max,
                "leftPct": left_pct,
                "topPct": top_pct,
                "widthPct": width_pct,
                "heightPct": height_pct,
                "roleHint": role_hint,
            })
    return out


def classify_slide_role(slide_index: int, total_slides: int, shapes: list):
    joined = " ".join(s["text"] for s in shapes)
    total_chars = sum(len(s["text"]) for s in shapes)
    if slide_index == 1:
        return "cover"
    if slide_index == total_slides and (CLOSING_RE.search(joined) or total_chars <= 60):
        return "closing"
    if CLOSING_RE.search(joined) and total_chars <= 80:
        return "closing"
    if slide_index <= 3 and TOC_RE.search(joined):
        return "toc"
    if len(shapes) <= 4 and total_chars <= 55 and DIVIDER_RE.search(joined):
        return "divider"
    if len(shapes) == 0:
        return "visual_only"
    return "content"


def pick_recommended_slides(slides_info: list, target_count: int = 9):
    """Select an optimal 8-10 slide defense skeleton with cover, toc, key content, and closing."""
    total = len(slides_info)
    if total <= target_count:
        return [s["slideIndex"] for s in slides_info if s["role"] != "visual_only"] or [1]

    selected = []
    # 1. Cover
    selected.append(1)

    # 2. First TOC if exists
    toc_slides = [s["slideIndex"] for s in slides_info if s["role"] == "toc" and s["slideIndex"] != 1]
    if toc_slides:
        selected.append(toc_slides[0])

    # 3. Closing slide (last closing or last slide)
    closing_slides = [s["slideIndex"] for s in slides_info if s["role"] == "closing" and s["slideIndex"] > 1]
    closing_idx = closing_slides[-1] if closing_slides else total

    # 4. Pick rich content slides evenly distributed across the deck (avoiding empty/duplicate fillers)
    candidates = [
        s for s in slides_info
        if s["slideIndex"] not in selected
        and s["slideIndex"] != closing_idx
        and s["role"] in ("content", "divider")
        and len(s["shapes"]) >= 2
    ]
    # Prefer rich content slides with 2-10 text boxes
    content_only = [s for s in candidates if s["role"] == "content"]
    pool = content_only if len(content_only) >= (target_count - len(selected) - 1) else candidates

    need = max(1, target_count - len(selected) - 1)
    if len(pool) <= need:
        selected.extend(s["slideIndex"] for s in pool)
    else:
        step = len(pool) / float(need)
        for i in range(need):
            pick = pool[min(len(pool) - 1, int(round(i * step)))]
            if pick["slideIndex"] not in selected:
                selected.append(pick["slideIndex"])

    if closing_idx not in selected:
        selected.append(closing_idx)

    selected = sorted(set(selected))
    return selected


def analyze_pptx(pptx_path: Path, template_id: str):
    with zipfile.ZipFile(pptx_path, "r") as zf:
        slide_paths, sw, sh = get_ordered_slide_paths(zf)
        total = len(slide_paths)
        slides_info = []
        for idx, spath in enumerate(slide_paths, start=1):
            try:
                root = ET.fromstring(zf.read(spath))
            except Exception:
                continue
            sp_tree = root.find("p:cSld/p:spTree", NS)
            shapes = collect_shapes(sp_tree, sw, sh) if sp_tree is not None else []
            # Sort in visual top-to-bottom, left-to-right reading order
            shapes.sort(key=lambda item: (round(item["topPct"] / 6.0), item["leftPct"]))
            role = classify_slide_role(idx, total, shapes)
            slides_info.append({
                "slideIndex": idx,
                "role": role,
                "shapeCount": len(shapes),
                "shapes": shapes,
            })

        rec = pick_recommended_slides(slides_info, target_count=9)
        return {
            "templateId": template_id,
            "totalSlides": total,
            "recommendedSlideIndices": rec,
            "slides": slides_info,
        }


def main():
    root_dir = Path(__file__).resolve().parent.parent
    files_dir = root_dir / "public" / "ppt-templates" / "files"
    out_path = root_dir / "scripts" / "ppt-template-blueprints.json"

    if not files_dir.exists():
        print(f"ERROR: {files_dir} not found", file=sys.stderr)
        sys.exit(1)

    pptx_files = sorted(files_dir.glob("*.pptx"))
    blueprints = {}
    total_slides = 0
    total_shapes = 0

    for fp in pptx_files:
        tid = fp.stem
        try:
            bp = analyze_pptx(fp, tid)
            blueprints[tid] = bp
            total_slides += bp["totalSlides"]
            total_shapes += sum(s["shapeCount"] for s in bp["slides"])
        except Exception as e:
            print(f"WARN: skipped {fp.name}: {e}", file=sys.stderr)

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(blueprints, f, ensure_ascii=False, separators=(",", ":"))

    print(
        f"OK: Analyzed {len(blueprints)} PPTX templates | "
        f"total_slides={total_slides} | total_text_slots={total_shapes} -> {out_path}"
    )


if __name__ == "__main__":
    main()
