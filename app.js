const events = document.querySelectorAll(".event");
const dropzones = document.querySelectorAll(".dropzone");

const startBtn = document.getElementById("startBtn");
const resetBtn = document.getElementById("resetBtn");
const helpBtn = document.getElementById("helpBtn");

const studentNameInput = document.getElementById("studentName");
const nameSavedHint = document.getElementById("nameSavedHint");

const gameArea = document.getElementById("gameArea");
const questionBox = document.getElementById("questionBox");
const nextHint = document.getElementById("nextHint");

const progressCount = document.getElementById("progressCount");
const progressText = document.getElementById("progressText");
const barFill = document.getElementById("barFill");
const streakPill = document.getElementById("streakPill");

const accuracyCount = document.getElementById("accuracyCount");
const timeCount = document.getElementById("timeCount");

const downloadBtn = document.getElementById("downloadBtn");
const captureArea = document.getElementById("captureArea");

const modal = document.getElementById("modal");
const closeModal = document.getElementById("closeModal");
const closeModal2 = document.getElementById("closeModal2");

const toast = document.getElementById("toast");

const confettiCanvas = document.getElementById("confetti");
const ctx = confettiCanvas.getContext("2d");

let dragged = null;

let studentName = "";
let progress = 0;
let streak = 0;

let checksCorrect = 0;
let checksTotal = 0;

let startedAt = null;
let timerHandle = null;

const TOTAL = 7;

const questions = {
  "1911": {
    q: "What did the Wuchang Uprising help trigger?",
    options: ["Collapse of Qing rule", "The Long March", "Creation of the PRC", "Japan’s surrender"],
    answer: 0
  },
  "1912": {
    q: "Which leader is most associated with the early Republic of China (ROC)?",
    options: ["Chiang Kai-shek", "Sun Yat-sen", "Mao Zedong", "Hirohito"],
    answer: 1
  },
  "1927": {
    q: "The Chinese Civil War is mainly between which two groups?",
    options: ["CCP and Nationalists (KMT)", "China and Japan", "USSR and China", "Warlords and Britain"],
    answer: 0
  },
  "1934": {
    q: "The Long March is most linked to the rise of:",
    options: ["Sun Yat-sen", "Yuan Shikai", "Mao Zedong", "Deng Xiaoping"],
    answer: 2
  },
  "1937": {
    q: "Why did the civil war pause around 1937?",
    options: ["Peace treaty signed", "War with Japan required focus", "US occupation began", "Economic collapse ended fighting"],
    answer: 1
  },
  "1945": {
    q: "After Japan’s surrender, what happened in China?",
    options: ["Civil war resumed", "PRC immediately formed", "ROC dissolved", "China split into four zones"],
    answer: 0
  },
  "1949": {
    q: "After Communist victory, where did the Nationalists retreat?",
    options: ["Manchuria", "Tibet", "Taiwan", "Hong Kong"],
    answer: 2
  }
};

function showToast(message, type="ok"){
  toast.textContent = message;
  toast.className = `toast ${type}`;
  toast.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.add("hidden"), 1400);
}

function fmtTime(ms){
  const s = Math.floor(ms/1000);
  const m = Math.floor(s/60);
  const r = s % 60;
  return `${String(m).padStart(2,'0')}:${String(r).padStart(2,'0')}`;
}

function startTimer(){
  startedAt = Date.now();
  if (timerHandle) clearInterval(timerHandle);
  timerHandle = setInterval(() => {
    timeCount.textContent = fmtTime(Date.now() - startedAt);
  }, 250);
}

function stopTimer(){
  if (timerHandle) clearInterval(timerHandle);
  timerHandle = null;
}

function setProgressUI(){
  progressCount.textContent = progress;
  progressText.textContent = `${progress}/${TOTAL} complete`;
  barFill.style.width = `${Math.round((progress/TOTAL)*100)}%`;
  streakPill.textContent = `Streak: ${streak}`;
}

function setAccuracyUI(){
  if (checksTotal === 0) accuracyCount.textContent = "—";
  else accuracyCount.textContent = `${Math.round((checksCorrect/checksTotal)*100)}%`;
}

function openModal(){ modal.classList.remove("hidden"); }
function closeModalFn(){ modal.classList.add("hidden"); }

helpBtn.addEventListener("click", openModal);
closeModal.addEventListener("click", closeModalFn);
closeModal2.addEventListener("click", closeModalFn);
modal.addEventListener("click", (e)=>{ if(e.target === modal) closeModalFn(); });

