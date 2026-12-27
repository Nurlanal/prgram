class_name Specs
## Təyyarə performans məlumatı. Ölçü/kütlə/itələmə: istehsalçıların dərc etdiyi rəqəmlər (yuvarlaq).
## Aerodinamik əmsallar: həmin rəqəmlərdən və tipik L/D-dən çıxarılmış MÜHƏNDİS TƏXMİNİDİR (docs/PHYSICS.md).
const ORDER := ["a320", "a321", "b787", "b767", "e190"]
## flap: [bucaq°, dCL0, dCD, CLmax, VFE kt]
const D := {
	"a320": {name="Airbus A320", span=34.1, area=122.6, mac=4.19, oew=42600.0, mtow=78000.0, fuel=18700.0, thrust=120000.0, cockpit="airbus", cabin="a320", cd0=0.0215, k=0.0400, cla=5.5, vmo=350.0, mmo=0.82, ceil=39100.0, tsfc=1.55e-5, engine="2× CFM56 sinfi", crz=0.78,
		inertia=[1.35e6, 3.6e6, 4.7e6], flaps=[[0,0.0,0.0,1.45,350.0],[10,0.30,0.014,1.95,215.0],[15,0.50,0.024,2.25,200.0],[20,0.68,0.038,2.45,185.0],[35,0.95,0.068,2.70,177.0]], fname=["0","1","2","3","FULL"], to_flap=2, pax=180},
	"a321": {name="Airbus A321", span=34.1, area=126.0, mac=4.19, oew=48500.0, mtow=93500.0, fuel=18600.0, thrust=147000.0, cockpit="airbus", cabin="a320", cd0=0.0228, k=0.0402, cla=5.45, vmo=350.0, mmo=0.82, ceil=39100.0, tsfc=1.58e-5, engine="2× CFM56 sinfi", crz=0.78,
		inertia=[1.65e6, 5.9e6, 7.2e6], flaps=[[0,0.0,0.0,1.48,350.0],[10,0.32,0.014,2.0,230.0],[15,0.54,0.025,2.35,215.0],[21,0.74,0.040,2.55,195.0],[35,1.0,0.070,2.80,190.0]], fname=["0","1","2","3","FULL"], to_flap=2, pax=220},
	"b787": {name="Boeing 787-8", span=60.12, area=360.0, mac=6.27, oew=119950.0, mtow=227930.0, fuel=101000.0, thrust=284000.0, cockpit="boeing", cabin="b787", cd0=0.0170, k=0.0375, cla=5.7, vmo=360.0, mmo=0.90, ceil=43100.0, tsfc=1.32e-5, engine="2× GEnx sinfi", crz=0.85,
		inertia=[1.25e7, 1.95e7, 3.0e7], flaps=[[0,0.0,0.0,1.40,360.0],[5,0.30,0.012,1.90,240.0],[15,0.52,0.022,2.15,215.0],[20,0.66,0.032,2.35,205.0],[30,0.92,0.060,2.60,180.0]], fname=["0","5","15","20","30"], to_flap=2, pax=248},
	"b767": {name="Boeing 767-300ER", span=47.57, area=283.3, mac=6.03, oew=90010.0, mtow=186880.0, fuel=73300.0, thrust=276000.0, cockpit="boeing", cabin="b767", cd0=0.0195, k=0.0440, cla=5.4, vmo=360.0, mmo=0.86, ceil=43100.0, tsfc=1.55e-5, engine="2× CF6 sinfi", crz=0.80,
		inertia=[7.6e6, 1.55e7, 2.2e7], flaps=[[0,0.0,0.0,1.40,360.0],[5,0.32,0.014,1.95,240.0],[15,0.55,0.026,2.20,210.0],[20,0.68,0.036,2.40,195.0],[30,0.98,0.068,2.65,180.0]], fname=["0","5","15","20","30"], to_flap=2, pax=261},
	"e190": {name="Embraer E190", span=28.72, area=92.5, mac=3.68, oew=28080.0, mtow=51800.0, fuel=13000.0, thrust=82000.0, cockpit="embraer", cabin="e190", cd0=0.0222, k=0.0415, cla=5.4, vmo=320.0, mmo=0.82, ceil=41000.0, tsfc=1.62e-5, engine="2× CF34 sinfi", crz=0.78,
		inertia=[6.6e5, 2.0e6, 2.5e6], flaps=[[0,0.0,0.0,1.45,320.0],[7,0.28,0.013,1.90,230.0],[10,0.45,0.022,2.15,215.0],[20,0.66,0.036,2.40,200.0],[37,0.95,0.070,2.65,165.0]], fname=["0","1","2","3","FULL"], to_flap=2, pax=106},
}
