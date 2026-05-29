/**
 * VyanTraverse - The Sensory Bridge
 * Core Application Logic
 */

// Web Audio Context (Procedural Sound Synthesizer)
let audioCtx = null;

function initAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

/**
 * Procedural Audio Engine
 * Generates premium retro-futuristic acoustic cues using Web Audio oscillators
 */
const SoundSynth = {
  play(type) {
    if (!audioCtx) return;
    
    // Resume context if suspended (browser security policy)
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const t = audioCtx.currentTime;
    
    switch (type) {
      case 'listening': {
        // Short rising digital chirp
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(320, t);
        osc.frequency.exponentialRampToValueAtTime(640, t + 0.12);
        
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.linearRampToValueAtTime(0.001, t + 0.12);
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.13);
        break;
      }
      
      case 'listening_stop': {
        // Short falling digital chirp
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(640, t);
        osc.frequency.exponentialRampToValueAtTime(320, t + 0.12);
        
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.linearRampToValueAtTime(0.001, t + 0.12);
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.13);
        break;
      }
      
      case 'success': {
        // Warm dual-tone chord arpeggio
        const tones = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
        tones.forEach((freq, idx) => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t + idx * 0.06);
          
          gain.gain.setValueAtTime(0, t + idx * 0.06);
          gain.gain.linearRampToValueAtTime(0.12, t + idx * 0.06 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.06 + 0.28);
          
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(t + idx * 0.06);
          osc.stop(t + idx * 0.06 + 0.3);
        });
        break;
      }
      
      case 'new_message': {
        // High-low double chime
        const playBeep = (freq, startTime, duration) => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, startTime);
          
          gain.gain.setValueAtTime(0.12, startTime);
          gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
          
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(startTime);
          osc.stop(startTime + duration);
        };
        playBeep(880, t, 0.12);      // A5
        playBeep(1109.73, t + 0.1, 0.25); // C#6
        break;
      }
      
      case 'alert': {
        // Low double buzz warning tone
        const osc1 = audioCtx.createOscillator();
        const osc2 = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc1.type = 'sawtooth';
        osc2.type = 'triangle';
        osc1.frequency.setValueAtTime(140, t);
        osc2.frequency.setValueAtTime(143, t); // Detuned for fat chorus effect
        
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.linearRampToValueAtTime(0.1, t + 0.15);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        
        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc1.start(t);
        osc2.start(t);
        osc1.stop(t + 0.3);
        osc2.stop(t + 0.3);
        break;
      }
    }
  }
};

/**
 * Speech Engine Interface (STT & TTS)
 */
let SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let isVoiceListening = false;
let lastReceivedText = "No message received yet.";

// Speech Settings
let ttsPitch = 1.0;  // 1.0 is mid/standard
let ttsSpeed = 1.0;  // 1.0 is default

function initSpeechRecognition() {
  if (!SpeechRecognition) {
    updateAuditoryFeedback("Speech recognition is not supported on this browser. Try Chrome/Edge.");
    return;
  }
  
  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.lang = 'en-US';
  
  recognition.onstart = () => {
    isVoiceListening = true;
    updateAuditoryFeedback("Listening... Speak clearly.");
    document.getElementById('auditory-mic-btn').classList.add('listening');
    document.getElementById('mic-status-label').textContent = "LISTENING";
    SoundSynth.play('listening');
    sendSpeakingState(true);
  };
  
  recognition.onresult = (event) => {
    const text = event.results[0][0].transcript;
    if (text && text.trim().length > 0) {
      updateAuditoryFeedback(`Sent: "${text}"`);
      SoundSynth.play('success');
      
      // Dispatch locally & broadcast to other tabs
      sendMessageBridge('auditory', text);
    }
  };
  
  recognition.onerror = (event) => {
    console.error('Speech Recognition Error: ', event.error);
    if (event.error === 'no-speech') {
      updateAuditoryFeedback("No speech was detected. Tap to retry.");
    } else if (event.error === 'not-allowed') {
      updateAuditoryFeedback("Microphone permission denied.");
    } else {
      updateAuditoryFeedback(`Recognition error: ${event.error}`);
    }
    SoundSynth.play('alert');
  };
  
  recognition.onend = () => {
    isVoiceListening = false;
    document.getElementById('auditory-mic-btn').classList.remove('listening');
    document.getElementById('mic-status-label').textContent = "TAP TO TALK";
    SoundSynth.play('listening_stop');
    sendSpeakingState(false);
  };
}

