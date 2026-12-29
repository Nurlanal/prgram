package az.prgram.sonmuqavimet;

import android.animation.ValueAnimator;
import android.app.Activity;
import android.content.res.AssetFileDescriptor;
import android.graphics.Color;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Oyunu tam oflayn, tam ekran və üfüqi rejimdə göstərən qabıq. İnternet icazəsi yoxdur. */
public class MainActivity extends Activity {
    private WebView web;
    private MediaPlayer music; // yükləmə musiqisi
    private float volume = .6f;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setVolumeControlStream(AudioManager.STREAM_MUSIC); // səs düymələri media səsini dəyişir
        startMusic();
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
        });
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    /** Musiqi səhifə hələ oxunarkən başlayır; faylı yoxdursa (açıq versiya) səssiz keçir. */
    private void startMusic() {
        try {
            volume = getPreferences(MODE_PRIVATE).getFloat("lmus", .6f);
            AssetFileDescriptor f = getAssets().openFd("load.ogg");
            MediaPlayer m = new MediaPlayer();
            m.setAudioStreamType(AudioManager.STREAM_MUSIC);
            m.setDataSource(f.getFileDescriptor(), f.getStartOffset(), f.getLength());
            f.close();
            m.setLooping(true);
            m.setVolume(volume, volume);
            m.prepare();
            m.start();
            music = m;
        } catch (Exception e) {
            music = null;
        }
    }

    private void endMusic() {
        final MediaPlayer m = music;
        if (m == null) return;
        music = null;
        ValueAnimator a = ValueAnimator.ofFloat(volume, 0f);
        a.setDuration(1600);
        a.addUpdateListener(new ValueAnimator.AnimatorUpdateListener() {
            @Override
            public void onAnimationUpdate(ValueAnimator v) {
                float x = (Float) v.getAnimatedValue();
                try {
                    m.setVolume(x, x);
                } catch (IllegalStateException ignored) { }
            }
        });
        a.start();
        // animasiya söndürülmüş telefonlarda da vaxtında buraxılsın
        web.postDelayed(new Runnable() {
            @Override
            public void run() {
                m.release();
            }
        }, 1800);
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
        if (focus) immersive();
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
        /** Parametrlərdəki səs səviyyəsi (növbəti açılışa da saxlanır). */
        @JavascriptInterface
        public void musicVolume(final float v) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    volume = v;
                    getPreferences(MODE_PRIVATE).edit().putFloat("lmus", v).apply();
                    if (music != null) music.setVolume(v, v);
                }
            });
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
