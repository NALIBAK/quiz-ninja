document.addEventListener('DOMContentLoaded', () => {
  const providerEl = document.getElementById('provider');
  const apikeyEl = document.getElementById('apikey');
  const useSearchEl = document.getElementById('use-search');
  const autoSubmitEl = document.getElementById('auto-submit');
  const statusEl = document.getElementById('status');

  // Load settings
  chrome.storage.local.get(['qn_apikey', 'qn_provider', 'qn_auto_submit', 'qn_use_search'], (data) => {
    if (data.qn_apikey) apikeyEl.value = data.qn_apikey;
    if (data.qn_provider) providerEl.value = data.qn_provider;
    if (data.qn_auto_submit !== undefined) autoSubmitEl.checked = data.qn_auto_submit;
    if (data.qn_use_search !== undefined) useSearchEl.checked = data.qn_use_search;
  });

  // Check if current tab is a quiz page
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const url = tabs[0]?.url || '';
    if (url.includes('/mod/quiz/')) {
      statusEl.textContent = '✅ Quiz page detected! Panel should appear automatically.';
      statusEl.className = 'status-box active';
    } else {
      statusEl.textContent = '⚠️ Not on a quiz page. Navigate to a Moodle quiz to use Ninja.';
    }
  });

  document.getElementById('save-btn').addEventListener('click', () => {
    chrome.storage.local.set({
      qn_apikey: apikeyEl.value.trim(),
      qn_provider: providerEl.value,
      qn_auto_submit: autoSubmitEl.checked,
      qn_use_search: useSearchEl.checked
    });
    statusEl.textContent = '✅ Settings saved!';
    statusEl.className = 'status-box active';
  });

  document.getElementById('open-panel-btn').addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      chrome.scripting.executeScript({
        target: { tabId: tabs[0].id },
        func: () => {
          // Re-inject panel if closed
          const existing = document.getElementById('quiz-ninja-panel');
          if (existing) {
            existing.style.display = 'block';
          } else {
            // Trigger content script re-injection
            window.dispatchEvent(new CustomEvent('quiz-ninja-open'));
          }
        }
      });
    });
    window.close();
  });
});
