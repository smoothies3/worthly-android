package app.worthly;

import android.app.Activity;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private WebView web;
    private SharedPreferences prefs;

    @Override public void onCreate(Bundle bundle) {
        super.onCreate(bundle);
        prefs = getSharedPreferences("journal", MODE_PRIVATE);
        web = new WebView(this);
        web.setBackgroundColor(0xff19392f);
        android.widget.FrameLayout frame=new android.widget.FrameLayout(this);
        frame.setBackgroundColor(0xff183c31);
        frame.addView(web, new android.widget.FrameLayout.LayoutParams(-1,-1));
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets edges = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(edges.left,edges.top,edges.right,edges.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        // Only the self-contained page bundled in this APK can use the Java bridge.
        WebSettings settings = web.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setJavaScriptEnabled(true);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest req) {
                return true;
            }
        });
        web.addJavascriptInterface(new Journal(),"WorthlyAndroid");
        setContentView(frame);
        try (InputStream in=getAssets().open("Worthly.html")) {
            ByteArrayOutputStream buffer=new ByteArrayOutputStream();
            byte[] data=new byte[16384];
            int len;
            while((len=in.read(data))!=-1) buffer.write(data,0,len);
            web.loadDataWithBaseURL("https://worthly.invalid/",buffer.toString(StandardCharsets.UTF_8.name()),
                "text/html","UTF-8",null);
        } catch (IOException e) {
            throw new IllegalStateException("Нет ресурсов Worthly",e);
        }
        if(Build.VERSION.SDK_INT>=33)
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT,this::back);
    }

    private void back() {
        web.evaluateJavascript("window.goBack && window.goBack()", result -> {
            if(!"true".equals(result)) moveTaskToBack(true);
        });
    }
    @Override public void onBackPressed(){ back(); }
    @Override protected void onDestroy() {
        web.removeJavascriptInterface("WorthlyAndroid");
        web.destroy();
        super.onDestroy();
    }

    public class Journal {
        @JavascriptInterface public String read(){ return prefs.getString("state",""); }
        @JavascriptInterface public boolean write(String value){
            try {
                new JSONObject(value).getJSONArray("items");
            } catch (org.json.JSONException e) { return false; }
            if(!prefs.edit().putString("state",value).commit()) return false;
            return true;
        }
    }
}
