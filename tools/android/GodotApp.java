package com.godot.game;

import android.app.Activity;
import android.app.ActivityManager;
import android.app.ApplicationExitInfo;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.List;

/** Giriş qapısı: keçən dəfə oyun qəfil bağlanıbsa, səbəbini göstərir; yoxsa dərhal oyunu (Oyun) açır. Heç nə göndərmir, yalnız ekranda yazır. */
public class GodotApp extends Activity {
	private SharedPreferences yad;

	@Override
	protected void onCreate(Bundle b) {
		super.onCreate(b);
		yad = getSharedPreferences("qeza", MODE_PRIVATE);
		String s = null;
		try {
			s = sonQeza();
		} catch (Throwable t) {
			s = null;
		}
		if (s == null) {
			ac();
		} else {
			goster(s);
		}
	}

	private void ac() {
		startActivity(new Intent(this, Oyun.class).putExtra("say", yad.getInt("say", 0)));
		finish();
	}

	private String sonQeza() {
		String java = yad.getString("java", "");
		long gorulen = yad.getLong("gorulen", 0);
		StringBuilder o = new StringBuilder();
		if (Build.VERSION.SDK_INT >= 30) {
			ActivityManager am = (ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
			List<ApplicationExitInfo> l = am.getHistoricalProcessExitReasons(null, 0, 1);
			if (!l.isEmpty()) {
				ApplicationExitInfo e = l.get(0);
				int r = e.getReason();
				boolean pis = r == ApplicationExitInfo.REASON_CRASH || r == ApplicationExitInfo.REASON_CRASH_NATIVE || r == ApplicationExitInfo.REASON_ANR
						|| r == ApplicationExitInfo.REASON_INITIALIZATION_FAILURE || r == ApplicationExitInfo.REASON_LOW_MEMORY
						|| (r == ApplicationExitInfo.REASON_SIGNALED && e.getStatus() != 9);
				if (pis && e.getTimestamp() > gorulen) {
					yad.edit().putLong("gorulen", e.getTimestamp()).commit();
					o.append("səbəb ").append(r).append(" / ").append(e.getStatus()).append(" · ").append(e.getDescription()).append('\n');
					try {
						if (r == ApplicationExitInfo.REASON_CRASH_NATIVE && e.getTraceInputStream() != null) {
							o.append(Qeza.oxu(e.getTraceInputStream()));
						}
					} catch (Throwable t) {
						o.append("iz oxunmadı: ").append(t).append('\n');
					}
				}
			}
		}
		if (!java.isEmpty()) {
			o.append(java);
			yad.edit().remove("java").commit();
		}
		if (o.length() == 0) {
			return null;
		}
		int n = yad.getInt("say", 0) + 1;
		yad.edit().putInt("say", n).commit();
		return "Miriş " + BuildConfig.VERSION_NAME + " · cəhd " + n + " · " + Build.MANUFACTURER + " " + Build.MODEL + " · Android " + Build.VERSION.RELEASE + " · " + Build.HARDWARE + "\n" + o;
	}

	private void goster(final String s) {
		float d = getResources().getDisplayMetrics().density;
		int p = (int) (16 * d);
		LinearLayout v = new LinearLayout(this);
		v.setOrientation(LinearLayout.VERTICAL);
		v.setBackgroundColor(Color.rgb(43, 28, 16));
		v.setPadding(p, p * 3, p, p * 3);
		TextView t = new TextView(this);
		t.setText("Oyun keçən dəfə qəfil bağlandı.\nBu ekranın şəklini çəkib göndər.");
		t.setTextSize(19);
		t.setTextColor(Color.rgb(255, 194, 60));
		v.addView(t);
		TextView m = new TextView(this);
		m.setText(s);
		m.setTextSize(11);
		m.setTextColor(Color.WHITE);
		m.setTextIsSelectable(true);
		ScrollView c = new ScrollView(this);
		c.addView(m);
		v.addView(c, new LinearLayout.LayoutParams(-1, 0, 1));
		Button k = new Button(this);
		k.setText("Mətni kopyala");
		k.setOnClickListener(x -> ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Miriş", s)));
		v.addView(k);
		Button a = new Button(this);
		a.setText("Oyunu aç");
		a.setOnClickListener(x -> ac());
		v.addView(a);
		setContentView(v);
	}
}
