package az.prgram.sonmuqavimet;

import android.app.Activity;
import android.content.res.AssetFileDescriptor;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Oyunu tam oflayn, tam ekran və üfüqi rejimdə göstərən qabıq. İnternet icazəsi yoxdur. */
public class MainActivity extends Activity {
    private WebView web;
    private MediaPlayer music; // yükləmə musiqisi
    private float volume = .6f;
    private boolean musicAsked, musicEnding;
    private int musicTries;
    private long musicFrom;
    private volatile String musicErr = "";
    private final AudioManager.OnAudioFocusChangeListener focusL = new AudioManager.OnAudioFocusChangeListener() {
        @Override
        public void onAudioFocusChange(int c) { }
    };

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setVolumeControlStream(AudioManager.STREAM_MUSIC); // səs düymələri media səsini dəyişir
        volume = getPreferences(MODE_PRIVATE).getFloat("lmus", .6f);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            // kamera kəsiyinin altına qədər göstər (LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES = 1)
            try {
                WindowManager.LayoutParams p = getWindow().getAttributes();
                WindowManager.LayoutParams.class.getField("layoutInDisplayCutoutMode").setInt(p, 1);
                getWindow().setAttributes(p);
            } catch (Exception ignored) { }
        }
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(true); // yalnız APK-nın öz faylı açılır
        s.setTextZoom(100);
        s.setUseWideViewPort(true); // viewport etiketi (viewport-fit=cover) nəzərə alınsın
        s.setLoadWithOverviewMode(true);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return true; // oyundan kənara keçid yoxdur
            }

            /** Yaddaş çatmayanda sistem WebView prosesini bağlayır (API 26+): tətbiq çökməsin, yüngül rejimdə yenidən açılsın. */
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                getPreferences(MODE_PRIVATE).edit().putBoolean("lite", true).apply();
                recreate();
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    /**
     * Yükləmə musiqisi. Yalnız pəncərə görünüb fokus alandan sonra çağırılır: Android 17 görünməyən
     * tətbiqin başlatdığı səsi xəta vermədən susdurur. Faylı yoxdursa (açıq versiya) səssiz keçir.
     */
    private void startMusic() {
        if (musicEnding || music != null || isFinishing()) return;
        musicTries++;
        MediaPlayer m = new MediaPlayer();
        try {
            AssetFileDescriptor f = getAssets().openFd("load.ogg");
            AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
            am.requestAudioFocus(focusL, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN);
            m.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());
            m.setDataSource(f.getFileDescriptor(), f.getStartOffset(), f.getLength());
            f.close();
            m.setLooping(true);
            m.setVolume(volume, volume);
            m.prepare();
            m.start();
            music = m;
            musicFrom = SystemClock.elapsedRealtime();
            musicErr = am.getStreamVolume(AudioManager.STREAM_MUSIC) == 0 ? "Telefonun media səsi bağlıdır" : "";
            web.postDelayed(new Runnable() {
                @Override
                public void run() {
                    checkMusic();
                }
            }, 700);
        } catch (java.io.FileNotFoundException e) {
            m.release();
        } catch (Exception e) {
            m.release();
            musicErr = "Musiqi açılmadı: " + e;
            retryMusic();
        }
    }

    /** Səs həqiqətən irəliləyirmi? Yoxdursa, yenidən qurulur. */
    private void checkMusic() {
        if (music == null || musicEnding || !hasWindowFocus()) return;
        int at = 0;
        try {
            at = music.getCurrentPosition();
        } catch (IllegalStateException ignored) { }
        if (at > 0) return;
        music.release();
        music = null;
        musicErr = "Musiqi başlamadı (" + musicTries + ")";
        retryMusic();
    }

    private void retryMusic() {
        if (musicTries >= 4) return;
        web.postDelayed(new Runnable() {
            @Override
            public void run() {
                startMusic();
            }
        }, 400);
    }

    /** Oyun hazırdır: musiqi ən azı 6 saniyə səslənəndən sonra yumşaq sönür. */
    private void endMusic() {
        if (musicEnding) return;
        musicEnding = true;
        if (music == null) return;
        long wait = Math.max(0, 6000 - (SystemClock.elapsedRealtime() - musicFrom));
        web.postDelayed(new Runnable() {
            @Override
            public void run() {
                fadeMusic(24);
            }
        }, wait);
    }

    private void fadeMusic(final int n) {
        if (music == null) return;
        if (n <= 0) {
            music.release();
            music = null;
            ((AudioManager) getSystemService(AUDIO_SERVICE)).abandonAudioFocus(focusL);
            return;
        }
        float x = volume * n / 24f;
        music.setVolume(x, x);
        web.postDelayed(new Runnable() {
            @Override
            public void run() {
                fadeMusic(n - 1);
            }
        }, 66);
    }

    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (!focus) return;
        immersive();
        if (!musicAsked) {
            musicAsked = true;
            web.postDelayed(new Runnable() {
                @Override
                public void run() {
                    startMusic();
                }
            }, 150);
        }
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.__back&&window.__back()", null);
    }

    @Override
    protected void onPause() {
        web.evaluateJavascript("window.__pause&&window.__pause()", null);
        web.onPause();
        if (music != null) music.pause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        if (music != null) music.start();
        immersive();
    }

    @Override
    protected void onDestroy() {
        if (music != null) {
            music.release();
            music = null;
        }
        web.destroy();
        super.onDestroy();
    }

    private class Bridge {
        /** Telefonun yaddaşı, MB. Oyun yaddaşa görə bir dəfə bağlanıbsa, zəif telefon sayılır. */
        @JavascriptInterface
        public int memory() {
            if (getPreferences(MODE_PRIVATE).getBoolean("lite", false)) return 2048;
            android.app.ActivityManager.MemoryInfo i = new android.app.ActivityManager.MemoryInfo();
            ((android.app.ActivityManager) getSystemService(ACTIVITY_SERVICE)).getMemoryInfo(i);
            return (int) (i.totalMem >> 20);
        }

        /** Cihaz məlumatı: model, çip, nüvə sayı, ən yüksək tezlik. */
        @JavascriptInterface
        public String device() {
            org.json.JSONObject o = new org.json.JSONObject();
            try {
                int n = Runtime.getRuntime().availableProcessors();
                long mhz = 0;
                for (int i = 0; i < n; i++) mhz = Math.max(mhz, readLong("/sys/devices/system/cpu/cpu" + i + "/cpufreq/cpuinfo_max_freq") / 1000);
                String soc = Build.HARDWARE;
                if (Build.VERSION.SDK_INT >= 31) {
                    try {
                        soc = Build.class.getField("SOC_MANUFACTURER").get(null) + " " + Build.class.getField("SOC_MODEL").get(null);
                    } catch (Exception ignored) { }
                }
                o.put("model", Build.MANUFACTURER + " " + Build.MODEL).put("soc", soc).put("cores", n).put("mhz", mhz).put("sdk", Build.VERSION.SDK_INT);
            } catch (Exception ignored) { }
            return o.toString();
        }

        /** İstilik səviyyəsi: 0 normal … 6 söndürülmə (Android 10+); bilinmirsə -1. */
        @JavascriptInterface
        public int thermal() {
            if (Build.VERSION.SDK_INT < 29) return -1;
            try {
                Object pm = getSystemService(POWER_SERVICE);
                return (Integer) android.os.PowerManager.class.getMethod("getCurrentThermalStatus").invoke(pm);
            } catch (Exception e) {
                return -1;
            }
        }

        /** Testdə ölçülənlər. CPU və RAM bu prosesə aiddir (WebView-un videoçip axını da buradadır); GPU yalnız telefon icazə verəndə. */
        @JavascriptInterface
        public String stats() {
            org.json.JSONObject o = new org.json.JSONObject();
            try {
                android.app.ActivityManager.MemoryInfo i = new android.app.ActivityManager.MemoryInfo();
                ((android.app.ActivityManager) getSystemService(ACTIVITY_SERVICE)).getMemoryInfo(i);
                o.put("pss", android.os.Debug.getPss() >> 10).put("avail", i.availMem >> 20).put("low", i.lowMemory);
                o.put("cpu", android.os.Process.getElapsedCpuTime()).put("wall", SystemClock.elapsedRealtime());
                android.content.Intent b = registerReceiver(null, new android.content.IntentFilter(android.content.Intent.ACTION_BATTERY_CHANGED));
                if (b != null) o.put("temp", b.getIntExtra("temperature", 0) / 10.0);
                long g = readLong("/sys/class/kgsl/kgsl-3d0/gpu_busy_percentage"); // Adreno
                if (g < 0) g = readLong("/sys/kernel/ged/hal/gpu_utilization"); // MediaTek
                o.put("gpu", g);
            } catch (Exception ignored) { }
            return o.toString();
        }

        /** Test Lab ssenarisi; adi açılışda 0. */
        @JavascriptInterface
        public int loopScenario() {
            return "com.google.intent.action.TEST_LOOP".equals(getIntent().getAction()) ? getIntent().getIntExtra("scenario", 1) : 0;
        }

        /** Hesabat tətbiqin öz qovluğuna, Test Lab-da isə onun verdiyi fayla yazılır. */
        @JavascriptInterface
        public void saveReport(String json, String text) {
            for (String l : text.split("\n")) android.util.Log.i("DirenisBench", l);
            java.io.File d = getExternalFilesDir(null);
            if (d != null) {
                write(new java.io.File(d, "benchmark.json"), json);
                write(new java.io.File(d, "benchmark.txt"), text);
            }
            android.net.Uri u = loopScenario() > 0 ? getIntent().getData() : null;
            if (u == null) return;
            try {
                java.io.OutputStream s = getContentResolver().openOutputStream(u);
                s.write(json.getBytes("UTF-8"));
                s.close();
            } catch (Exception e) {
                android.util.Log.w("DirenisBench", "Test Lab faylı yazılmadı: " + e);
            }
        }

        /** Test Lab dövrü bitdi: tətbiq bağlananda növbəti ssenari başlayır. */
        @JavascriptInterface
        public void loopEnd() {
            exit();
        }

        private void write(java.io.File f, String t) {
            try {
                java.io.FileOutputStream s = new java.io.FileOutputStream(f);
                s.write(t.getBytes("UTF-8"));
                s.close();
            } catch (Exception ignored) { }
        }

        private long readLong(String f) {
            try {
                java.io.BufferedReader r = new java.io.BufferedReader(new java.io.FileReader(f));
                String s = r.readLine();
                r.close();
                java.util.regex.Matcher m = java.util.regex.Pattern.compile("\\d+").matcher(s == null ? "" : s);
                return m.find() ? Long.parseLong(m.group()) : -1;
            } catch (Exception e) {
                return -1;
            }
        }

        /** Köhnə WebView: Play Store səhifəsini açır. */
        @JavascriptInterface
        public void updateWebView() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        startActivity(new android.content.Intent(android.content.Intent.ACTION_VIEW,
                                android.net.Uri.parse("market://details?id=com.google.android.webview")));
                    } catch (Exception ignored) { }
                }
            });
        }

        /** Parametrlərdəki səs səviyyəsi (növbəti açılışa da saxlanır). */
        @JavascriptInterface
        public void musicVolume(final float v) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    volume = v;
                    getPreferences(MODE_PRIVATE).edit().putFloat("lmus", v).apply();
                    if (music != null && !musicEnding) music.setVolume(v, v);
                }
            });
        }

        /** Boş sətir: hər şey qaydasındadır; əks halda səbəb yükləmə ekranında göstərilir. */
        @JavascriptInterface
        public String musicStatus() {
            return musicErr;
        }

        @JavascriptInterface
        public void musicEnd() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    endMusic();
                }
            });
        }

        @JavascriptInterface
        public void exit() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    finish();
                }
            });
        }
    }
}
