from pathlib import Path
here = Path(__file__).parent
B, K, W = '#2563EB', '#0B0F14', '#FFFFFF'
marks = {
 'a-facet': f'<path fill="{B}" d="M50 8 62 29 29 88H5Z"/><path fill="{B}" d="M66 36 96 88H72L54 55Z"/><path fill="{B}" d="M50 62 65 88H35Z"/>',
 'b-ascent': f'<path fill="{B}" d="M50 8 66 36H34Z"/><path fill="currentColor" d="M31 42H69L80 62H20ZM17 68H83L95 88H5Z"/>',
 'c-apex': f'<g fill="none" stroke-width="11" stroke-linejoin="miter"><path stroke="currentColor" d="M10 88 50 16 90 88"/><path stroke="{B}" d="M34 88 50 60 66 88"/></g>',
}
names = {'a-facet': 'A — Facet (closest to the reference)', 'b-ascent': 'B — Ascent (three levels: design, build, elevate)', 'c-apex': 'C — Apex (constant stroke, simplest at small sizes)'}
word = '<g fill="none" stroke="currentColor" stroke-width="7"><path d="M0 40 18 4 36 40M46 4H82M64 4V40M94 40V4H114A10 10 0 0 1 114 24H94M110 24 126 40M142 0V40M156 40 174 4 192 40"/></g>'
def svg(vb, body, label, w): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{w}" role="img" aria-label="{label}" color="{W}">{body}</svg>'
rows = ''
for key, mark in marks.items():
    ltr = f'{mark}<g transform="translate(120 28)">{word}</g>'
    # Arabic: mark leads from the right; the Latin name is not mirrored.
    ar = f'<g transform="translate(212 0)">{mark}</g><g transform="translate(2 18)">{word}</g><text x="196" y="86" direction="rtl" text-anchor="start" fill="#94A3B8" font-family="IBM Plex Sans Arabic, sans-serif" font-size="20">صمّم. ابنِ. ارتقِ.</text>'
    files = {'mark': svg('0 0 100 100', mark, 'ATRIA', 100), 'lockup': svg('0 0 316 100', ltr, 'ATRIA', 316), 'lockup-ar': svg('0 0 312 100', ar, 'ATRIA', 312)}
    for n, s in files.items(): (here / f'{key}-{n}.svg').write_text(s)
    mono = files['mark'].replace(B, K).replace(W, K)
    rows += f'<section class="ds-card"><h2 dir="auto">{names[key]}</h2><div class="row" dir="ltr">{files["lockup"]}{files["lockup-ar"]}</div><div class="row">{files["mark"].replace("width=\"100\"","width=\"48\"")}{files["mark"].replace("width=\"100\"","width=\"24\"")}<span class="light">{mono}</span></div></section>'
styles = here.parent / 'src/styles'
css = (styles/'tokens.css').read_text() + (styles/'design-system.css').read_text()
html = f'''<!doctype html><html lang="ar" dir="rtl" data-theme="atria-dark"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ATRIA — مفاهيم الشعار</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600&family=Montserrat:wght@400;600&display=swap">
<style>{css} body{{margin:0 auto;max-width:56rem;padding:var(--space-4);background:var(--color-bg);color:var(--color-text);font-family:var(--font-sans);line-height:1.8}} section{{margin-block:var(--space-6)}} h2{{font-size:var(--text-lg)}} .row{{display:flex;flex-wrap:wrap;gap:var(--space-8);align-items:center;margin-block:var(--space-4)}} svg{{max-width:100%;height:auto}} .light{{background:#fff;padding:var(--space-3);width:72px}}</style>
<h1>مفاهيم شعار ATRIA للمراجعة</h1><p>لم يُعتمد أي شعار بعد. اختر A أو B أو C.</p>{rows}
<section class="ds-card"><h2>المكوّنات</h2><div class="row"><button class="ds-btn">ابدأ مشروعك</button><button class="ds-btn ds-btn--secondary">تواصل معنا</button><span class="ds-badge">مسودة</span></div><label for="n">الاسم</label><input id="n" class="ds-input" placeholder="اكتب اسمك"></section></html>'''
(here/'index.html').write_text(html)