// Text-to-Speech synthesis
function speakText(text) {
  if (!window.speechSynthesis) return;
  
  // Cancel active speech to avoid overlaps
  window.speechSynthesis.cancel();
  
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.pitch = ttsPitch;
  utterance.rate = ttsSpeed;
  
  utterance.onstart = () => {
    document.getElementById('visual-speaking-indicator').classList.add('active');
  };
  
  utterance.onend = () => {
    document.getElementById('visual-speaking-indicator').classList.remove('active');
  };
  
  window.speechSynthesis.speak(utterance);
}

function updateAuditoryFeedback(text) {
  const el = document.getElementById('auditory-feedback-text');
  if (el) el.textContent = text;
}

/**
 * Message Communication Bridge
 * BroadcastChannel facilitates multi-tab messaging
 */
const bridge = new BroadcastChannel('vyantraverse_bridge');

// Send speaking state to the Visual Console
function sendSpeakingState(isSpeaking) {
  bridge.postMessage({
    type: 'speaking_state',
    isSpeaking: isSpeaking,
    timestamp: Date.now()
  });
  
  // Update local visual console if in split simulation
  const ind = document.getElementById('visual-speaking-indicator');
  if (ind) {
    if (isSpeaking) ind.classList.add('active');
    else ind.classList.remove('active');
  }
}

// Route message locally and broadcast globally
function sendMessageBridge(sender, content) {
  const payload = {
    type: 'message',
    sender: sender,
    content: content,
    timestamp: Date.now()
  };
  
  // Broadcast to other tabs
  bridge.postMessage(payload);
  
  // Route locally to update current UI (for Split screen simulator)
  handleIncomingPayload(payload, true);
}

