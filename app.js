const startButton=document.getElementById("start");
const stopButton=document.getElementById("stop");
const floor=document.getElementById("dance-floor");
const dancer=document.getElementById("dancer");
const caption=document.getElementById("floor-caption");
const statusLine=document.getElementById("status");
let audio=null, beatTimer=null, beat=0, melodyTimer=null;
const notes=[392,523,659,523,440,587,784,587];
function beep(freq,duration,when,type="square",volume=.045){
  if(!audio)return;
  const osc=audio.createOscillator(),gain=audio.createGain();
  osc.type=type;osc.frequency.setValueAtTime(freq,when);
  gain.gain.setValueAtTime(.0001,when);
  gain.gain.exponentialRampToValueAtTime(volume,when+.012);
  gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
  osc.connect(gain);gain.connect(audio.destination);
  osc.start(when);osc.stop(when+duration+.02);
}
function kick(when){
  if(!audio)return;
  const osc=audio.createOscillator(),gain=audio.createGain();
  osc.type="sine";osc.frequency.setValueAtTime(130,when);osc.frequency.exponentialRampToValueAtTime(42,when+.13);
  gain.gain.setValueAtTime(.16,when);gain.gain.exponentialRampToValueAtTime(.001,when+.15);
  osc.connect(gain);gain.connect(audio.destination);osc.start(when);osc.stop(when+.16);
}
function tick(){
  if(!audio)return;
  const now=audio.currentTime;
  if(beat%4===0)kick(now);
  if(beat%2===1)beep(110,.035,now,"square",.018);
  beep(notes[beat%notes.length],.11,now+.03,"square",.035);
  beat++;
}
async function startDance(){
  try{
    audio=audio||new (window.AudioContext||window.webkitAudioContext)();
    if(audio.state==="suspended")await audio.resume();
    clearInterval(beatTimer);
    floor.classList.add("playing");
    dancer.textContent="🕺";
    caption.textContent="PATATES DİSKOSU AÇILDI";
    statusLine.textContent="Ritim: PATATES PATATES PATATES 🥔";
    startButton.disabled=true;stopButton.disabled=false;
    beat=0;tick();beatTimer=setInterval(tick,280);
  }catch(error){
    statusLine.textContent="Tarayıcı sesi başlatamadı. Animasyon yine de çalışabilir!";
    floor.classList.add("playing");startButton.disabled=true;stopButton.disabled=false;
  }
}
function stopDance(){
  clearInterval(beatTimer);beatTimer=null;
  floor.classList.remove("playing");
  caption.textContent="DANSÇI MOLA VERİYOR";
  statusLine.textContent="Görev tamamlandı. Patatesler seninle gurur duyuyor.";
  dancer.textContent="🥔";
  startButton.disabled=false;stopButton.disabled=true;
}
startButton.addEventListener("click",startDance);
stopButton.addEventListener("click",stopDance);
window.addEventListener("pagehide",()=>{clearInterval(beatTimer);if(audio)audio.close();});
