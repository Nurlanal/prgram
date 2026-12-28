class_name Guard extends Node
## Qara səhnə qoruyucusu. Bəzi telefonların qrafika prosessoru bir effekti dəstəkləməyəndə 3D səhnə qapqara olur, düymələr isə görünür.
## Qaçış başlayanda və hava dəyişəndə ekranın ortası yoxlanır; qaradırsa, effektlər pillə-pillə söndürülür və pillə yadda qalır.
## Telefonda Avto keyfiyyət həmişə 1-ci pillədən başlayır (demodakı kimi); əl ilə seçilən keyfiyyət hamısını açır.
## 1: MSAA və güzgü əksi, 2: bloom, 3: son keçid (itilik, rəng, bulanıqlıq), 4: kölgə və “aşağı” keyfiyyət
const TIMES := [0.5, 1.5, 4.0]   # yoxlama anları, saniyə
var main: Node
var t := 0.0
var left: Array = []
var sig := ""
var fake := Callable()           # sınaq üçün: şəkil əvəzi
var checks := 0

func watch() -> void: t = 0.0; left = TIMES.duplicate()

func _process(dt: float) -> void:
	if main.state != main.S.RUN and main.state != main.S.INTRO: return
	if get_tree().paused: return
	var s := "%s%s%d" % [main.fx.mirrored(), main.fx.fogging, main.q_now]
	if s != sig: sig = s; watch()
	if left.is_empty(): return
	t += dt
	if t < left[0]: return
	left.pop_front(); await get_tree().process_frame
	if dark(): down()

func dark() -> bool:
	checks += 1; var im: Image = fake.call() if fake.is_valid() else get_viewport().get_texture().get_image()
	if im == null or im.is_empty(): return false
	var w := im.get_width(); var h := im.get_height()
	for y in 14: # yuxarıdakı göstəricilər və aşağıdakı izah yazısı sayılmır; mətn də düşsə, bir nöqtə kifayət deyil
		var n := 0
		for x in 14:
			var c := im.get_pixel(int((0.04 + 0.92 * x / 13.0) * (w - 1)), int((0.40 + 0.38 * y / 13.0) * (h - 1)))
			if maxf(c.r, maxf(c.g, c.b)) > 0.012: n += 1
		if n > 7: return false
	return true

func down() -> void:
	if Save.safe >= 4: left.clear(); return
	Save.safe += 1; Save.store(); push_warning("qara səhnə: uyğunluq rejimi %d" % Save.safe); main.apply_quality(); sig = "%s%s%d" % [main.fx.mirrored(), main.fx.fogging, main.q_now]; t = 0.0; left = [0.25, 1.0, 3.0]

func apply() -> void: # main._set_q-dən sonra: pillənin qadağaları
	var k: int = maxi(Save.safe, 1) if Boot.on() and Save.quality < 0 else Save.safe; var v := get_viewport(); main.fx.safe = k
	if k >= 1: v.msaa_3d = Viewport.MSAA_DISABLED
	if k >= 2: main.world.env.glow_enabled = false
	if k >= 3: main.post.visible = false
	if k >= 4: v.scaling_3d_scale = 1.0; main.world.sun.shadow_enabled = false; main.fx.quality(0); main.canli.quality(0)

static func gpu() -> String:
	if OS.has_feature("web"):
		var r = JavaScriptBridge.eval("(()=>{try{const g=document.createElement('canvas').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');return String(g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER)).slice(0,40)}catch(e){return '?'}})()", true); return str(r)
	return RenderingServer.get_video_adapter_name().left(40)