// Handle arriving payloads (from BroadcastChannel or Local inputs)
function handleIncomingPayload(payload, isLocalOrigin) {
  const timestampStr = new Date(payload.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  
  if (payload.type === 'message') {
    // 1. Update the visual chat log bubble grid
    appendChatBubble(payload.sender, payload.content, timestampStr);
    
    // 2. Play sensory actions based on recipient console
    if (payload.sender === 'visual') {
      // Visual user sent -> Auditory user receives
      lastReceivedText = payload.content;
      
      // If we are in split screen OR auditory mode, trigger audio triggers
      const currentMode = getActiveMode();
      if (currentMode === 'split' || currentMode === 'auditory') {
        SoundSynth.play('new_message');
        // Let audio speak the text
        speakText(payload.content);
        updateAuditoryFeedback(`Heard: "${payload.content}"`);
      }
    } else {
      // Auditory user sent -> Visual user receives
      // Highlight/Flash the screen to notify Deaf/Mute user visually
      const currentMode = getActiveMode();
      if (currentMode === 'split' || currentMode === 'visual') {
        triggerVisualAlert();
      }
    }
  } 
  
  else if (payload.type === 'speaking_state') {
    const indicator = document.getElementById('visual-speaking-indicator');
    if (indicator) {
      if (payload.isSpeaking) indicator.classList.add('active');
      else indicator.classList.remove('active');
    }
  }
}

// Listen to incoming messages from other open browser windows
bridge.onmessage = (event) => {
  handleIncomingPayload(event.data, false);
};

// Append bubbles inside the Visual Chat Box
function appendChatBubble(sender, content, timeStr) {
  const chatBox = document.getElementById('visual-chat-box');
  const bubble = document.createElement('div');
  
  bubble.className = `bubble ${sender === 'visual' ? 'sent' : 'received'}`;
  
  bubble.innerHTML = `
    ${escapeHtml(content)}
    <div class="bubble-meta">
      <span>${sender === 'visual' ? 'Visual Console' : 'Auditory Console'}</span>
      <span>${timeStr}</span>
    </div>
  `;
  
  // Insert before the typing indicator to keep the indicator at the very bottom
  const indicator = document.getElementById('visual-speaking-indicator');
  chatBox.insertBefore(bubble, indicator);
  
  // Smooth scroll to bottom
  chatBox.scrollTop = chatBox.scrollHeight;
}

// Utility to escape text
function escapeHtml(text) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  return text.replace(/[&<>"']/g, m => map[m]);
}

// Flashes visual screen and vibrates container
function triggerVisualAlert() {
  const flash = document.getElementById('visual-flash');
  const panel = document.getElementById('visual-panel');
  
  if (flash) {
    flash.classList.remove('flash-active');
    void flash.offsetWidth; // Trigger reflow to restart animation
    flash.classList.add('flash-active');
  }
  
  if (panel) {
    panel.classList.remove('shake-active');
    void panel.offsetWidth; // Trigger reflow
    panel.classList.add('shake-active');
  }
}

/**
 * AuraSync Sign-to-Voice AI logic & Webcam streaming
 */
let webcamStream = null;
let isCameraActive = false;
let isVirtualCamera = false; // Flag for camera fallback emulation
let skeletonAnimId = null;

const videoEl = document.getElementById('webcam-view');
const skeletonCanvas = document.getElementById('skeleton-overlay');
const skeletonCtx = skeletonCanvas ? skeletonCanvas.getContext('2d') : null;
const interpreterStatusText = document.getElementById('interpreter-status-text');

// Simulated skeleton joint configurations
const handPoints = [
  { id: 'wrist', x: 0.5, y: 0.85 },
  { id: 'palm', x: 0.5, y: 0.6 },
  { id: 't1', x: 0.4, y: 0.55 }, { id: 't2', x: 0.3, y: 0.5 },
  { id: 'i1', x: 0.45, y: 0.45 }, { id: 'i2', x: 0.42, y: 0.3 },
  { id: 'm1', x: 0.5, y: 0.42 }, { id: 'm2', x: 0.5, y: 0.25 },
  { id: 'r1', x: 0.55, y: 0.45 }, { id: 'r2', x: 0.58, y: 0.28 },
  { id: 'p1', x: 0.6, y: 0.52 }, { id: 'p2', x: 0.65, y: 0.38 }
];

let targetMouseX = 0.5;
let targetMouseY = 0.5;
let currentMouseX = 0.5;
let currentMouseY = 0.5;

async function startWebcam() {
  try {
    interpreterStatusText.textContent = "Camera status: Initializing...";
    interpreterStatusText.className = "interpreter-status";
    
    // Check if navigator.mediaDevices exists (it is undefined on file:// or non-secure HTTP in some browsers)
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error("getUserMedia is not supported on this origin");
    }
    
    webcamStream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 360, facingMode: 'user' }
    });
    
    videoEl.srcObject = webcamStream;
    isCameraActive = true;
    isVirtualCamera = false;
    
    interpreterStatusText.textContent = "Camera status: Active";
    interpreterStatusText.classList.add('active');
    
    // Animate tracking overlays
    resizeSkeletonCanvas();
    drawSkeleton();
  } catch (err) {
    console.warn("Real camera access failed, falling back to Virtual Camera Simulator:", err.message);
    
    // Fall back to virtual camera emulation so the feature is still usable/testable
    isCameraActive = true;
    isVirtualCamera = true;
    
    interpreterStatusText.textContent = "Camera status: Emulator Active";
    interpreterStatusText.classList.add('active');
    
    resizeSkeletonCanvas();
    drawSkeleton();
    SoundSynth.play('success'); // play a chime to indicate simulation started
  }
}

