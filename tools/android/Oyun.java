package com.godot.game;

import org.godotengine.godot.Godot;
import org.godotengine.godot.GodotActivity;

import android.content.SharedPreferences;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;

import androidx.activity.EdgeToEdge;

import java.io.PrintWriter;
import java.io.StringWriter;
import java.util.ArrayList;
import java.util.List;

/** Oyunun özü. Qəzadan sonra növbə ilə fərqli rejimlər sınanır (tək cəhd: səs cihazı söndürülür). */
public class Oyun extends GodotActivity {
	private final Runnable pencere = () -> {
		Godot g = getGodot();
		if (g != null) {
			g.enableImmersiveMode(g.isInImmersiveMode(), true);
			g.enableEdgeToEdge(g.isInEdgeToEdgeMode(), true);
			g.setSystemBarsAppearance();
		}
	};

	@Override
	public void onCreate(Bundle b) {
		final SharedPreferences yad = getSharedPreferences("qeza", MODE_PRIVATE);
		final Thread.UncaughtExceptionHandler kohne = Thread.getDefaultUncaughtExceptionHandler();
		Thread.setDefaultUncaughtExceptionHandler((th, ex) -> {
			StringWriter w = new StringWriter();
			ex.printStackTrace(new PrintWriter(w));
			String s = "Java · " + th.getName() + "\n" + w;
			yad.edit().putString("java", s.substring(0, Math.min(s.length(), 3500))).commit();
			if (kohne != null) {
				kohne.uncaughtException(th, ex);
			}
		});
		EdgeToEdge.enable(this);
		super.onCreate(b);
		// 40 saniyə işlədisə, sağlamdır: sayğac sıfırlanır
		new Handler(Looper.getMainLooper()).postDelayed(() -> yad.edit().putInt("say", 0).apply(), 40000);
	}

	@Override
	public List<String> getCommandLine() {
		List<String> l = new ArrayList<>(super.getCommandLine());
		if (getIntent() != null && getIntent().getIntExtra("say", 0) % 2 == 1) {
			l.add("--audio-driver");
			l.add("Dummy");
		}
		return l;
	}

	@Override
	public void onResume() {
		super.onResume();
		pencere.run();
	}

	@Override
	public void onGodotMainLoopStarted() {
		super.onGodotMainLoopStarted();
		runOnUiThread(pencere);
	}
}
