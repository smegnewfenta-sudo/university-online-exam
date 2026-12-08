const SUPABASE_URL = "https://dbjkvhowknislekabcgf.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_Tw4ly3qBpomzov-nyO5Sfg_rvWdOa2b";
const ADMIN_PASSWORD = "admin123"; // Change to your admin password

const hasSupabaseConfig =
  SUPABASE_URL.startsWith("http") && !SUPABASE_ANON_KEY.startsWith("YOUR_");
const supabaseClient = hasSupabaseConfig
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

const STORAGE_KEYS = {
  SETTINGS: "uoe_settings_v1",
  STUDENTS: "uoe_students_v1",
  QUESTIONS: "uoe_questions_v1",
  RESULTS: "uoe_results_v1"
};

const DEFAULT_SETTINGS = {
  title: "University Online Exam",
  duration: 15,
  shuffleQuestions: true,
  shuffleOptions: true
};

const DEFAULT_STUDENTS = [
  { id: 1, student_id: "UGR/1001/16", full_name: "Abebe Bikila", section: "CS - Sec 1" },
  { id: 2, student_id: "UGR/1002/16", full_name: "Selamawit Kebede", section: "CS - Sec 1" },
  { id: 3, student_id: "UGR/1003/16", full_name: "Dawit Tadesse", section: "IT - Sec 2" }
];

const DEFAULT_QUESTIONS = [
  {
    id: 1,
    question: "Which HTML tag is used to link an external CSS stylesheet?",
    options: ["<link>", "<style>", "<script>", "<css>"],
    correct_answer: "<link>"
  },
  {
    id: 2,
    question: "Which CSS property controls the text size?",
    options: ["font-size", "text-style", "font-weight", "text-size"],
    correct_answer: "font-size"
  },
  {
    id: 3,
    question: "Which method converts a JSON string into a JavaScript object?",
    options: ["JSON.parse()", "JSON.stringify()", "JSON.toObject()", "JSON.convert()"],
    correct_answer: "JSON.parse()"
  },
  {
    id: 4,
    question: "Which HTTP status code means 'Not Found'?",
    options: ["404", "200", "301", "500"],
    correct_answer: "404"
  },
  {
    id: 5,
    question: "Where does browser localStorage store data?",
    options: [
      "Locally in the user's browser",
      "On a remote SQL server",
      "Inside the CSS file",
      "In RAM only until tab closes"
    ],
    correct_answer: "Locally in the user's browser"
  }
];

let isAdminUnlocked = false;
let currentStudent = null;
let activeQuestions = [];
let timerInterval = null;
let remainingSeconds = 15 * 60;

let cachedSettings = { ...DEFAULT_SETTINGS };
let cachedStudents = [];
let cachedQuestions = [];
let cachedResults = [];

// DOM References
const headerExamTitle = document.getElementById("header-exam-title");
const headerExamMeta = document.getElementById("header-exam-meta");
const loginCardTitle = document.getElementById("login-card-title");
const loginCardDesc = document.getElementById("login-card-desc");

const btnStudentTab = document.getElementById("btn-student-tab");
const btnAdminTab = document.getElementById("btn-admin-tab");

const studentLoginCard = document.getElementById("student-login-card");
const examScreen = document.getElementById("exam-screen");
const resultScreen = document.getElementById("result-screen");
const adminAuthCard = document.getElementById("admin-auth-card");
const adminDashboard = document.getElementById("admin-dashboard");

const studentIdInput = document.getElementById("student-id-input");
const verifyStartBtn = document.getElementById("verify-start-btn");
const studentMsg = document.getElementById("student-msg");

const examStudentInfo = document.getElementById("exam-student-info");
const examStudentDept = document.getElementById("exam-student-dept");
const examTimer = document.getElementById("exam-timer");
const questionsList = document.getElementById("questions-list");
const submitExamBtn = document.getElementById("submit-exam-btn");

const resultStudentInfo = document.getElementById("result-student-info");
const resultScoreBox = document.getElementById("result-score-box");
const resultSaveMsg = document.getElementById("result-save-msg");
const backToLoginBtn = document.getElementById("back-to-login-btn");

