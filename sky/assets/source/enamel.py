"""Original enamel controls and logbook lettering. Run from sky/assets."""
from pathlib import Path
import subprocess
paths={
 'drop':'M32 12 Q44 28 44 36 A12 12 0 1 1 20 36 Q20 28 32 12Z',
 'play':'M23 17 48 32 23 47Z',
 'pause':'M24 19V45 M40 19V45',
 'retry':'M18 30A15 15 0 1 1 23 44 M18 19V31H30',
 'brake':'M16 20 32 32 48 20 M16 33 32 45 48 33',
 'boost':'M16 31 32 19 48 31 M16 44 32 32 48 44',
 'sound':'M14 27H21L32 18V46L21 37H14Z M40 25Q46 32 40 39 M46 19Q56 32 46 45',
 'home':'M14 31 32 15 50 31 M20 27V46H44V27 M29 46V36H35V46',
 'map':'M14 20 26 16 38 21 50 17V44L38 48 26 43 14 47Z M26 16V43 M38 21V48',
 'logbook':'M16 16H30L32 19 34 16H48V45H35L32 48 29 45H16Z M32 19V48',
 'repair':'M17 42 33 26Q32 13 44 16L39 23 43 27 49 22Q52 34 39 33L23 49Z',
 'close':'M21 21 43 43 M21 43 43 21',
 'camera':'M14 23H24L27 18H37L40 23H50V45H14Z M39 34A7 7 0 1 1 25 34 7 7 0 1 1 39 34',
 'scoop':'M18 25Q25 33 32 25T46 25 M18 38Q25 46 32 38T46 38',
 'back':'M31 18 17 32 31 46 M17 32H48',
}
for key,path in paths.items():
    enamel={'drop':'#007A81','boost':'#AE3926','play':'#A73220'}.get(key,'#143849')
    art=f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<title>{key.title()}</title>
<circle cx="32" cy="32" r="30" fill="{enamel}" stroke="#704B29" stroke-width="3"/>
<circle cx="32" cy="32" r="28" fill="none" stroke="#F4C675" stroke-width="2"/>
<path d="M11 20Q24 0 47 13" fill="none" stroke="#FFF2C2" stroke-width="2"/>
<path d="{path}" fill="none" stroke="#FFF5D8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>"""
    Path('ui',key+'.svg').write_text(art)
for name,title,colour,mark in [('emberflight','EMBERFLIGHT','#153948','M65 23Q18 70 64 88Q102 77 78 42L66 65Z'),('saltwing','SALTWING','#166667','M18 48L56 55 64 22 73 55 111 48 73 71 64 88 56 71Z'),('bucket37','BUCKET 37','#8E3322','M65 19Q12 80 65 86Q111 80 65 19Z')]:
    svg=f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 112">
<title>{title}</title>
<rect x="3" y="3" width="554" height="106" rx="19" fill="{colour}" stroke="#C09254" stroke-width="6"/>
<rect x="11" y="11" width="538" height="90" rx="12" fill="none" stroke="#F9D995" stroke-width="2"/>
<path fill="#F3BD50" d="{mark}"/>
<path d="M20 79Q45 66 64 79T108 79" fill="none" stroke="#FAEAC7" stroke-width="5"/>
<text x="123" y="76" fill="#FFF0C8" font-family="DejaVu Sans,sans-serif" font-size="53" font-style="italic" font-weight="bold" letter-spacing="-1">{title}</text>
</svg>"""
    Path('ui','logo-'+name+'.svg').write_text(svg)
for key,words in [('skim','SKIM THE SEA'),('drop','BREAK THE FIRE LINE'),('town','BRING THEM HOME')]:
    subprocess.run(['magick','concept/'+key+'.webp','-resize','1080x1920!','-fill','#102f3a','-draw','rectangle 0,0 1080,213','-fill','#f3bd50','-draw','rectangle 0,208 1080,214','-font','DejaVu-Sans-Bold','-gravity','North','-pointsize','33','-annotate','+0+34','E M B E R F L I G H T','-pointsize','79','-fill','#fff1cd','-annotate','+0+90',words,'-quality','82','ui/store-'+key+'.jpg'],check=True)
