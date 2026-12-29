package cn.shijie.calculus;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** A single local WebView. Only the packaged HTML is served at this origin. */
public final class MainActivity extends Activity {
    private static final int SAVE = 701, OPEN = 702, MARKDOWN = 703;
    private static final int LIMIT = 12 * 1024 * 1024;
    private static final String PAGE = "https://appassets.androidplatform.net/index.html";
    private WebView browser;
    private FrameLayout frame;
    private boolean picking = false, ready = false;
    private String exporting, pendingImport;
    private final ExecutorService io = Executors.newSingleThreadExecutor();

    @Override @SuppressLint("SetJavaScriptEnabled")
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        frame = new FrameLayout(this);
        setContentView(frame);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((view,insets) -> {
                android.graphics.Insets pad = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(pad.left, pad.top, pad.right, pad.bottom);
                return WindowInsets.CONSUMED;
            });
            frame.requestApplyInsets();
        }
        try {
            browser = new WebView(this);
        } catch (RuntimeException unavailable) {
            TextView message = new TextView(this);
            message.setText("本机缺少可用的 WebView。请安装或更新 Android 系统 WebView 后重试。");
            message.setPadding(48, 84, 48, 48);
            frame.addView(message);
            return;
        }
        // Oreo's original WebView can leave stale GPU tiles under fixed controls.
        if (Build.VERSION.SDK_INT <= 27) {
            browser.setLayerType(View.LAYER_TYPE_SOFTWARE, null);
        }
        frame.addView(browser, new FrameLayout.LayoutParams(-1, -1));
        applyTheme(getPreferences(MODE_PRIVATE).getBoolean("dark",false));
        WebSettings s = browser.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowContentAccess(false);
        s.setAllowFileAccess(false);
        s.setBlockNetworkLoads(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        s.setTextZoom(100);
        s.setSupportZoom(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        browser.setOverScrollMode(View.OVER_SCROLL_IF_CONTENT_SCROLLS);
        browser.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                if (req.isForMainFrame() && PAGE.equals(req.getUrl().toString()) && "GET".equals(req.getMethod())) {
                    try {
                        return new WebResourceResponse("text/html", "utf-8", getAssets().open("index.html"));
                    } catch (IOException ignored) { }
                }
                return new WebResourceResponse("text/plain", "utf-8", 404, "Unavailable", null,
                    new ByteArrayInputStream(new byte[0]));
            }
            @Override public void onPageFinished(WebView v, String url) {
                if (!PAGE.equals(url)) return;
                v.evaluateJavascript("typeof window.handleBack==='function'", ok -> {
                    if ("true".equals(ok)) {
                        ready = true;
                        dispatchImport();
                    } else {
                        notifyUser("未能加载本地页面，请更新 Android 系统 WebView 后重试。");
                    }
                });
            }
        });
        browser.addJavascriptInterface(new StudyDevice(), "StudyDevice");
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::navigateBack);
        }
        browser.loadUrl(PAGE);
    }

    private void applyTheme(boolean dark) {
        if (browser == null) return;
        final int color = Color.parseColor(dark ? "#151620" : "#f6f7fb");
        frame.setBackgroundColor(color);
        browser.setBackgroundColor(color);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            int flags = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            if (c != null) c.setSystemBarsAppearance(dark ? 0 : flags, flags);
            if (Build.VERSION.SDK_INT < 35) {
                getWindow().setStatusBarColor(color);
                getWindow().setNavigationBarColor(color);
            }
        } else {
            getWindow().setStatusBarColor(color);
            getWindow().setNavigationBarColor(color);
            int flags = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            getWindow().getDecorView().setSystemUiVisibility(dark ? 0 : flags);
        }
    }

    public final class StudyDevice {
        @JavascriptInterface public void theme(boolean dark) {
            runOnUiThread(() -> {
                if (browser == null) return;
                applyTheme(dark);
                if (dark != getPreferences(MODE_PRIVATE).getBoolean("dark",false)) {
                    getPreferences(MODE_PRIVATE).edit().putBoolean("dark",dark).apply();
                }
            });
        }
        @JavascriptInterface public void exportData(String text) { export(text, false); }
        @JavascriptInterface public void exportMarkdown(String text) { export(text, true); }
        private void export(String text, boolean markdown) {
            runOnUiThread(() -> {
                if (!ready || picking || text == null) return;
                if (text.length() > LIMIT) { notifyUser("记录过大，无法导出"); return; }
                exporting = text;
                Intent target = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                target.addCategory(Intent.CATEGORY_OPENABLE);
                target.setType(markdown ? "text/markdown" : "application/json");
                String stamp = new SimpleDateFormat("yyyyMMdd-HHmm", Locale.ROOT).format(new Date());
                target.putExtra(Intent.EXTRA_TITLE,markdown ? "微积分复习册-"+stamp+".md" : "拾阶微积分-"+stamp+".json");
                pickFile(target, markdown ? MARKDOWN : SAVE);
            });
        }
        @JavascriptInterface public void importData() {
            runOnUiThread(() -> {
                if (!ready || picking) return;
                Intent target = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                target.addCategory(Intent.CATEGORY_OPENABLE);
                target.setType("*/*");
                pickFile(target, OPEN);
            });
        }
    }

    private void pickFile(Intent intent, int request) {
        try {
            picking = true;
            startActivityForResult(intent, request);
        } catch (RuntimeException e) {
            picking = false;
            exporting = null;
            notifyUser("无法打开系统文件选择器。");
        }
    }

    private void notifyUser(String text) {
        runOnUiThread(() -> {
            if (!isDestroyed() && !isFinishing()) Toast.makeText(this, text, Toast.LENGTH_LONG).show();
        });
    }

    @Override protected void onActivityResult(int request, int result, Intent intent) {
        super.onActivityResult(request, result, intent);
        if (request != SAVE && request != OPEN && request != MARKDOWN) return;
        picking = false;
        final String source = exporting;
        exporting = null;
        if (result != RESULT_OK || intent == null || intent.getData() == null) return;
        final Uri uri = intent.getData();
        if (!"content".equals(uri.getScheme())) {
            notifyUser("请选择本地文件。"); return;
        }
        io.execute(() -> {
            if (request == SAVE || request == MARKDOWN) {
                if (source == null) {
                    notifyUser("进程已重启，文件未写入。请重新导出。");
                    return;
                }
                try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                    if (out == null) throw new IOException();
                    out.write(source.getBytes(StandardCharsets.UTF_8));
                } catch (Exception e) {
                    notifyUser("保存失败，请检查存储空间后重试。"); return;
                }
                notifyUser(request == MARKDOWN ? "复习册已保存" : "备份已保存");
                return;
            }
            try (InputStream in = getContentResolver().openInputStream(uri);
                 ByteArrayOutputStream data = new ByteArrayOutputStream()) {
                if (in == null) throw new IOException();
                byte[] buf = new byte[16384];
                for (int n; (n = in.read(buf)) != -1; ) {
                    if (data.size() + n > LIMIT) {
                        notifyUser("文件过大，请选择本软件导出的 JSON 备份。"); return;
                    }
                    data.write(buf, 0, n);
                }
                final String text = data.toString("UTF-8");
                runOnUiThread(() -> { pendingImport = text; dispatchImport(); });
            } catch (Exception e) {
                notifyUser("文件读取失败，原记录未更改。");
            }
        });
    }
    private void dispatchImport() {
        if (!ready || browser == null || pendingImport == null) return;
        final String text = pendingImport;
        pendingImport = null;
        // Keep WebView IPC calls short and treat arbitrary file data as a quoted string.
        browser.evaluateJavascript("window.__backupParts=[]", null);
        for (int pos = 0; pos < text.length();) {
            int end = Math.min(pos + 65536, text.length());
            if (end < text.length() && Character.isHighSurrogate(text.charAt(end-1))) end--;
            String literal = JSONObject.quote(text.substring(pos,end))
                .replace("\u2028","\\u2028").replace("\u2029","\\u2029");
            browser.evaluateJavascript("window.__backupParts.push(" + literal + ");void 0", null);
            pos = end;
        }
        browser.evaluateJavascript("window.receiveBackup(window.__backupParts.join(''));delete window.__backupParts;", null);
    }

    private void navigateBack() {
        if (browser == null || !ready) {finish();return;}
        browser.evaluateJavascript("window.handleBack()", v -> {
            if (!"true".equals(v)) finish();
        });
    }
    @Override public void onBackPressed() { navigateBack(); }
    @Override protected void onPause() {
        if (browser != null && ready) {
            browser.evaluateJavascript("if(window.flushProgress)window.flushProgress()", null);
        }
        super.onPause();
    }
    @Override protected void onDestroy() {
        ready = false;
        io.shutdown();
        if (browser != null) {
            frame.removeView(browser);
            browser.removeJavascriptInterface("StudyDevice");
            browser.destroy();
            browser = null;
        }
        super.onDestroy();
    }
}
