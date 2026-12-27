class_name Atmos
## ISA standart atmosferi
static func at(h: float) -> Dictionary:
	var t: float; var p: float
	if h < 11000.0:
		t = 288.15 - 0.0065*h; p = 101325.0*pow(t/288.15, 5.25588)
	else:
		t = 216.65; p = 22632.06*exp(-9.80665*(h-11000.0)/(287.053*216.65))
	var rho := p/(287.053*t)
	return {t=t, p=p, rho=rho, a=sqrt(1.4*287.053*t), sigma=rho/1.225}

## kalibrlənmiş sürət (m/s) dinamik sıxılma ilə
static func cas(tas: float, atm: Dictionary) -> float:
	var m: float = tas/atm.a; var qc: float = atm.p*(pow(1.0+0.2*m*m, 3.5)-1.0)
	return 340.294*sqrt(5.0*(pow(qc/101325.0+1.0, 1.0/3.5)-1.0))
