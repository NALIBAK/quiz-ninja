// Content script - runs on Moodle quiz pages

let ninjaPanel = null;
let isRunning = false;
let questionResults = [];

// Inject the floating panel
function injectPanel() {
  if (document.getElementById('quiz-ninja-panel')) return;

  const panel = document.createElement('div');
  panel.id = 'quiz-ninja-panel';
  panel.innerHTML = `
    <div id="qn-header">
      <span id="qn-logo">🥷 Quiz Ninja</span>
      <div id="qn-header-btns">
        <button id="qn-minimize">−</button>
        <button id="qn-close">×</button>
      </div>
    </div>
    <div id="qn-body">
      <div id="qn-status">Ready. Click "Solve Quiz" to begin.</div>
      <div id="qn-progress-bar"><div id="qn-progress-fill"></div></div>
      <div id="qn-results"></div>
      <div id="qn-actions">
        <button id="qn-solve-btn">⚡ Solve Quiz</button>
        <button id="qn-fill-btn" style="display:none">✅ Fill Answers</button>
        <button id="qn-stop-btn" style="display:none">⛔ Stop</button>
      </div>
      <div id="qn-options-toggle" onclick="document.getElementById('qn-opts').style.display=document.getElementById('qn-opts').style.display==='none'?'block':'none'">⚙️ Settings</div>
      <div id="qn-opts" style="display:none">
        <label>Provider:</label>
        <select id="qn-provider">
          <option value="openrouter">OpenRouter (Gemini Flash Free)</option>
          <option value="gemini">Google Gemini</option>
          <option value="groq">Groq (Llama3 Free)</option>
        </select>
        <label>API Key:</label>
        <input id="qn-apikey" type="password" placeholder="Paste API key here..." />
        <div id="qn-key-links">
          <a href="https://openrouter.ai/keys" target="_blank">Get OpenRouter key</a> |
          <a href="https://aistudio.google.com/app/apikey" target="_blank">Get Gemini key</a> |
          <a href="https://console.groq.com/keys" target="_blank">Get Groq key</a>
        </div>
        <button id="qn-save-settings">💾 Save</button>
        <label style="margin-top:8px;display:flex;align-items:center;gap:6px;">
          <input type="checkbox" id="qn-auto-submit"> Auto-submit after filling
        </label>
        <label style="display:flex;align-items:center;gap:6px;">
          <input type="checkbox" id="qn-autopilot"> 🚀 Auto-Pilot (Solve all pages to end)
        </label>
        <label style="display:flex;align-items:center;gap:6px;">
          <input type="checkbox" id="qn-use-search" checked> Use web search to aid answers
        </label>
      </div>
    </div>
  `;

  const style = document.createElement('style');
  style.textContent = `
    #quiz-ninja-panel {
      position: fixed;
      top: 80px;
      right: 20px;
      width: 320px;
      background: #0f0f14;
      border: 1px solid #2a2a3e;
      border-radius: 12px;
      z-index: 999999;
      font-family: 'Segoe UI', system-ui, sans-serif;
      font-size: 13px;
      color: #e0e0f0;
      box-shadow: 0 8px 32px rgba(0,0,0,0.6), 0 0 0 1px rgba(100,80,255,0.15);
      transition: all 0.3s ease;
      overflow: hidden;
      user-select: none;
    }
    #qn-header {
      background: linear-gradient(135deg, #1a1a2e, #16213e);
      padding: 10px 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      cursor: move;
      border-bottom: 1px solid #2a2a3e;
    }
    #qn-logo { font-weight: 700; font-size: 14px; letter-spacing: 0.5px; color: #a78bfa; }
    #qn-header-btns button {
      background: none;
      border: 1px solid #3a3a5e;
      color: #888;
      width: 22px;
      height: 22px;
      border-radius: 4px;
      cursor: pointer;
      margin-left: 4px;
      font-size: 14px;
      line-height: 1;
      transition: all 0.2s;
    }
    #qn-header-btns button:hover { background: #2a2a4e; color: #fff; }
    #qn-body { padding: 12px; max-height: 500px; overflow-y: auto; }
    #qn-body::-webkit-scrollbar { width: 4px; }
    #qn-body::-webkit-scrollbar-thumb { background: #3a3a5e; border-radius: 2px; }
    #qn-status {
      background: #1a1a2e;
      border: 1px solid #2a2a3e;
      border-radius: 8px;
      padding: 8px 10px;
      font-size: 12px;
      color: #94a3b8;
      margin-bottom: 8px;
      min-height: 32px;
    }
    #qn-progress-bar {
      height: 4px;
      background: #1a1a2e;
      border-radius: 2px;
      margin-bottom: 10px;
      overflow: hidden;
    }
    #qn-progress-fill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #6366f1, #a78bfa);
      border-radius: 2px;
      transition: width 0.4s ease;
    }
    #qn-results { margin-bottom: 10px; }
    .qn-result-item {
      background: #1a1a2e;
      border: 1px solid #2a2a3e;
      border-radius: 8px;
      padding: 8px 10px;
      margin-bottom: 6px;
      font-size: 12px;
      animation: qn-fadein 0.3s ease;
    }
    @keyframes qn-fadein { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
    .qn-result-item .qn-q { color: #94a3b8; margin-bottom: 4px; font-size: 11px; }
    .qn-result-item .qn-a { color: #a78bfa; font-weight: 600; }
    .qn-result-item.qn-success { border-color: #22c55e44; }
    .qn-result-item.qn-error { border-color: #ef444444; }
    .qn-result-item .qn-status-icon { float: right; }
    #qn-actions { display: flex; gap: 6px; margin-bottom: 8px; flex-wrap: wrap; }
    #qn-actions button {
      flex: 1;
      padding: 8px 6px;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      font-size: 12px;
      font-weight: 600;
      transition: all 0.2s;
    }
    #qn-solve-btn { background: linear-gradient(135deg, #6366f1, #7c3aed); color: #fff; }
    #qn-solve-btn:hover { background: linear-gradient(135deg, #4f46e5, #6d28d9); transform: translateY(-1px); }
    #qn-fill-btn { background: linear-gradient(135deg, #059669, #047857); color: #fff; }
    #qn-fill-btn:hover { transform: translateY(-1px); }
    #qn-stop-btn { background: linear-gradient(135deg, #dc2626, #991b1b); color: #fff; }
    #qn-options-toggle {
      font-size: 11px;
      color: #6366f1;
      cursor: pointer;
      text-align: center;
      padding: 4px;
      border-radius: 4px;
    }
    #qn-options-toggle:hover { background: #1a1a2e; }
    #qn-opts { margin-top: 8px; border-top: 1px solid #2a2a3e; padding-top: 10px; }
    #qn-opts label { display: block; color: #94a3b8; font-size: 11px; margin: 6px 0 3px; }
    #qn-opts select, #qn-opts input[type="password"] {
      width: 100%;
      background: #0f0f1a;
      border: 1px solid #2a2a3e;
      color: #e0e0f0;
      border-radius: 6px;
      padding: 6px 8px;
      font-size: 12px;
      box-sizing: border-box;
    }
    #qn-opts select:focus, #qn-opts input:focus { outline: none; border-color: #6366f1; }
    #qn-key-links { font-size: 10px; margin-top: 4px; }
    #qn-key-links a { color: #6366f1; text-decoration: none; }
    #qn-key-links a:hover { text-decoration: underline; }
    #qn-save-settings {
      background: #2a2a4e;
      border: 1px solid #3a3a6e;
      color: #a78bfa;
      padding: 5px 12px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 11px;
      margin-top: 8px;
    }
    #qn-save-settings:hover { background: #3a3a6e; }
    #quiz-ninja-panel.minimized #qn-body { display: none; }
  `;

  document.head.appendChild(style);
  document.body.appendChild(panel);
  ninjaPanel = panel;

  // Load saved settings
  chrome.storage.local.get(['qn_apikey', 'qn_provider', 'qn_auto_submit', 'qn_use_search', 'qn_autopilot'], (data) => {
    if (data.qn_apikey) document.getElementById('qn-apikey').value = data.qn_apikey;
    if (data.qn_provider) document.getElementById('qn-provider').value = data.qn_provider;
    if (data.qn_auto_submit !== undefined) document.getElementById('qn-auto-submit').checked = data.qn_auto_submit;
    if (data.qn_use_search !== undefined) document.getElementById('qn-use-search').checked = data.qn_use_search;
    if (data.qn_autopilot !== undefined) {
      document.getElementById('qn-autopilot').checked = data.qn_autopilot;
      if (data.qn_autopilot) setTimeout(() => document.getElementById('qn-solve-btn').click(), 1000);
    }
  });

  // Event listeners
  document.getElementById('qn-save-settings').addEventListener('click', saveSettings);
  document.getElementById('qn-solve-btn').addEventListener('click', startSolving);
  document.getElementById('qn-fill-btn').addEventListener('click', fillAnswers);
  document.getElementById('qn-stop-btn').addEventListener('click', stopSolving);
  document.getElementById('qn-minimize').addEventListener('click', () => panel.classList.toggle('minimized'));
  document.getElementById('qn-close').addEventListener('click', () => panel.remove());

  // Make draggable
  makeDraggable(panel, document.getElementById('qn-header'));
}

