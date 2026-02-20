const dropzones = document.querySelectorAll(".dropzone");
const eventsBank = document.getElementById("eventsBank");

const startBtn = document.getElementById("startBtn");
const resetBtn = document.getElementById("resetBtn");
const helpBtn = document.getElementById("helpBtn");
const closeModal = document.getElementById("closeModal");

const studentNameInput = document.getElementById("studentName");
const gameArea = document.getElementById("gameArea");

const questionBox = document.getElementById("questionBox");
const gatePill = document.getElementById("gatePill");
const gateHint = document.getElementById("gateHint");
const statusPill = document.getElementById("statusPill");

const progressCount = document.getElementById("progressCount");
const accuracyCount = document.getElementById("accuracyCount");
const timeCount = document.getElementById("timeCount");

const progressText = document.getElementById("progressText");
const barFill = document.getElementById("barFill");

const downloadBtn = document.getElementById("downloadBtn");
const captureArea = document.getElementById("captureArea");
const timelinePanel = document.getElementById("timelinePanel");
const toast = document.getElementById("toast");
const modal = document.getElementById("modal");

const TOTAL = 7;

let studentName = "";
let dragged = null;

let progress = 0;
let checksCorrect = 0;
let checksTotal = 0;

let startedAt = null;
let timerHandle = null;

// Gating state:
// - lockedForCheck = true means NO more timeline placement allowed until question answered correctly
let lockedForCheck = false;
let pendingYear = null;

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

function showToast(message){
  toast.textContent = message;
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
}

function setAccuracyUI(){
  if (checksTotal === 0) accuracyCount.textContent = "—";
  else accuracyCount.textContent = `${Math.round((checksCorrect/checksTotal)*100)}%`;
}

function setGateUI(){
  if (!studentName){
    gatePill.textContent = "Enter name to start";
    statusPill.textContent = "Not started";
    gateHint.textContent = "";
    return;
  }
  if (lockedForCheck){
    gatePill.textContent = "Answer required";
    statusPill.textContent = "Locked for check";
    gateHint.textContent = "You must answer the check correctly before placing the next event.";
  } else {
    gatePill.textContent = "Place an event";
    statusPill.textContent = "Ready";
    gateHint.textContent = "";
  }
}

function openModal(){ modal.classList.remove("hidden"); }
function closeModalFn(){ modal.classList.add("hidden"); }

helpBtn.addEventListener("click", openModal);
closeModal.addEventListener("click", closeModalFn);
modal.addEventListener("click", (e)=>{ if(e.target === modal) closeModalFn(); });

startBtn.addEventListener("click", () => {
  studentName = studentNameInput.value.trim();
  if(!studentName){
    showToast("Please enter your name.");
    studentNameInput.focus();
    return;
  }
  gameArea.classList.remove("hidden");
  if(!startedAt) startTimer();
  showToast(`Welcome, ${studentName}!`);
  setGateUI();
});

resetBtn.addEventListener("click", () => resetAll());

function resetAll(){
  stopTimer();
  startedAt = null;
  timeCount.textContent = "00:00";

  progress = 0;
  checksCorrect = 0;
  checksTotal = 0;

  lockedForCheck = false;
  pendingYear = null;

  // Return all events to bank
  document.querySelectorAll(".event").forEach(el => {
    el.classList.remove("locked");
    el.setAttribute("draggable", "true");
    eventsBank.appendChild(el);
  });

  // Reset zones
  dropzones.forEach(z => {
    z.classList.remove("correct","hover");
    const slot = z.querySelector(".slot");
    if(slot) slot.textContent = "Drop";
  });

  // Reset question
  questionBox.className = "question empty";
  questionBox.innerHTML = `
    <div class="q-title">Place an event to unlock a check.</div>
    <div class="q-sub">You’ll answer one question per event.</div>
  `;

  downloadBtn.classList.add("hidden");

  setProgressUI();
  setAccuracyUI();
  setGateUI();
  showToast("Reset complete.");
}

// Drag setup
function wireEvents(){
  document.querySelectorAll(".event").forEach(ev => {
    ev.addEventListener("dragstart", () => {
      if(ev.classList.contains("locked")) return;
      if(lockedForCheck){
        // Hard block: prevent drag while locked
        ev.blur?.();
        return;
      }
      dragged = ev;
    });
  });
}
wireEvents();

