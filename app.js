const startButton=document.getElementById("start");
const stopButton=document.getElementById("stop");
const floor=document.getElementById("dance-floor");
const dancer=document.getElementById("dancer");
const caption=document.getElementById("floor-caption");
const statusLine=document.getElementById("status");
const musicInput=document.getElementById("music-file");
const musicPlayer=document.getElementById("music-player");
const fileName=document.getElementById("file-name");
let musicUrl=null;
musicInput.addEventListener("change",()=>{
  const file=musicInput.files&&musicInput.files[0];
  if(!file)return;
  const audioExtensions=["mp3","m4a","aac","wav","ogg","oga","opus","flac","aiff"];
  const extension=file.name.split(".").pop().toLowerCase();
  if(!(file.type.startsWith("audio/")||audioExtensions.includes(extension))){
    musicInput.value="";
    statusLine.textContent="Bu bir ses dosyası değil. Dosyalar uygulamasından MP3, M4A, WAV veya OGG seç. 🎵";
    fileName.textContent="Henüz şarkı seçilmedi";
    return;
  }
  if(musicUrl)URL.revokeObjectURL(musicUrl);
  musicUrl=URL.createObjectURL(file);
  musicPlayer.src=musicUrl;
  fileName.textContent=file.name;
  statusLine.textContent="Şarkı hazır. Dansı başlatınca çalacak!";
});
async function startDance(){
  floor.classList.add("playing");
  dancer.textContent="🕺";
  caption.textContent="PATATES DİSKOSU AÇILDI";
  startButton.disabled=true;stopButton.disabled=false;
  if(musicUrl){
    try{
      musicPlayer.currentTime=0;
      await musicPlayer.play();
      statusLine.textContent="DJ sensin. "+fileName.textContent+" çalıyor! 🪩";
    }catch(error){
      statusLine.textContent="Müzik başlatılamadı. Tekrar DANSI BAŞLAT düğmesine bas.";
      startButton.disabled=false;stopButton.disabled=true;
      floor.classList.remove("playing");
    }
  }else{
    statusLine.textContent="Müzik seçmedin. Dans sessiz modda devam ediyor. 🥔";
  }
}
function stopDance(){
  musicPlayer.pause();
  musicPlayer.currentTime=0;
  floor.classList.remove("playing");
  caption.textContent="DANSÇI MOLA VERİYOR";
  statusLine.textContent="Görev tamamlandı. Patatesler seninle gurur duyuyor.";
  dancer.textContent="🥔";
  startButton.disabled=false;stopButton.disabled=true;
}
startButton.addEventListener("click",startDance);
stopButton.addEventListener("click",stopDance);
window.addEventListener("pagehide",()=>{
  musicPlayer.pause();
  if(musicUrl)URL.revokeObjectURL(musicUrl);
});