const adminPasswordInput = document.getElementById("admin-password-input");
const adminLoginBtn = document.getElementById("admin-login-btn");
const adminAuthMsg = document.getElementById("admin-auth-msg");
const adminLogoutBtn = document.getElementById("admin-logout-btn");

// Settings Elements
const settingExamTitle = document.getElementById("setting-exam-title");
const settingDuration = document.getElementById("setting-duration");
const settingShuffleQuestions = document.getElementById("setting-shuffle-questions");
const settingShuffleOptions = document.getElementById("setting-shuffle-options");
const saveSettingsBtn = document.getElementById("save-settings-btn");
const settingsMsg = document.getElementById("settings-msg");

// Student Management Elements
const studentsCountTitle = document.getElementById("students-count-title");
const clearStudentsBtn = document.getElementById("clear-students-btn");
const regStudentId = document.getElementById("reg-student-id");
const regStudentName = document.getElementById("reg-student-name");
const regStudentDept = document.getElementById("reg-student-dept");
const saveStudentBtn = document.getElementById("save-student-btn");
const studentRegMsg = document.getElementById("student-reg-msg");
const bulkStudentsInput = document.getElementById("bulk-students-input");
const bulkImportBtn = document.getElementById("bulk-import-btn");
const bulkMsg = document.getElementById("bulk-msg");
const registeredStudentsList = document.getElementById("registered-students-list");

// Question Management Elements
const qTextInput = document.getElementById("q-text-input");
const qOptA = document.getElementById("q-opt-a");
const qOptB = document.getElementById("q-opt-b");
const qOptC = document.getElementById("q-opt-c");
const qOptD = document.getElementById("q-opt-d");
const qCorrectSelect = document.getElementById("q-correct-select");
const addQuestionBtn = document.getElementById("add-question-btn");
const questionMsg = document.getElementById("question-msg");
const questionBankTitle = document.getElementById("question-bank-title");
const questionBankList = document.getElementById("question-bank-list");

// Results Elements
const resultsCountTitle = document.getElementById("results-count-title");
const exportCsvBtn = document.getElementById("export-csv-btn");
const clearScoresBtn = document.getElementById("clear-scores-btn");
const searchResultsInput = document.getElementById("search-results-input");
const resultsList = document.getElementById("results-list");

function setMsg(el, text, type = "") {
  el.textContent = text;
  el.className = `msg ${type}`.trim();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Local Storage Initialization
function initLocalData() {
  const savedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
  cachedSettings = savedSettings ? JSON.parse(savedSettings) : { ...DEFAULT_SETTINGS };

  const savedStudents = localStorage.getItem(STORAGE_KEYS.STUDENTS);
  cachedStudents = savedStudents ? JSON.parse(savedStudents) : [...DEFAULT_STUDENTS];
  if (!savedStudents) localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(cachedStudents));

  const savedQuestions = localStorage.getItem(STORAGE_KEYS.QUESTIONS);
  cachedQuestions = savedQuestions ? JSON.parse(savedQuestions) : [...DEFAULT_QUESTIONS];
  if (!savedQuestions) localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(cachedQuestions));

  const savedResults = localStorage.getItem(STORAGE_KEYS.RESULTS);
  cachedResults = savedResults ? JSON.parse(savedResults) : [];
}

function applySettingsToUI() {
  headerExamTitle.textContent = cachedSettings.title;
  const shuffleText =
    cachedSettings.shuffleQuestions || cachedSettings.shuffleOptions ? "ON" : "OFF";
  const storageLabel = supabaseClient ? "Supabase Cloud" : "Local Storage";
  headerExamMeta.textContent = `Duration: ${cachedSettings.duration} min • Shuffle: ${shuffleText} • ${storageLabel}`;

  loginCardTitle.textContent = `${cachedSettings.title} — Student Login`;
  loginCardDesc.textContent = `Enter your registered Student ID to start the ${cachedSettings.duration}-minute exam.`;

  settingExamTitle.value = cachedSettings.title;
  settingDuration.value = cachedSettings.duration;
  settingShuffleQuestions.checked = cachedSettings.shuffleQuestions;
  settingShuffleOptions.checked = cachedSettings.shuffleOptions;
}

