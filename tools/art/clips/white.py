# How much of a film is blown out to white, path by path: python3 tools/art/clips/white.py <folder of clip_*.mp4> ["path path"] (2.112.2: over 3% for long means nobody in the crowd can be seen)
import subprocess,sys,numpy as np
from PIL import Image
S=(sys.argv[2] if len(sys.argv)>2 else 'berserker bulwark samurai sharpshooter windrunner grovekeeper assassin shadowdancer corsair pyromancer frostbinder leymage whalesinger soulstitcher dawnwing').split(); D=sys.argv[1] if len(sys.argv)>1 else 'assets/art'
for s in S:
    raw=subprocess.run(['ffmpeg','-v','error','-i',f'{D}/clip_{s}.mp4','-vf','scale=480:270','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout; a=np.frombuffer(raw,'u1').reshape(-1,270,480,3); w=(a.min(3)>225).mean((1,2))*100; i=int(w.argmax()); print(f'{s:13} worst {w.max():5.1f}% of the picture white at {i/30:.2f}s   mean {w.mean():.2f}%   over 3%: {(w>3).mean()*100:.0f}% of the time')