function makeDraggable(el, handle) {
  let ox = 0, oy = 0, mx = 0, my = 0;
  handle.onmousedown = (e) => {
    e.preventDefault();
    ox = e.clientX; oy = e.clientY;
    document.onmouseup = () => { document.onmouseup = null; document.onmousemove = null; };
    document.onmousemove = (e2) => {
      mx = ox - e2.clientX; my = oy - e2.clientY;
      ox = e2.clientX; oy = e2.clientY;
      el.style.top = (el.offsetTop - my) + 'px';
      el.style.left = (el.offsetLeft - mx) + 'px';
      el.style.right = 'auto';
    };
  };
}

function saveSettings() {
  const apiKey = document.getElementById('qn-apikey').value.trim();
  const provider = document.getElementById('qn-provider').value;
  const autoSubmit = document.getElementById('qn-auto-submit').checked;
  const useSearch = document.getElementById('qn-use-search').checked;
  const autoPilot = document.getElementById('qn-autopilot').checked;
  chrome.storage.local.set({ qn_apikey: apiKey, qn_provider: provider, qn_auto_submit: autoSubmit, qn_use_search: useSearch, qn_autopilot: autoPilot });
  setStatus('✅ Settings saved!');
}

function setStatus(msg) {
  document.getElementById('qn-status').textContent = msg;
}

