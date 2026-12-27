# Fizika modeli
240 Hz addımlı 6 sərbəstlik dərəcəli model (`game/src/flight/flight_model.gd`), Android-də GDScript-də işləyir.

- **Aerodinamika:** qaldırma, müqavimət, moment; hücum bucağı ilə axın qopması, flap və spoylerin təsiri, yer effekti, Max müqaviməti.
- **Mühərrik:** N1/N2 gecikməsi, itələmə hündürlük və Max ilə azalır, yanacaq sərfi kütləni azaldır, revers.
- **Şassi:** üç dayaqlı yay-amortizator, yan sürtünmə, əyləc, yaş/qarlı zolaqda zəif tutuş.
- **Atmosfer:** ISA sıxlıq, hündürlüklə artan külək, turbulentlik, yan külək.
- **İdarə:** Airbus-a bənzər sabitləşdirmə köməyi, "Uçuş ayarları"ndan dəyişir.
- **Avtopilot:** HDG/NAV/LOC, ALT/VS/GS, avtomatik itələmə, avtomatik eniş; relyefdən hesablanan minimum hündürlüyün altına enmir (`Sim._floor`).

**Dürüstlük qeydi:** kütlə, qanad sahəsi, itələmə və sürət hədləri dərc olunmuş rəqəmlərdəndir. Aerodinamik əmsallar bu rəqəmlərdən və tipik L/D dəyərlərindən çıxarılmış mühəndis təxminidir, istehsalçı datası deyil.
