#!/usr/bin/env python3
"""Draws the QR MASTER BLUE logo + all launcher icon sizes (Pillow)."""
from PIL import Image, ImageDraw, ImageFilter
import os,sys
R=os.path.join(os.path.dirname(__file__),'..')
def mark(S,pad):
    """white QR motif + scan bar on transparent canvas of size S, content inside [pad..S-pad]"""
    im=Image.new('RGBA',(S,S),(0,0,0,0));d=ImageDraw.Draw(im);a=S-2*pad;u=a/9
    def finder(x,y):
        d.rounded_rectangle([pad+x*u,pad+y*u,pad+(x+3)*u,pad+(y+3)*u],radius=u*.45,fill='white')
        d.rounded_rectangle([pad+(x+.55)*u,pad+(y+.55)*u,pad+(x+2.45)*u,pad+(y+2.45)*u],radius=u*.25,fill=(21,101,216,255))
        d.rounded_rectangle([pad+(x+1)*u,pad+(y+1)*u,pad+(x+2)*u,pad+(y+2)*u],radius=u*.15,fill='white')
    finder(0,0);finder(6,0);finder(0,6)
    for (x,y) in [(4,0),(4,1),(3.2,2),(5,2),(0,4),(1,4),(2.1,4.2),(4,4),(6,4),(8,3.2),(4,6),(5,7),(6.3,6),(7.3,7.3),(4.2,8),(8,8),(6.3,8)]:
        d.rounded_rectangle([pad+x*u,pad+y*u,pad+(x+.9)*u,pad+(y+.9)*u],radius=u*.2,fill='white')
    # scan bar with glow
    g=Image.new('RGBA',(S,S),(0,0,0,0));gd=ImageDraw.Draw(g);y=pad+a*.52
    gd.rounded_rectangle([pad-a*.07,y-u*.14,S-pad+a*.07,y+u*.14],radius=u*.14,fill=(66,165,245,255))
    glow=g.filter(ImageFilter.GaussianBlur(u*.28));im=Image.alpha_composite(im,glow);im=Image.alpha_composite(im,g)
    return im
def bg(S,round_=True):
    g=Image.new('RGBA',(S,S));px=g.load()
    for yy in range(S):
        for xx in range(S):
            t=(xx+yy)/(2*S);px[xx,yy]=(int(11+(21-11)*t*1.3),int(46+(101-46)*t*1.3),int(89+(216-89)*t*1.3),255)
    if round_:
        m=Image.new('L',(S,S),0);ImageDraw.Draw(m).rounded_rectangle([0,0,S-1,S-1],radius=S*.22,fill=255);g.putalpha(m)
    return g
def logo(S=1024,round_=True):
    b=bg(S,round_);return Image.alpha_composite(b,mark(S,int(S*.2)))
if __name__=='__main__':
    out=os.path.join(R,'branding');os.makedirs(out,exist_ok=True)
    big=logo(1024);big.save(out+'/logo-1024.png');logo(512).save(out+'/logo-512-store.png')
    logo(512,False).save(out+'/logo-512-square.png')
    res=os.path.join(R,'android','res')
    for dn,px in {'mdpi':48,'hdpi':72,'xhdpi':96,'xxhdpi':144,'xxxhdpi':192}.items():
        os.makedirs(f'{res}/mipmap-{dn}',exist_ok=True);logo(px*4).resize((px,px),Image.LANCZOS).save(f'{res}/mipmap-{dn}/ic_launcher.png')
    for dn,px in {'mdpi':108,'hdpi':162,'xhdpi':216,'xxhdpi':324,'xxxhdpi':432}.items():
        os.makedirs(f'{res}/drawable-{dn}',exist_ok=True)
        m=mark(px*4,int(px*4*.30)).resize((px,px),Image.LANCZOS);m.save(f'{res}/drawable-{dn}/ic_launcher_foreground.png')
    print('icons ok')
