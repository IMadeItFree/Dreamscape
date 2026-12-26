package com.rebelware.dreamscape;

import android.appwidget.*;
import android.content.*;
import android.widget.RemoteViews;
import android.graphics.BitmapFactory;
import java.io.*;

public final class PlayerWidget extends AppWidgetProvider {
    @Override public void onUpdate(Context ctx,AppWidgetManager mgr,int[] ids){
        refresh((Core)ctx.getApplicationContext());
    }
    static void refresh(Core core){
        AppWidgetManager mgr=AppWidgetManager.getInstance(core);
        int[] ids=mgr.getAppWidgetIds(new ComponentName(core,PlayerWidget.class));
        if(ids.length==0)return;
        RemoteViews v=new RemoteViews(core.getPackageName(),R.layout.widget);
        try(InputStream photo=core.getAssets().open("t"+core.index()+".webp")){
            BitmapFactory.Options opt=new BitmapFactory.Options();opt.inSampleSize=4;
            v.setImageViewBitmap(R.id.art,BitmapFactory.decodeStream(photo,null,opt));
        }catch(IOException ignored){}
        v.setTextViewText(R.id.scene,core.title());
        v.setImageViewResource(R.id.toggle,core.playing?R.drawable.pause:R.drawable.play);
        v.setContentDescription(R.id.toggle,core.playing?"Pause":"Play");
        v.setOnClickPendingIntent(R.id.open,Stream.open(core));
        v.setOnClickPendingIntent(R.id.toggle,Stream.command(core,"toggle"));
        v.setOnClickPendingIntent(R.id.next,Stream.command(core,"next"));
        mgr.updateAppWidget(ids,v);
    }
}
