# Local AI Code Completion

> ⚡ Fast, private, local-first AI code completion for VS Code — powered by Ollama.

Local AI Code Completion is an open-source VS Code extension that brings AI-powered
inline code completion directly into your editor using locally running Ollama models.

Your code stays on your machine.

No cloud API.  
No API keys.  
No subscription.

Just your editor + Ollama + the model you choose.

---

## ✨ Why?

AI coding assistants are powerful, but many of them send your code to external
servers or require subscriptions.

This project explores a simple alternative:

```text
                 Your Computer
┌───────────────────────────────────────────┐
│                                           │
│   VS Code                                 │
│      │                                    │
│      ▼                                    │
│   Local AI Code Completion                │
│      │                                    │
│      ▼                                    │
│   Ollama                                  │
│      │                                    │
│      ▼                                    │
│   Your chosen local model                 │
│                                           │
└───────────────────────────────────────────┘
```

Everything runs locally.

---

## 🚀 Features

- 🧠 Local AI code completion
- 🔒 Your source code stays local
- 📄 Uses context around the cursor
- 🎯 Limited context window for lightweight inference
- 🔄 Prefix/suffix-aware completion
- 🧹 Removes duplicated prefix/suffix from model output
- ⚙️ Choose your Ollama model through VS Code settings
- 🪶 Designed to work with lightweight local models
- 🛠️ Open source and hackable

---

## 🧩 How It Works

When you type, the extension collects a small amount of context around your cursor.

```text
        10 lines
          before
            │
            ▼
     ┌───────────────┐
     │ existing code │
     │ existing code │
     │ existing code │
     │      ...      │
     │      │        │
     │    CURSOR     │
     │      │        │
     │      ...      │
     │ existing code │
     └───────────────┘
            ▲
            │
         5 lines
          after
```

That context is sent to your local Ollama model.

The model generates a completion, which is then cleaned before being displayed
as VS Code ghost text.

```text
User types
    ↓
Context extraction
    ↓
Prefix + suffix
    ↓
Prompt construction
    ↓
Ollama
    ↓
Local AI model
    ↓
Completion cleanup
    ↓
VS Code Inline Completion API
    ↓
Ghost text
```

---

## 🔐 Privacy

This extension is designed around local inference.

Your code is sent to:

```text
localhost
```

through the Ollama API.

There is no built-in cloud AI service or external API required.

> Note: the privacy characteristics ultimately depend on how your local
> Ollama installation and models are configured.

---

# 📦 Requirements

Before using the extension, install:

