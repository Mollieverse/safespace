import { useState, useEffect, useRef, useCallback } from "react";

const MOODS = [
  { label: "Sad", emoji: "😔", color: "#6366f1", tone: "sad" },
  { label: "Okay", emoji: "😐", color: "#8b5cf6", tone: "neutral" },
  { label: "Stressed", emoji: "😫", color: "#ec4899", tone: "stressed" },
  { label: "Good", emoji: "🙂", color: "#10b981", tone: "good" },
  { label: "Happy", emoji: "😄", color: "#f59e0b", tone: "happy" },
];

const FIRST_MESSAGE = {
  id: "init",
  role: "ai",
  text: "Hi. I'm really glad you're here. You can talk about anything — or just sit for a bit. No pressure.",
  ts: Date.now(),
};

async function callClaude({ history, supportMode, mood, userName }) {
  const moodLine = mood ? `The user's current mood is: ${mood.label} (${mood.tone}).` : "";
  const nameLine = userName ? `The user's name is ${userName}.` : "The user is anonymous.";
  const modeLine =
    supportMode === "listen"
      ? "Right now the user just wants to be heard. Do NOT give advice. Validate their feelings, reflect back with empathy, and ask one gentle follow-up question."
      : supportMode === "advice"
      ? "The user wants gentle, practical advice. Suggest 1-2 simple, realistic actions. Stay calm, warm, and non-preachy."
      : "Respond naturally — if they seem to want to vent, lean toward listening; if they ask what to do, gently advise.";

  const systemPrompt = [
    "You are SafeSpace, a warm and emotionally intelligent AI support companion.",
    "You speak like a caring friend — never clinical, never robotic.",
    "Keep responses short (2-4 sentences max). Never use bullet points. Never start with 'I'. Be present, human, and real.",
    nameLine, moodLine, modeLine,
    "Important: If the user expresses thoughts of self-harm or crisis, gently acknowledge their pain and suggest they reach out to a crisis line or trusted person.",
  ].join("\n");

  const messages = history.map((m) => ({
    role: m.role === "ai" ? "assistant" : "user",
    content: m.text,
  }));

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 300,
      system: systemPrompt,
      messages,
    }),
  });
  const data = await res.json();
  return data.content?.[0]?.text || "I'm here with you. Take your time.";
}

function uid() { return Math.random().toString(36).slice(2); }
function fmt(ts) { return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); }