startBtn.addEventListener("click", () => {
  studentName = studentNameInput.value.trim();
  if(!studentName){
    showToast("Please enter your name.", "warn");
    studentNameInput.focus();
    return;
  }

  // Lock name (but allow editing if they refresh)
  nameSavedHint.classList.add("show");
  setTimeout(()=>nameSavedHint.classList.remove("show"), 1200);

  gameArea.classList.remove("hidden");
  showToast(`Welcome, ${studentName}!`, "ok");

  if(!startedAt) startTimer();
});

resetBtn.addEventListener("click", () => {
  // Full reset to initial state
  stopTimer();
  startedAt = null;
  timeCount.textContent = "00:00";

  progress = 0;
  streak = 0;
  checksCorrect = 0;
  checksTotal = 0;

  // Move events back to bank
  const bank = document.getElementById("eventsBank");
  document.querySelectorAll(".event").forEach(el => {
    el.classList.remove("locked");
    el.setAttribute("draggable", "true");
    bank.appendChild(el);
  });

  // Reset dropzones
  dropzones.forEach(z => {
    z.classList.remove("correct","hover");
    const slot = z.querySelector(".dz-slot");
    if(slot) slot.textContent = "Drop here";
  });

  // Reset question box
  questionBox.className = "question empty";
  questionBox.innerHTML = `
    <div class="q-title">No question yet</div>
    <div class="q-sub">Drop a card into the correct year to unlock.</div>
  `;
  nextHint.textContent = "Place an event to unlock a question";
  downloadBtn.classList.add("hidden");

  setProgressUI();
  setAccuracyUI();

  showToast("Reset complete.", "ok");
});

// Drag logic
events.forEach(ev => {
  ev.addEventListener("dragstart", () => {
    if(ev.classList.contains("locked")) return;
    dragged = ev;
    ev.classList.add("dragging");
  });
  ev.addEventListener("dragend", () => {
    ev.classList.remove("dragging");
  });
});

dropzones.forEach(zone => {
  zone.addEventListener("dragover", (e) => {
    e.preventDefault();
    zone.classList.add("hover");
  });
  zone.addEventListener("dragleave", () => zone.classList.remove("hover"));
  zone.addEventListener("drop", (e) => {
    e.preventDefault();
    zone.classList.remove("hover");
    if(!dragged) return;

    const targetYear = zone.dataset.year;
    const eventYear = dragged.dataset.year;

    if(targetYear === eventYear){
      // Snap in
      zone.appendChild(dragged);
      zone.classList.add("correct");
      dragged.classList.add("locked");
      dragged.setAttribute("draggable", "false");

      // Update zone slot text
      const slot = zone.querySelector(".dz-slot");
      if(slot) slot.textContent = "Locked ✓";

      progress++;
      streak++;

      setProgressUI();
      showToast("Nice — correct placement!", "ok");

      // Unlock question
      askQuestion(eventYear);

      if(progress === TOTAL){
        downloadBtn.classList.remove("hidden");
        nextHint.textContent = "All events placed — download your PDF!";
        celebrate();
      }
    } else {
      // Wrong
      streak = 0;
      setProgressUI();
      showToast("Not quite — try a different year.", "bad");
    }

    dragged = null;
  });
});

