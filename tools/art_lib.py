"""Tiny SVG helpers and the colour palette used by the HomeKey art generator."""
G="#f5c542"; G2="#ffe08a"; D="#c98f12"; W="#e8ecf4"; N="#1b3f8f"; N2="#0d2a63"; NK="#07102a"
S="#9aa6bf"; S2="#6b7792"; CONC="#8e97a8"; RED="#e0533d"; GRN="#3ecf8e"; BLU="#4aa3ff"; WOOD="#c68642"; WOOD2="#8a5a2b"; BRICK="#c4694d"

def a(**k):
    out=""
    for key,v in k.items():
        if v is None: continue
        out+=f' {key.replace("_","-")}="{v}"'
    return out
def R(x,y,w,h,fill=None,rx=0,stroke=None,sw=0,op=None,tr=None):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}"'+a(rx=rx or None,fill=fill or "none",stroke=stroke,stroke_width=sw or None,opacity=op,transform=tr)+"/>"
def C(cx,cy,r,fill=None,stroke=None,sw=0,op=None):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}"'+a(fill=fill or "none",stroke=stroke,stroke_width=sw or None,opacity=op)+"/>"
def E(cx,cy,rx,ry,fill=None,stroke=None,sw=0,op=None):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}"'+a(fill=fill or "none",stroke=stroke,stroke_width=sw or None,opacity=op)+"/>"
def L(x1,y1,x2,y2,stroke=G,sw=6,op=None,dash=None):
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" stroke-width="{sw}" stroke-linecap="round"'+a(opacity=op,stroke_dasharray=dash)+"/>"
def P(pts,fill=None,stroke=None,sw=0,op=None):
    return f'<polygon points="{pts}"'+a(fill=fill or "none",stroke=stroke,stroke_width=sw or None,stroke_linejoin="round",opacity=op)+"/>"
def PL(pts,stroke=G,sw=6,fill="none"):
    return f'<polyline points="{pts}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/>'
def D_(d,fill=None,stroke=None,sw=0,op=None):
    return f'<path d="{d}"'+a(fill=fill or "none",stroke=stroke,stroke_width=sw or None,stroke_linecap="round",stroke_linejoin="round",opacity=op)+"/>"
def G_(*items,tr=None,op=None):
    return "<g"+a(transform=tr,opacity=op)+">"+"".join(items)+"</g>"
def windows(x,y,w,h,fill=BLU,cols=2,rows=2,gap=4):
    out=R(x,y,w,h,N2,3,G,3); cw=(w-gap*(cols+1))/cols; ch=(h-gap*(rows+1))/rows
    for i in range(cols):
        for j in range(rows): out+=R(round(x+gap+i*(cw+gap),1),round(y+gap+j*(ch+gap),1),round(cw,1),round(ch,1),fill,1,None,0,.85)
    return out
def bolt(x,y,s=1,fill=G):
    pts=[(40,0),(10,55),(32,55),(18,110),(62,40),(38,40),(55,0)]
    return P(" ".join(f"{round(x+px*s,1)},{round(y+py*s,1)}" for px,py in pts),fill,G2,2)
def spark(x,y,s=10,fill=G2):
    return P(f"{x},{y-s} {x+s*.28},{y-s*.28} {x+s},{y} {x+s*.28},{y+s*.28} {x},{y+s} {x-s*.28},{y+s*.28} {x-s},{y} {x-s*.28},{y-s*.28}",fill)
