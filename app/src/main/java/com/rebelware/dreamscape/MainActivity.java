package com.rebelware.dreamscape;

import android.app.*;
import android.content.*;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import android.text.InputType;
import android.text.InputFilter;
import java.io.*;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private static final String ORIGIN="https://appassets.androidplatform.net/";
    private WebView web;
    private Core core;
    private volatile String padding="[0,0]";
    private boolean ready,localFallback;
    private void assetFallback(){
        if(web==null||localFallback||isFinishing())return;
        localFallback=true;ready=false;
        web.loadUrl("file:///android_asset/index.html");
    }
    @Override protected void onCreate(Bundle saved){
        super.onCreate(saved);
        core=(Core)getApplication();
        core.ui=this;
        setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC);
        Window win=getWindow();
        win.setStatusBarColor(Color.TRANSPARENT);
        win.setNavigationBarColor(Color.TRANSPARENT);
        if(Build.VERSION.SDK_INT>=29)win.setNavigationBarContrastEnforced(false);
        if(Build.VERSION.SDK_INT>=30)win.setDecorFitsSystemWindows(false);
        else win.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE|
            View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        web=new WebView(this);
        web.setBackgroundColor(0xff090b19);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setOnApplyWindowInsetsListener((v,in)->{
            int top=in.getSystemWindowInsetTop(),bottom=in.getSystemWindowInsetBottom();
            if(Build.VERSION.SDK_INT>=30){
                android.graphics.Insets d=in.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
                top=d.top;bottom=d.bottom;
            }
            float density=getResources().getDisplayMetrics().density;
            String p="["+Math.round(top/density)+","+Math.round(bottom/density)+"]";
            if(!padding.equals(p)){padding=p;eval("resize()");}
            return in;
        });
        setContentView(web);
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowContentAccess(false);settings.setAllowFileAccess(false);
        settings.setDomStorageEnabled(false);settings.setSupportZoom(false);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        // Only answer requests from our packaged, read-only asset origin.
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest r){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                Uri url=r.getUrl();String path=url.getPath();
                if(url.toString().startsWith("file:///android_asset/"))return null;
                if(url.toString().startsWith(ORIGIN)&&path!=null&&path.matches("/(fonts/)?[a-zA-Z0-9_]+\\.(html|js|webp|ttf)")){
                    String kind=path.endsWith(".js")?"application/javascript":path.endsWith(".webp")?"image/webp":
                        path.endsWith(".ttf")?"font/ttf":"text/html";
                    try{return new WebResourceResponse(kind,kind.startsWith("image")||kind.contains("font")?null:"UTF-8",getAssets().open(path.substring(1)));}
                    catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","utf-8",new ByteArrayInputStream(new byte[0]));
            }
            @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError e){
                if(r.isForMainFrame()||r.getUrl().toString().endsWith(".js"))assetFallback();
            }
            @Override public void onPageFinished(WebView view,String url){
                if(localFallback&&url.startsWith(ORIGIN))return;
                ready=true;
                view.evaluateJavascript("typeof sync==='function'",ok->{
                    if(!"true".equals(ok))assetFallback();else sync();
                });
            }
            @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail){
                ready=false;
                ((ViewGroup)view.getParent()).removeView(view);
                view.destroy();web=null;recreate();return true;
            }
        });
        web.addJavascriptInterface(new Bridge(),"Dream");
        web.loadUrl(ORIGIN+"index.html");
        if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
            android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,this::onBackPressed);
    }
    private final class Bridge {
        @JavascriptInterface public String state(){return core.snapshot();}
        @JavascriptInterface public String catalog(){return core.catalog;}
        @JavascriptInterface public String insets(){return padding;}
        @JavascriptInterface public void apply(String patch){core.applyPatch(patch);}
        @JavascriptInterface public long remaining(){return core.timer.remaining(SystemClock.elapsedRealtime());}
        @JavascriptInterface public void timer(int minutes){
            if(minutes>=0&&minutes<=1440)core.timer.set(minutes*60000L,SystemClock.elapsedRealtime());
        }
        @JavascriptInterface public void toggle(){
            runOnUiThread(()->{
                try{Stream.send(MainActivity.this,"toggle");}
                catch(RuntimeException e){core.message("Couldn’t start playback. Tap play again.");sync();}
            });
        }
        @JavascriptInterface public void minimize(){runOnUiThread(()->moveTaskToBack(true));}
        @JavascriptInterface public void input(String op,String old){runOnUiThread(()->ask(op,old));}
    }
    void ask(String op,String old){
        if(isFinishing()||isDestroyed())return;
        boolean minutes=op.equals("custom");
        EditText field=new EditText(this);
        field.setSingleLine();
        field.setInputType(minutes?InputType.TYPE_CLASS_NUMBER:InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
        field.setFilters(new InputFilter[]{new InputFilter.LengthFilter(minutes?4:36)});
        int margin=(int)(21*getResources().getDisplayMetrics().density);
        FrameLayout frame=new FrameLayout(this);
        frame.setPadding(margin,margin/2,margin,margin/3);frame.addView(field);
        field.setText(old);field.selectAll();
        AlertDialog dlg=new AlertDialog.Builder(this)
           .setTitle(minutes?"Minutes (1–1,440)":op.equals("save")?"Name this mix":"Rename mix")
           .setView(frame).setNegativeButton("Cancel",null)
           .setPositiveButton(minutes?"Choose":"Save",(d,i)->{
               String text=field.getText().toString().trim();
               eval("answer("+JSONObject.quote(op)+","+JSONObject.quote(text)+")");
           }).create();
        dlg.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE);
        dlg.show();field.requestFocus();
    }
    void eval(String js){if(web!=null&&ready)web.evaluateJavascript(js,null);}
    void sync(){eval("sync()");}
    @Override public void onBackPressed(){if(ready)eval("goBack()");else moveTaskToBack(true);}
    @Override protected void onPause(){eval("suspend(true)");if(web!=null)web.onPause();core.save();super.onPause();}
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();eval("suspend(false)");}
    @Override protected void onDestroy(){
        if(core.ui==this)core.ui=null;
        ready=false;
        if(web!=null){web.removeJavascriptInterface("Dream");web.destroy();web=null;}
        super.onDestroy();
    }
}