function shuffle(array){
  const a = [...array];
  for(let i=a.length-1; i>0; i--){
    const j = Math.floor(Math.random()*(i+1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function askQuestion(year){
  const q = questions[year];
  if(!q) return;

  nextHint.textContent = "Answer the quick check to continue the streak!";
  questionBox.className = "question";
  const opts = shuffle(q.options.map((text, idx) => ({text, idx})));

  questionBox.innerHTML = `
    <div class="q-title">${q.q}</div>
    <div class="q-sub">Choose the best answer.</div>
    <div class="q-opts">
      ${opts.map(o => `<button class="opt" type="button" data-year="${year}" data-choice="${o.idx}">${o.text}</button>`).join("")}
    </div>
  `;

  // Wire buttons
  questionBox.querySelectorAll(".opt").forEach(btn => {
    btn.addEventListener("click", () => checkAnswer(year, Number(btn.dataset.choice), btn));
  });
}

function lockOptions(){
  questionBox.querySelectorAll(".opt").forEach(b => b.disabled = true);
}

function checkAnswer(year, choice, btnEl){
  const q = questions[year];

  checksTotal++;
  const correct = (choice === q.answer);
  if(correct) checksCorrect++;

  setAccuracyUI();

  lockOptions();

  // Visual feedback
  const all = [...questionBox.querySelectorAll(".opt")];
  all.forEach(b => {
    const c = Number(b.dataset.choice);
    if(c === q.answer) b.classList.add("correct");
  });

  if(correct){
    showToast("Correct — details locked in.", "ok");
    nextHint.textContent = "Great. Place the next event!";
  } else {
    btnEl.classList.add("wrong");
    showToast("Close — correct answer highlighted.", "warn");
    nextHint.textContent = "No penalty. Place the next event!";
    streak = 0;
    setProgressUI();
  }
}

downloadBtn.addEventListener("click", downloadPDF);

// PDF includes screenshot of the completed timeline panel
async function downloadPDF(){
  const { jsPDF } = window.jspdf;

  if(!studentName){
    studentName = studentNameInput.value.trim() || "Student";
  }

  // Screenshot just the capture area (timeline + event bank view)
  showToast("Building your PDF…", "ok");

  // ensure confetti doesn’t cover the screenshot
  confettiCanvas.style.display = "none";

  const canvas = await html2canvas(captureArea, {
    scale: 2,
    backgroundColor: null
  });

  const imgData = canvas.toDataURL("image/png");
  const pdf = new jsPDF({ orientation: "p", unit: "pt", format: "letter" });

  // Header
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(16);
  pdf.text("Chinese Civil War Timeline — Completion Sheet", 40, 40);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(12);
  pdf.text(`Student: ${studentName}`, 40, 64);
  pdf.text(`Events placed: ${progress}/${TOTAL}`, 40, 82);
  pdf.text(`Check accuracy: ${checksTotal ? Math.round((checksCorrect/checksTotal)*100) : 0}%`, 40, 100);
  pdf.text(`Time: ${timeCount.textContent}`, 40, 118);

  // Image sizing to fit letter with margins
  const pageW = pdf.internal.pageSize.getWidth();
  const maxW = pageW - 80;
  const ratio = canvas.height / canvas.width;
  const imgW = maxW;
  const imgH = imgW * ratio;

  // Place screenshot
  pdf.addImage(imgData, "PNG", 40, 140, imgW, imgH, undefined, "FAST");

  // Footer
  pdf.setFontSize(10);
  pdf.setTextColor(120);
  pdf.text("Generated by Timeline Mastery (class activity)", 40, pdf.internal.pageSize.getHeight() - 30);

  pdf.save(`${studentName.replaceAll(" ","_")}_Timeline_Completion.pdf`);

  confettiCanvas.style.display = "block";
  showToast("Downloaded!", "ok");
}

/* --- Confetti (simple, lightweight) --- */
let confettiPieces = [];
function resizeConfetti(){
  confettiCanvas.width = window.innerWidth * devicePixelRatio;
  confettiCanvas.height = window.innerHeight * devicePixelRatio;
}
window.addEventListener("resize", resizeConfetti);
resizeConfetti();

function celebrate(){
  if(!startedAt) startTimer();

  const colors = ["#6ee7ff","#7c6cff","#35f59a","#ffcf5a","#ff5471"];
  confettiPieces = Array.from({length: 140}).map(() => ({
    x: Math.random()*confettiCanvas.width,
    y: -Math.random()*confettiCanvas.height*0.2,
    r: (Math.random()*6+3)*devicePixelRatio,
    vx: (Math.random()*2-1)*devicePixelRatio*1.6,
    vy: (Math.random()*3+2)*devicePixelRatio*2.2,
    a: Math.random()*Math.PI,
    va: (Math.random()*0.2-0.1),
    c: colors[Math.floor(Math.random()*colors.length)],
    life: 220 + Math.random()*80
  }));

  let frames = 0;
  function tick(){
    frames++;
    ctx.clearRect(0,0,confettiCanvas.width, confettiCanvas.height);

    confettiPieces.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.a += p.va;
      p.vy += 0.02*devicePixelRatio; // gravity
      p.life--;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.a);
      ctx.fillStyle = p.c;
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life/240));
      ctx.fillRect(-p.r, -p.r/2, p.r*2, p.r);
      ctx.restore();
    });

    confettiPieces = confettiPieces.filter(p => p.life > 0 && p.y < confettiCanvas.height + 80);
    if(frames < 260 && confettiPieces.length){
      requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0,0,confettiCanvas.width, confettiCanvas.height);
    }
  }
  requestAnimationFrame(tick);
}

/* default UI state */
setProgressUI();
setAccuracyUI();