async function loadAllData() {
  initLocalData();

  if (supabaseClient) {
    const [stRes, qRes, rRes] = await Promise.all([
      supabaseClient.from("students").select("*").order("id", { ascending: true }),
      supabaseClient.from("questions").select("*").order("id", { ascending: true }),
      supabaseClient.from("results").select("*").order("id", { ascending: false })
    ]);

    if (!stRes.error && stRes.data) cachedStudents = stRes.data;
    if (!qRes.error && qRes.data) {
      cachedQuestions = qRes.data.map((q) => ({
        id: q.id,
        question: q.question,
        options: Array.isArray(q.options) ? q.options : JSON.parse(q.options),
        correct_answer: q.correct_answer
      }));
    }
    if (!rRes.error && rRes.data) cachedResults = rRes.data;
  }

  applySettingsToUI();
  renderStudents();
  renderQuestions();
  renderResults();
}

// Check if a student has already taken the exam
async function getExistingExamResult(studentId) {
  const normalizedId = String(studentId || "").trim().toUpperCase();
  if (!normalizedId) return null;

  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from("results")
      .select("id, student_id, full_name, score, total_questions")
      .ilike("student_id", normalizedId)
      .limit(1);

    if (!error && Array.isArray(data) && data.length > 0) {
      return data[0];
    }
  }

  return (
    cachedResults.find((r) => String(r.student_id || "").trim().toUpperCase() === normalizedId) ||
    null
  );
}

// Role Switching
function switchRole(role) {
  if (role === "student") {
    btnStudentTab.classList.add("active");
    btnAdminTab.classList.remove("active");
    adminAuthCard.classList.add("hidden");
    adminDashboard.classList.add("hidden");

    if (!examScreen.classList.contains("hidden") || !resultScreen.classList.contains("hidden")) {
      return;
    }
    studentLoginCard.classList.remove("hidden");
  } else {
    btnAdminTab.classList.add("active");
    btnStudentTab.classList.remove("active");
    studentLoginCard.classList.add("hidden");
    examScreen.classList.add("hidden");
    resultScreen.classList.add("hidden");

    if (isAdminUnlocked) {
      adminAuthCard.classList.add("hidden");
      adminDashboard.classList.remove("hidden");
      loadAllData();
    } else {
      adminDashboard.classList.add("hidden");
      adminAuthCard.classList.remove("hidden");
      adminPasswordInput.value = "";
    }
  }
}

btnStudentTab.addEventListener("click", () => switchRole("student"));
btnAdminTab.addEventListener("click", () => switchRole("admin"));

// Admin Password Auth
adminLoginBtn.addEventListener("click", () => {
  if (adminPasswordInput.value !== ADMIN_PASSWORD) {
    setMsg(adminAuthMsg, "Incorrect Admin password.", "error");
    return;
  }
  isAdminUnlocked = true;
  adminAuthMsg.textContent = "";
  adminAuthCard.classList.add("hidden");
  adminDashboard.classList.remove("hidden");
  loadAllData();
});

adminLogoutBtn.addEventListener("click", () => {
  isAdminUnlocked = false;
  adminDashboard.classList.add("hidden");
  adminAuthCard.classList.remove("hidden");
  adminPasswordInput.value = "";
});

// 1. Save Exam Settings
saveSettingsBtn.addEventListener("click", () => {
  const title = settingExamTitle.value.trim() || "University Online Exam";
  const duration = Math.max(1, parseInt(settingDuration.value, 10) || 15);
  cachedSettings = {
    title,
    duration,
    shuffleQuestions: settingShuffleQuestions.checked,
    shuffleOptions: settingShuffleOptions.checked
  };
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(cachedSettings));
  applySettingsToUI();
  setMsg(settingsMsg, "Exam settings saved.", "success");
});

// 2. Registered Students Database
function renderStudents() {
  studentsCountTitle.textContent = `Registered Students Database (${cachedStudents.length})`;
  if (!cachedStudents.length) {
    registeredStudentsList.innerHTML = `<p class="muted">No students registered yet.</p>`;
    return;
  }

  registeredStudentsList.innerHTML = cachedStudents
    .map(
      (s) => `
      <div class="sub-card">
        <div>
          <div class="sub-card-title">${escapeHtml(s.student_id)} — ${escapeHtml(s.full_name)}</div>
          <div class="sub-card-meta">${escapeHtml(s.section || "General")}</div>
        </div>
        <button class="danger-sm-btn" type="button" onclick="removeStudent('${escapeHtml(s.student_id)}')">Remove</button>
      </div>
    `
    )
    .join("");
}

