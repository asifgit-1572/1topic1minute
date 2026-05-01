(function() {
  // ────────────────────────────────────────────────────────────
  // 1. CONSTANTS
  // ────────────────────────────────────────────────────────────
  const TOPICS = [
    'Morning routine', 'Favorite childhood memory', 'A place to visit',
    'Favorite food', 'A skill to learn', 'Perfect weekend',
    'Something funny recently', 'Favorite hobby', 'Life-changing movie',
    'Best advice received', 'A challenge overcome', 'Technology in daily life',
    'Dream job', 'Book recommendation', 'Something I\'m grateful for',
    'Favorite season', 'Family tradition', 'Evening routine',
    'Ideal home', 'Something new I tried'
  ];

  const SEGMENT_COLORS = [
    '#e74c3c','#e67e22','#f1c40f','#2ecc71','#1abc9c',
    '#3498db','#9b59b6','#e91e63','#ff5722','#8bc34a',
    '#00bcd4','#ff9800','#795548','#607d8b','#673ab7',
    '#f44336','#4caf50','#2196f3','#ff5252','#69f0ae'
  ];

  const PREP_DURATION  = 60;
  const SPEAK_DURATION = 60;
  const SPIN_DURATION  = 4000;

  // ────────────────────────────────────────────────────────────
  // 2. STATE
  // ────────────────────────────────────────────────────────────
  const state = {
    phase: 'idle',
    selectedTopic: null,
    prepTimeLeft: PREP_DURATION,
    speakTimeLeft: SPEAK_DURATION,
    timerIntervalId: null,
    transcript: '',
    audioChunks: [],
    audioBlob: null,
    audioURL: null,
    rating: 0,
    wheelAngle: 0,
    wheelSpinning: false,
    rafId: null,
    history: []
  };

  // ────────────────────────────────────────────────────────────
  // 3. DOM REFERENCES
  // ────────────────────────────────────────────────────────────
  const dom = {
    canvas:            document.getElementById('wheel-canvas'),
    spinBtn:           document.getElementById('spin-btn'),
    topicDisplay:      document.getElementById('topic-display'),
    topicText:         document.getElementById('topic-text'),
    startPrepBtn:      document.getElementById('start-prep-btn'),
    timerSection:      document.getElementById('timer-section'),
    timerPhaseLabel:   document.getElementById('timer-phase-label'),
    timerDisplay:      document.getElementById('timer-display'),
    timerBar:          document.getElementById('timer-bar'),
    transcriptSection: document.getElementById('transcript-section'),
    transcriptBox:     document.getElementById('transcript-box'),
    reviewSection:     document.getElementById('review-section'),
    finalTranscript:   document.getElementById('final-transcript'),
    starBtns:          document.querySelectorAll('.star-btn'),
    saveSessionBtn:    document.getElementById('save-session-btn'),
    restartBtn:        document.getElementById('restart-btn'),
    historyList:       document.getElementById('history-list'),
    httpsWarning:      document.getElementById('https-warning'),
    ctx:               null
  };

  // ────────────────────────────────────────────────────────────
  // 4. AUDIO ENGINE
  // ────────────────────────────────────────────────────────────
  const AudioEngine = (() => {
    let ctx = null;

    function getCtx() {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      return ctx;
    }

    function playTone(frequency, type, duration, gainLevel, startDelay = 0) {
      const ac = getCtx();
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.type = type;
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(gainLevel, ac.currentTime + startDelay);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + startDelay + duration);
      osc.start(ac.currentTime + startDelay);
      osc.stop(ac.currentTime + startDelay + duration);
    }

    return {
      tick() {
        playTone(800, 'square', 0.04, 0.15);
      },
      prepEndChime() {
        playTone(523, 'sine', 0.3, 0.4, 0.0);
        playTone(659, 'sine', 0.3, 0.4, 0.15);
        playTone(784, 'sine', 0.5, 0.4, 0.3);
      },
      speakEndAlarm() {
        playTone(440, 'square', 0.15, 0.5, 0.0);
        playTone(440, 'square', 0.15, 0.5, 0.2);
        playTone(440, 'square', 0.15, 0.5, 0.4);
      },
      spinStart() {
        const ac = getCtx();
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, ac.currentTime);
        osc.frequency.linearRampToValueAtTime(60, ac.currentTime + 0.3);
        gain.gain.setValueAtTime(0.2, ac.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.3);
        osc.start(ac.currentTime);
        osc.stop(ac.currentTime + 0.3);
      }
    };
  })();

  // ────────────────────────────────────────────────────────────
  // 5. WHEEL MODULE
  // ────────────────────────────────────────────────────────────
  const WheelModule = (() => {
    const radius = 185;
    const cx = 200;
    const cy = 200;

    function draw(angleOffset) {
      dom.ctx.clearRect(0, 0, 400, 400);
      const sliceAngle = (2 * Math.PI) / TOPICS.length;

      for (let i = 0; i < TOPICS.length; i++) {
        const startAngle = i * sliceAngle + angleOffset;
        const endAngle = startAngle + sliceAngle;

        // Draw segment
        dom.ctx.beginPath();
        dom.ctx.moveTo(cx, cy);
        dom.ctx.arc(cx, cy, radius, startAngle, endAngle);
        dom.ctx.closePath();
        dom.ctx.fillStyle = SEGMENT_COLORS[i];
        dom.ctx.fill();
        dom.ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        dom.ctx.lineWidth = 1.5;
        dom.ctx.stroke();

        // Draw text
        const midAngle = startAngle + sliceAngle / 2;
        const textRadius = 120;
        const tx = cx + textRadius * Math.cos(midAngle);
        const ty = cy + textRadius * Math.sin(midAngle);

        dom.ctx.save();
        dom.ctx.translate(tx, ty);
        dom.ctx.rotate(midAngle + Math.PI / 2);
        dom.ctx.fillStyle = 'white';
        dom.ctx.font = 'bold 11px sans-serif';
        dom.ctx.textAlign = 'center';
        dom.ctx.textBaseline = 'middle';

        const label = TOPICS[i].length > 12 ? TOPICS[i].slice(0, 11) + '…' : TOPICS[i];
        dom.ctx.fillText(label, 0, 0);
        dom.ctx.restore();
      }

      // Center hub
      dom.ctx.beginPath();
      dom.ctx.arc(cx, cy, 22, 0, 2 * Math.PI);
      dom.ctx.fillStyle = '#0f0f13';
      dom.ctx.fill();
      dom.ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      dom.ctx.lineWidth = 2;
      dom.ctx.stroke();
    }

    function easeOut(t) {
      return 1 - Math.pow(1 - t, 4);
    }

    function getWinningSegment(finalAngle) {
      const sliceAngle = (2 * Math.PI) / TOPICS.length;
      const pointerAngle = -Math.PI / 2;
      let normalized = ((-finalAngle + pointerAngle) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
      const index = Math.floor(normalized / sliceAngle) % TOPICS.length;
      return TOPICS[index];
    }

    function spin(callback) {
      AudioEngine.spinStart();
      state.wheelSpinning = true;
      const extraSpins = (5 + Math.random() * 5) * 2 * Math.PI;
      const targetAngle = state.wheelAngle + extraSpins + (Math.random() * 2 * Math.PI);
      const startAngle = state.wheelAngle;
      const startTime = performance.now();
      let lastBoundary = Math.floor(startAngle / ((2 * Math.PI) / TOPICS.length));

      function animate(now) {
        let t = (now - startTime) / SPIN_DURATION;
        if (t > 1) t = 1;
        const easedT = easeOut(t);
        const currentAngle = startAngle + (targetAngle - startAngle) * easedT;
        state.wheelAngle = currentAngle;

        // Tick sound when crossing segments
        const currentBoundary = Math.floor((currentAngle % (2 * Math.PI)) / ((2 * Math.PI) / TOPICS.length));
        if (currentBoundary !== lastBoundary && t < 0.95) {
          AudioEngine.tick();
          lastBoundary = currentBoundary;
        }

        draw(currentAngle);

        if (t < 1) {
          state.rafId = requestAnimationFrame(animate);
        } else {
          state.wheelSpinning = false;
          const winner = getWinningSegment(state.wheelAngle);
          callback(winner);
        }
      }

      state.rafId = requestAnimationFrame(animate);
    }

    return { draw, spin };
  })();

  // ────────────────────────────────────────────────────────────
  // 6. TIMER MODULE
  // ────────────────────────────────────────────────────────────
  const TimerModule = (() => {
    function start(duration, onTick, onComplete) {
      let remaining = duration;
      onTick(remaining, duration);
      state.timerIntervalId = setInterval(() => {
        remaining -= 1;
        onTick(remaining, duration);
        if (remaining <= 0) {
          clearInterval(state.timerIntervalId);
          state.timerIntervalId = null;
          onComplete();
        }
      }, 1000);
    }

    function stop() {
      if (state.timerIntervalId) {
        clearInterval(state.timerIntervalId);
        state.timerIntervalId = null;
      }
    }

    function formatTime(seconds) {
      const m = Math.floor(seconds / 60).toString().padStart(1, '0');
      const s = (seconds % 60).toString().padStart(2, '0');
      return `${m}:${s}`;
    }

    return { start, stop, formatTime };
  })();

  // ────────────────────────────────────────────────────────────
  // 7. RECOGNITION MODULE
  // ────────────────────────────────────────────────────────────
  const RecognitionModule = (() => {
    let recognition = null;
    let active = false;
    let fullTranscript = '';

    function isSupported() {
      return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    }

    function start(onUpdate) {
      if (!isSupported()) return;
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognition = new SR();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      fullTranscript = '';
      active = true;

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            fullTranscript += transcript + ' ';
          } else {
            interim += transcript;
          }
        }
        onUpdate(fullTranscript, interim);
      };

      recognition.onerror = (event) => {
        if (event.error !== 'no-speech') {
          console.warn('SpeechRecognition error:', event.error);
        }
      };

      recognition.onend = () => {
        if (active) recognition.start();
      };

      recognition.start();
    }

    function stop() {
      active = false;
      if (recognition) {
        recognition.onend = null;
        recognition.stop();
        recognition = null;
      }
      return fullTranscript.trim();
    }

    return { isSupported, start, stop };
  })();

  // ────────────────────────────────────────────────────────────
  // 8. RECORDER MODULE
  // ────────────────────────────────────────────────────────────
  const RecorderModule = (() => {
    let mediaRecorder = null;
    let chunks = [];

    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        chunks = [];
        const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : 'audio/webm';
        mediaRecorder = new MediaRecorder(stream, { mimeType });
        mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };
        mediaRecorder.start(100);
        return true;
      } catch (err) {
        console.error('Microphone access denied:', err);
        return false;
      }
    }

    function stop() {
      return new Promise((resolve) => {
        if (!mediaRecorder) { resolve(null); return; }
        mediaRecorder.onstop = () => {
          const blob = new Blob(chunks, { type: mediaRecorder.mimeType });
          mediaRecorder.stream.getTracks().forEach(t => t.stop());
          resolve(blob);
        };
        mediaRecorder.stop();
      });
    }

    return { start, stop };
  })();

  // ────────────────────────────────────────────────────────────
  // 9. UI CONTROLLER
  // ────────────────────────────────────────────────────────────
  const UIController = {
    setPhase(phase) {
      [dom.topicDisplay, dom.timerSection, dom.transcriptSection, dom.reviewSection]
        .forEach(el => el.classList.remove('visible'));

      dom.spinBtn.disabled = false;
      dom.spinBtn.textContent = 'Spin the Wheel';

      if (phase === 'spinning') {
        dom.spinBtn.disabled = true;
        dom.spinBtn.textContent = 'Spinning...';
      }
      if (phase === 'revealed') {
        dom.topicText.textContent = state.selectedTopic;
        dom.topicDisplay.classList.add('visible');
      }
      if (phase === 'preparation') {
        dom.spinBtn.disabled = true;
        dom.timerPhaseLabel.textContent = 'PREPARATION';
        dom.timerSection.classList.add('visible');
        dom.timerSection.className = 'visible phase-prep';
      }
      if (phase === 'speaking') {
        dom.spinBtn.disabled = true;
        dom.timerPhaseLabel.textContent = 'SPEAKING';
        dom.timerSection.classList.add('visible');
        dom.timerSection.className = 'visible phase-speak';
        dom.transcriptBox.innerHTML = '<span class="final"></span><span class="interim"></span>';
        dom.transcriptSection.classList.add('visible');
      }
      if (phase === 'review') {
        dom.finalTranscript.textContent = state.transcript || '(no transcript captured)';
        dom.reviewSection.classList.add('visible');
        this.resetStars();
      }
    },

    updateTimer(remaining, total) {
      dom.timerDisplay.textContent = TimerModule.formatTime(remaining);
      dom.timerBar.style.width = ((total - remaining) / total * 100) + '%';
      if (remaining <= 10) {
        dom.timerDisplay.classList.add('warning');
      } else {
        dom.timerDisplay.classList.remove('warning');
      }
    },

    resetStars() {
      state.rating = 0;
      dom.starBtns.forEach(btn => btn.classList.remove('active'));
    },

    setRating(value) {
      state.rating = value;
      dom.starBtns.forEach(btn => {
        btn.classList.toggle('active', parseInt(btn.dataset.value) <= value);
      });
    }
  };

  // ────────────────────────────────────────────────────────────
  // 10. HISTORY MODULE
  // ────────────────────────────────────────────────────────────
  const HistoryModule = (() => {
    const STORAGE_KEY = '1topic_history';

    function load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
      } catch { return []; }
    }

    function save(sessions) {
      const serializable = sessions.map(s => ({
        ...s,
        audioURL: null
      }));
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
      } catch (e) {
        console.warn('localStorage quota exceeded, clearing old entries');
        const trimmed = serializable.slice(-10);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      }
    }

    function addSession(sessionData) {
      state.history.unshift(sessionData);
      save(state.history);
      renderHistory();
    }

    function renderHistory() {
      if (state.history.length === 0) {
        dom.historyList.innerHTML = '<p class="empty-state">No sessions yet. Spin the wheel!</p>';
        return;
      }

      dom.historyList.innerHTML = state.history.map((session, idx) => {
        const stars = '★'.repeat(session.rating) + '☆'.repeat(5 - session.rating);
        const preview = (session.transcript || 'No transcript').slice(0, 80);
        const hasAudio = !!session.audioURL;
        const date = new Date(session.timestamp).toLocaleDateString('en-US', {
          month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
        });

        return `
          <div class="history-item" data-idx="${idx}">
            <div class="hi-topic">${escapeHTML(session.topic)}</div>
            <div class="hi-meta">${date} · ${stars}</div>
            <div class="hi-transcript">${escapeHTML(preview)}${session.transcript.length > 80 ? '…' : ''}</div>
            <div class="hi-controls">
              ${hasAudio ? `<button class="play-audio-btn" data-idx="${idx}">▶ Play</button>` : ''}
              <button class="expand-transcript-btn" data-idx="${idx}">Full Transcript</button>
            </div>
          </div>`;
      }).join('');

      dom.historyList.querySelectorAll('.play-audio-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.idx);
          const url = state.history[idx].audioURL;
          if (url) {
            const audio = new Audio(url);
            audio.play();
            btn.textContent = '⏸ Playing…';
            audio.onended = () => { btn.textContent = '▶ Play'; };
          }
        });
      });

      dom.historyList.querySelectorAll('.expand-transcript-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.idx);
          const item = btn.closest('.history-item');
          const transcriptEl = item.querySelector('.hi-transcript');
          const full = state.history[idx].transcript || '(empty)';
          const expanded = btn.dataset.expanded === 'true';
          transcriptEl.textContent = expanded ? full.slice(0, 80) + '…' : full;
          btn.textContent = expanded ? 'Full Transcript' : 'Collapse';
          btn.dataset.expanded = expanded ? 'false' : 'true';
        });
      });
    }

    return { load, addSession, renderHistory };
  })();

  // ────────────────────────────────────────────────────────────
  // 11. STATE MACHINE
  // ────────────────────────────────────────────────────────────
  async function transitionTo(phase) {
    state.phase = phase;
    UIController.setPhase(phase);

    if (phase === 'spinning') {
      WheelModule.spin((topic) => {
        state.selectedTopic = topic;
        transitionTo('revealed');
      });
    }

    if (phase === 'preparation') {
      TimerModule.start(PREP_DURATION,
        (remaining, total) => UIController.updateTimer(remaining, total),
        () => {
          AudioEngine.prepEndChime();
          transitionTo('speaking');
        }
      );
    }

    if (phase === 'speaking') {
      const recStarted = await RecorderModule.start();
      if (!recStarted) {
        console.warn('No microphone; proceeding without recording');
      }

      if (RecognitionModule.isSupported() && (location.protocol === 'https:' || location.hostname === 'localhost')) {
        RecognitionModule.start((final, interim) => {
          const finalSpan = dom.transcriptBox.querySelector('.final');
          const interimSpan = dom.transcriptBox.querySelector('.interim');
          if (finalSpan) finalSpan.textContent = final;
          if (interimSpan) interimSpan.textContent = interim;
          dom.transcriptBox.scrollTop = dom.transcriptBox.scrollHeight;
        });
      }

      TimerModule.start(SPEAK_DURATION,
        (remaining, total) => UIController.updateTimer(remaining, total),
        async () => {
          AudioEngine.speakEndAlarm();
          const transcript = RecognitionModule.stop();
          const audioBlob = await RecorderModule.stop();
          state.transcript = transcript;
          state.audioBlob = audioBlob;
          state.audioURL = audioBlob ? URL.createObjectURL(audioBlob) : null;
          transitionTo('review');
        }
      );
    }
  }

  function resetState() {
    TimerModule.stop();
    RecognitionModule.stop();
    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.phase = 'idle';
    state.selectedTopic = null;
    state.transcript = '';
    state.audioChunks = [];
    state.audioBlob = null;
    if (state.audioURL) URL.revokeObjectURL(state.audioURL);
    state.audioURL = null;
    state.rating = 0;
  }

  // ────────────────────────────────────────────────────────────
  // 12. EVENT LISTENERS
  // ────────────────────────────────────────────────────────────
  function attachEventListeners() {
    dom.spinBtn.addEventListener('click', () => {
      if (state.phase === 'idle' || state.phase === 'revealed') {
        transitionTo('spinning');
      }
    });

    dom.startPrepBtn.addEventListener('click', () => {
      if (state.phase === 'revealed') {
        transitionTo('preparation');
      }
    });

    dom.starBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        UIController.setRating(parseInt(btn.dataset.value));
      });
    });

    dom.saveSessionBtn.addEventListener('click', () => {
      if (state.rating === 0) {
        document.getElementById('rating-ui').classList.add('shake');
        setTimeout(() => document.getElementById('rating-ui').classList.remove('shake'), 600);
        return;
      }
      HistoryModule.addSession({
        topic: state.selectedTopic,
        transcript: state.transcript,
        audioURL: state.audioURL,
        rating: state.rating,
        timestamp: Date.now()
      });
      resetState();
      transitionTo('idle');
    });

    dom.restartBtn.addEventListener('click', () => {
      resetState();
      transitionTo('idle');
    });
  }

  // ────────────────────────────────────────────────────────────
  // 13. UTILITIES
  // ────────────────────────────────────────────────────────────
  function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ────────────────────────────────────────────────────────────
  // 14. INIT
  // ────────────────────────────────────────────────────────────
  function init() {
    dom.ctx = dom.canvas.getContext('2d');

    if (location.protocol === 'http:' && location.hostname !== 'localhost') {
      dom.httpsWarning.style.display = 'block';
    }

    state.history = HistoryModule.load();
    HistoryModule.renderHistory();

    WheelModule.draw(0);

    attachEventListeners();

    transitionTo('idle');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
