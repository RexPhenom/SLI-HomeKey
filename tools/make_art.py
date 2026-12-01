"""Generates the illustrated SVG pictures for every craft and building type.
Run:  python3 tools/make_art.py   (writes assets/crafts/*.svg and assets/buildings/*.svg)"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from art_lib import *
import motifs_a, motifs_b, motifs_c, motifs_d, motifs_e
from data import CRAFTS, BUILDINGS

GLOW={"pre-build":"#4aa3ff","structure":"#f5c542","services":"#35d0c0","finishing":"#b07bff","furniture":"#ff9b54","exterior":"#3ecf8e","handover":"#ffd36b","building":"#f5c542"}
TOP={"pre-build":"#0d2a63","structure":"#2b2410","services":"#0a3a46","finishing":"#2a1a55","furniture":"#3a2410","exterior":"#0d3a22","handover":"#3a2e0a","building":"#0d2a63"}

def scene(motif, phase, scale=1.0, dy=0):
    glow=GLOW[phase]; top=TOP[phase]
    sc=f"translate({300-150*scale},{230-130*scale+dy}) scale({scale})"
    stars="".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#ffe08a" opacity=".{o}"/>' for x,y,r,o in [(70,90,2,6),(520,120,3,5),(90,420,2,4),(540,380,2,6),(300,60,2,5),(60,250,3,4),(548,250,2,5)])
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 760" preserveAspectRatio="xMidYMin slice" role="img">
<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{top}"/><stop offset=".55" stop-color="#07102a"/><stop offset="1" stop-color="#05070d"/></linearGradient>
<radialGradient id="gl" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="{glow}" stop-opacity=".5"/><stop offset="1" stop-color="{glow}" stop-opacity="0"/></radialGradient>
<pattern id="gr" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#fff" stroke-opacity=".05"/></pattern></defs>
<rect width="600" height="760" fill="url(#bg)"/><rect width="600" height="760" fill="url(#gr)"/>
<circle cx="300" cy="250" r="250" fill="url(#gl)"/><circle cx="300" cy="250" r="196" fill="none" stroke="#f5c542" stroke-opacity=".28" stroke-width="2" stroke-dasharray="6 10"/>
{stars}<ellipse cx="300" cy="{230+108*scale+dy}" rx="{105*scale}" ry="{12*scale}" fill="#000" opacity=".4"/>
<g transform="{sc}">{motif()}</g></svg>'''

def main():
    root=os.path.join(os.path.dirname(__file__),"..","assets")
    os.makedirs(os.path.join(root,"crafts"),exist_ok=True); os.makedirs(os.path.join(root,"buildings"),exist_ok=True)
    allm={}
    for mod in (motifs_a,motifs_b,motifs_c,motifs_d): allm.update(mod.M)
    n=0
    for slug,name,phase,icon,desc in CRAFTS:
        open(os.path.join(root,"crafts",slug+".svg"),"w").write(scene(allm[slug],phase,1.15)); n+=1
    for slug,name,floors,desc,crafts in BUILDINGS:
        open(os.path.join(root,"buildings",slug+".svg"),"w").write(scene(motifs_e.B[slug],"building",1.3,0)); n+=1
    print("wrote",n,"pictures")
main()