// Dropzones
dropzones.forEach(zone => {
  zone.addEventListener("dragover", (e) => {
    if(lockedForCheck) return; // prevent hover/dragover if locked
    e.preventDefault();
    zone.classList.add("hover");
  });
  zone.addEventListener("dragleave", () => zone.classList.remove("hover"));
  zone.addEventListener("drop", (e) => {
    zone.classList.remove("hover");
    if(lockedForCheck){
      showToast("Answer the check first.");
      return;
    }
    e.preventDefault();
    if(!dragged) return;

    const targetYear = zone.dataset.year;
    const eventYear = dragged.dataset.year;

    if(targetYear === eventYear){
      zone.appendChild(dragged);
      zone.classList.add("correct");
      dragged.classList.add("locked");
      dragged.setAttribute("draggable", "false");

      const slot = zone.querySelector(".slot");
      if(slot) slot.textContent = "Locked ✓";

      progress++;
      setProgressUI();
      showToast("Correct placement — now answer the check.");

      // LOCK until correct answer
      lockedForCheck = true;
      pendingYear = eventYear;
      setGateUI();
      askQuestion(eventYear);

      // If finished placements, still require final check to unlock certificate:
      if(progress === TOTAL){
        // certificate unlock will happen only after final correct answer
      }
    } else {
      showToast("Not quite — try a different year.");
    }
    dragged = null;
  });
});

// Question rendering (no shuffling to keep clean/consistent unless you want it)
function askQuestion(year){
  const q = questions[year];
  if(!q) return;

  questionBox.className = "question";
  questionBox.innerHTML = `
    <div class="q-title">${q.q}</div>
    <div class="q-sub">Choose the best answer to unlock the next event.</div>
    <div class="q-opts">
      ${q.options.map((text, idx) =>
        `<button class="opt" type="button" data-year="${year}" data-choice="${idx}">${text}</button>`
      ).join("")}
    </div>
  `;

  questionBox.querySelectorAll(".opt").forEach(btn => {
    btn.addEventListener("click", () => checkAnswer(year, Number(btn.dataset.choice), btn));
  });
}

function checkAnswer(year, choice, btnEl){
  const q = questions[year];
  if(!q) return;

  checksTotal++;
  const correct = (choice === q.answer);
  if(correct) checksCorrect++;
  setAccuracyUI();

  // Disable until outcome processed
  questionBox.querySelectorAll(".opt").forEach(b => b.disabled = true);

  if(correct){
    btnEl.classList.add("correct");
    showToast("Correct — unlocked!");

    // UNLOCK timeline now
    lockedForCheck = false;
    pendingYear = null;
    setGateUI();

    // Clear box back to waiting state
    questionBox.className = "question empty";
    questionBox.innerHTML = `
      <div class="q-title">Unlocked. Place the next event.</div>
      <div class="q-sub">You must complete one check per event.</div>
    `;

    // If all events placed AND last check correct, unlock certificate
    if(progress === TOTAL){
      downloadBtn.classList.remove("hidden");
      statusPill.textContent = "Complete ✓";
      gatePill.textContent = "All done";
      showToast("All complete — download your certificate!");
    }
  } else {
    btnEl.classList.add("wrong");
    // show correct
    questionBox.querySelectorAll(".opt").forEach(b => {
      if(Number(b.dataset.choice) === q.answer) b.classList.add("correct");
    });

    showToast("Not yet — try again.");

    // Re-enable options for retry (still locked)
    setTimeout(() => {
      questionBox.querySelectorAll(".opt").forEach(b => {
        b.disabled = false;
        b.classList.remove("wrong"); // keep correct highlight subtle
      });
      // remove the auto-highlight if you prefer:
      questionBox.querySelectorAll(".opt.correct").forEach(b => {
        if(Number(b.dataset.choice) !== q.answer) b.classList.remove("correct");
      });
    }, 450);
  }
}

downloadBtn.addEventListener("click", downloadCertificatePDF);