function stopWebcam() {
  if (webcamStream) {
    webcamStream.getTracks().forEach(track => track.stop());
    webcamStream = null;
  }
  isCameraActive = false;
  isVirtualCamera = false;
  videoEl.srcObject = null;
  interpreterStatusText.textContent = "Camera status: Offline";
  interpreterStatusText.classList.remove('active');
  
  if (skeletonAnimId) {
    cancelAnimationFrame(skeletonAnimId);
    skeletonAnimId = null;
  }
  if (skeletonCtx && skeletonCanvas) {
    skeletonCtx.clearRect(0, 0, skeletonCanvas.width, skeletonCanvas.height);
  }
}

function resizeSkeletonCanvas() {
  if (!skeletonCanvas || !videoEl) return;
  skeletonCanvas.width = videoEl.clientWidth || 320;
  skeletonCanvas.height = videoEl.clientHeight || 180;
}

function drawSkeleton() {
  if (!isCameraActive || !skeletonCtx || !skeletonCanvas) return;
  
  const w = skeletonCanvas.width;
  const h = skeletonCanvas.height;
  const time = Date.now() * 0.0035;
  
  skeletonCtx.clearRect(0, 0, w, h);
  
  // If in virtual camera mode, draw a scanning radar screen and hand visualization
  if (isVirtualCamera) {
    // 1. Draw solid backdrop
    skeletonCtx.fillStyle = '#06080d';
    skeletonCtx.fillRect(0, 0, w, h);
    
    // 2. Draw retro cyber grid
    skeletonCtx.strokeStyle = 'rgba(0, 242, 254, 0.08)';
    skeletonCtx.lineWidth = 1;
    for (let x = 0; x < w; x += 30) {
      skeletonCtx.beginPath();
      skeletonCtx.moveTo(x, 0);
      skeletonCtx.lineTo(x, h);
      skeletonCtx.stroke();
    }
    for (let y = 0; y < h; y += 30) {
      skeletonCtx.beginPath();
      skeletonCtx.moveTo(0, y);
      skeletonCtx.lineTo(w, y);
      skeletonCtx.stroke();
    }
    
    // 3. Scanner Text overlay
    skeletonCtx.fillStyle = 'rgba(0, 242, 254, 0.6)';
    skeletonCtx.font = 'bold 9px monospace';
    skeletonCtx.fillText("EMULATING CAM FEED", 15, 20);
    
    // 4. Moving scanning bar
    const scanY = (Math.sin(time * 1.5) + 1) * 0.5 * h;
    skeletonCtx.strokeStyle = 'rgba(0, 242, 254, 0.25)';
    skeletonCtx.lineWidth = 2;
    skeletonCtx.beginPath();
    skeletonCtx.moveTo(0, scanY);
    skeletonCtx.lineTo(w, scanY);
    skeletonCtx.stroke();
    
    // 5. Draw a glowing hand silhouette
    skeletonCtx.fillStyle = 'rgba(0, 242, 254, 0.03)';
    skeletonCtx.beginPath();
    skeletonCtx.arc(w / 2, h / 2, h * 0.25, 0, Math.PI * 2);
    skeletonCtx.fill();
  }
  
  currentMouseX += (targetMouseX - currentMouseX) * 0.08;
  currentMouseY += (targetMouseY - currentMouseY) * 0.08;
  
  const pts = {};
  handPoints.forEach(p => {
    // If virtual camera, increase movement frequency to simulate sign language movements
    const frequency = isVirtualCamera ? 18 : 12;
    const amplitude = isVirtualCamera ? 0.045 : 0.035;
    
    const dx = Math.sin(time + p.x * frequency) * amplitude;
    const dy = Math.cos(time + p.y * frequency) * amplitude;
    
    const xPos = (p.x + dx) * 0.45 + currentMouseX * 0.55;
    const yPos = (p.y + dy) * 0.45 + currentMouseY * 0.55;
    
    pts[p.id] = { x: xPos * w, y: yPos * h };
  });
  
  skeletonCtx.strokeStyle = 'rgba(0, 242, 254, 0.5)';
  skeletonCtx.lineWidth = 2.5;
  skeletonCtx.shadowBlur = 8;
  skeletonCtx.shadowColor = 'rgba(0, 242, 254, 0.8)';
  
  const drawBone = (pA, pB) => {
    if (pts[pA] && pts[pB]) {
      skeletonCtx.beginPath();
      skeletonCtx.moveTo(pts[pA].x, pts[pA].y);
      skeletonCtx.lineTo(pts[pB].x, pts[pB].y);
      skeletonCtx.stroke();
    }
  };
  
  drawBone('wrist', 'palm');
  drawBone('palm', 't1'); drawBone('t1', 't2');
  drawBone('palm', 'i1'); drawBone('i1', 'i2');
  drawBone('palm', 'm1'); drawBone('m1', 'm2');
  drawBone('palm', 'r1'); drawBone('r1', 'r2');
  drawBone('palm', 'p1'); drawBone('p1', 'p2');
  drawBone('wrist', 't1'); drawBone('wrist', 'p1');
  
  skeletonCtx.fillStyle = '#00f2fe';
  skeletonCtx.shadowBlur = 12;
  
  for (const key in pts) {
    const pt = pts[key];
    skeletonCtx.beginPath();
    skeletonCtx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
    skeletonCtx.fill();
  }
  
  skeletonCtx.shadowBlur = 0;
  skeletonAnimId = requestAnimationFrame(drawSkeleton);
}

