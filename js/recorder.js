let mediaRecorder;
let chunks=[];
let timerInterval;
let seconds=0;

const startBtn=document.getElementById('startBtn');
const pauseBtn=document.getElementById('pauseBtn');
const resumeBtn=document.getElementById('resumeBtn');
const stopBtn=document.getElementById('stopBtn');
const preview=document.getElementById('preview');
const timer=document.getElementById('timer');
const downloadLink=document.getElementById('downloadLink');

function updateTimer(){
seconds++;
const m=String(Math.floor(seconds/60)).padStart(2,'0');
const s=String(seconds%60).padStart(2,'0');
timer.textContent=`${m}:${s}`;
}

startBtn.onclick=async()=>{
try{
const screenStream=await navigator.mediaDevices.getDisplayMedia({
video:true,
audio:true
});

const micStream=await navigator.mediaDevices.getUserMedia({
audio:true
});

const audioContext=new AudioContext();
const destination=audioContext.createMediaStreamDestination();

if(screenStream.getAudioTracks().length){
audioContext.createMediaStreamSource(
new MediaStream(screenStream.getAudioTracks())
).connect(destination);
}

audioContext.createMediaStreamSource(
new MediaStream(micStream.getAudioTracks())
).connect(destination);

const combinedStream=new MediaStream([
...screenStream.getVideoTracks(),
...destination.stream.getAudioTracks()
]);

preview.srcObject=combinedStream;

mediaRecorder=new MediaRecorder(combinedStream);
chunks=[];

mediaRecorder.ondataavailable=e=>{
if(e.data.size>0) chunks.push(e.data);
};

mediaRecorder.onstop=()=>{
const blob=new Blob(chunks,{type:'video/webm'});
const url=URL.createObjectURL(blob);

preview.srcObject=null;
preview.src=url;

downloadLink.href=url;
downloadLink.download=`recording-${Date.now()}.webm`;
downloadLink.style.display='inline-block';
};

mediaRecorder.start();
timerInterval=setInterval(updateTimer,1000);

startBtn.disabled=true;
pauseBtn.disabled=false;
stopBtn.disabled=false;

}catch(err){
alert(err.message);
}
};

pauseBtn.onclick=()=>{
mediaRecorder.pause();
clearInterval(timerInterval);
pauseBtn.disabled=true;
resumeBtn.disabled=false;
};

resumeBtn.onclick=()=>{
mediaRecorder.resume();
timerInterval=setInterval(updateTimer,1000);
pauseBtn.disabled=false;
resumeBtn.disabled=true;
};

stopBtn.onclick=()=>{
mediaRecorder.stop();
clearInterval(timerInterval);
startBtn.disabled=false;
pauseBtn.disabled=true;
resumeBtn.disabled=true;
stopBtn.disabled=true;
seconds=0;
timer.textContent='00:00';
};
