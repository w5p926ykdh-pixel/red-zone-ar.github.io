import { FilesetResolver, PoseLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm";

const $ = (id) => document.getElementById(id);
const video = $("camera");
const canvas = $("pose-canvas");
const ctx = canvas.getContext("2d");
const remoteCanvas = $("remote-pose-canvas");
const remoteCtx = remoteCanvas.getContext("2d");
remoteCanvas.width=224; remoteCanvas.height=236;
let stream = null, landmarker = null, peer = null, connection = null;
let facing = "user", lastVideoTime = -1, lastPoseSend = 0, lastPulse = 0;
let score = 0, roundStarted = 0, timerInterval = null, remoteName = "Friend";
let remotePose = null, remoteTracking = false;

const edges = [[0,1],[1,2],[2,3],[3,7],[0,4],[4,5],[5,6],[6,8],[9,10],[11,12],[11,13],[13,15],[15,17],[15,19],[15,21],[17,19],[12,14],[14,16],[16,18],[16,20],[16,22],[18,20],[11,23],[12,24],[23,24],[23,25],[25,27],[27,29],[29,31],[27,31],[24,26],[26,28],[28,30],[30,32],[28,32]];
const showToast = (message) => { const el=$("toast"); el.textContent=message; el.classList.add("show"); clearTimeout(showToast.t); showToast.t=setTimeout(()=>el.classList.remove("show"),2600); };
const setStatus = (text) => $("connection-label").textContent=text;
const send = (payload) => { if(connection?.open) connection.send(payload); };
const setScore = (n) => { score=n; $("score").textContent=String(score).padStart(3,"0"); };

function resizeCanvas(){
  const rect=canvas.getBoundingClientRect(), dpr=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.round(rect.width*dpr); canvas.height=Math.round(rect.height*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
}
new ResizeObserver(resizeCanvas).observe($("camera-stage"));
resizeCanvas();

async function loadPoseModel(){
  if(landmarker) return landmarker;
  $("tracking-label").textContent="LOADING POSE MODEL…";
  const vision=await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm");
  const options={baseOptions:{modelAssetPath:"https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task"},runningMode:"VIDEO",numPoses:1,minPoseDetectionConfidence:.5,minTrackingConfidence:.5};
  try{landmarker=await PoseLandmarker.createFromOptions(vision,{...options,baseOptions:{...options.baseOptions,delegate:"GPU"}});}
  catch{landmarker=await PoseLandmarker.createFromOptions(vision,options);}
  return landmarker;
}

async function startCamera(){
  $("camera-btn").disabled=true;
  try{
    if(stream) stream.getTracks().forEach(t=>t.stop());
    stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:facing,width:{ideal:1280},height:{ideal:720}}});
    video.srcObject=stream;
    await video.play();
    $("camera-placeholder").classList.add("hidden");
    $("camera-state").textContent="CAMERA LIVE"; $("camera-state").classList.add("on");
    $("camera-btn").textContent="Camera enabled";
    $("flip-btn").disabled=false;
    await loadPoseModel();
    $("tracking-label").textContent="POSE TRACKING ACTIVE";
    showToast("Camera ready. Video stays on this device.");
    requestAnimationFrame(trackFrame);
  }catch(error){
    console.error(error);
    showToast(error.name==="NotAllowedError"?"Camera permission was denied. Allow it in your browser settings.":"Could not start camera. Use HTTPS and check camera availability.");
    $("camera-btn").disabled=false;
    $("tracking-label").textContent="POSE TRACKING STANDBY";
  }
}

function trackFrame(now){
  if(!stream || video.readyState<2){requestAnimationFrame(trackFrame);return;}
  if(video.currentTime!==lastVideoTime && landmarker){
    lastVideoTime=video.currentTime;
    try{
      const result=landmarker.detectForVideo(video,now);
      drawPose(result.landmarks?.[0]||null);
      if(result.landmarks?.[0] && now-lastPoseSend>100){
        const points=result.landmarks[0].map(p=>[+p.x.toFixed(3),+p.y.toFixed(3),+(p.visibility??1).toFixed(2)]);
        send({type:"pose",points,name:$("player-name").value.trim().slice(0,16)||"Player"});
        lastPoseSend=now;
      }
    }catch(error){console.warn("Pose frame skipped",error);}
  }
  requestAnimationFrame(trackFrame);
}