// Certificate PDF: looks like a real completion certificate
async function downloadCertificatePDF(){
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ orientation: "landscape", unit: "pt", format: "letter" });

  const name = (studentName || studentNameInput.value.trim() || "Student");
  const dateStr = new Date().toLocaleDateString(undefined, { year:"numeric", month:"long", day:"numeric" });

  // Optional evidence thumbnail (clean)
  const canvas = await html2canvas(captureArea, { scale: 2, backgroundColor: "#0b1220" });
  const imgData = canvas.toDataURL("image/png");

  const W = pdf.internal.pageSize.getWidth();
  const H = pdf.internal.pageSize.getHeight();

  // Background
  pdf.setFillColor(9, 15, 30);
  pdf.rect(0, 0, W, H, "F");

  // Border frame
  pdf.setDrawColor(102, 255, 209);
  pdf.setLineWidth(2);
  pdf.roundedRect(28, 28, W - 56, H - 56, 18, 18);

  pdf.setDrawColor(79, 140, 255);
  pdf.setLineWidth(1);
  pdf.roundedRect(44, 44, W - 88, H - 88, 14, 14);

  // Header
  pdf.setTextColor(255,255,255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(28);
  pdf.text("Certificate of Completion", W/2, 110, { align: "center" });

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(12);
  pdf.setTextColor(190,200,225);
  pdf.text("Timeline Mastery • Chinese Civil War", W/2, 138, { align: "center" });

  // Name
  pdf.setTextColor(255,255,255);
  pdf.setFont("helvetica","bold");
  pdf.setFontSize(34);
  pdf.text(name, W/2, 210, { align: "center" });

  pdf.setFont("helvetica","normal");
  pdf.setFontSize(12);
  pdf.setTextColor(190,200,225);
  pdf.text("has successfully completed the timeline reinforcement activity", W/2, 238, { align: "center" });

  // Stats row
  const statsY = 290;
  const boxW = 190, boxH = 74, gap = 14;
  const totalRowW = boxW*3 + gap*2;
  let x0 = (W - totalRowW)/2;

  function statBox(x, title, value){
    pdf.setDrawColor(255,255,255);
    pdf.setLineWidth(0.8);
    pdf.setDrawColor(255,255,255, 0.12);
    pdf.setFillColor(14, 26, 46);
    pdf.roundedRect(x, statsY, boxW, boxH, 12, 12, "F");
    pdf.setTextColor(190,200,225);
    pdf.setFontSize(11);
    pdf.text(title, x + boxW/2, statsY + 24, { align: "center" });
    pdf.setTextColor(255,255,255);
    pdf.setFont("helvetica","bold");
    pdf.setFontSize(20);
    pdf.text(String(value), x + boxW/2, statsY + 52, { align: "center" });
    pdf.setFont("helvetica","normal");
  }

  const acc = checksTotal ? Math.round((checksCorrect/checksTotal)*100) : 0;

  statBox(x0, "Events placed", `${progress}/${TOTAL}`);
  statBox(x0 + boxW + gap, "Check accuracy", `${acc}%`);
  statBox(x0 + (boxW + gap)*2, "Time", timeCount.textContent);

  // Evidence thumbnail (right corner, tasteful)
  const thumbW = 300;
  const thumbH = thumbW * (canvas.height / canvas.width);
  const thumbX = W - 44 - thumbW;
  const thumbY = H - 44 - thumbH;

  pdf.setFillColor(14, 26, 46);
  pdf.roundedRect(thumbX - 10, thumbY - 10, thumbW + 20, thumbH + 20, 14, 14, "F");
  pdf.addImage(imgData, "PNG", thumbX, thumbY, thumbW, thumbH, undefined, "FAST");

  // Footer / signature lines
  pdf.setTextColor(190,200,225);
  pdf.setFontSize(11);
  pdf.text(`Date: ${dateStr}`, 70, H - 92);

  pdf.setDrawColor(190,200,225);
  pdf.setLineWidth(0.8);
  pdf.line(70, H - 70, 300, H - 70);
  pdf.text("Teacher signature", 70, H - 52);

  pdf.line(340, H - 70, 560, H - 70);
  pdf.text("Class / Period", 340, H - 52);

  // Save
  pdf.save(`${name.replaceAll(" ","_")}_Timeline_Certificate.pdf`);
}

setProgressUI();
setAccuracyUI();
setGateUI();
