package com.vradar.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.DialogInterface;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Message;
import android.text.InputType;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.Toast;

public class MainActivity extends Activity {
    private static final String PREFS = "vradar_shell";
    private static final String KEY_URL = "server_url";
    private static final String DEFAULT_URL = "http://192.168.6.150:5178";
    private static final String EXTERNAL_LINK_SCRIPT =
            "(function(){if(window.__vradarExternalLinks)return;window.__vradarExternalLinks=true;"
            + "document.addEventListener('click',function(e){"
            + "var a=e.target&&e.target.closest?e.target.closest('a[target=\"_blank\"]'):null;"
            + "if(!a)return;var href=a.href;"
            + "if(/^(https?:|mailto:|tel:)/i.test(href)){e.preventDefault();"
            + "if(window.VRadarShell&&window.VRadarShell.openExternal){window.VRadarShell.openExternal(href);}"
            + "else{window.location.href=href;}}"
            + "},true);})();";

    private WebView webView;
    private SharedPreferences prefs;
    private String serverUrl = DEFAULT_URL;
    private String serverHost = "192.168.6.150";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences(PREFS, MODE_PRIVATE);

        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(8, 10, 15));
        webView.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        settings.setSupportMultipleWindows(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        webView.addJavascriptInterface(new ShellBridge(), "VRadarShell");
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme();
                String host = uri.getHost();

                if (scheme == null) return false;

                if (("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme))
                        && host != null && host.equalsIgnoreCase(serverHost)) {
                    return false;
                }

                if ("http".equalsIgnoreCase(scheme)
                        || "https".equalsIgnoreCase(scheme)
                        || "mailto".equalsIgnoreCase(scheme)
                        || "tel".equalsIgnoreCase(scheme)) {
                    openExternal(uri);
                    return true;
                }
                return false;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame() && isServerUrl(request.getUrl())) {
                    showSetup("无法连接服务器：" + String.valueOf(error.getDescription()));
                }
            }

            @Override
            public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse errorResponse) {
                if (request.isForMainFrame() && isServerUrl(request.getUrl())
                        && errorResponse != null && errorResponse.getStatusCode() >= 500) {
                    showSetup("服务器返回 HTTP " + errorResponse.getStatusCode());
                }
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                if (url != null && !url.startsWith("file:")) {
                    view.evaluateJavascript(EXTERNAL_LINK_SCRIPT, null);
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
                WebView.HitTestResult result = view.getHitTestResult();
                if (result != null) {
                    String data = result.getExtra();
                    if (data != null && (data.startsWith("http://") || data.startsWith("https://"))) {
                        openExternal(Uri.parse(data));
                    }
                }
                return false;
            }
        });

        setContentView(webView);
        loadServer(prefs.getString(KEY_URL, DEFAULT_URL));
    }

    private boolean isServerUrl(Uri uri) {
        if (uri == null) return false;
        String scheme = uri.getScheme();
        String host = uri.getHost();
        return ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme))
                && host != null && host.equalsIgnoreCase(serverHost);
    }

    private void loadServer(String raw) {
        String url = raw == null ? "" : raw.trim();
        if (url.isEmpty()) {
            Toast.makeText(this, "服务器地址不能为空", Toast.LENGTH_SHORT).show();
            return;
        }
        if (!url.startsWith("http://") && !url.startsWith("https://")) {
            url = "http://" + url;
        }
        Uri uri = Uri.parse(url);
        String host = uri.getHost();
        if (host == null || host.isEmpty()) {
            Toast.makeText(this, "服务器地址格式不正确", Toast.LENGTH_SHORT).show();
            return;
        }
        serverUrl = url;
        serverHost = host;
        prefs.edit().putString(KEY_URL, url).apply();
        webView.loadUrl(url);
    }

    private void openExternal(Uri uri) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (Exception error) {
            Toast.makeText(this, "没有可打开该链接的应用", Toast.LENGTH_SHORT).show();
        }
    }

    private void showSetup(String message) {
        webView.loadUrl("file:///android_asset/setup.html?error=" + Uri.encode(message));
    }

    private void openServerSettings() {
        EditText input = new EditText(this);
        input.setSingleLine(true);
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        input.setHint(DEFAULT_URL);
        input.setText(serverUrl);
        input.setSelection(input.getText().length());

        new AlertDialog.Builder(this)
                .setTitle("服务器地址")
                .setMessage("App 只做外壳；内容从服务器实时读取。填可访问的 V圈雷达 地址，保存后会立即刷新。")
                .setView(input)
                .setPositiveButton("保存并刷新", new DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(DialogInterface dialog, int which) {
                        loadServer(input.getText().toString());
                    }
                })
                .setNegativeButton("取消", null)
                .show();
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    public class ShellBridge {
        @JavascriptInterface
        public String getServerUrl() {
            return serverUrl;
        }

        @JavascriptInterface
        public void setServerUrl(final String url) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    loadServer(url);
                }
            });
        }

        @JavascriptInterface
        public void openSettings() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    MainActivity.this.openServerSettings();
                }
            });
        }

        @JavascriptInterface
        public void openExternal(final String url) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (url == null) return;
                    String lower = url.toLowerCase();
                    if (lower.startsWith("http://") || lower.startsWith("https://")
                            || lower.startsWith("mailto:") || lower.startsWith("tel:")) {
                        MainActivity.this.openExternal(Uri.parse(url));
                    }
                }
            });
        }
    }
}
