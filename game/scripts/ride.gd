class_name Ride
## Minik növləri: 0 skeyt, 1 skuter, 2 velosiped. Ölçülər və duruşlar: tools/surus.py, modellər: tools/env.py, tools/bulvar.py
enum { SKEYT, SKUTER, VELO }
const ITEM := ["i_skeyt", "i_skuter", "i_velo"]
const NAME := ["Skeyt", "Skuter", "Velosiped"]
const TIP := ["Skeyt! Aşağı sürüşdür – uzan", "Skuter! Hər fənd +100 ₼", "Velosiped! Önünü qaldır"]
const RUN := ["Skate", "Scoot", "Bike"]
const LOW := ["Lie", "ScootLow", "BikeLow"]
const HIGH := [0.62, 1.1, 1.2]     # əyiləndə hündürlük
const JUMP := [8.6, 8.6, 11.6]     # velosiped maşının üstündən keçir
const PARTS := [[], [["i_skuter_t", Vector3(0, 0.11, 0.50), 0.11], ["i_skuter_t", Vector3(0, 0.11, -0.48), 0.11], ["i_skuter_g", Vector3.ZERO, 0.0]], [["i_velo_t", Vector3(0, 0.33, 0.56), 0.33], ["i_velo_t", Vector3(0, 0.33, -0.50), 0.33], ["i_velo_p", Vector3(0, 0.30, -0.06), 0.0]]]

static func make(k: int) -> Node3D: # üzü +Z; "w" – fırlanan hissələr
	var n := Node3D.new(); var b := Mats.make(ITEM[k]); n.add_child(b); n.set_meta("deck", b); var w: Array[Node3D] = []
	if k == SKEYT: b.scale = Vector3(1.35, 1.12, 1.25)
	for q in PARTS[k]: var p := Mats.make(q[0]); n.add_child(p); p.position = q[1]; p.set_meta("r", q[2]); w.append(p)
	n.set_meta("w", w); return n
static func roll(n: Node3D, m: float, crank := -1.0) -> void: # m: keçilən yol; crank: pedalın bucağı
	for p: Node3D in n.get_meta("w"):
		if p.get_meta("r") > 0.0: p.rotation.x = fmod(p.rotation.x + m / float(p.get_meta("r")), TAU)
		elif crank >= 0.0: p.rotation.x = crank
static func whip(n: Node3D, ang: float) -> void: # skuterin göyərtəsi və arxa təkəri sükanın ətrafında fırlanır
	var c := Vector3(0, 0, 0.47); var b := Basis(Vector3.UP, ang); var d: Node3D = n.get_meta("deck"); d.basis = b; d.position = c - b * c
	var r: Node3D = n.get_meta("w")[1]; r.rotation.y = ang; r.position = c + b * (Vector3(0, 0.11, -0.48) - c)
