# Mənbələr və lisenziyalar

| Nə | Haradan | Lisenziya |
|---|---|---|
| Mirişin bədəni, kostyumu, ayaqqabısı | MakeHuman (npm `ara3d-data`) | CC0 |
| Ağsaqqalların bədəni, üzü, geyimi | MakeHuman (npm `ara3d-data`); real insan üzü istifadə olunmayıb | CC0 |
| Daş, torpaq, taxta, suvaq, səma fotoları | Poly Haven, ambientCG (npm `aframe-enviropacks`) | CC0 |
| Dağlar, kənd dərəsi, daş hörgü, kirəmit, qapı və pəncərə fotoları | Google Open Images (siyahı: [FOTOLAR.md](FOTOLAR.md)) | CC BY 2.0 |
| Yarpaq, qabıq, ot teksturaları | ez-tree, Daniel Greenheck | MIT (mətn aşağıda) |
| Keçi, inək, dana, at, xoruz səsləri | layihə sahibinin verdiyi mp3 fayllar | sahib tərəfindən verilib |
| Qoyun, quzu, eşşək, it, toyuq, Miriş, musiqi, effektlər | `tools/audio.py` ilə hesablanıb | layihənin özü |
| Kənd, heyvan və əşya modelləri, animasiyalar | `tools/*.py` | layihənin özü |

## ez-tree
```
MIT License

Copyright (c) 2024 Daniel Greenheck

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

Qoyun, quzu, eşşək, it və toyuq səsləri (`game/audio/*_r*.ogg`), giriş şəkli (`game/ui/giris.jpg`) və iki danışıq səsi (`m_salam`, `a_xeyir`) sahibin verdiyi fayllardandır və repoda saxlanılmır; olmayanda oyun ehtiyat variantlarla işləyir.

## Traktor və velosipedlilər
- Velosipedlilərin bədəni və geyimi: MakeHuman (CC0), `tools/usaq.py`; heç bir real insanın üzü istifadə olunmayıb. Velosiped, kepka, yaylıq və traktor kodla qurulub (`tools/usaq.py`, `tools/env.py traktor`).
- `traktor.ogg`, `siqnal.ogg`, `zeng.ogg`: `tools/audio.py traktor` ilə sintez olunub.
