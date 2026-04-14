# 🥷 Quiz Ninja

Quiz Ninja is a powerful Chrome extension that acts as an intelligent assistant for Moodle-based quizzes. By leveraging the power of Large Language Models (LLMs) such as Gemini, Groq, and OpenRouter, Quiz Ninja can automatically parse quiz questions, search the web for context, and instantly fill in the correct answers. 

## ✨ Features

- **Multi-Model Support:** Choose between Google Gemini, Groq (Llama 3), or OpenRouter for high-quality, precise answers.
- **Auto-Pilot Mode 🚀:** Fully automate your quiz workflow! It solves questions, fills the answers, and clicks "Next Page" continuously until the quiz is completed.
- **Smart DOM Extraction:** Parses different Moodle question types including Multiple Choice, True/False, Text Inputs, and Dropdown Selects.
- **Web Search Integration:** Enhances AI answers with built-in instant web search (via DuckDuckGo) for real-time context.
- **Draggable UI:** A sleek, non-intrusive floating panel that you can drag anywhere on the screen.

## 📦 Installation

1. Clone or download this repository to your local machine:
   ```bash
   git clone git@github.com:NALIBAK/quiz-ninja.git
   ```
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** (toggle switch in the top right corner).
4. Click on **Load unpacked** in the top left.
5. Select the `quiz-ninja` folder you just downloaded.
6. The extension is now installed! You should see the Quiz Ninja icon in your extensions list.

## 🚀 Usage

1. **Obtain an API Key**:
   - Get a [Gemini API Key](https://aistudio.google.com/app/apikey) OR
   - Get a [Groq API Key](https://console.groq.com/keys) OR
   - Get an [OpenRouter API Key](https://openrouter.ai/keys)
2. Navigate to your Moodle quiz page.
3. The **🥷 Quiz Ninja** floating panel will automatically inject itself into learning platforms.
4. Click **⚙️ Settings**, select your Provider, and paste your API Key. Hit **💾 Save**.
5. Use the panel:
   - **⚡ Solve Quiz**: Extracts questions and fetches AI-generated answers.
   - **✅ Fill Answers**: Injects the answers directly into the Moodle DOM.
   - **🚀 Auto-Pilot**: Enable this in settings to automatically extract, solve, fill, and go to the next page loop!

## 📜 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
