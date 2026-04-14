// Background service worker - handles API calls to avoid CORS issues

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === "ASK_AI") {
    handleAIRequest(request.question, request.options, request.apiKey, request.provider)
      .then(answer => sendResponse({ success: true, answer }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true; // Keep channel open for async
  }

  if (request.type === "WEB_SEARCH") {
    handleWebSearch(request.query, request.apiKey)
      .then(result => sendResponse({ success: true, result }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }
});

async function handleAIRequest(question, options, apiKey, provider) {
  const optionsText = options && options.length > 0
    ? `\n\nOptions:\n${options.map((o, i) => `${i + 1}. ${o.text}`).join('\n')}`
    : '';

  const prompt = `You are answering a quiz question. Be precise and concise.

Question: ${question}${optionsText}

${options && options.length > 0
  ? 'Reply with ONLY the option number (1, 2, 3...) or the exact option text that is correct. If multiple correct, list numbers separated by commas.'
  : 'Provide a short, accurate answer (1-3 sentences max).'
}`;

  if (provider === 'openrouter' && apiKey) {
    return await callOpenRouter(prompt, apiKey);
  } else if (provider === 'gemini' && apiKey) {
    return await callGemini(prompt, apiKey);
  } else if (provider === 'groq' && apiKey) {
    return await callGroq(prompt, apiKey);
  } else {
    // Try free OpenRouter (no key needed for some models)
    return await callOpenRouterFree(prompt, apiKey);
  }
}

async function callOpenRouter(prompt, apiKey) {
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://quiz-ninja.local',
      'X-Title': 'Quiz Ninja'
    },
    body: JSON.stringify({
      model: 'google/gemini-flash-1.5',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 200,
      temperature: 0.1
    })
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenRouter error: ${res.status} - ${err}`);
  }
  const data = await res.json();
  return data.choices[0].message.content.trim();
}

async function callOpenRouterFree(prompt, apiKey) {
  // Uses free tier models on OpenRouter
  const model = apiKey ? 'google/gemini-flash-1.5' : 'mistralai/mistral-7b-instruct:free';
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey || 'sk-or-free'}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://quiz-ninja.local',
      'X-Title': 'Quiz Ninja'
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 200,
      temperature: 0.1
    })
  });
  if (!res.ok) throw new Error(`API error ${res.status}`);
  const data = await res.json();
  return data.choices[0].message.content.trim();
}

async function callGemini(prompt, apiKey) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 200, temperature: 0.1 }
      })
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    let errMsg = errText;
    try {
      errMsg = JSON.parse(errText).error.message || errText;
    } catch (e) {}
    throw new Error(`Gemini error ${res.status}: ${errMsg}`);
  }
  const data = await res.json();
  return data.candidates[0].content.parts[0].text.trim();
}

async function callGroq(prompt, apiKey) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 200,
      temperature: 0.1
    })
  });
  if (!res.ok) {
    const errText = await res.text();
    let errMsg = errText;
    try {
      errMsg = JSON.parse(errText).error.message || errText;
    } catch (e) {}
    throw new Error(`Groq error ${res.status}: ${errMsg}`);
  }
  const data = await res.json();
  return data.choices[0].message.content.trim();
}

async function handleWebSearch(query, apiKey) {
  // Search using DuckDuckGo instant answer API (free, no key)
  try {
    const encoded = encodeURIComponent(query);
    const res = await fetch(`https://api.duckduckgo.com/?q=${encoded}&format=json&no_html=1&skip_disambig=1`);
    if (!res.ok) throw new Error('Search failed');
    const data = await res.json();
    
    const results = [];
    if (data.Abstract) results.push(data.Abstract);
    if (data.Answer) results.push(data.Answer);
    if (data.RelatedTopics) {
      data.RelatedTopics.slice(0, 3).forEach(t => {
        if (t.Text) results.push(t.Text);
      });
    }
    return results.join(' | ') || 'No results found';
  } catch (e) {
    return 'Search unavailable';
  }
}
