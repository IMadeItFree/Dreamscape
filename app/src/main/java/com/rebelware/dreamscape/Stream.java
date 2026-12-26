package com.rebelware.dreamscape;

import android.app.*;
import android.content.*;
import android.content.res.AssetFileDescriptor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.*;
import android.media.session.*;
import android.os.*;
import java.io.*;
import java.nio.*;
import java.nio.channels.FileChannel;

/** Sole owner of audio output. Playback is independent of the activity's lifetime. */
public class Stream extends Service {
    private static final String CHANNEL="dreamscape.playback";
    private static final int ID=294;
    private Core core;
    private AudioManager audio;
    private AudioFocusRequest focus;
    private AudioAttributes attributes;
    private PowerManager.WakeLock wake;
    private MediaSession session;
    private Bitmap image;
    private int imageId=-1;
    private volatile int version;
    private volatile boolean duck;
    private boolean missedFocus,foreground;
    private final Runnable idleStop=()->{if(!core.playing)stopSelf();};
    static void send(Context ctx,String cmd){
        ctx.startForegroundService(new Intent(ctx,Stream.class).setAction(cmd));
    }
    static PendingIntent command(Context ctx,String cmd){
        return PendingIntent.getForegroundService(ctx,0,new Intent(ctx,Stream.class).setAction(cmd),
            PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static PendingIntent open(Context ctx){
        return PendingIntent.getActivity(ctx,0,new Intent(ctx,MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP),
            PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    }
    @Override public IBinder onBind(Intent i){return null;}
    private final BroadcastReceiver noisy=new BroadcastReceiver(){
        @Override public void onReceive(Context ctx,Intent i){
            if(AudioManager.ACTION_AUDIO_BECOMING_NOISY.equals(i.getAction()))pause(false);
        }
    };
    @Override public void onCreate(){
        super.onCreate();
        core=(Core)getApplication();core.stream=this;
        wake=getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"Dreamscape:Audio");
        wake.setReferenceCounted(false);
        getSystemService(NotificationManager.class).createNotificationChannel(
            new NotificationChannel(CHANNEL,"Soundscapes",NotificationManager.IMPORTANCE_LOW));
        audio=getSystemService(AudioManager.class);
        attributes=new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build();
        focus=new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
            .setAudioAttributes(attributes).setOnAudioFocusChangeListener(this::focusChanged,core.main).build();
        session=new MediaSession(this,"Dreamscape");
        session.setSessionActivity(open(this));
        session.setCallback(new MediaSession.Callback(){
            @Override public void onPlay(){play();}
            @Override public void onPause(){pause(false);}
            @Override public void onStop(){finishListening();}
            @Override public void onSkipToNext(){core.move(1);}
            @Override public void onSkipToPrevious(){core.move(-1);}
        },core.main);
        IntentFilter f=new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY);
        if(Build.VERSION.SDK_INT>=33)registerReceiver(noisy,f,Context.RECEIVER_NOT_EXPORTED);
        else registerReceiver(noisy,f);
    }
    @Override public int onStartCommand(Intent i,int flags,int token){
        String a=i==null?"stop":i.getAction();
        ensureForeground();
        if("toggle".equals(a)){
            if(core.playing)pause(false);else play();
        }else if("next".equals(a)||"prev".equals(a)){
            core.move("next".equals(a)?1:-1);
            if(!core.playing)pause(false);
        }else finishListening();
        return START_NOT_STICKY;
    }
    private void focusChanged(int change){
        if(core.stream!=this)return;
        switch(change){
        case AudioManager.AUDIOFOCUS_LOSS:pause(false);break;
        case AudioManager.AUDIOFOCUS_LOSS_TRANSIENT:
            if(core.playing)pause(true);break;
        case AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK:duck=true;break;
        case AudioManager.AUDIOFOCUS_GAIN:duck=false;if(missedFocus)play();break;
        }
    }
    private Notification notification(){
        boolean playing=core.playing;
        String title=core.title();
        int i=core.index();
        if(imageId!=i){
            try(InputStream art=getAssets().open("t"+i+".webp")){
                image=BitmapFactory.decodeStream(art);imageId=i;
            }catch(IOException ignored){}
        }
        session.setMetadata(new MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE,title)
            .putString(MediaMetadata.METADATA_KEY_ARTIST,"Dreamscape").putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART,image).build());
        session.setPlaybackState(new PlaybackState.Builder().setActions(
            PlaybackState.ACTION_PLAY|PlaybackState.ACTION_PAUSE|PlaybackState.ACTION_PLAY_PAUSE|PlaybackState.ACTION_STOP|
            PlaybackState.ACTION_SKIP_TO_NEXT|PlaybackState.ACTION_SKIP_TO_PREVIOUS)
            .setState(playing?PlaybackState.STATE_PLAYING:PlaybackState.STATE_PAUSED,
                PlaybackState.PLAYBACK_POSITION_UNKNOWN,playing?1f:0f).build());
        return new Notification.Builder(this,CHANNEL).setSmallIcon(R.drawable.moon)
            .setContentTitle(title).setContentText(playing?"Dreamscape":"Dreamscape  ·  Paused")
            .setLargeIcon(image).setOngoing(playing).setShowWhen(false)
            .setVisibility(Notification.VISIBILITY_PUBLIC).setOnlyAlertOnce(true)
            .setCategory(Notification.CATEGORY_TRANSPORT).setContentIntent(open(this))
            .addAction(new Notification.Action.Builder(R.drawable.prev,"Previous",command(this,"prev")).build())
            .addAction(new Notification.Action.Builder(playing?R.drawable.pause:R.drawable.play,playing?"Pause":"Play",command(this,"toggle")).build())
            .addAction(new Notification.Action.Builder(R.drawable.next,"Next",command(this,"next")).build())
            .addAction(new Notification.Action.Builder(R.drawable.close,"Stop",command(this,"stop")).build())
            .setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken()).setShowActionsInCompactView(0,1,2)).build();
    }
    private void ensureForeground(){
        if(!foreground){startForeground(ID,notification());foreground=true;}
    }
    void publish(){
        if(session!=null&&(session.isActive()||foreground))getSystemService(NotificationManager.class).notify(ID,notification());
    }
    private void play(){
        if(core.playing||core.stream!=this)return;
        core.main.removeCallbacks(idleStop);
        try{
            ensureForeground();
            if(audio.requestAudioFocus(focus)!=AudioManager.AUDIOFOCUS_REQUEST_GRANTED){
                pause(false);core.message("Another app is using audio");return;
            }
            missedFocus=false;duck=false;
            wake.acquire();session.setActive(true);
            core.transport(true);publish();
            final int generation=++version;
            new Thread(()->pump(generation),"Dreamscape stereo output").start();
        }catch(RuntimeException error){
            pause(false);core.message("Playback unavailable. Tap play to retry.");
        }
    }
    private void pause(boolean resume){
        if(core.stream!=this)return;
        missedFocus=resume;++version;
        core.transport(false);
        if(!resume)audio.abandonAudioFocusRequest(focus);
        if(wake.isHeld())wake.release();
        publish();
        if(foreground){stopForeground(STOP_FOREGROUND_DETACH);foreground=false;}
        core.main.removeCallbacks(idleStop);core.main.postDelayed(idleStop,180000);
    }
    private void finishListening(){
        if(core.stream!=this)return;
        core.timer.set(0,SystemClock.elapsedRealtime());
        pause(false);stopSelf();
    }
    private ShortBuffer map(int id) throws IOException {
        try(AssetFileDescriptor afd=getAssets().openFd("audio/"+id+".pcm");
            FileInputStream input=new FileInputStream(afd.getFileDescriptor())){
            return input.getChannel().map(FileChannel.MapMode.READ_ONLY,afd.getStartOffset(),afd.getLength())
                .order(ByteOrder.LITTLE_ENDIAN).asShortBuffer();
        }
    }
    private void pump(int generation){
        android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_AUDIO);
        AudioTrack track=null;
        try{
            Mixer mixer=new Mixer(this::map,SystemClock.elapsedRealtime()*24L);
            int channels=AudioFormat.CHANNEL_OUT_STEREO, format=AudioFormat.ENCODING_PCM_16BIT;
            int minimum=AudioTrack.getMinBufferSize(Mixer.RATE,channels,format);
            int size=Math.max(minimum*2,Mixer.SAMPLES*12);
            track=new AudioTrack.Builder().setAudioAttributes(attributes).setAudioFormat(
                new AudioFormat.Builder().setSampleRate(Mixer.RATE).setChannelMask(channels).setEncoding(format).build())
                .setTransferMode(AudioTrack.MODE_STREAM).setBufferSizeInBytes(size).build();
            short[] out=new short[Mixer.SAMPLES];
            if(generation!=version)return;
            track.play();
            while(generation==version){
                Mixer.Levels levels=core.levels;
                long now=SystemClock.elapsedRealtime();
                if(core.timer.expired(now)){
                    core.main.post(()->{
                        if(version==generation&&core.timer.expired(SystemClock.elapsedRealtime()))finishListening();
                    });
                    // Allow a timer changed between the last audio block and the
                    // main-thread callback to resume without leaving a dead worker.
                    while(generation==version&&core.timer.expired(SystemClock.elapsedRealtime()))SystemClock.sleep(10);
                    continue;
                }
                mixer.render(out,levels,core.timer.fade(now,levels.fade)*(duck?.22f:1f));
                int offset=0;
                while(offset<out.length&&generation==version){
                    int n=track.write(out,offset,out.length-offset,AudioTrack.WRITE_BLOCKING);
                    if(n<=0)throw new IOException("AudioTrack error "+n);
                    offset+=n;
                }
            }
        }catch(Exception error){
            android.util.Log.e("Dreamscape","Playback stopped",error);
            core.main.post(()->{if(generation==version){pause(false);core.message("Audio stopped. Tap play to retry.");}});
        }finally{
            if(track!=null){
                if(track.getState()==AudioTrack.STATE_INITIALIZED){track.setVolume(0);track.pause();track.flush();}
                track.release();
            }
        }
    }
    @Override public void onDestroy(){
        ++version;core.main.removeCallbacks(idleStop);
        unregisterReceiver(noisy);
        if(wake.isHeld())wake.release();
        audio.abandonAudioFocusRequest(focus);
        if(core.stream==this){core.stream=null;core.transport(false);}
        session.setActive(false);session.release();session=null;
        stopForeground(STOP_FOREGROUND_REMOVE);
        getSystemService(NotificationManager.class).cancel(ID);
        super.onDestroy();
    }
}