function setProgress(pct) {
  document.getElementById('qn-progress-fill').style.width = pct + '%';
}

// Extract all questions from the Moodle quiz page
function extractQuestions() {
  const questions = [];

  // Moodle quiz question containers
  const qContainers = document.querySelectorAll('.que, [class*="question"], .formulation');

  if (qContainers.length === 0) {
    // Fallback: try generic approach
    return extractQuestionsGeneric();
  }

  qContainers.forEach((container, idx) => {
    const q = extractSingleQuestion(container, idx);
    if (q) questions.push(q);
  });

  return questions;
}

function extractSingleQuestion(container, idx) {
  // Skip non-question elements
  if (container.classList.contains('info') || container.classList.contains('grade')) return null;

  // Get question text
  const qTextEl = container.querySelector('.qtext, .formulation, [class*="questiontext"], p, .content');
  if (!qTextEl) return null;

  const questionText = qTextEl.innerText.trim();
  if (!questionText || questionText.length < 5) return null;

  // Determine question type and extract options
  const result = {
    index: idx,
    element: container,
    text: questionText,
    type: 'unknown',
    options: [],
    inputs: []
  };

  // Multiple choice (radio buttons)
  const radios = container.querySelectorAll('input[type="radio"]');
  if (radios.length > 0) {
    result.type = 'mcq';
    radios.forEach(radio => {
      const label = container.querySelector(`label[for="${radio.id}"]`) ||
                    radio.closest('label') ||
                    radio.parentElement;
      result.options.push({
        element: radio,
        text: label ? label.innerText.trim() : radio.value,
        value: radio.value
      });
    });
    return result;
  }

  // Checkboxes (multi-select)
  const checkboxes = container.querySelectorAll('input[type="checkbox"]');
  if (checkboxes.length > 0) {
    result.type = 'multi';
    checkboxes.forEach(cb => {
      const label = container.querySelector(`label[for="${cb.id}"]`) ||
                    cb.closest('label') ||
                    cb.parentElement;
      result.options.push({
        element: cb,
        text: label ? label.innerText.trim() : cb.value,
        value: cb.value
      });
    });
    return result;
  }

  // Select dropdown
  const selects = container.querySelectorAll('select');
  if (selects.length > 0) {
    result.type = 'select';
    selects.forEach(sel => {
      result.inputs.push(sel);
      Array.from(sel.options).forEach(opt => {
        if (opt.value && opt.value !== '0') {
          result.options.push({ text: opt.text, value: opt.value, element: opt });
        }
      });
    });
    return result;
  }

  // Text input
  const textInputs = container.querySelectorAll('input[type="text"], textarea');
  if (textInputs.length > 0) {
    result.type = 'text';
    result.inputs = Array.from(textInputs);
    return result;
  }

  // True/False
  const tfInputs = container.querySelectorAll('input[type="radio"]');
  if (tfInputs.length === 2) {
    result.type = 'truefalse';
    return result;
  }

  return result;
}

