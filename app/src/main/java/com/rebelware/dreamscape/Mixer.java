package com.rebelware.dreamscape;
import java.nio.ShortBuffer;
import java.util.Arrays;

/** Render fixed-size stereo blocks. No work on the UI thread and no per-sample allocation. */
final class Mixer {
    static final int RATE=24000, FRAMES=480, SAMPLES=FRAMES*2, COUNT=54;
    interface Bank { ShortBuffer get(int id) throws Exception; }
    static final class Levels {
        final float[] gain=new float[COUNT];
        final int fade;
        Levels(int master,int[] layers,int fade) {
            this.fade=fade;
            double power=0;
            for(int i=0;i<COUNT;i++){
                gain[i]=Math.max(0,Math.min(100,layers[i]))*.01f;
                power+=gain[i]*gain[i];
            }
            // Preserve quiet layers and reserve headroom for dense mixes.
            float scale=(float)(Math.max(0,Math.min(master,100))*.01/Math.sqrt(Math.max(1,power)));
            for(int i=0;i<COUNT;i++)gain[i]*=scale;
        }
    }
    private final Bank bank;
    private final ShortBuffer[] sources=new ShortBuffer[COUNT];
    private final float[] gain=new float[COUNT],acc=new float[SAMPLES];
    private final short[] buf=new short[SAMPLES];
    private float total=0;
    private final long salt;
    Mixer(Bank bank,long salt){this.bank=bank;this.salt=salt;}
    void render(short[] out,Levels levels,float envelope) throws Exception {
        Arrays.fill(acc,0);
        for(int k=0;k<COUNT;k++){
            float from=gain[k],target=levels.gain[k];
            if(from==0 && target==0)continue;
            ShortBuffer in=sources[k];
            if(in==null){
                in=bank.get(k);
                if(in.limit()<2||(in.limit()&1)!=0)throw new IllegalArgumentException("Bad channel pair");
                in.position(2*(int)Math.floorMod(salt+36017L*k,(long)(in.limit()/2)));
                sources[k]=in;
            }
            int n=0;
            while(n<SAMPLES){
                int count=Math.min(SAMPLES-n,in.remaining());
                in.get(buf,n,count);
                n+=count;
                if(!in.hasRemaining())in.rewind();
            }
            float end=from+.115f*(target-from);
            if(Math.abs(end-target)<.0001f)end=target;
            float step=(end-from)/FRAMES;
            for(int j=0;j<SAMPLES;j+=2){
                from+=step;
                acc[j]+=from*buf[j];acc[j+1]+=from*buf[j+1];
            }
            gain[k]=end;
        }
        float step=(envelope-total)/FRAMES;
        for(int j=0;j<SAMPLES;j+=2){
            total+=step;
            out[j]=limit(acc[j]*total);
            out[j+1]=limit(acc[j+1]*total);
        }
        total=envelope;
    }
    private static short limit(float v){
        float x=Math.abs(v);
        if(x<24576)return (short)v;
        float excess=x-24576;
        return (short)Math.copySign(24576+7900*excess/(7900+excess),v);
    }
}