saveStudentBtn.addEventListener("click", async () => {
  const studentId = regStudentId.value.trim().toUpperCase();
  const fullName = regStudentName.value.trim();
  const section = regStudentDept.value.trim();

  if (!studentId || !fullName) {
    setMsg(studentRegMsg, "Student ID and Full Name are required.", "error");
    return;
  }

  if (cachedStudents.some((s) => s.student_id.toUpperCase() === studentId)) {
    setMsg(studentRegMsg, "This Student ID is already registered.", "error");
    return;
  }

  if (supabaseClient) {
    const { error } = await supabaseClient
      .from("students")
      .insert([{ student_id: studentId, full_name: fullName, section }]);
    if (error) {
      setMsg(studentRegMsg, error.message, "error");
      return;
    }
    await loadAllData();
  } else {
    cachedStudents.push({ id: Date.now(), student_id: studentId, full_name: fullName, section });
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(cachedStudents));
    renderStudents();
  }

  regStudentId.value = "";
  regStudentName.value = "";
  regStudentDept.value = "";
  setMsg(studentRegMsg, `Saved ${studentId} to database.`, "success");
});

bulkImportBtn.addEventListener("click", async () => {
  const lines = bulkStudentsInput.value
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (!lines.length) {
    setMsg(bulkMsg, "Paste at least one student line to import.", "error");
    return;
  }

  const newRecords = [];
  lines.forEach((line) => {
    const parts = line.split(",").map((p) => p.trim());
    if (parts.length >= 2 && parts[0] && parts[1]) {
      const sid = parts[0].toUpperCase();
      const exists =
        cachedStudents.some((s) => s.student_id.toUpperCase() === sid) ||
        newRecords.some((n) => n.student_id === sid);
      if (!exists) {
        newRecords.push({
          id: Date.now() + Math.random(),
          student_id: sid,
          full_name: parts[1],
          section: parts[2] || ""
        });
      }
    }
  });

  if (!newRecords.length) {
    setMsg(bulkMsg, "No new valid students found to import.", "error");
    return;
  }

  if (supabaseClient) {
    const payload = newRecords.map(({ student_id, full_name, section }) => ({
      student_id,
      full_name,
      section
    }));
    const { error } = await supabaseClient.from("students").insert(payload);
    if (error) {
      setMsg(bulkMsg, error.message, "error");
      return;
    }
    await loadAllData();
  } else {
    cachedStudents.push(...newRecords);
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(cachedStudents));
    renderStudents();
  }

  bulkStudentsInput.value = "";
  setMsg(bulkMsg, `Imported ${newRecords.length} student(s).`, "success");
});

window.removeStudent = async function (studentId) {
  if (supabaseClient) {
    await supabaseClient.from("students").delete().eq("student_id", studentId);
    await loadAllData();
  } else {
    cachedStudents = cachedStudents.filter((s) => s.student_id !== studentId);
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(cachedStudents));
    renderStudents();
  }
};

clearStudentsBtn.addEventListener("click", async () => {
  if (!confirm("Remove all registered students?")) return;
  if (supabaseClient) {
    await supabaseClient.from("students").delete().neq("id", 0);
    await loadAllData();
  } else {
    cachedStudents = [];
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(cachedStudents));
    renderStudents();
  }
});

// 3. Question Bank Management
function renderQuestions() {
  questionBankTitle.textContent = `Question Bank (${cachedQuestions.length})`;
  if (!cachedQuestions.length) {
    questionBankList.innerHTML = `<p class="muted">No questions added yet.</p>`;
    return;
  }

  questionBankList.innerHTML = cachedQuestions
    .map(
      (q, idx) => `
      <div class="sub-card">
        <div>
          <div class="sub-card-title">${idx + 1}. ${escapeHtml(q.question)}</div>
          <div class="sub-card-meta">Answer: ${escapeHtml(q.correct_answer)}</div>
        </div>
        <button class="danger-sm-btn" type="button" onclick="deleteQuestion(${q.id})">Delete</button>
      </div>
    `
    )
    .join("");
}