function Bubble({ msg, dark }) {
  const isUser = msg.role === "user";
  return (
    <div className={`flex items-end gap-2 mb-3 animate-fadeIn ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-sm font-bold"
          style={{ background: "linear-gradient(135deg,#7c3aed,#db2777)", color: "#fff" }}>S</div>
      )}
      <div className="max-w-[78%]">
        <div className="px-4 py-3 rounded-2xl text-sm leading-relaxed"
          style={isUser
            ? { background: "#7c3aed", color: "#fff", borderBottomRightRadius: 4 }
            : { background: dark ? "#374151" : "#f3f4f6", color: dark ? "#f9fafb" : "#111827", borderBottomLeftRadius: 4 }}>
          {msg.text}
        </div>
        <div className={`text-xs mt-1 ${dark ? "text-gray-500" : "text-gray-400"} ${isUser ? "text-right" : "text-left"}`}>
          {fmt(msg.ts)}
        </div>
      </div>
    </div>
  );
}

function TypingIndicator({ dark }) {
  return (
    <div className="flex items-end gap-2 mb-3 animate-fadeIn">
      <div className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-sm font-bold"
        style={{ background: "linear-gradient(135deg,#7c3aed,#db2777)", color: "#fff" }}>S</div>
      <div className="px-4 py-3 rounded-2xl" style={{ background: dark ? "#374151" : "#f3f4f6", borderBottomLeftRadius: 4 }}>
        <span className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <span key={i} className="w-2 h-2 rounded-full"
              style={{ background: dark ? "#9ca3af" : "#6b7280", animationDelay: `${i * 0.2}s`, animation: "bounce 0.8s infinite" }} />
          ))}
        </span>
      </div>
    </div>
  );
}

function MoodPicker({ onSelect, dark }) {
  return (
    <div className="animate-fadeIn">
      <p className={`text-sm mb-3 font-medium ${dark ? "text-gray-300" : "text-gray-600"}`}>How are you feeling right now?</p>
      <div className="flex gap-2 flex-wrap">
        {MOODS.map((m) => (
          <button key={m.label} onClick={() => onSelect(m)}
            className="flex flex-col items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium transition-all hover:scale-105 active:scale-95"
            style={{ background: dark ? "#1f2937" : "#f9fafb", border: `1.5px solid ${m.color}40`, color: dark ? "#e5e7eb" : "#374151" }}>
            <span className="text-xl">{m.emoji}</span>
            {m.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function SupportModeBar({ supportMode, setSupportMode, dark }) {
  const opts = [
    { key: "listen", label: "Just listen", icon: "🫂", activeColor: "#7c3aed" },
    { key: "advice", label: "Give advice", icon: "💡", activeColor: "#059669" },
  ];
  return (
    <div className={`px-4 py-3 border-t ${dark ? "border-gray-800" : "border-gray-100"}`}>
      <p className={`text-xs mb-2 font-medium ${dark ? "text-gray-400" : "text-gray-500"}`}>
        How should I respond?
      </p>
      <div className="flex gap-2">
        {opts.map((opt) => {
          const active = supportMode === opt.key;
          return (
            <button
              key={opt.key}
              onClick={() => setSupportMode(active ? null : opt.key)}
              className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold transition-all active:scale-95"
              style={{
                background: active ? opt.activeColor : dark ? "#1f2937" : "#f3f4f6",
                color: active ? "#fff" : dark ? "#9ca3af" : "#6b7280",
                border: `1.5px solid ${active ? "transparent" : dark ? "#374151" : "#e5e7eb"}`,
              }}>
              {opt.icon} {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function WelcomeScreen({ onAnon, onSignIn, dark }) {
  return (
    <div className="flex flex-col items-center justify-center h-full px-8 text-center animate-fadeIn">
      <div className="mb-8">
        <div className="w-16 h-16 rounded-2xl mx-auto mb-5 flex items-center justify-center text-2xl"
          style={{ background: "linear-gradient(135deg,#7c3aed,#db2777)" }}>🌿</div>
        <h1 className={`text-4xl font-bold mb-3 tracking-tight ${dark ? "text-white" : "text-gray-900"}`}
          style={{ fontFamily: "Georgia, serif" }}>Welcome.</h1>
        <p className={`text-base leading-relaxed ${dark ? "text-gray-400" : "text-gray-500"}`}>
          A space where you can talk freely,<br />without pressure.
        </p>
      </div>
      <div className="w-full space-y-3">
        <button onClick={onAnon}
          className="w-full py-4 rounded-2xl text-sm font-semibold text-white transition-all hover:opacity-90 active:scale-95"
          style={{ background: "linear-gradient(135deg,#7c3aed,#db2777)" }}>
          Start anonymously
        </button>
        <button onClick={onSignIn}
          className={`w-full py-4 rounded-2xl text-sm font-semibold transition-all hover:opacity-80 active:scale-95 ${dark ? "bg-gray-800 text-gray-200 border border-gray-700" : "bg-gray-100 text-gray-700 border border-gray-200"}`}>
          Sign in
        </button>
      </div>
      <p className={`mt-6 text-xs ${dark ? "text-gray-600" : "text-gray-400"}`}>Your conversations are private and anonymous.</p>
    </div>
  );
}

function AuthScreen({ onBack, onComplete, dark }) {
  const [mode, setMode] = useState("choose");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [step, setStep] = useState("form");
  const [error, setError] = useState("");
  const users = JSON.parse(localStorage.getItem("ss_users") || "{}");

  function handleSignup() {
    if (!email || !password) return setError("Please fill in all fields.");
    if (users[email]) return setError("Account already exists. Sign in instead.");
    setStep("name");
  }
  function handleName() {
    if (!name.trim()) return setError("Please enter a name.");
    users[email] = { password, name: name.trim() };
    localStorage.setItem("ss_users", JSON.stringify(users));
    onComplete({ email, name: name.trim() });
  }
  function handleLogin() {
    if (!users[email]) return setError("No account found.");
    if (users[email].password !== password) return setError("Wrong password.");
    onComplete({ email, name: users[email].name });
  }

  const inputClass = `w-full px-4 py-3 rounded-xl text-sm outline-none transition-all ${dark ? "bg-gray-800 text-white border border-gray-700 focus:border-purple-500" : "bg-gray-50 text-gray-900 border border-gray-200 focus:border-purple-400"}`;

  if (step === "name") return (
    <div className="flex flex-col justify-center h-full px-8 animate-fadeIn">
      <h2 className={`text-2xl font-bold mb-2 ${dark ? "text-white" : "text-gray-900"}`}>One last thing 🌱</h2>
      <p className={`text-sm mb-6 ${dark ? "text-gray-400" : "text-gray-500"}`}>What should I call you?</p>
      <input className={inputClass} placeholder="Your name or nickname" value={name}
        onChange={e => { setName(e.target.value); setError(""); }} />
      {error && <p className="text-red-400 text-xs mt-2">{error}</p>}
      <button onClick={handleName}
        className="w-full mt-4 py-4 rounded-2xl text-sm font-semibold text-white hover:opacity-90 active:scale-95 transition-all"
        style={{ background: "linear-gradient(135deg,#7c3aed,#db2777)" }}>Continue</button>
    </div>
  );

  if (mode === "choose") return (
    <div className="flex flex-col justify-center h-full px-8 animate-fadeIn">
      <button onClick={onBack} className={`text-xs mb-8 text-left ${dark ? "text-gray-500" : "text-gray-400"}`}>← Back</button>
      <h2 className={`text-2xl font-bold mb-2 ${dark ? "text-white" : "text-gray-900"}`}>Welcome back.</h2>
      <p className={`text-sm mb-8 ${dark ? "text-gray-400" : "text-gray-500"}`}>Sign in or create a new account.</p>
      <div className="space-y-3">
        <button onClick={() => setMode("signup")}
          className="w-full py-4 rounded-2xl text-sm font-semibold text-white hover:opacity-90 active:scale-95 transition-all"
          style={{ background: "linear-gradient(135deg,#7c3aed,#db2777)" }}>Create account</button>
        <button onClick={() => setMode("login")}
          className={`w-full py-4 rounded-2xl text-sm font-semibold transition-all hover:opacity-80 active:scale-95 ${dark ? "bg-gray-800 text-gray-200 border border-gray-700" : "bg-gray-100 text-gray-700 border border-gray-200"}`}>
          Sign in
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col justify-center h-full px-8 animate-fadeIn">
      <button onClick={() => { setMode("choose"); setError(""); }}
        className={`text-xs mb-8 text-left ${dark ? "text-gray-500" : "text-gray-400"}`}>← Back</button>
      <h2 className={`text-2xl font-bold mb-6 ${dark ? "text-white" : "text-gray-900"}`}>
        {mode === "signup" ? "Create account" : "Sign in"}
      </h2>
      <div className="space-y-3">
        <input className={inputClass} type="email" placeholder="Email" value={email}
          onChange={e => { setEmail(e.target.value); setError(""); }} />
        <input className={inputClass} type="password" placeholder="Password" value={password}
          onChange={e => { setPassword(e.target.value); setError(""); }} />
      </div>
      {error && <p className="text-red-400 text-xs mt-3">{error}</p>}
      <button onClick={mode === "signup" ? handleSignup : handleLogin}
        className="w-full mt-5 py-4 rounded-2xl text-sm font-semibold text-white hover:opacity-90 active:scale-95 transition-all"
        style={{ background: "linear-gradient(135deg,#7c3aed,#db2777)" }}>
        {mode === "signup" ? "Create account" : "Sign in"}
      </button>
    </div>
  );
}

function SettingsScreen({ onBack, dark, setDark, onDeleteChats, userName }) {
  return (
    <div className="flex flex-col h-full animate-fadeIn">
      <div className={`px-5 pt-6 pb-4 flex items-center gap-3 border-b ${dark ? "border-gray-800" : "border-gray-100"}`}>
        <button onClick={onBack} className={`text-sm ${dark ? "text-gray-400" : "text-gray-500"}`}>←</button>
        <h2 className={`text-lg font-semibold ${dark ? "text-white" : "text-gray-900"}`}>Settings</h2>
      </div>
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {userName && (
          <div className={`p-4 rounded-2xl ${dark ? "bg-gray-800" : "bg-gray-50"}`}>
            <p className={`text-xs ${dark ? "text-gray-500" : "text-gray-400"}`}>Signed in as</p>
            <p className={`font-semibold mt-1 ${dark ? "text-white" : "text-gray-900"}`}>{userName}</p>
          </div>
        )}
        <div className={`p-4 rounded-2xl flex items-center justify-between ${dark ? "bg-gray-800" : "bg-gray-50"}`}>
          <div>
            <p className={`text-sm font-medium ${dark ? "text-white" : "text-gray-900"}`}>Dark mode</p>
            <p className={`text-xs mt-0.5 ${dark ? "text-gray-500" : "text-gray-400"}`}>Easier on the eyes</p>
          </div>
          <button onClick={() => setDark(!dark)} className="w-12 h-6 rounded-full transition-all relative"
            style={{ background: dark ? "#7c3aed" : "#d1d5db" }}>
            <span className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all"
              style={{ left: dark ? "calc(100% - 22px)" : 2 }} />
          </button>
        </div>
        <button onClick={onDeleteChats}
          className={`w-full p-4 rounded-2xl text-sm font-medium text-left text-red-400 ${dark ? "bg-gray-800" : "bg-gray-50"}`}>
          🗑 Delete all chats
        </button>
        <div className={`p-4 rounded-2xl ${dark ? "bg-gray-800" : "bg-gray-50"}`}>
          <p className="text-xs" style={{ color: "#7c3aed" }}>🔒 Privacy</p>
          <p className={`text-sm mt-1 ${dark ? "text-gray-300" : "text-gray-600"}`}>
            Your conversations are private. Nothing is shared or sold.
          </p>
        </div>
      </div>
    </div>
  );
}

function HistoryScreen({ onBack, dark, sessions }) {
  return (
    <div className="flex flex-col h-full animate-fadeIn">
      <div className={`px-5 pt-6 pb-4 flex items-center gap-3 border-b ${dark ? "border-gray-800" : "border-gray-100"}`}>
        <button onClick={onBack} className={`text-sm ${dark ? "text-gray-400" : "text-gray-500"}`}>←</button>
        <h2 className={`text-lg font-semibold ${dark ? "text-white" : "text-gray-900"}`}>History</h2>
      </div>
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {sessions.length === 0 ? (
          <p className={`text-sm text-center mt-10 ${dark ? "text-gray-500" : "text-gray-400"}`}>No history yet.</p>
        ) : (
          sessions.map((s, i) => (
            <div key={i} className={`p-4 rounded-2xl ${dark ? "bg-gray-800" : "bg-gray-50"}`}>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-xs ${dark ? "text-gray-500" : "text-gray-400"}`}>{new Date(s.date).toLocaleDateString()}</span>
                {s.mood && <span className="text-sm">{s.mood.emoji}</span>}
              </div>
              {s.goal && <p className={`text-sm font-medium mb-1 ${dark ? "text-gray-200" : "text-gray-700"}`}>🎯 {s.goal}</p>}
              <p className={`text-xs ${dark ? "text-gray-500" : "text-gray-400"}`}>{s.messages?.length || 0} messages</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function ChatScreen({ userName, dark, setScreen, messages, setMessages, mood, setMood }) {
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [supportMode, setSupportMode] = useState(null);
  const [showMood, setShowMood] = useState(!mood);
  const [showGoal, setShowGoal] = useState(false);
  const [goal, setGoal] = useState("");
  const [goalSaved, setGoalSaved] = useState(false);
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState("");
  const recognitionRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  const handleMood = (m) => {
    setMood(m);
    setShowMood(false);
    setShowGoal(true);
  };

  const handleGoal = () => {
    if (!goal.trim()) return;
    const sessions = JSON.parse(localStorage.getItem("ss_sessions") || "[]");
    const today = new Date().toDateString();
    const existing = sessions.find((s) => new Date(s.date).toDateString() === today);
    if (existing) existing.goal = goal;
    else sessions.push({ date: Date.now(), goal, mood, messages: [] });
    localStorage.setItem("ss_sessions", JSON.stringify(sessions));
    setGoalSaved(true);
    setShowGoal(false);
  };

  const toggleMic = () => {
    setMicError("");
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setMicError("Voice input not supported here. Try Chrome.");
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const recognition = new SR();
    recognitionRef.current = recognition;
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setInput(prev => prev ? prev + " " + transcript : transcript);
    };
    recognition.onerror = (e) => {
      setMicError(e.error === "not-allowed" ? "Mic access denied. Check browser settings." : "Couldn't hear anything. Try again.");
      setListening(false);
    };
    recognition.onend = () => setListening(false);
    recognition.start();
    setListening(true);
  };

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text) return;
    setInput("");
    const userMsg = { id: uid(), role: "user", text, ts: Date.now() };
    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setTyping(true);
    try {
      const reply = await callClaude({ history: newHistory.filter(m => m.id !== "init"), supportMode, mood, userName });
      setMessages(prev => [...prev, { id: uid(), role: "ai", text: reply, ts: Date.now() }]);
    } catch {
      setMessages(prev => [...prev, { id: uid(), role: "ai", text: "I'm here with you. Give me a moment.", ts: Date.now() }]);
    } finally {
      setTyping(false);
    }
  }, [input, messages, supportMode, mood, userName]);

  const handleKey = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } };

  return (
    <div className="flex flex-col h-full">
      <div className={`px-5 pt-5 pb-3 flex items-center justify-between border-b ${dark ? "border-gray-800" : "border-gray-100"}`}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full flex items-center justify-center text-base font-bold"
            style={{ background: "linear-gradient(135deg,#7c3aed,#db2777)", color: "#fff" }}>S</div>
          <div>
            <p className={`text-sm font-semibold leading-tight ${dark ? "text-white" : "text-gray-900"}`}>SafeSpace</p>
            <p className="text-xs" style={{ color: "#7c3aed" }}>● always here</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setScreen("history")} className={`text-xl p-1 ${dark ? "text-gray-400" : "text-gray-500"}`}>📋</button>
          <button onClick={() => setScreen("settings")} className={`text-xl p-1 ${dark ? "text-gray-400" : "text-gray-500"}`}>⚙️</button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pt-4">
        {messages.map((m) => <Bubble key={m.id} msg={m} dark={dark} />)}
        {typing && <TypingIndicator dark={dark} />}
        {showMood && (
          <div className={`mx-1 p-4 rounded-2xl mb-3 ${dark ? "bg-gray-800" : "bg-gray-50"}`}>
            <MoodPicker onSelect={handleMood} dark={dark} />
          </div>
        )}
        {showGoal && (
          <div className={`mx-1 p-4 rounded-2xl mb-3 animate-fadeIn ${dark ? "bg-gray-800" : "bg-gray-50"}`}>
            <p className={`text-sm font-medium mb-3 ${dark ? "text-gray-300" : "text-gray-600"}`}>
              What's one small thing you want to do today?
            </p>
            <div className="flex gap-2">
              <input
                className={`flex-1 px-3 py-2 rounded-xl text-sm outline-none ${dark ? "bg-gray-700 text-white border border-gray-600 focus:border-purple-500" : "bg-white text-gray-900 border border-gray-200 focus:border-purple-400"}`}
                placeholder="Something small is fine..."
                value={goal}
                onChange={e => setGoal(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleGoal()}
              />
              <button onClick={handleGoal} className="px-4 py-2 rounded-xl text-sm font-semibold text-white"
                style={{ background: "#7c3aed" }}>Set</button>
            </div>
          </div>
        )}
        {goalSaved && (
          <div className={`mx-1 p-3 rounded-2xl mb-3 animate-fadeIn text-sm ${dark ? "bg-gray-800 text-gray-300" : "bg-green-50 text-green-700"}`}>
            Goal set: "{goal}" — you've got this.
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <SupportModeBar supportMode={supportMode} setSupportMode={setSupportMode} dark={dark} />

      <div className="px-4 pb-4 pt-2">
        {micError && <p className="text-xs text-red-400 mb-2 px-1 animate-fadeIn">{micError}</p>}
        {listening && (
          <p className="text-xs mb-2 px-1 animate-fadeIn" style={{ color: "#dc2626" }}>
            Listening… tap mic to stop
          </p>
        )}
        <div
          className={`flex items-end gap-2 rounded-2xl px-4 py-2 shadow-sm ${dark ? "bg-gray-800 border border-gray-700" : "bg-white border border-gray-200"}`}
          style={{ outline: listening ? "2px solid #dc2626" : "none" }}>
          <textarea
            rows={1}
            className={`flex-1 resize-none bg-transparent text-sm outline-none py-2 leading-snug ${dark ? "text-white placeholder-gray-600" : "text-gray-900 placeholder-gray-400"}`}
            placeholder={listening ? "Listening…" : "Type or say anything…"}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            style={{ maxHeight: 96, overflowY: "auto" }}
          />
          {!input.trim() && (
            <button onClick={toggleMic}
              className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-all active:scale-90"
              style={{ background: listening ? "#dc2626" : dark ? "#374151" : "#f3f4f6" }}>
              <span className="text-sm">{listening ? "⏹" : "🎙"}</span>
            </button>
          )}
          {input.trim() && (
            <button onClick={send}
              className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-all active:scale-90"
              style={{ background: "linear-gradient(135deg,#7c3aed,#db2777)" }}>
              <span className="text-sm text-white">↑</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SafeSpace() {
  const [dark, setDark] = useState(true);
  const [screen, setScreen] = useState("welcome");
  const [userName, setUserName] = useState(null);
  const [messages, setMessages] = useState([FIRST_MESSAGE]);
  const [mood, setMood] = useState(null);
  const sessions = JSON.parse(localStorage.getItem("ss_sessions") || "[]");

  const handleDeleteChats = () => {
    setMessages([FIRST_MESSAGE]);
    localStorage.removeItem("ss_sessions");
    setScreen("chat");
  };

  const bg = dark ? "#111827" : "#ffffff";
  const textBase = dark ? "#f9fafb" : "#111827";

  return (
    <>
      <style>{`
        @keyframes fadeIn { from { opacity:0; transform:translateY(6px) } to { opacity:1; transform:translateY(0) } }
        .animate-fadeIn { animation: fadeIn 0.3s ease both; }
        @keyframes bounce { 0%,80%,100% { transform:translateY(0) } 40% { transform:translateY(-5px) } }
        * { box-sizing:border-box; -webkit-tap-highlight-color:transparent; }
        ::-webkit-scrollbar { width:4px; }
        ::-webkit-scrollbar-track { background:transparent; }
        ::-webkit-scrollbar-thumb { background:#4b5563; border-radius:4px; }
        textarea { scrollbar-width:none; }
      `}</style>
      <div style={{ background: bg, color: textBase, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "system-ui, sans-serif" }}>
        <div style={{ width: "100%", maxWidth: 500, height: "100vh", maxHeight: 780, display: "flex", flexDirection: "column", overflow: "hidden", background: bg }}>
          {screen === "welcome" && (
            <WelcomeScreen onAnon={() => setScreen("chat")} onSignIn={() => setScreen("auth")} dark={dark} />
          )}
          {screen === "auth" && (
            <AuthScreen onBack={() => setScreen("welcome")}
              onComplete={({ name }) => { setUserName(name); setScreen("chat"); }} dark={dark} />
          )}
          {screen === "chat" && (
            <ChatScreen userName={userName} dark={dark} setScreen={setScreen}
              messages={messages} setMessages={setMessages} mood={mood} setMood={setMood} />
          )}
          {screen === "settings" && (
            <SettingsScreen onBack={() => setScreen("chat")} dark={dark} setDark={setDark}
              onDeleteChats={handleDeleteChats} userName={userName} />
          )}
          {screen === "history" && (
            <HistoryScreen onBack={() => setScreen("chat")} dark={dark} sessions={sessions} />
          )}
        </div>
      </div>
    </>
  );
}