function extractQuestionsGeneric() {
  // Generic fallback for non-standard quiz pages
  const questions = [];
  const allText = document.querySelectorAll('p, h3, h4, .question-text');
  allText.forEach((el, i) => {
    const text = el.innerText.trim();
    if (text.length > 20 && (text.includes('?') || /^\d+\./.test(text))) {
      questions.push({ index: i, element: el, text, type: 'text', options: [], inputs: [] });
    }
  });
  return questions;
}

async function startSolving() {
  if (isRunning) return;
  isRunning = true;
  questionResults = [];

  const apiKey = document.getElementById('qn-apikey').value.trim();
  const provider = document.getElementById('qn-provider').value;
  const useSearch = document.getElementById('qn-use-search').checked;

  document.getElementById('qn-solve-btn').style.display = 'none';
  document.getElementById('qn-stop-btn').style.display = 'block';
  document.getElementById('qn-results').innerHTML = '';
  setProgress(0);

  const questions = extractQuestions();

  if (questions.length === 0) {
    setStatus('❌ No questions detected on this page.');
    stopSolving();
    return;
  }

  setStatus(`🔍 Found ${questions.length} question(s). Solving...`);

  for (let i = 0; i < questions.length; i++) {
    if (!isRunning) break;

    const q = questions[i];
    setStatus(`🤔 Solving Q${i + 1}/${questions.length}...`);
    setProgress(((i) / questions.length) * 100);

    try {
      let searchContext = '';
      if (useSearch) {
        const searchQuery = q.text.slice(0, 100);
        const searchRes = await chrome.runtime.sendMessage({
          type: 'WEB_SEARCH',
          query: searchQuery,
          apiKey
        });
        if (searchRes.success && searchRes.result !== 'No results found') {
          searchContext = `\n\nWeb search context: ${searchRes.result.slice(0, 300)}`;
        }
      }

      const fullQuestion = q.text + searchContext;
      const response = await chrome.runtime.sendMessage({
        type: 'ASK_AI',
        question: fullQuestion,
        options: q.options,
        apiKey,
        provider
      });

      if (response.success) {
        const answer = response.answer;
        q.aiAnswer = answer;
        questionResults.push({ question: q, answer, error: null });
        addResultCard(i, q.text, answer, true);
      } else {
        throw new Error(response.error);
      }
    } catch (err) {
      questionResults.push({ question: q, answer: null, error: err.message });
      addResultCard(i, q.text, `Error: ${err.message}`, false);
    }

    // Small delay between questions
    await sleep(800);
  }

  setProgress(100);
  setStatus(`✅ Done! ${questionResults.filter(r => !r.error).length}/${questions.length} answered. Click "Fill Answers".`);
  document.getElementById('qn-stop-btn').style.display = 'none';
  document.getElementById('qn-fill-btn').style.display = 'block';
  document.getElementById('qn-solve-btn').style.display = 'block';
  isRunning = false;

  chrome.storage.local.get('qn_autopilot', (data) => {
    if (data.qn_autopilot) document.getElementById('qn-fill-btn').click();
  });
}

