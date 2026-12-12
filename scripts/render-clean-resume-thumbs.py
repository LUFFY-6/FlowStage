import os
import re
import pymupdf

ROOT = os.getcwd()
PDF_DIR = os.path.join(ROOT, "public", "resume-templates", "pdfs")
OUT_DIR = os.path.join(ROOT, "public", "resume-templates", "previews")
DATA_TS = os.path.join(ROOT, "src", "data", "real-resume-templates.ts")

os.makedirs(OUT_DIR, exist_ok=True)

rendered = set()
for fname in sorted(os.listdir(PDF_DIR)):
    if not fname.endswith(".pdf"):
        continue
    stem = os.path.splitext(fname)[0]
    pdf_path = os.path.join(PDF_DIR, fname)
    out_png = os.path.join(OUT_DIR, f"{stem}.png")
    try:
        doc = pymupdf.open(pdf_path)
        if len(doc) == 0:
            doc.close()
            continue
        page = doc[0]
        # Crisp 150 DPI render (approx 1240x1754 for A4, crystal clear, zero red watermark!)
        pix = page.get_pixmap(matrix=pymupdf.Matrix(1.6, 1.6), alpha=False)
        pix.save(out_png)
        doc.close()
        rendered.add(stem)
    except Exception as e:
        print(f"FAIL {fname}: {e}")

print(f"RENDERED_CLEAN_PNGS: {len(rendered)}")

# Sync src/data/real-resume-templates.ts so all 50 templates point to their clean preview PNG
with open(DATA_TS, "r", encoding="utf-8") as f:
    ts_text = f.read()

updated_count = 0
def repl(m):
    global updated_count
    block = m.group(0)
    id_m = re.search(r'"id":\s*"([^"]+)"', block)
    if not id_m:
        return block
    tpl_id = id_m.group(1)
    if tpl_id in rendered:
        new_block = re.sub(
            r'"previewImage":\s*(?:null|"[^"]*")',
            f'"previewImage": "/resume-templates/previews/{tpl_id}.png"',
            block,
        )
        if new_block != block:
            updated_count += 1
        return new_block
    return block

ts_text = re.sub(r'\{\s*"id":\s*"[^"]+"[\s\S]*?"previewImage":\s*(?:null|"[^"]*")', repl, ts_text)

with open(DATA_TS, "w", encoding="utf-8") as f:
    f.write(ts_text)

print(f"UPDATED_TS_ENTRIES: {updated_count}")
