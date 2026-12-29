"""Home artwork. Painter-ordered, continuously shaded parametric mesh."""
from math import *
from pathlib import Path
target=Path(__file__).parent/'web/hero.svg'
markup=['''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 264" width="420" height="264" fill="none">
<defs>
 <linearGradient id="fade" x2="1" y2=".34" y1="0"><stop stop-color="#ab9cf8" stop-opacity=".05"/><stop offset=".48" stop-color="#8771ee" stop-opacity=".75"/><stop offset="1" stop-color="#ab9cf8" stop-opacity="0"/></linearGradient>
 <linearGradient id="net" x2="0.1" y2="1"><stop stop-color="#fff" stop-opacity=".94"/><stop offset=".48" stop-color="#ebe6ff" stop-opacity=".83"/><stop offset="1" stop-color="#cbc6ff" stop-opacity=".54"/></linearGradient>
 <radialGradient id="shadow"><stop stop-color="#6545c9" stop-opacity=".34"/><stop offset="1" stop-color="#7251d9" stop-opacity="0"/></radialGradient>
 <linearGradient id="orange" x1=".1" y1="0" x2=".7" y2=".9"><stop stop-color="#ffdf93"/><stop offset=".65" stop-color="#ffad52"/><stop offset="1" stop-color="#f58c40"/></linearGradient>
 <linearGradient id="blue" x1=".3" y1="0" x2=".55" y2="1"><stop stop-color="#a99dfc"/><stop offset=".7" stop-color="#6453e6"/><stop offset="1" stop-color="#4e3bcc"/></linearGradient>
 <marker id="dot" refX="8" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path fill="#8d81ce" d="M0 0L9 4L0 8L2 4Z"/></marker>
</defs>
<ellipse cx="227" cy="204" rx="164" ry="44" fill="url(#shadow)"/>
<g stroke="url(#fade)" stroke-width="0.8" opacity=".52">
''']
add=markup.append
for k in range(-6,7):
    add(f'<path d="M{55+k*17} {173+k*6.4}l253 -95.2M{108+k*17} {92-k*6.4}l260 98"/>')
add('''</g><g stroke="#8d81ce" stroke-width="1.05" marker-end="url(#dot)" opacity=".88">
<path d="M74 112L381 221"/><path d="M366 104L50 229"/><path d="M221 186V13"/>
</g><g font-size="15" fill="#7569b4" font-family="Georgia,Times New Roman,serif" font-style="italic">
<text x="386" y="225">x</text><text x="38" y="234">y</text><text x="229" y="20">z</text>
</g><path d="M49 169 C4 122 234 -4 343 38C435 74 286 201 117 199Q69 199 49 169Z" stroke="#8c7dda" stroke-width="1.1" stroke-dasharray="4 6" opacity=".55"/>
<path d="M112 36v19M102.5 45.5h19M371 139v13M364.5 145.5h13" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>
<circle cx="151" cy="50" r="5" fill="url(#orange)"/><circle cx="339" cy="40" r="8" fill="url(#blue)"/>
<circle cx="22" cy="131" r="3.3" fill="#a093e7"/>
''')
# z = f(u,v)
def height(u,v):
    return 80*sin((u-.05)*pi*.92)*cos((v+.12)*pi*.77)+16*cos((u+v)*pi*.84)+6*v
def pr(u,v):
    return (220+89*u-74*v,133+32*u+31*v-height(u,v))
def pt(p):return '%.1f %.1f'%p
def project(uv):return pt(pr(*uv))
def col(u,v):
    f=height(u,v)
    f1=(height(u+.001,v)-f)/.001
    f2=(height(u,v+.001)-f)/.001
    # light from left
    bright=min(1,max(0,.56+f*.0024+f1*.0009-f2*.00091-.19*u-.075*v))
    stops=[(65,47,180),(92,68,218),(118,96,241),(143,131,255),(166,166,255),(195,207,255),(214,233,255)]
    val=bright*(len(stops)-1);k=min(len(stops)-2,floor(val))
    return '#%02x%02x%02x'%tuple(round(a+(b-a)*(val-k)) for a,b in zip(stops[k],stops[k+1]))
N=30
def p(i,j):return (-1+2*i/N,-1+2*j/N)
add('<g stroke-linejoin="round" stroke-linecap="round">')
for d in range(0,2*N-1):
    for i in range(max(0,d-N+1),min(d+1,N)):
        j=d-i
        v=[p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)]
        pts='M'+'L'.join(project(x) for x in v)+'Z'
        co=col(*p(i+.5,j+.5))
        add(f'<path d="{pts}" fill="{co}" stroke="{co}" stroke-width="1.04"/>')
        add(f'<path d="{pts}" stroke="#f2f2ff" stroke-width=".78" opacity=".61"/>')
add('</g>')
add('''<path d="M48 167C84 237 330 178 374 83" stroke="white" stroke-width="1.8" opacity=".91"/>
<circle cx="317" cy="143" r="10" fill="url(#orange)"/>
<circle cx="79" cy="190" r="6" fill="url(#blue)"/>
<path d="M363 155l2.4 6.8 7.1 2.2-7.1 2.2-2.4 6.8-2.4-6.8-7.1-2.2 7.1-2.2Z" fill="#fff"/>
<circle cx="381" cy="107" r="3.3" fill="#9994f3"/>
</svg>''')
target.write_text(''.join(markup),'utf-8')