// Client API connection to Google Gemini Multimodal REST API
async function callGeminiVision(base64Image) {
  const apiKey = localStorage.getItem('vyantraverse_gemini_key') || '';
  if (!apiKey) return null;
  
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
  const base64Data = base64Image.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");
  
  const payload = {
    contents: [{
      parts: [
        { text: "Translate the sign language hand gesture shown in this webcam image into a single, clean text word or short phrase (e.g. 'Hello', 'Thank you', 'Need help', 'Yes', 'No', 'Wait'). Respond with ONLY the translated text, do not add any comments or pleasantries." },
        {
          inlineData: {
            mimeType: "image/jpeg",
            data: base64Data
          }
        }
      ]
    }]
  };
  
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || `HTTP ${response.status}`);
  }
  
  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  return text ? text.trim() : null;
}

async function interpretSignGesture() {
  const apiKey = localStorage.getItem('vyantraverse_gemini_key');
  
  interpreterStatusText.textContent = "AI status: Translating...";
  interpreterStatusText.className = "interpreter-status active";
  
  const hiddenCanvas = document.createElement('canvas');
  hiddenCanvas.width = 640;
  hiddenCanvas.height = 360;
  const hCtx = hiddenCanvas.getContext('2d');
  
  if (!isVirtualCamera && webcamStream) {
    // Mirror frame capture from video element
    hCtx.translate(640, 0);
    hCtx.scale(-1, 1);
    hCtx.drawImage(videoEl, 0, 0, 640, 360);
  } else {
    // Draw a simulated frame on the canvas since webcam is emulated
    hCtx.fillStyle = '#06080d';
    hCtx.fillRect(0, 0, 640, 360);
    
    // Draw glowing circles to represent hand gesture joints
    const pts = {};
    const time = Date.now() * 0.0035;
    handPoints.forEach(p => {
      const dx = Math.sin(time + p.x * 18) * 0.045;
      const dy = Math.cos(time + p.y * 18) * 0.045;
      const xPos = (p.x + dx) * 0.45 + currentMouseX * 0.55;
      const yPos = (p.y + dy) * 0.45 + currentMouseY * 0.55;
      pts[p.id] = { x: xPos * 640, y: yPos * 360 };
    });
    
    hCtx.strokeStyle = 'rgba(0, 242, 254, 0.4)';
    hCtx.lineWidth = 5;
    const drawBone = (pA, pB) => {
      if (pts[pA] && pts[pB]) {
        hCtx.beginPath();
        hCtx.moveTo(pts[pA].x, pts[pA].y);
        hCtx.lineTo(pts[pB].x, pts[pB].y);
        hCtx.stroke();
      }
    };
    drawBone('wrist', 'palm');
    drawBone('palm', 't1'); drawBone('t1', 't2');
    drawBone('palm', 'i1'); drawBone('i1', 'i2');
    drawBone('palm', 'm1'); drawBone('m1', 'm2');
    drawBone('palm', 'r1'); drawBone('r1', 'r2');
    drawBone('palm', 'p1'); drawBone('p1', 'p2');
    drawBone('wrist', 't1'); drawBone('wrist', 'p1');
  }
  
  const base64Image = hiddenCanvas.toDataURL('image/jpeg', 0.85);
  
  if (apiKey && apiKey.trim().length > 0) {
    try {
      const translatedText = await callGeminiVision(base64Image);
      if (translatedText) {
        sendMessageBridge('visual', translatedText);
        interpreterStatusText.textContent = `AI Translated: "${translatedText}"`;
        SoundSynth.play('success');
      } else {
        throw new Error("No output from model");
      }
    } catch (err) {
      console.error(err);
      interpreterStatusText.textContent = "AI Error: Model response failed";
      SoundSynth.play('alert');
    }
  } else {
    // Simulator mock dropdown select
    const selectEl = document.getElementById('mock-gesture-select');
    const mockVal = selectEl.value;
    
    if (!mockVal) {
      interpreterStatusText.textContent = "AI status: Choose fallback gesture!";
      SoundSynth.play('alert');
      return;
    }
    
    setTimeout(() => {
      sendMessageBridge('visual', mockVal);
      interpreterStatusText.textContent = `Simulated Translation: "${mockVal}"`;
      SoundSynth.play('success');
    }, 850);
  }
}

