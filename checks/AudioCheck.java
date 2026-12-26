package com.rebelware.dreamscape;

import java.nio.file.*;
import java.nio.*;
import java.io.*;
import java.util.Arrays;

public class AudioCheck {
    static final Path base=Paths.get("app/src/main/assets/audio");
    static ShortBuffer load(int id)throws IOException{
        return ByteBuffer.wrap(Files.readAllBytes(base.resolve(id+".pcm"))).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer();
    }
    static void ok(boolean b,String what){if(!b)throw new AssertionError(what);}
    public static void main(String[] args)throws Exception{
        if(args.length>0){audioForPreview();return;}
        SleepTimer timer=new SleepTimer();
        timer.set(120000,160);ok(timer.remaining(20000)==120000,"timer before play");
        timer.resume(30000);timer.pause(45000);ok(timer.remaining(56000)==105000,"pause");
        timer.resume(65000);ok(timer.remaining(80000)==90000,"resume");
        ok(timer.fade(80000,60)==1f&&timer.fade(140000,60)==.5f,"fade levels");
        ok(!timer.expired(169999)&&timer.expired(170000),"expiration");
        ok(timer.fade(170000,60)==0f,"silent at expiry");
        timer.pause(170000);timer.resume(170001);ok(!timer.expired(200000),"replay");
        timer.set(10000,200000);ok(timer.fade(205000,300)==.5f,"long fade is clamped");
        timer.set(0,210000);ok(timer.fade(900000,60)==1f,"cancel");
        short[] dst=new short[Mixer.SAMPLES];
        int[] v=new int[Mixer.COUNT];
        int top=0;
        for(int i=0;i<v.length;i++){
            final int id=i;
            ShortBuffer b=load(id);
            ok(b.limit()%2==0&&b.limit()>Mixer.RATE*12,"length");
            int jump=Math.max(Math.abs(b.get(0)-b.get(b.limit()-2)),Math.abs(b.get(1)-b.get(b.limit()-1)));
            double total=0;
            for(int k=2;k<b.limit();k++){double d=b.get(k)-b.get(k-2);total+=d*d;}
            ok(jump<Math.sqrt(total/(b.limit()-2))*8,"loop edge "+i);
            Arrays.fill(v,0);v[i]=100;
            Mixer m=new Mixer(a->b,0);
            Mixer.Levels l=new Mixer.Levels(100,v,60);
            long energy=0;
            for(int j=0;j<=b.limit()/dst.length+2;j++){
                m.render(dst,l,1);
                for(short s:dst){top=Math.max(top,Math.abs(s));energy+=(long)s*s;}
            }
            ok(Math.sqrt((double)energy/b.limit())>400,"empty asset "+i);
        }
        Arrays.fill(v,100);Mixer m=new Mixer(AudioCheck::load,1);
        Mixer.Levels l=new Mixer.Levels(100,v,60);
        for(int j=0;j<250;j++){
            m.render(dst,l,1);
            for(short s:dst)ok(Math.abs(s)<32477,"clipped in combined mix");
        }
        m.render(dst,l,0);m.render(dst,l,0);
        for(short s:dst)ok(s==0,"fade to silence");
        System.out.println("PASS: 54/54 stereo loops, boundaries, levels, all-on mix and timer. Peak "+top);
    }
    static void audioForPreview()throws Exception{
        // One set of space-separated id=gain pairs per scene supplied on standard input.
        BufferedReader src=new BufferedReader(new InputStreamReader(System.in));
        Mixer mix=new Mixer(AudioCheck::load,48000);String row;
        short[] samples=new short[Mixer.SAMPLES];
        ByteBuffer buf=ByteBuffer.allocate(Mixer.SAMPLES*2).order(ByteOrder.LITTLE_ENDIAN);
        while((row=src.readLine())!=null){
            String[] cols=row.split(" ");
            int[] v=new int[Mixer.COUNT];
            for(int i=1;i<cols.length;i++){
                String[] parts=cols[i].split("=");
                v[Integer.parseInt(parts[0])]=Integer.parseInt(parts[1]);
            }
            int blocks=Integer.parseInt(cols[0]);
            Mixer.Levels l=new Mixer.Levels(80,v,60);
            for(int i=0;i<blocks;i++){
                mix.render(samples,l,1);
                buf.clear();buf.asShortBuffer().put(samples);System.out.write(buf.array());
            }
        }
    }
}