function drawPose(points){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  ctx.clearRect(0,0,w,h);
  if(!points) return;
  ctx.lineWidth=3;ctx.strokeStyle="#68f7ff";ctx.shadowColor="#68f7ff";ctx.shadowBlur=13;
  for(const [a,b] of edges){
    const p=points[a],q=points[b];
    if(!p||!q||(p.visibility??1)<.35||(q.visibility??1)<.35)continue;
    ctx.beginPath();ctx.moveTo(p.x*w,p.y*h);ctx.lineTo(q.x*w,q.y*h);ctx.stroke();
  }
  ctx.shadowBlur=17;ctx.fillStyle="#f4ffff";
  for(const p of points){if((p.visibility??1)<.45)continue;ctx.beginPath();ctx.arc(p.x*w,p.y*h,3.2,0,Math.PI*2);ctx.fill();}
  ctx.shadowBlur=0;
}

function drawRemotePose(points){
  const w=remoteCanvas.width,h=remoteCanvas.height;remoteCtx.clearRect(0,0,w,h);
  if(!points)return;
  remoteCtx.strokeStyle="#ff63b6";remoteCtx.fillStyle="#fff0f8";remoteCtx.lineWidth=4;remoteCtx.shadowColor="#ff63b6";remoteCtx.shadowBlur=10;
  for(const [a,b] of edges){const p=points[a],q=points[b];if(!p||!q||p[2]<.35||q[2]<.35)continue;remoteCtx.beginPath();remoteCtx.moveTo(p[0]*w,p[1]*h);remoteCtx.lineTo(q[0]*w,q[1]*h);remoteCtx.stroke();}
  for(const p of points){if(p[2]<.45)continue;remoteCtx.beginPath();remoteCtx.arc(p[0]*w,p[1]*h,4,0,Math.PI*2);remoteCtx.fill();}
  remoteCtx.shadowBlur=0;
}

