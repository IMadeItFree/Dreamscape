package com.rebelware.dreamscape;
import android.app.Application;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import org.json.*;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;

public final class Core extends Application {
    final Handler main=new Handler(Looper.getMainLooper());
    final SleepTimer timer=new SleepTimer();
    volatile boolean playing;
    volatile Mixer.Levels levels;
    String catalog;
    private JSONArray scenes;
    private JSONObject data;
    private SharedPreferences prefs;
    MainActivity ui;
    Stream stream;
    private final Runnable persist=()->{
        synchronized(Core.this){ prefs.edit().putString("config",data.toString()).apply(); }
    };
    @Override public void onCreate(){
        super.onCreate();
        try(InputStream input=getAssets().open("catalog.json")){
            ByteArrayOutputStream out=new ByteArrayOutputStream();
            byte[] block=new byte[4096];int n;
            while((n=input.read(block))!=-1)out.write(block,0,n);
            catalog=out.toString(StandardCharsets.UTF_8.name());
            scenes=new JSONObject(catalog).getJSONArray("scenes");
            prefs=getSharedPreferences("rebelware",MODE_PRIVATE);
            try{
                data=new JSONObject(prefs.getString("config",""));
                readLevels();
            }catch(JSONException e){
                data=new JSONObject(scenes.getJSONObject(0).toString());
                data.put("master",80).put("fade",60).put("motion",true).put("black",false)
                    .put("welcomed",false).put("saved",new JSONArray()).put("duration",30);
                readLevels();
            }
        }catch(Exception e){throw new IllegalStateException("Invalid packaged sound library",e);}
    }
    private void readLevels() throws JSONException {
        int[] layers=new int[Mixer.COUNT];
        JSONObject v=data.getJSONObject("vol");
        for(int k=0;k<layers.length;k++) layers[k]=v.optInt(Integer.toString(k),0);
        levels=new Mixer.Levels(data.getInt("master"),layers,data.getInt("fade"));
    }
    synchronized String snapshot(){
        try{return new JSONObject(data.toString()).put("playing",playing)
            .put("remaining",timer.remaining(SystemClock.elapsedRealtime())).toString();}
        catch(JSONException e){throw new IllegalStateException(e);}
    }
    synchronized String title(){return data.optString("title");}
    synchronized int index(){return data.optInt("index");}
    synchronized void applyPatch(String raw){
        try{
            JSONObject patch=new JSONObject(raw);
            boolean metadata=patch.has("title")||patch.has("index");
            for(Iterator<String> it=patch.keys();it.hasNext();){
                String k=it.next();
                if(data.has(k))data.put(k,patch.get(k));
            }
            if(patch.has("master")||patch.has("vol")||patch.has("fade"))readLevels();
            main.removeCallbacks(persist);
            main.postDelayed(persist,patch.has("saved")||patch.has("welcomed")?0:140);
            if(metadata)main.post(()->{
                if(stream!=null)stream.publish();
                PlayerWidget.refresh(this);
            });
        }catch(JSONException e){throw new IllegalArgumentException(e);}
    }
    synchronized void move(int step){
        int k=(index()+step+scenes.length())%scenes.length();
        applyPatch(scenes.optJSONObject(k).toString());
        if(ui!=null)ui.sync();
    }
    void transport(boolean running){
        playing=running;
        if(running)timer.resume(SystemClock.elapsedRealtime());else timer.pause(SystemClock.elapsedRealtime());
        if(ui!=null)ui.sync();
        PlayerWidget.refresh(this);
    }
    void message(String message){
        if(ui!=null)ui.eval("message("+JSONObject.quote(message)+")");
    }
    void save(){main.removeCallbacks(persist);persist.run();}
}