function updateSettingsUI() {
  const apiKey = localStorage.getItem('vyantraverse_gemini_key') || '';
  document.getElementById('gemini-api-key').value = apiKey;
  
  const mockSelector = document.getElementById('gesture-mock-container');
  if (apiKey && apiKey.trim().length > 0) {
    mockSelector.style.display = 'none';
  } else {
    mockSelector.style.display = 'block';
  }
}

/**
 * Screen Visualizer Animations (Mic Waveform)
 */
let animFrameId = null;
const canvas = document.getElementById('mic-waveform');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
  canvas.width = canvas.parentElement.clientWidth;
  canvas.height = canvas.parentElement.clientHeight;
}

function drawWaveform() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  const width = canvas.width;
  const height = canvas.height;
  const centerY = height / 2;
  
  // Set wave properties based on microphone active state
  let waveCount, amplitude, speedMultiplier;
  
  if (isVoiceListening) {
    waveCount = 3;
    amplitude = 22;
    speedMultiplier = 0.12;
  } else {
    // Idle flat line pulse
    waveCount = 1;
    amplitude = 3;
    speedMultiplier = 0.02;
  }
  
  const time = Date.now() * speedMultiplier;
  
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  
  // Render multi-layered overlapping sine waves
  for (let i = 0; i < waveCount; i++) {
    ctx.beginPath();
    
    // Shift phase for each wave layer
    const phase = i * Math.PI / 1.6;
    
    // Choose colors (amber color tones)
    if (isVoiceListening) {
      if (i === 0) ctx.strokeStyle = 'rgba(255, 177, 25, 0.85)';
      else if (i === 1) ctx.strokeStyle = 'rgba(255, 140, 0, 0.5)';
      else ctx.strokeStyle = 'rgba(248, 231, 28, 0.3)';
    } else {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    }
    
    for (let x = 0; x < width; x++) {
      // Create pinch envelope so wave tapers off at left and right edges
      const edgeEnvelope = Math.sin((x / width) * Math.PI);
      
      // Calculate y using multiple sine waves
      const y = centerY + Math.sin((x * 0.025) + time + phase) * amplitude * edgeEnvelope;
      
      if (x === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
  }
  
  animFrameId = requestAnimationFrame(drawWaveform);
}

/**
 * UI Controls & State Management
 */
function getActiveMode() {
  const appWrapper = document.getElementById('app-wrapper');
  if (appWrapper.classList.contains('show-visual')) return 'visual';
  if (appWrapper.classList.contains('show-auditory')) return 'auditory';
  return 'split';
}

function setAppMode(mode) {
  const appWrapper = document.getElementById('app-wrapper');
  appWrapper.className = 'app-container'; // reset
  
  // Deactivate all buttons
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.classList.remove('active');
    btn.setAttribute('aria-pressed', 'false');
  });
  
  const modeBtn = document.getElementById(`toggle-${mode}`);
  if (modeBtn) {
    modeBtn.classList.add('active');
    modeBtn.setAttribute('aria-pressed', 'true');
  }
  
  if (mode === 'visual') {
    appWrapper.classList.add('show-visual');
    // Read notification aloud when switching modes (accessibility feedback)
    speakText("Switched to Visual Console profile.");
  } else if (mode === 'auditory') {
    appWrapper.classList.add('show-auditory');
    speakText("Switched to Auditory Console profile. Tap anywhere in the center to record speech.");
  } else {
    // split screen simulation
    speakText("Switched to split screen simulation simulator.");
  }
  
  // Re-size canvas visualizer layout
  setTimeout(resizeCanvas, 300);
}

