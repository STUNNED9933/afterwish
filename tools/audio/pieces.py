# python3 -I mkmusic.py <out dir>: each piece cut, faded at both ends, evened when it swings, 128 kbps; its loudness printed for recorded.js
import subprocess,sys,re,os,glob
OUT=sys.argv[1]; B='/tmp/work/bgm/'; only=sys.argv[2:]
P={ # slug: (file, start, length)
'slave-to-no-one':('x_A_Slave_To_No_One_MP3/*.mp3',0,232),'showdown-of-misdeeds':('x_showdown_of_misdeeds_mp3/*.mp3',0,215),'fight-in-the-fields':('x_A_Fight_in_the_Fields_MP3/*.mp3',0,206),
'blackmoor-colossus':('x_Colossal_Boss_Battle_Theme_0/Blackmoor Colossus Loop (No Vocals).wav',0,117),'blackmoor-colossus-choir':('x_Colossal_Boss_Battle_Theme_0/Blackmoor Colossus Loop.wav',0,117),
'blackmoor-ninjas':('x_Blackmoor_Ninjas/Blackmoor Ninjas (No Vocals).mp3',0,121),'blackmoor-ninjas-voices':('x_Blackmoor_Ninjas/Blackmoor Ninjas.mp3',0,121),
'blackmoor-tides':('x_Blackmoor_Tides_Collection/Blackmoor Tides Loop (No Chants).wav',0,999),'blackmoor-tides-chants':('x_Blackmoor_Tides_Collection/Blackmoor Tides Loop.wav',0,999),'dream-raid':('x_Dream_Raid_Pack/Dream Raid Part I.mp3',40,999),
'dark-descent':('Dark_Descent*.mp3',0,106),'dramatic-action':('HorrorPen*.mp3',0,160),'arclight':('ArcLight*.mp3',14,205),'tactical-pursuit':('Tactical*.mp3',0,122),'desecrated-temple':('The_Desecrated*.mp3',0,192),
'messengers-from-above':('Ryan*.mp3',60,150),'theme-of-agrual':('Theme_of_Agrual*.mp3',128,130),'tropic-strike':('Tropic_Strike_1M1*.mp3',10,112),'you-were-my-brother':('Tropic_Strike_1M2*.mp3',0,103),'battle-theme':('Battle.mp3',0,111),'batalha':('Batalha*.ogg',0,88),
'rise-of-spirit':('Rise_of*.mp3',0,76),
'misty-mountains':('RPG_Misty*.mp3',0,222),'last-sylph':('RPG_The_Last*.mp3',0,210),'maddies-mirror':('RPG_Exploration_Maddie*.mp3',0,190),'harmony-in-the-mists':('harmony*.flac',0,158),'shifting-sands':('Shifting*.mp3',0,205),
'the-graveyard':('RPG_The_Graveyard*.mp3',0,152),'jade-kings-throne':('Views*.mp3',0,234),'misty-fjord':('misty_fjord.mp3',0,226),'market-on-the-sea':('x_market*/*.mp3',0,138),'black-temple':('RPG_Dungeon*.mp3',0,222),'white-gates':('RPG_Through*.mp3',0,205),
}
def loud(f,a):
    r=subprocess.run(['ffmpeg','-hide_banner','-nostats',*a,'-i',f,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr
    i=r.rfind('Integrated'); return float(re.search(r'I:\s*(-?[\d.]+)',r[i:])[1]),float(re.search(r'LRA:\s*([\d.]+)',r[i:])[1])
for k,(g,a,d) in P.items():
    if only and k not in only: continue
    f=sorted(glob.glob(B+glob.escape(g) if '(' in g else B+g)); 
    if not f: print('MISSING',k); continue
    f=f[0]; d=min(d,float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout)-a); I,R=loud(f,['-ss',str(a),'-t',str(d)])
    # evened: brought to -20, and a piece that swings wide compressed gently first
    ev='acompressor=threshold=-26dB:ratio=2:attack=60:release=900:makeup=1.5,' if R>11 else ''
    o=f'{OUT}/{k}.mp3'; loop='colossus' in k or 'tides' in k; fi,fo=(.05,.05) if loop else (1.2,3.2)
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(a),'-t',str(d),'-i',f,'-map_metadata','-1','-vn','-af',f'{ev}volume={-19.5-I:.1f}dB,alimiter=limit=0.89,afade=t=in:d={fi},afade=t=out:st={d-fo}:d={fo}','-ac','2','-ar','44100','-b:a','112k',o],check=True)
    I2,R2=loud(o,[]); print(f"  '{k}': {{ lufs: {I2:.1f} }}, // was {I} swing {R}->{R2} {os.path.getsize(o)//1024} KB",flush=True)