- [VS Code](https://code.visualstudio.com/)
- [Ollama](https://ollama.com/)

You also need a coding-capable model installed in Ollama.

For example:

```bash
ollama pull qwen2.5-coder:3b
```

You can use another compatible model as well.

---

# ⚙️ Configuration

The model is configurable through VS Code settings.

Open:

```text
VS Code
→ Settings
→ Search "Local AI Code Completion"
```

You will find:

```text
Local AI Code Completion: Model
```

The default model is:

```text
qwen2.5-coder:3b
```

You can change it to another model installed in Ollama.

For example:

```text
deepseek-coder:1.3b
```

You can also configure it through `settings.json`:

```json
{
    "localAI.model": "qwen2.5-coder:3b"
}
```

---

# 🏃 Getting Started

### 1. Install Ollama

Install Ollama for your operating system.

### 2. Download a coding model

For example:

```bash
ollama pull qwen2.5-coder:3b
```

### 3. Make sure Ollama is running

```bash
ollama serve
```

If Ollama is already running as a background service, you don't need to start it
manually.

### 4. Install the extension

Install the extension in VS Code.

### 5. Select your model

Open VS Code settings and configure:

```text
localAI.model
```

### 6. Start coding

Start typing and the extension will provide inline completions.

---

# 🧪 Development

Want to contribute or experiment with the extension?

Clone the repository:

```bash
git clone https://github.com/YOUR_USERNAME/local-ai-code-completion.git
```

Enter the project:

```bash
cd local-ai-code-completion
```

Install dependencies:

```bash
npm install
```

Compile:

```bash
npm run compile
```

Then open the project in VS Code:

```bash
code .
```

Press:

```text
F5
```

This launches a new VS Code Extension Development Host.

---

# 🏗️ Architecture

The project currently has a deliberately simple architecture:

```text
VS Code
   │
   │ InlineCompletionItemProvider
   ▼
Context Builder
   │
   ├── Prefix
   └── Suffix
   │
   ▼
Prompt Builder
   │
   ▼
Ollama API
   │
   ▼
Local Coding Model
   │
   ▼
Completion Normalizer
   │
   ├── Remove markdown fences
   ├── Remove prefix overlap
   └── Remove suffix overlap
   │
   ▼
VS Code Ghost Text
```

The goal is to keep the architecture simple enough that developers can easily
understand, modify, and experiment with it.

---

# 🎯 Current MVP

This project is intentionally an MVP.

Currently implemented:

- [x] VS Code inline completion
- [x] Ollama integration
- [x] Local model support
- [x] Configurable model
- [x] Prefix context
- [x] Suffix context
- [x] Limited context window
- [x] Completion cleanup
- [x] Prefix overlap removal
- [x] Suffix overlap removal

---

# 🗺️ Roadmap

There is a lot more to build.

### Completion Quality

- [ ] Better FIM-style prompting
- [ ] Better indentation handling
- [ ] Smarter completion filtering
- [ ] Better partial-word completion
- [ ] Context optimization
- [ ] Improved model-specific prompting

### Ollama Integration

- [ ] Automatically detect installed Ollama models
- [ ] Model selection dropdown
- [ ] Detect whether Ollama is running
- [ ] Better error messages
- [ ] Model capability detection

### Language Support

- [ ] Python
- [ ] JavaScript
- [ ] TypeScript
- [ ] Java
- [ ] C++
- [ ] Go
- [ ] Rust
- [ ] More languages

### Comments

- [ ] Detect comment context
- [ ] Natural-language comment completion
- [ ] Language-aware comment handling

### Performance

- [ ] Smarter context selection
- [ ] Adaptive context size
- [ ] Better request scheduling
- [ ] Model performance benchmarking

---

# 🤝 Contributing

This project is intentionally open to experimentation.

If you have an idea that can make local AI code completion better, contributions
are welcome.

Some areas that would be especially useful:

- Better prompting strategies
- FIM implementation
- Completion filtering
- Ollama integration
- Performance optimization
- Language-specific improvements
- UI/UX improvements
- Testing

### Getting started

1. Fork the repository
2. Create a branch

```bash
git checkout -b feature/my-improvement
```

3. Make your changes
4. Test the extension
5. Commit your changes

```bash
git commit -m "feat: improve completion quality"
```

6. Push your branch
7. Open a Pull Request

---

# 💡 Ideas & Feedback

This project is being built in the open.

If the completion is:

- too long
- too slow
- incorrect
- repetitive
- missing context
- generating unwanted code

please open an issue and describe what you expected versus what the model
generated.

Real-world examples are especially valuable.

---

# ⚠️ Current Limitations

Because inference happens locally, performance depends heavily on your hardware
and the model you're running.

Smaller models are faster but may produce less accurate completions.

Larger models may produce better completions but require more memory and compute.

The current MVP also does not yet automatically discover installed Ollama models.

---

# 🌟 Why contribute?

Local AI coding tools are becoming increasingly capable.

This project is an experiment in building a useful coding assistant where:

```text
YOU
 │
 ├── choose the model
 ├── control the hardware
 ├── control the data
 └── control the software
```

No black-box cloud service is required.

If you're interested in local AI, Ollama, VS Code extensions, LLMs, or developer
tools, come build it with us.

---

## ⭐ If you find this project interesting

Give it a ⭐ on GitHub, try it with your favorite Ollama model, and let me know
what works and what doesn't.

The goal is simple:

> **Make local AI code completion actually useful.**