function renderPlayers(connected){
  const self=$("player-name").value.trim().slice(0,16)||"Player";
  $("self-name").innerHTML=escapeText(self)+' <small>YOU</small>';
  $("player-count").textContent=connected?"2 / 2":"1 / 2";
  const remote=connected?'<div class="player-row"><span class="player-orb remote"></span><span>'+escapeText(remoteName)+' <small>'+(remoteTracking?"POSE LIVE":"LIVE")+'</small></span><b>CONNECTED</b></div>':'<div class="player-row waiting"><span class="player-orb"></span><span>Waiting for player…</span><b>—</b></div>';
  $("player-list").innerHTML='<div class="player-row"><span class="player-orb self"></span><span>'+escapeText(self)+' <small>YOU</small></span><b>READY</b></div>'+remote;
  $("pulse-btn").disabled=!connected;
  $("pulse-hint").textContent=connected?"Tap to send a virtual tag pulse.":"Connect to another player to start tagging.";
}
function escapeText(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

function startRound(){
  if(timerInterval) return;
  roundStarted=Date.now();
  timerInterval=setInterval(()=>{
    const secs=Math.floor((Date.now()-roundStarted)/1000);
    $("round-time").textContent=String(Math.floor(secs/60)).padStart(2,"0")+":"+String(secs%60).padStart(2,"0");
  },1000);
}
function attachConnection(conn){
  connection=conn;
  conn.on("open",()=>{
    remoteName=conn.metadata?.name||"Friend";
    setStatus("CONNECTED");renderPlayers(true);startRound();
    send({type:"hello",name:$("player-name").value.trim().slice(0,16)||"Player"});
    showToast("Connected to "+remoteName+". Arena ready!");
  });
  conn.on("data",data=>{
    if(!data||typeof data!=="object")return;
    if(data.type==="hello"){
      remoteName=String(data.name||"Friend").slice(0,16);
      renderPlayers(true);
    }
    if(data.type==="pose" && Array.isArray(data.points)){remotePose=data.points;$("remote-ghost").classList.remove("hidden");drawRemotePose(remotePose);if(!remoteTracking){remoteTracking=true;renderPlayers(true);}}
    if(data.type==="tag"){
      showToast("✳ "+String(data.name||"A player")+" sent you a virtual pulse!");
      $("camera-stage").classList.remove("tag-flash");void $("camera-stage").offsetWidth;$("camera-stage").classList.add("tag-flash");
    }
  });
  conn.on("close",()=>{connection=null;remoteTracking=false;remotePose=null;$("remote-ghost").classList.add("hidden");remoteCtx.clearRect(0,0,remoteCanvas.width,remoteCanvas.height);setStatus("DISCONNECTED");renderPlayers(false);showToast("The other player disconnected.");});
  conn.on("error",err=>{console.warn(err);showToast("Connection hiccup. Try reconnecting.");});
}

function createRoom(){
  if(!window.Peer){showToast("Multiplayer library did not load. Refresh and retry.");return;}
  $("host-btn").disabled=true;setStatus("CONNECTING");
  peer=new Peer(undefined,{debug:1});
  peer.on("open",id=>{
    $("room-code-display").textContent=id;
    $("room-box").classList.remove("hidden");
    $("room-hint").textContent="Share this code with a friend. Keep this page open while they join.";
    setStatus("ROOM OPEN");showToast("Room created. Share your code!");
  });
  peer.on("connection",conn=>attachConnection(conn));
  peer.on("error",err=>{
    console.error(err);setStatus("OFFLINE");$("host-btn").disabled=false;
    showToast(err.type==="unavailable-id"?"Room ID unavailable. Create another room.":"Could not create room. Check your connection.");
  });
}
function joinRoom(){
  const code=$("room-code").value.trim();
  if(!code){showToast("Enter a room code first.");return;}
  if(!window.Peer){showToast("Multiplayer library did not load. Refresh and retry.");return;}
  $("join-btn").disabled=true;setStatus("CONNECTING");
  peer=new Peer(undefined,{debug:1});
  peer.on("open",()=>{
    const conn=peer.connect(code,{reliable:true,metadata:{name:$("player-name").value.trim().slice(0,16)||"Player"}});
    attachConnection(conn);
    const timeout=setTimeout(()=>{if(!conn.open){showToast("No connection yet. Check the code and try again.");$("join-btn").disabled=false;setStatus("OFFLINE");}},12000);
    conn.on("open",()=>clearTimeout(timeout));
  });
  peer.on("error",err=>{console.error(err);$("join-btn").disabled=false;setStatus("OFFLINE");showToast("Could not join that room. Check the code.");});
}

$("camera-btn").addEventListener("click",startCamera);
$("flip-btn").addEventListener("click",async()=>{facing=facing==="user"?"environment":"user";lastVideoTime=-1;await startCamera();});
$("host-btn").addEventListener("click",createRoom);
$("join-toggle").addEventListener("click",()=>$("join-row").classList.toggle("hidden"));
$("join-btn").addEventListener("click",joinRoom);
$("copy-code").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("room-code-display").textContent);showToast("Room code copied.");}catch{showToast("Select and copy the room code manually.");}});
$("pulse-btn").addEventListener("click",()=>{
  const now=Date.now();if(now-lastPulse<1800)return;
  lastPulse=now;setScore(score+1);
  send({type:"tag",name:$("player-name").value.trim().slice(0,16)||"Player"});
  showToast("Virtual pulse sent! +1 tag");
});
$("player-name").addEventListener("input",()=>{if(!connection)renderPlayers(false);});
window.addEventListener("beforeunload",()=>{stream?.getTracks().forEach(t=>t.stop());peer?.destroy();});
renderPlayers(false);
if(!navigator.mediaDevices?.getUserMedia){$("camera-btn").disabled=true;showToast("Camera access requires a modern browser over HTTPS.");}
