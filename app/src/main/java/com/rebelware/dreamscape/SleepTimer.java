package com.rebelware.dreamscape;

/** Monotonic clock. Pauses do not use listening time. Zero duration means disabled. */
final class SleepTimer {
    private long leftMs, startMs, totalMs;
    private boolean running;
    synchronized void set(long ms,long now) {
        leftMs=totalMs=Math.max(0,ms);
        startMs=now;
    }
    synchronized void resume(long now) {
        if (!running) { startMs=now; running=true; }
    }
    synchronized void pause(long now) {
        leftMs=remaining(now);
        if (leftMs==0) totalMs=0;
        running=false;
    }
    synchronized long remaining(long now) {
        return Math.max(0,leftMs-(running ? Math.max(0,now-startMs) : 0));
    }
    synchronized boolean expired(long now) {
        return running && totalMs>0 && remaining(now)==0;
    }
    synchronized float fade(long now,int fadeSeconds) {
        if (!running || totalMs==0) return 1f;
        float t=Math.min(1f,(float)remaining(now)/Math.min(totalMs,Math.max(50L,fadeSeconds*1000L)));
        return t*t*(3-2*t);
    }
}
