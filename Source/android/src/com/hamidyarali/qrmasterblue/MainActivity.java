package com.hamidyarali.qrmasterblue;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/** Single-activity WebView shell. Content is served from assets/www via a virtual HTTPS origin (no network). */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final int REQ_CAM = 11, REQ_FILE = 12, REQ_SAVE = 13;
    private WebView web;
    private PermissionRequest pendingPerm;
    private ValueCallback<Uri[]> fileCb;
    private byte[] pendingSave;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        web.setLayoutParams(new ViewGroup.LayoutParams(-1, -1));
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        web.addJavascriptInterface(new Bridge(), "AndroidBridge");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return serve(r.getUrl());
            }
            @SuppressWarnings("deprecation")
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return !HOST.equals(Uri.parse(url).getHost());
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(final PermissionRequest r) {
                runOnUiThread(new Runnable() { public void run() { handlePerm(r); } });
            }
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                try {
                    Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    String[] t = p.getAcceptTypes();
                    String type = (t != null && t.length > 0 && t[0] != null && t[0].length() > 0) ? t[0] : "*/*";
                    if (type.startsWith(".")) type = "*/*";
                    i.setType(type);
                    startActivityForResult(i, REQ_FILE);
                } catch (Exception e) { fileCb.onReceiveValue(null); fileCb = null; return false; }
                return true;
            }
        });
        web.loadUrl("https://" + HOST + "/index.html");
    }

    private void handlePerm(PermissionRequest r) {
        boolean wantsCam = false;
        for (String res : r.getResources()) if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)) wantsCam = true;
        if (!wantsCam || !HOST.equals(r.getOrigin().getHost())) { r.deny(); return; }
        if (Build.VERSION.SDK_INT < 23 || checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
            r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
        } else {
            if (pendingPerm != null) pendingPerm.deny();
            pendingPerm = r;
            requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_CAM);
        }
    }

    @Override public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (code == REQ_CAM && pendingPerm != null) {
            if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED)
                pendingPerm.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            else pendingPerm.deny();
            pendingPerm = null;
        }
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        if (req == REQ_FILE && fileCb != null) {
            fileCb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            fileCb = null;
        } else if (req == REQ_SAVE) {
            byte[] bytes = pendingSave; pendingSave = null;
            if (res == RESULT_OK && data != null && data.getData() != null && bytes != null) {
                try {
                    OutputStream o = getContentResolver().openOutputStream(data.getData());
                    o.write(bytes); o.close();
                    Toast.makeText(this, "✓", Toast.LENGTH_SHORT).show();
                } catch (Exception e) { Toast.makeText(this, "Save failed", Toast.LENGTH_LONG).show(); }
            }
        }
    }

    private static String mime(String p) {
        p = p.toLowerCase(Locale.US);
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".json")) return "application/json";
        return "application/octet-stream";
    }

    private WebResourceResponse serve(Uri u) {
        Map<String, String> h = new HashMap<String, String>();
        h.put("Cache-Control", "no-store");
        if (!HOST.equals(u.getHost())) // everything outside the virtual origin is blocked (app has no network use)
            return new WebResourceResponse("text/plain", "utf-8", 403, "Blocked", h, new ByteArrayInputStream(new byte[0]));
        String path = u.getPath();
        if (path == null || path.equals("/") || path.length() == 0) path = "/index.html";
        if (path.contains("..")) return new WebResourceResponse("text/plain", "utf-8", 403, "Blocked", h, new ByteArrayInputStream(new byte[0]));
        try {
            InputStream in = getAssets().open("www" + path);
            return new WebResourceResponse(mime(path), "utf-8", 200, "OK", h, in);
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
        }
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("(function(){try{return window.__ic?window.__ic.back():'exit'}catch(e){return 'exit'}})()", new ValueCallback<String>() {
            public void onReceiveValue(String v) { if (v == null || v.contains("exit") || v.equals("null")) finish(); }
        });
    }

    @Override protected void onPause() {
        web.evaluateJavascript("window.__ic&&window.__ic.pause&&window.__ic.pause()", null);
        web.onPause(); super.onPause();
    }
    @Override protected void onResume() {
        super.onResume(); web.onResume();
        web.evaluateJavascript("window.__ic&&window.__ic.resume&&window.__ic.resume()", null);
    }
    @Override protected void onDestroy() { if (web != null) { web.destroy(); web = null; } super.onDestroy(); }

    /** Methods exposed to the page (only our own bundled origin can load, see shouldOverrideUrlLoading). */
    private class Bridge {
        @JavascriptInterface public void copy(final String t) {
            runOnUiThread(new Runnable() { public void run() {
                ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("QR", t));
            } });
        }
        @JavascriptInterface public void share(final String t) {
            runOnUiThread(new Runnable() { public void run() {
                Intent i = new Intent(Intent.ACTION_SEND); i.setType("text/plain"); i.putExtra(Intent.EXTRA_TEXT, t);
                startActivity(Intent.createChooser(i, null));
            } });
        }
        @JavascriptInterface public void open(final String uri) {
            final String l = uri == null ? "" : uri.toLowerCase(Locale.US);
            if (!(l.startsWith("http://") || l.startsWith("https://") || l.startsWith("tel:") || l.startsWith("sms:") || l.startsWith("mailto:") || l.startsWith("geo:"))) return;
            runOnUiThread(new Runnable() { public void run() {
                try {
                    Intent i = new Intent(l.startsWith("tel:") ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, Uri.parse(uri)); // DIAL: user still presses call
                    startActivity(i);
                } catch (Exception e) { Toast.makeText(MainActivity.this, "No app", Toast.LENGTH_SHORT).show(); }
            } });
        }
        @JavascriptInterface public void saveFile(final String name, final String mime, final String b64) {
            runOnUiThread(new Runnable() { public void run() {
                try {
                    pendingSave = Base64.decode(b64, Base64.DEFAULT);
                    Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE); i.setType(mime); i.putExtra(Intent.EXTRA_TITLE, name);
                    startActivityForResult(i, REQ_SAVE);
                } catch (Exception e) { Toast.makeText(MainActivity.this, "Save failed", Toast.LENGTH_LONG).show(); }
            } });
        }
    }
}