addQuestionBtn.addEventListener("click", async () => {
  const question = qTextInput.value.trim();
  const optA = qOptA.value.trim();
  const optB = qOptB.value.trim();
  const optC = qOptC.value.trim();
  const optD = qOptD.value.trim();
  const correctKey = qCorrectSelect.value;

  if (!question || !optA || !optB || !optC || !optD) {
    setMsg(questionMsg, "Please fill in the question and all 4 options.", "error");
    return;
  }

  const options = [optA, optB, optC, optD];
  const answerMap = { A: optA, B: optB, C: optC, D: optD };
  const correct_answer = answerMap[correctKey];

  if (supabaseClient) {
    const { error } = await supabaseClient
      .from("questions")
      .insert([{ question, options, correct_answer }]);
    if (error) {
      setMsg(questionMsg, error.message, "error");
      return;
    }
    await loadAllData();
  } else {
    cachedQuestions.push({
      id: Date.now(),
      question,
      options,
      correct_answer
    });
    localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(cachedQuestions));
    renderQuestions();
  }

  qTextInput.value = "";
  qOptA.value = "";
  qOptB.value = "";
  qOptC.value = "";
  qOptD.value = "";
  qCorrectSelect.value = "A";
  setMsg(questionMsg, "Question added to Question Bank.", "success");
});

window.deleteQuestion = async function (id) {
  if (supabaseClient) {
    await supabaseClient.from("questions").delete().eq("id", id);
    await loadAllData();
  } else {
    cachedQuestions = cachedQuestions.filter((q) => q.id !== id);
    localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(cachedQuestions));
    renderQuestions();
  }
};

// 4. Student Results & CSV Export
function renderResults() {
  const query = searchResultsInput.value.trim().toLowerCase();
  const filtered = cachedResults.filter(
    (r) =>
      r.full_name.toLowerCase().includes(query) ||
      r.student_id.toLowerCase().includes(query)
  );

  resultsCountTitle.textContent = `Student Results (${cachedResults.length})`;
  if (!filtered.length) {
    resultsList.innerHTML = `<p class="muted">No exam submissions yet.</p>`;
    return;
  }

  resultsList.innerHTML = filtered
    .map(
      (r) => `
      <div class="sub-card">
        <div>
          <div class="sub-card-title">${escapeHtml(r.student_id)} — ${escapeHtml(r.full_name)}</div>
          <div class="sub-card-meta">Score: ${r.score} / ${r.total_questions}</div>
        </div>
      </div>
    `
    )
    .join("");
}

searchResultsInput.addEventListener("input", renderResults);

exportCsvBtn.addEventListener("click", () => {
  if (!cachedResults.length) {
    alert("No student results to export.");
    return;
  }
  const rows = [
    ["Student ID", "Full Name", "Score", "Total Questions"],
    ...cachedResults.map((r) => [r.student_id, r.full_name, r.score, r.total_questions])
  ];
  const csvContent = rows
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "student_exam_results.csv";
  link.click();
});

clearScoresBtn.addEventListener("click", async () => {
  if (!confirm("Clear all student exam scores?")) return;
  if (supabaseClient) {
    await supabaseClient.from("results").delete().neq("id", 0);
    await loadAllData();
  } else {
    cachedResults = [];
    localStorage.setItem(STORAGE_KEYS.RESULTS, JSON.stringify(cachedResults));
    renderResults();
  }
});

// 5. Student Exam Flow
verifyStartBtn.addEventListener("click", async () => {
  const enteredId = studentIdInput.value.trim().toUpperCase();
  if (!enteredId) {
    setMsg(studentMsg, "Please enter your Registered Student ID.", "error");
    return;
  }

  verifyStartBtn.disabled = true;
  setMsg(studentMsg, "Verifying Student ID and exam status...", "");

  try {
    await loadAllData();

    const student = cachedStudents.find((s) => s.student_id.toUpperCase() === enteredId);
    if (!student) {
      setMsg(studentMsg, "Student ID not found. Contact your Instructor / Admin.", "error");
      return;
    }

    const alreadyTaken = await getExistingExamResult(student.student_id);
    if (alreadyTaken) {
      setMsg(
        studentMsg,
        `You have already completed this exam (Score: ${alreadyTaken.score} / ${alreadyTaken.total_questions}). Retaking is not allowed.`,
        "error"
      );
      return;
    }

    if (!cachedQuestions.length) {
      setMsg(studentMsg, "No exam questions available yet.", "error");
      return;
    }

    currentStudent = student;
    studentMsg.textContent = "";
    startExam();
  } finally {
    verifyStartBtn.disabled = false;
  }
});

