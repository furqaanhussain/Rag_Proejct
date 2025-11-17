// === CONFIG ===
const backendURL = "http://localhost:8000";

// Optional sounds (if you add mp3 files)
// const sClick = document.getElementById("s-click");
// const sSuccess = document.getElementById("s-success");
// const sError = document.getElementById("s-error");

// === DOM ELEMENTS ===
const uploadBtn = document.getElementById("uploadBtn");
const indexBtn = document.getElementById("indexBtn");
const askBtn = document.getElementById("askBtn");

const uploadStatus = document.getElementById("upload-status");
const indexStatus = document.getElementById("index-status");
const qaStatus = document.getElementById("qa-status");

const answerContainer = document.getElementById("answer-container");
const answerEl = document.getElementById("answer");
const chunkTextEl = document.getElementById("chunk-text");
const toastEl = document.getElementById("toast");
const preloader = document.getElementById("preloader");

// === HELPER FUNCTIONS ===
function showToast(msg, isError = false) {
  toastEl.textContent = msg;
  toastEl.classList.toggle("error", isError);
  toastEl.classList.add("show");
  setTimeout(() => {
    toastEl.classList.remove("show");
  }, 2500);
}

function setStatus(el, msg, type = "normal") {
  el.textContent = msg || "";
  el.classList.remove("ok", "err");
  if (type === "ok") el.classList.add("ok");
  if (type === "err") el.classList.add("err");
}

function play(sound) {
  if (!sound) return;
  try { sound.currentTime = 0; sound.play(); } catch (e) {}
}

// Typewriter effect for answer
async function typeWriter(element, text, delay = 18) {
  element.textContent = "";
  for (let i = 0; i < text.length; i++) {
    element.textContent += text[i];
    await new Promise((res) => setTimeout(res, delay));
  }
}

// === ACTIONS ===

// 1) Upload PDF
async function uploadPDF() {
  const fileInput = document.getElementById("pdf");
  const file = fileInput.files[0];
  if (!file) {
    showToast("Select a PDF before uploading.", true);
    return;
  }

  uploadBtn.disabled = true;
  setStatus(uploadStatus, "Uploading to local backend...", "normal");

  try {
    // play(sClick);
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`${backendURL}/upload-pdf`, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) throw new Error("Upload failed");

    const data = await res.json();
    setStatus(uploadStatus, "Uploaded Successfully ✔", "ok");
    showToast("PDF uploaded to the RAG engine.");
    // play(sSuccess);
  } catch (err) {
    console.error(err);
    setStatus(uploadStatus, "Upload failed.", "err");
    showToast("Upload failed. Check backend.", true);
    // play(sError);
  } finally {
    uploadBtn.disabled = false;
  }
}

// 2) Build Index
async function buildIndex() {
  indexBtn.disabled = true;
  setStatus(indexStatus, "Synthesizing FAISS index", "normal");
  indexStatus.classList.add("dots");

  try {
    // play(sClick);
    const res = await fetch(`${backendURL}/build-index`, {
      method: "POST",
    });
    indexStatus.classList.remove("dots");

    if (!res.ok) throw new Error("Index build failed");
    const data = await res.json();
    setStatus(
      indexStatus,
      `Index built with ${data.chunks} chunks ✔`,
      "ok"
    );
    showToast("Vector index built successfully.");
    // play(sSuccess);
  } catch (err) {
    console.error(err);
    indexStatus.classList.remove("dots");
    setStatus(indexStatus, "Index build failed.", "err");
    showToast("Failed to build index. Make sure PDF is uploaded.", true);
    // play(sError);
  } finally {
    indexBtn.disabled = false;
  }
}

// 3) Ask Question
async function askQuestion() {
  const q = document.getElementById("question").value.trim();
  if (!q) {
    showToast("Type a question before querying.", true);
    return;
  }

  askBtn.disabled = true;
  setStatus(qaStatus, "Querying local Nexus...", "normal");
  qaStatus.classList.add("dots");
  answerContainer.style.display = "none";

  try {
    // play(sClick);
    const res = await fetch(
      `${backendURL}/ask?question=` + encodeURIComponent(q)
    );
    qaStatus.classList.remove("dots");

    if (!res.ok) throw new Error("Query failed");
    const data = await res.json();

    answerContainer.style.display = "block";
    chunkTextEl.textContent = data.chunk || "";

    await typeWriter(answerEl, data.answer || "No answer returned.");
    setStatus(qaStatus, "Response generated ✔", "ok");
    showToast("Answer generated using local RAG.");
    // play(sSuccess);
  } catch (err) {
    console.error(err);
    qaStatus.classList.remove("dots");
    setStatus(qaStatus, "Query failed.", "err");
    showToast("Query failed. Make sure index is built.", true);
    // play(sError);
  } finally {
    askBtn.disabled = false;
  }
}

// === EVENT LISTENERS ===
uploadBtn.addEventListener("click", uploadPDF);
indexBtn.addEventListener("click", buildIndex);
askBtn.addEventListener("click", askQuestion);

// Enter key submits question
document.getElementById("question").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
    askQuestion();
  }
});

// Preloader hide after window load
window.addEventListener("load", () => {
  setTimeout(() => {
    preloader.classList.add("hidden");
  }, 800);
});