function addResultCard(idx, questionText, answer, success) {
  const container = document.getElementById('qn-results');
  const card = document.createElement('div');
  card.className = `qn-result-item ${success ? 'qn-success' : 'qn-error'}`;
  card.innerHTML = `
    <div class="qn-q">Q${idx + 1}: ${questionText.slice(0, 80)}${questionText.length > 80 ? '...' : ''}</div>
    <div class="qn-a">${answer}</div>
    <span class="qn-status-icon">${success ? '✅' : '❌'}</span>
  `;
  container.appendChild(card);
  card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function fillAnswers() {
  if (!questionResults.length) return;

  let filled = 0;
  questionResults.forEach(({ question, answer }) => {
    if (!answer || !question) return;

    try {
      if (question.type === 'mcq' || question.type === 'truefalse') {
        fillMCQ(question, answer) && filled++;
      } else if (question.type === 'multi') {
        fillMulti(question, answer) && filled++;
      } else if (question.type === 'text') {
        fillText(question, answer) && filled++;
      } else if (question.type === 'select') {
        fillSelect(question, answer) && filled++;
      }
    } catch (e) {
      console.warn('Fill error:', e);
    }
  });

  setStatus(`✏️ Filled ${filled} answer(s) on the page!`);

  // Auto-submit if enabled
  chrome.storage.local.get(['qn_auto_submit', 'qn_autopilot'], (data) => {
    if (data.qn_auto_submit || data.qn_autopilot) {
      setTimeout(() => {
        const submitBtn = document.querySelector('input[type="submit"][value*="Submit"], button[type="submit"], input[type="submit"][name="next"], input[type="submit"][value*="Next"], .mod_quiz-next-nav');
        if (submitBtn) {
          submitBtn.click();
        }
      }, 1500);
    }
  });
}

function fillMCQ(question, answer) {
  const ansLower = answer.toLowerCase().trim();
  const ansNum = parseInt(answer.trim());

  // Try to match by number first
  if (!isNaN(ansNum) && ansNum >= 1 && ansNum <= question.options.length) {
    const opt = question.options[ansNum - 1];
    if (opt && opt.element) {
      opt.element.click();
      return true;
    }
  }

  // Try to match by text
  for (const opt of question.options) {
    const optLower = opt.text.toLowerCase();
    if (optLower.includes(ansLower) || ansLower.includes(optLower.slice(0, 10))) {
      opt.element.click();
      return true;
    }
  }

  // Try True/False specific
  if (ansLower.includes('true') || ansLower === 'yes') {
    const trueOpt = question.options.find(o => o.text.toLowerCase().includes('true'));
    if (trueOpt) { trueOpt.element.click(); return true; }
  }
  if (ansLower.includes('false') || ansLower === 'no') {
    const falseOpt = question.options.find(o => o.text.toLowerCase().includes('false'));
    if (falseOpt) { falseOpt.element.click(); return true; }
  }

  return false;
}

function fillMulti(question, answer) {
  // Parse comma-separated numbers or text
  const parts = answer.split(/[,;]/).map(p => p.trim());
  let filled = false;

  parts.forEach(part => {
    const num = parseInt(part);
    if (!isNaN(num) && num >= 1 && num <= question.options.length) {
      const opt = question.options[num - 1];
      if (opt && opt.element && !opt.element.checked) {
        opt.element.click();
        filled = true;
      }
    } else {
      const match = question.options.find(o => o.text.toLowerCase().includes(part.toLowerCase()));
      if (match && match.element && !match.element.checked) {
        match.element.click();
        filled = true;
      }
    }
  });

  return filled;
}

function fillText(question, answer) {
  if (question.inputs.length === 0) return false;
  // Clean answer (remove option numbers, trim)
  const cleanAnswer = answer.replace(/^\d+\.\s*/, '').trim();
  question.inputs[0].value = cleanAnswer;
  question.inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
  question.inputs[0].dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

function fillSelect(question, answer) {
  if (!question.inputs.length) return false;
  const sel = question.inputs[0];
  const ansLower = answer.toLowerCase().trim();
  const ansNum = parseInt(answer.trim());

  for (const opt of Array.from(sel.options)) {
    if (opt.text.toLowerCase().includes(ansLower) || (!isNaN(ansNum) && opt.index === ansNum)) {
      sel.value = opt.value;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }
  }
  return false;
}

function stopSolving() {
  isRunning = false;
  document.getElementById('qn-stop-btn').style.display = 'none';
  document.getElementById('qn-solve-btn').style.display = 'block';
  setStatus('⛔ Stopped.');
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

// Auto-inject when page loads
if (document.readyState === 'complete') {
  injectPanel();
} else {
  window.addEventListener('load', injectPanel);
}
