"""UI-sız kadrlardan ikon və veb posteri düzəldir: icon.py <kadr_prefiksi>"""
import sys; from PIL import Image
S=sys.argv[1]; i=Image.open(S+'_i.png').convert('RGB'); w,h=i.size; i.crop((0,(h-w)//2,w,(h+w)//2)).resize((512,512),1).save('ui/icon.png')
p=Image.open(S+'_p.png').convert('RGBA'); l=Image.open('ui/logo.png').convert('RGBA'); l.thumbnail((560,330)); p.alpha_composite(l,((p.size[0]-l.size[0])//2,40)); p.convert('RGB').save('../tools/web/poster.jpg',quality=86)
