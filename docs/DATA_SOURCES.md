# Məlumat mənbələri və lisenziyalar
| Məlumat | Mənbə | Lisenziya |
|---|---|---|
| Bina, yol, su, sərhəd, yer adları, aerodrom səthləri | Overture Maps 2026-12-16.0 (əsasən OpenStreetMap) | ODbL 1.0, istinad məcburidir |
| Peyk rəngləri | Copernicus Sentinel-2 L2A | açıq, istinad məcburidir |
| Relyef | Terrain Tiles (SRTM, GMTED2010, ETOPO1) | açıq, istinad |
| Torpaq örtüyü | ESA WorldCover 2021 | CC BY 4.0 |
| Zolaq kataloqu | OurAirports | ictimai mülkiyyət |

İstinadlar oyunda "Mənbələr" səhifəsindədir. Proyeksiya: WGS84, Transverse Mercator (40.2° N, 47.8° E). `game/data` içindəki Overture/OSM törəməsi ODbL şərtlərinə tabedir.

## Hava limanlarının statusu
| Kod | Status oyunda | Əsas |
|---|---|---|
| UBBB, UBBG, UBBQ, UBBL, UBBN | fəaliyyətdə | [report.az](https://report.az/en/infrastructure/azal-carried-nearly-3-3-million-passengers-in-nine-months) |
| UBBF Füzuli | fəaliyyətdə | [azertag.az](https://azertag.az/en/xeber/azal_begins_ticket_sales_to_fuzuli-3077242), [caliber.az](https://caliber.az/en/post/azerbaijan-airlines-announces-regular-flights-to-karabakh) |
| UBLC Laçın | fəaliyyətdə (açılış 28.05.2025) | [president.az](https://president.az/en/articles/view/68996), [caliber.az](https://caliber.az/en/post/azerbaijan-s-lachin-airport-granted-international-status) |
| UBBY Zaqatala, UBBZ Zəngilan | **məhdud**: müntəzəm reys təsdiqlənmədi | [azertag.az](https://azertag.az/en/xeber/3581899) |

## Dəqiqlik qeydləri
- Zolaqların koordinat və uzunluğu Overture/OSM həndəsəsindəndir. Zaqatala: OSM 2219 m, OurAirports 9843 ft (~3000 m) yazır; 2219 m götürülüb.
- Laçın üçün açıq datada perron, taksi yolu, terminal və qüllə yoxdur, bunlar təxminidir. Digər limanlarda da qüllələrin çoxunun yeri təxminidir.
- Bina hündürlüyü yalnız ~4,8% bina üçün məlumdur; qalanı növ və sahəyə görə təxmin edilib.
- Tanınan tikililər (`game/src/world/landmarks.gd`): yer və kontur Overture-dən, forma proqramla qurulub. Hündürlüklər: Alov Qüllələri 182/165/161 m (Overture), Heydər Əliyev Mərkəzi 74 m, Teleqüllə 310 m, Qız Qalası 29,5 m (Wikipedia), Olimpiya Stadionu ~60 m (Structurae).
- Ağac teksturası (`trees.webp`) `tools/build_textures.py` ilə yaradılıb.
- Dəniz: DEM-də Xəzərdə qaldırılmış su ləkələri `tools/fix_dem_spikes.py` ilə −28 m-ə gətirilib.
