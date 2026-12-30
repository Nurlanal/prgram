package az.prgram.sonmuqavimet;

import android.app.Activity;
import android.app.ActivityManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.AssetFileDescriptor;
import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Oyunu tam oflayn, tam ekran və üfüqi rejimdə göstərən qabıq. İnternet icazəsi yoxdur. */
public class MainActivity extends Activity {
    private WebView web;
    private boolean lite; // WebView bağlanıb: oyun yüngül rejimdə açılır
    private int gone; // bu açılışda neçə dəfə bağlanıb
    private long goneAt;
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
        lite = getPreferences(MODE_PRIVATE).getInt("gone", 0) >= 2;
        openWeb();
    }

    private void openWeb() {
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

            /** Android 8+: yaddaş çatmayanda sistem WebView-u bağlayır. Tətbiq çökmür, oyun yüngül rejimdə yenidən açılır. */
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                if (v == web) reopen();
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    private void reopen() {
        long now = SystemClock.elapsedRealtime();
        gone = now - goneAt < 180000 ? gone + 1 : 1;
        goneAt = now;
        lite = true;
        getPreferences(MODE_PRIVATE).edit().putInt("gone", getPreferences(MODE_PRIVATE).getInt("gone", 0) + 1).apply();
        WebView old = web;
        ViewGroup p = (ViewGroup) old.getParent();
        if (p != null) p.removeView(old);
        old.destroy();
        if (music != null) {
            music.release();
            music = null;
        }
        if (gone > 3) { // telefon heç yüngül rejimi də saxlaya bilmir: sonsuz təkrar olmasın
            web = null;
            android.widget.TextView t = new android.widget.TextView(this);
            t.setText("Telefonun yaddaşı çatmır.\nDigər tətbiqləri bağla və oyunu yenidən aç.");
            t.setTextColor(Color.WHITE);
            t.setTextSize(20);
            t.setGravity(android.view.Gravity.CENTER);
            setContentView(t);
            return;
        }
        openWeb();
        immersive();
    }

    private String webViewPackage() {
        if (Build.VERSION.SDK_INT >= 26) {
            try {
                PackageInfo p = (PackageInfo) WebView.class.getMethod("getCurrentWebViewPackage").invoke(null);
                if (p != null) return p.packageName;
            } catch (Exception ignored) { }
        }
        // Android 7–9-da WebView-u Chrome verir
        return Build.VERSION.SDK_INT >= 24 && Build.VERSION.SDK_INT <= 28 ? "com.android.chrome" : "com.google.android.webview";
    }

    /**
     * Yükləmə musiqisi. Yalnız pəncərə görünüb fokus alandan sonra çağırılır: Android 17 görünməyən
     * tətbiqin başlatdığı səsi xəta vermədən susdurur. Faylı yoxdursa (açıq versiya) səssiz keçir.
     */
    private void startMusic() {
        if (web == null || musicEnding || music != null || isFinishing()) return;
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
        if (!musicAsked && web != null) {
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
        if (web == null) {
            finish();
            return;
        }
        web.evaluateJavascript("window.__back&&window.__back()", null);
    }

    @Override
    protected void onPause() {
        if (web != null) {
            web.evaluateJavascript("window.__pause&&window.__pause()", null);
            web.onPause();
        }
        if (music != null) music.pause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
        if (music != null) music.start();
        immersive();
    }

    @Override
    protected void onDestroy() {
        if (music != null) {
            music.release();
            music = null;
        }
        if (web != null) web.destroy();
        super.onDestroy();
    }

    private class Bridge {
        /** Telefonun real yaddaşı (MB), zəif cihaz bayrağı və yüngül rejim tələbi. */
        @JavascriptInterface
        public String device() {
            ActivityManager am = (ActivityManager) getSystemService(ACTIVITY_SERVICE);
            ActivityManager.MemoryInfo m = new ActivityManager.MemoryInfo();
            am.getMemoryInfo(m);
            return "{\"ram\":" + m.totalMem / 1048576 + ",\"low\":" + am.isLowRamDevice() + ",\"lite\":" + lite
                    + ",\"api\":" + Build.VERSION.SDK_INT + "}";
        }

        /** Oyunçu keyfiyyəti özü seçdi: məcburi yüngül rejim ləğv olunur. */
        @JavascriptInterface
        public void liteOff() {
            lite = false;
            getPreferences(MODE_PRIVATE).edit().putInt("gone", 0).apply();
        }

        /** Köhnə WebView üçün mağaza səhifəsi. */
        @JavascriptInterface
        public void openStore() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    String p = webViewPackage();
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + p)));
                    } catch (ActivityNotFoundException e) {
                        try {
                            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=" + p)));
                        } catch (ActivityNotFoundException ignored) { }
                    }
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
