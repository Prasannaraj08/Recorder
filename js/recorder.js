let mediaRecorder;
let recordedChunks = [];

let screenStream;
let micStream;
let mixedStream;

let timerInterval;
let seconds = 0;

const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resumeBtn = document.getElementById("resumeBtn");
const stopBtn = document.getElementById("stopBtn");

const preview = document.getElementById("preview");
const timer = document.getElementById("timer");
const downloadLink = document.getElementById("downloadLink");

function updateTimer() {
    seconds++;

    const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
    const secs = String(seconds % 60).padStart(2, "0");

    timer.textContent = `${mins}:${secs}`;
}

async function startRecording() {

    try {

        // Screen capture
        screenStream = await navigator.mediaDevices.getDisplayMedia({
            video: true,
            audio: true
        });

        // Microphone capture
        micStream = await navigator.mediaDevices.getUserMedia({
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true
            }
        });

        console.log("Screen Audio Tracks:",
            screenStream.getAudioTracks().length);

        console.log("Mic Audio Tracks:",
            micStream.getAudioTracks().length);

        // Audio mixer
        const audioContext =
            new (window.AudioContext || window.webkitAudioContext)();

        const destination =
            audioContext.createMediaStreamDestination();

        // System Audio
        if (screenStream.getAudioTracks().length > 0) {

            const systemSource =
                audioContext.createMediaStreamSource(
                    new MediaStream(
                        screenStream.getAudioTracks()
                    )
                );

            systemSource.connect(destination);
        }

        // Microphone Audio
        if (micStream.getAudioTracks().length > 0) {

            const micSource =
                audioContext.createMediaStreamSource(
                    new MediaStream(
                        micStream.getAudioTracks()
                    )
                );

            micSource.connect(destination);
        }

        // Final Stream
        mixedStream = new MediaStream([
            ...screenStream.getVideoTracks(),
            ...destination.stream.getAudioTracks()
        ]);

        preview.srcObject = mixedStream;

        // Recorder Options
        let options = {};

        if (
            MediaRecorder.isTypeSupported(
                "video/webm;codecs=vp9,opus"
            )
        ) {
            options = {
                mimeType: "video/webm;codecs=vp9,opus"
            };
        }

        mediaRecorder =
            new MediaRecorder(mixedStream, options);

        recordedChunks = [];

        mediaRecorder.ondataavailable = (event) => {

            if (event.data.size > 0) {
                recordedChunks.push(event.data);
            }
        };

        mediaRecorder.onstop = saveRecording;

        mediaRecorder.start(1000);

        timerInterval =
            setInterval(updateTimer, 1000);

        startBtn.disabled = true;
        pauseBtn.disabled = false;
        stopBtn.disabled = false;

        screenStream
            .getVideoTracks()[0]
            .addEventListener("ended", () => {

                stopRecording();
            });

    } catch (error) {

        console.error(error);

        alert(
            "Unable to start recording.\n\n" +
            error.message
        );
    }
}

function pauseRecording() {

    if (
        mediaRecorder &&
        mediaRecorder.state === "recording"
    ) {

        mediaRecorder.pause();

        clearInterval(timerInterval);

        pauseBtn.disabled = true;
        resumeBtn.disabled = false;
    }
}

function resumeRecording() {

    if (
        mediaRecorder &&
        mediaRecorder.state === "paused"
    ) {

        mediaRecorder.resume();

        timerInterval =
            setInterval(updateTimer, 1000);

        pauseBtn.disabled = false;
        resumeBtn.disabled = true;
    }
}

function stopRecording() {

    if (
        mediaRecorder &&
        mediaRecorder.state !== "inactive"
    ) {
        mediaRecorder.stop();
    }

    clearInterval(timerInterval);

    if (mixedStream) {
        mixedStream
            .getTracks()
            .forEach(track => track.stop());
    }

    if (screenStream) {
        screenStream
            .getTracks()
            .forEach(track => track.stop());
    }

    if (micStream) {
        micStream
            .getTracks()
            .forEach(track => track.stop());
    }

    startBtn.disabled = false;
    pauseBtn.disabled = true;
    resumeBtn.disabled = true;
    stopBtn.disabled = true;
}

function saveRecording() {

    const blob =
        new Blob(recordedChunks, {
            type: "video/webm"
        });

    const url =
        URL.createObjectURL(blob);

    preview.srcObject = null;
    preview.src = url;

    const timestamp =
        new Date()
            .toISOString()
            .replace(/[:.]/g, "-");

    downloadLink.href = url;
    downloadLink.download =
        `recording-${timestamp}.webm`;

    downloadLink.style.display =
        "inline-block";

    seconds = 0;
    timer.textContent = "00:00";
}

startBtn.addEventListener(
    "click",
    startRecording
);

pauseBtn.addEventListener(
    "click",
    pauseRecording
);

resumeBtn.addEventListener(
    "click",
    resumeRecording
);

stopBtn.addEventListener(
    "click",
    stopRecording
);