function startExam() {
  const baseQuestions = cachedSettings.shuffleQuestions
    ? shuffleArray(cachedQuestions)
    : [...cachedQuestions];

  activeQuestions = baseQuestions.map((q) => ({
    ...q,
    displayOptions: cachedSettings.shuffleOptions ? shuffleArray(q.options) : [...q.options]
  }));

  questionsList.innerHTML = activeQuestions
    .map(
      (q, idx) => `
      <div class="question-box">
        <div class="question-text">${idx + 1}. ${escapeHtml(q.question)}</div>
        ${q.displayOptions
          .map(
            (opt) => `
            <label class="option-label">
              <input type="radio" name="q_${q.id}" value="${escapeHtml(opt)}" />
              <span>${escapeHtml(opt)}</span>
            </label>
          `
          )
          .join("")}
      </div>
    `
    )
    .join("");

  examStudentInfo.textContent = `${currentStudent.full_name} (${currentStudent.student_id})`;
  examStudentDept.textContent = currentStudent.section || "";

  studentLoginCard.classList.add("hidden");
  resultScreen.classList.add("hidden");
  examScreen.classList.remove("hidden");

  remainingSeconds = cachedSettings.duration * 60;
  updateTimerDisplay();
  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    remainingSeconds -= 1;
    updateTimerDisplay();
    if (remainingSeconds <= 0) {
      clearInterval(timerInterval);
      finishExam();
    }
  }, 1000);
}

function updateTimerDisplay() {
  const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
  const secs = String(remainingSeconds % 60).padStart(2, "0");
  examTimer.textContent = `${mins}:${secs}`;
}

submitExamBtn.addEventListener("click", () => {
  clearInterval(timerInterval);
  finishExam();
});

async function finishExam() {
  if (!currentStudent) return;

  let score = 0;
  activeQuestions.forEach((q) => {
    const selected = document.querySelector(`input[name="q_${q.id}"]:checked`);
    if (selected && selected.value === q.correct_answer) {
      score += 1;
    }
  });

  const finishedStudent = currentStudent;
  currentStudent = null;

  examScreen.classList.add("hidden");
  resultScreen.classList.remove("hidden");

  resultStudentInfo.textContent = `${finishedStudent.full_name} — ${finishedStudent.student_id}`;
  resultScoreBox.textContent = `Score: ${score} / ${activeQuestions.length}`;

  const existing = await getExistingExamResult(finishedStudent.student_id);
  if (existing) {
    setMsg(resultSaveMsg, "Exam already recorded. Duplicate submission prevented.", "success");
    return;
  }

  const resultRecord = {
    id: Date.now(),
    student_id: finishedStudent.student_id,
    full_name: finishedStudent.full_name,
    score,
    total_questions: activeQuestions.length
  };

  if (supabaseClient) {
    const { error } = await supabaseClient.from("results").insert([
      {
        student_id: resultRecord.student_id,
        full_name: resultRecord.full_name,
        score: resultRecord.score,
        total_questions: resultRecord.total_questions
      }
    ]);
    if (error) {
      setMsg(resultSaveMsg, `Cloud save failed: ${error.message}`, "error");
    } else {
      cachedResults.unshift(resultRecord);
      setMsg(resultSaveMsg, "Result saved to Supabase Cloud.", "success");
    }
  } else {
    cachedResults.unshift(resultRecord);
    localStorage.setItem(STORAGE_KEYS.RESULTS, JSON.stringify(cachedResults));
    setMsg(resultSaveMsg, "Result saved locally.", "success");
  }
}

backToLoginBtn.addEventListener("click", () => {
  studentIdInput.value = "";
  currentStudent = null;
  resultScreen.classList.add("hidden");
  studentLoginCard.classList.remove("hidden");
});

// Boot
loadAllData();