// Bind Buttons and Input events
function setupEventListeners() {
  // Mode Selection Navigation
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const mode = e.currentTarget.getAttribute('data-mode');
      setAppMode(mode);
      initAudioContext();
    });
  });
  
  // Landing Page Buttons
  document.getElementById('start-split-btn').addEventListener('click', () => {
    initAudioContext();
    initSpeechRecognition();
    document.getElementById('landing-screen').style.opacity = 0;
    setTimeout(() => {
      document.getElementById('landing-screen').style.display = 'none';
      setAppMode('split');
    }, 500);
  });
  
  document.getElementById('start-visual-btn').addEventListener('click', () => {
    initAudioContext();
    initSpeechRecognition();
    document.getElementById('landing-screen').style.opacity = 0;
    setTimeout(() => {
      document.getElementById('landing-screen').style.display = 'none';
      setAppMode('visual');
    }, 500);
  });
  
  document.getElementById('start-auditory-btn').addEventListener('click', () => {
    initAudioContext();
    initSpeechRecognition();
    document.getElementById('landing-screen').style.opacity = 0;
    setTimeout(() => {
      document.getElementById('landing-screen').style.display = 'none';
      setAppMode('auditory');
    }, 500);
  });
  
  // Visual panel send keyboard actions
  const inputField = document.getElementById('visual-input-field');
  const sendBtn = document.getElementById('visual-send-btn');
  
  const handleVisualSend = () => {
    const text = inputField.value.trim();
    if (text.length > 0) {
      sendMessageBridge('visual', text);
      inputField.value = '';
      inputField.focus();
    }
  };
  
  sendBtn.addEventListener('click', handleVisualSend);
  inputField.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      handleVisualSend();
    }
  });
  
  // Quick phrase badges
  document.getElementById('quick-phrases-container').addEventListener('click', (e) => {
    if (e.target.classList.contains('phrase-badge')) {
      const phrase = e.target.getAttribute('data-phrase');
      sendMessageBridge('visual', phrase);
    }
  });
  
  // Auditory giant mic click trigger
  const micBtn = document.getElementById('auditory-mic-btn');
  micBtn.addEventListener('click', () => {
    if (!recognition) {
      initSpeechRecognition();
    }
    
    if (isVoiceListening) {
      recognition.stop();
    } else {
      try {
        recognition.start();
      } catch (e) {
        console.warn("Recognition already active or failed to start: ", e);
      }
    }
  });
  
  // Auditory settings toggles
  const pitchBtn = document.getElementById('btn-pitch-toggle');
  pitchBtn.addEventListener('click', () => {
    if (ttsPitch === 1.0) {
      ttsPitch = 1.4; // High pitch
      pitchBtn.textContent = "Pitch: High";
      pitchBtn.setAttribute('aria-label', "Toggle voice pitch. Current: High");
      speakText("Voice pitch high.");
    } else if (ttsPitch === 1.4) {
      ttsPitch = 0.6; // Low pitch
      pitchBtn.textContent = "Pitch: Low";
      pitchBtn.setAttribute('aria-label', "Toggle voice pitch. Current: Low");
      speakText("Voice pitch low.");
    } else {
      ttsPitch = 1.0; // Mid pitch
      pitchBtn.textContent = "Pitch: Mid";
      pitchBtn.setAttribute('aria-label', "Toggle voice pitch. Current: Standard");
      speakText("Voice pitch normal.");
    }
  });
  
  const speedBtn = document.getElementById('btn-speed-toggle');
  speedBtn.addEventListener('click', () => {
    if (ttsSpeed === 1.0) {
      ttsSpeed = 1.35;
      speedBtn.textContent = "Speed: 1.3x";
      speedBtn.setAttribute('aria-label', "Toggle voice speed. Current: Fast");
      speakText("Speed increased.");
    } else if (ttsSpeed === 1.35) {
      ttsSpeed = 0.75;
      speedBtn.textContent = "Speed: 0.7x";
      speedBtn.setAttribute('aria-label', "Toggle voice speed. Current: Slow");
      speakText("Speed decreased.");
    } else {
      ttsSpeed = 1.0;
      speedBtn.textContent = "Speed: 1x";
      speedBtn.setAttribute('aria-label', "Toggle voice speed. Current: Normal");
      speakText("Speed reset to normal.");
    }
  });
  
  const replayBtn = document.getElementById('btn-replay-last');
  replayBtn.addEventListener('click', () => {
    speakText(lastReceivedText);
  });
  
  // Handle spacebar / enter triggers for mic if button is focused (accessibility keyboard standard)
  micBtn.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      micBtn.click();
    }
  });
  
  // Adapt canvas sizing on layout changes
  window.addEventListener('resize', resizeCanvas);
  
  // Settings Modal events
  const settingsModal = document.getElementById('settings-modal');
  document.getElementById('btn-open-settings').addEventListener('click', () => {
    updateSettingsUI();
    settingsModal.classList.add('active');
    initAudioContext();
  });
  
  document.getElementById('btn-close-settings').addEventListener('click', () => {
    settingsModal.classList.remove('active');
  });
  
  document.getElementById('btn-save-settings').addEventListener('click', () => {
    const key = document.getElementById('gemini-api-key').value;
    localStorage.setItem('vyantraverse_gemini_key', key);
    updateSettingsUI();
    settingsModal.classList.remove('active');
    SoundSynth.play('success');
  });
  
  // Sign Camera widget controls
  const camBtn = document.getElementById('btn-toggle-camera');
  const camWidget = document.getElementById('sign-interpreter-widget');
  
  const toggleCameraWidget = () => {
    if (camWidget.classList.contains('active')) {
      camWidget.classList.remove('active');
      camBtn.classList.remove('active');
      stopWebcam();
    } else {
      camWidget.classList.add('active');
      camBtn.classList.add('active');
      startWebcam();
    }
  };
  
  camBtn.addEventListener('click', toggleCameraWidget);
  document.getElementById('btn-close-cam').addEventListener('click', toggleCameraWidget);
  
  document.getElementById('btn-interpret-sign').addEventListener('click', () => {
    if (isCameraActive) {
      interpretSignGesture();
    } else {
      interpreterStatusText.textContent = "Start camera first!";
      SoundSynth.play('alert');
    }
  });

  // Listen to mouse movement to attract joint positions (high quality aesthetic feedback)
  const camPreview = document.querySelector('.camera-preview-container');
  if (camPreview) {
    camPreview.addEventListener('mousemove', (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      targetMouseX = 1 - ((e.clientX - rect.left) / rect.width); // inverted mirror x
      targetMouseY = (e.clientY - rect.top) / rect.height;
    });
    
    camPreview.addEventListener('mouseleave', () => {
      targetMouseX = 0.5;
      targetMouseY = 0.5;
    });
  }
}

// Initialize on page load
window.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  resizeCanvas();
  drawWaveform();
  updateSettingsUI();
});
