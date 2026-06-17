import { useState, useEffect } from "react";

// Список слів за замовчуванням (лише слова)
const DEFAULT_WORDS = [
  { id: 1, word: "die Nachhaltigkeit" },
  { id: 2, word: "beschäftigen" },
  { id: 3, word: "der Alltag" }
];

const MODULES = [
  { id: "words", label: "📚 Startseite" },
  { id: "intro", label: "🔍 Kennenlernen" },
  { id: "text", label: "📰 Leseverstehen" },
  { id: "quiz", label: "❓ Wort-Quiz" },
  { id: "fill", label: "✏️ Lückentext" },
  { id: "explain", label: "💬 Eigene Erklärung" },
  { id: "story", label: "📝 Geschichte schreiben" },
];

function SafeMarkdown({ text }) {
  if (!text) return null;
  
  const lines = text.split("\n");
  return (
    <div className="space-y-2 text-slate-800 leading-relaxed text-[15px]">
      {lines.map((line, idx) => {
        let trimmed = line.trim();
        
        if (trimmed.startsWith("###")) {
          return <h3 key={idx} className="text-lg font-bold text-slate-900 mt-4 mb-2">{trimmed.replace("###", "").trim()}</h3>;
        }
        if (trimmed.startsWith("##")) {
          return <h2 key={idx} className="text-xl font-bold text-slate-900 mt-4 mb-2">{trimmed.replace("##", "").trim()}</h2>;
        }
        
        const isBullet = trimmed.startsWith("*") || trimmed.startsWith("-");
        if (isBullet) trimmed = trimmed.substring(1).trim();

        const parts = trimmed.split(/(\*\*.*?\*\*)/g);
        const formattedLine = parts.map((part, pIdx) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            return <strong key={pIdx} className="font-semibold text-slate-900">{part.slice(2, -2)}</strong>;
          }
          return part;
        });

        if (isBullet) {
          return <ul key={idx} className="list-disc pl-5 my-1"><li>{formattedLine}</li></ul>;
        }

        return trimmed === "" ? <div key={idx} className="h-2" /> : <p key={idx}>{formattedLine}</p>;
      })}
    </div>
  );
}

async function callGemini(prompt, apiKey) {
  if (!apiKey) throw new Error("API-Schlüssel fehlt! Bitte öffne die Einstellungen (⚙️) unten links.");
  
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData?.error?.message || `HTTP Fehler ${response.status}`);
  }
  
  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Leere Antwort von Gemini API erhalten.");
  return text;
}

function LoadingSpinner() {
  return (
    <div className="flex items-center gap-3 py-4 text-slate-500 text-sm font-medium">
      <div className="w-5 h-5 border-2 border-slate-200 border-t-slate-900 rounded-full animate-spin" />
      <span>KI generiert die Inhalte auf Deutsch...</span>
    </div>
  );
}

// ── МОДАЛЬНЕ ВІКНО НАЛАШТУВАНЬ ───────────────────────────────
function SettingsModal({ apiKey, setApiKey, onClose }) {
  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-5 transform transition-all">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-bold text-slate-900">Einstellungen</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-900 p-1">✕</button>
        </div>
        <div className="space-y-3">
          <label className="block text-sm font-semibold text-slate-800">🔑 Gemini API-Schlüssel</label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="AI Studio API Key einfügen..."
            className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-slate-900 transition-colors"
          />
          <p className="text-xs text-slate-500 leading-relaxed">
            Der Schlüssel wird lokal im Browser gespeichert.
          </p>
        </div>
        <button onClick={onClose} className="w-full py-2.5 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors">
          Speichern & Schließen
        </button>
      </div>
    </div>
  );
}

// ── MODULE 1: WORDS (STARTSEITE) ──────────────────────────────
function WordsModule({ words, setWords }) {
  const [word, setWord] = useState("");

  const addWord = () => {
    if (!word.trim()) return;
    if (words.length >= 10) {
      alert("Maximal 10 Wörter erlaubt!");
      return;
    }
    setWords([...words, { id: Date.now(), word: word.trim() }]);
    setWord("");
  };

  const deleteWord = (id) => setWords(words.filter((w) => w.id !== id));
  
  const clearAllWords = () => {
    if (window.confirm("Möchtest du wirklich alle Wörter aus der Liste löschen?")) {
      setWords([]);
    }
  };

  const exportAnki = () => {
    const content = words.map((w) => w.word).join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `anki_export_${new Date().toISOString().slice(0,10)}.txt`;
    a.click();
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Startseite</h1>
        <p className="text-slate-500 text-sm mt-1">Verwalte deinen Wortschatz (max. 10 Wörter).</p>
      </div>

      
      <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm space-y-4">
        <label className="block text-sm font-semibold text-slate-800">➕ Neues Wort hinzufügen ({words.length} / 10)</label>
        <div className="flex gap-2">
          <input 
            value={word} 
            onChange={(e) => setWord(e.target.value)} 
            onKeyDown={(e) => e.key === 'Enter' && addWord()}
            placeholder="Wort eingeben (z.B. vermeiden)..." 
            className="flex-1 px-3 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-slate-900 transition-colors" 
          />
          <button onClick={addWord} className="px-5 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors">
            Hinzufügen
          </button>
        </div>
      </div>

      
      <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
          <h3 className="font-semibold text-slate-800">Meine Wörter</h3>
          <div className="flex flex-wrap gap-2">
            <button onClick={clearAllWords} disabled={words.length === 0} className="px-3 py-1.5 bg-red-50 text-red-600 border border-red-100 rounded-lg text-xs font-medium hover:bg-red-100 transition-colors disabled:opacity-40 disabled:bg-slate-50 disabled:text-slate-400 disabled:border-slate-200">
              Alle löschen
            </button>
            <button onClick={exportAnki} disabled={words.length === 0} className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-40">
              Export für Anki (.csv)
            </button>
          </div>
        </div>
        
        <div className="space-y-2">
          {words.map((w, index) => (
            <div key={w.id} className="flex items-center justify-between p-3.5 bg-slate-50 rounded-lg border border-slate-100 transition-colors hover:border-slate-200">
              <p className="text-sm font-medium text-slate-900 truncate">
                <span className="text-slate-400 mr-3 text-xs font-semibold">{index + 1}</span>{w.word}
              </p>
              <button onClick={() => deleteWord(w.id)} className="text-slate-400 hover:text-red-500 transition-colors p-1 text-sm">✕</button>
            </div>
          ))}
          {words.length === 0 && <p className="text-sm text-slate-400 text-center py-8">Keine Wörter vorhanden. Füge welche hinzu!</p>}
        </div>
      </div>
    </div>
  );
}

// ── MODULE 2: KENNENLERNEN ────────────────────────────────────
function IntroModule({ words, apiKey }) {
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true); setResult("");
    const wordList = words.map((w) => w.word).join(", ");
    const prompt = `Erkläre die folgenden Wörter für einen Deutschlerner (B1 Niveau): ${wordList}. 
    Gib die Antwort EXAKT in dieser Struktur für jedes Wort zurück, ohne zusätzliche Labels oder Überschriften. 
    Nutze keine Tabellen. Trenne die Wörter durch eine Leerzeile: [Wort] - [Ukrainische Übersetzung]
    [Ein klarer, nützlicher Beispielsatz auf Deutsch für den Alltag] 
    [Kurze Wortbildung oder ein einzelner erklärender Satz zur Bedeutung, nur wenn sinnvoll] 
    Wichtig: 
    Wenn das Verb reflexiv ist, setze den Buchstaben (r) davor.
    Wenn das Wort keine sinnvolle Wortbildung hat, gib stattdessen einen kurzen erklärenden Satz zur Bedeutung. 
    Wenn das Wort eine klare Ableitung hat, erkläre diese in einem Satz. Keine zusätzlichen Formatierungen.`;

    try {
      const text = await callGemini(prompt, apiKey);
      setResult(text);
    } catch (e) { setResult(`⚠️ Fehler: ${e.message}`); }
    setLoading(false);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Kennenlernen</h1>
        <p className="text-slate-500 text-sm mt-1">Lerne die Struktur, Bedeutung und Wortbildung deiner ausgewählten Wörter kennen.</p>
      </div>
      <button onClick={generate} disabled={loading || words.length === 0} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors disabled:opacity-50">
        {loading ? "Generiere..." : "Erklärungen laden"}
      </button>
      {loading && <LoadingSpinner/>}
      {result && (
        <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm"><SafeMarkdown text={result}/></div>
      )}
    </div>
  );
}

// ── MODULE 3: LESEVERSTEHEN (DTZ B1 TEXT) ─────────────────────
function TextModule({ words, apiKey }) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true); setText("");
    const wordList = words.map((w) => w.word).join(", ");
    const prompt = `Schreibe einen lesbaren Text auf B1-Niveau zur Vorbereitung auf den Deutsch-Test für Zuwanderer (DTZ B1).
Nutze typische Alltagsthemen.
Absolut KEINE Fantasy- oder Detektivgeschichten. Nutze lebendige, echte Sprache.
Integriere unbedingt auf natürliche Weise folgende Wörter: ${wordList}.

WICHTIG: Markiere ausschließlich die Wörter aus dieser Liste ${wordList} fett.
Verwende keine anderen Formatierungen wie Kursivschrift, Unterstreichungen, Emojis oder Sonderzeichen.`;

    try {
      const res = await callGemini(prompt, apiKey);
      setText(res);
    } catch (e) { setText(`⚠️ Fehler: ${e.message}`); }
    setLoading(false);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Leseverstehen (DTZ B1)</h1>
        <p className="text-slate-500 text-sm mt-1">Ein maßgeschneiderter Text im Stil der DTZ-Prüfung, der deine Wörter beinhaltet.</p>
      </div>
      <button onClick={generate} disabled={loading || words.length === 0} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors disabled:opacity-50">
        {loading ? "Text wird geschrieben..." : "DTZ-Text generieren"}
      </button>
      {loading && <LoadingSpinner/>}
      {text && (
        <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm"><SafeMarkdown text={text}/></div>
      )}
    </div>
  );
}

// ── MODULE 4: WORT-QUIZ (TRICKY MULTIPLE CHOICE) ──────────────
function QuizModule({ words, apiKey }) {
  const [quizData, setQuizData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);

  const generate = async () => {
    setLoading(true); setQuizData(null); setSelectedAnswers({}); setShowResults(false);
    const wordList = words.map((w) => w.word).join(", ");
    const prompt = `Erstelle ein anspruchsvolles Multiple-Choice-Quiz für diese Wörter: ${wordList}.
Für JEDES Wort muss es eine Aufgabe geben: Entweder wird eine Situation beschrieben oder eine Lücke in einem formellen Satz gelassen.
Es gibt exakt 3 Antwortmöglichkeiten zur Auswahl. Die falschen Optionen müssen "Tricks" enthalten.
Es darf absolut nur EINE eindeutig richtige Antwort geben!
Antworte AUSSCHLIESSLICH im folgenden JSON-Format, ohne Markdown-Code-Blöcke oder Kommentare:
{"questions": [{"word": "Wort", "q": "Kontextbeschreibung...", "options": ["A", "B", "C"], "correctIndex": 0}]}`;

    try {
      const text = await callGemini(prompt, apiKey);
      // ВИПРАВЛЕНО: Безпечний парсинг без "голих" зворотних апострофів
      const cleanJson = text.replace(new RegExp('```json|```', 'gi'), '').trim();
      setQuizData(JSON.parse(cleanJson));
    } catch (e) { alert("Fehler beim Erstellen des Quiz. Bitte erneut versuchen."); }
    setLoading(false);
  };

  const handleSelect = (qIdx, oIdx) => {
    if (showResults) return;
    setSelectedAnswers({ ...selectedAnswers, [qIdx]: oIdx });
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Wort-Quiz</h1>
        <p className="text-slate-500 text-sm mt-1">Test mit "Tricks": Achte genau auf das Register, die Formalität und den Kontext.</p>
      </div>
      <button onClick={generate} disabled={loading || words.length === 0} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors disabled:opacity-50">
        {loading ? "Quiz wird erstellt..." : "Quiz starten"}
      </button>
      {loading && <LoadingSpinner />}
      {quizData?.questions && (
        <div className="space-y-4">
          {quizData.questions.map((q, qIdx) => (
            <div key={qIdx} className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm space-y-3">
              <p className="text-sm font-semibold text-slate-900">{qIdx + 1}. {q.q}</p>
              <div className="grid grid-cols-1 gap-2">
                {q.options.map((opt, oIdx) => {
                  const isSelected = selectedAnswers[qIdx] === oIdx;
                  const isCorrect = q.correctIndex === oIdx;
                  let btnClass = "border-slate-200 hover:bg-slate-50 text-slate-700";
                  if (isSelected && !showResults) btnClass = "border-slate-900 bg-slate-900 text-white";
                  if (showResults) {
                    if (isCorrect) btnClass = "border-emerald-500 bg-emerald-50 text-emerald-900 font-medium";
                    else if (isSelected && !isCorrect) btnClass = "border-red-500 bg-red-50 text-red-900";
                  }
                  return (
                    <button key={oIdx} onClick={() => handleSelect(qIdx, oIdx)} className={`w-full text-left p-3 border rounded-xl text-xs transition-all ${btnClass}`}>
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          {!showResults && (
            <button onClick={() => setShowResults(true)} disabled={Object.keys(selectedAnswers).length < quizData.questions.length} className="w-full py-2.5 bg-slate-950 text-white rounded-xl text-sm font-medium disabled:opacity-40">
              Antworten prüfen
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── MODULE 5: LÜCKENTEXT ──────────────────────────────────────
function FillBlanksModule({ words, apiKey }) {
  const [exercise, setExercise] = useState(null);
  const [loading, setLoading] = useState(false);
  const [answers, setAnswers] = useState({});
  const [feedback, setFeedback] = useState("");
  const [checking, setChecking] = useState(false);

  const generate = async () => {
    setLoading(true); setExercise(null); setAnswers({}); setFeedback("");
    const wordList = words.map((w) => w.word).join(", ");
    const prompt = `Schreibe einen zusammenhängenden Alltagstext auf Deutsch (B1) mit maximal 10 Lücken. 
Ersetze die Wörter aus dieser Liste: ${wordList} durch Lücken im Format __1__, __2__ etc. 
Antworte AUSSCHLIESSLICH im folgenden JSON-Format:
{"text": "Heute musste ich einen [LÜCKE_1] vereinbaren...", "correct": {"1": "Termin"}}`;

    try {
      const text = await callGemini(prompt, apiKey);
      // ВИПРАВЛЕНО: Безпечний парсинг
      const cleanJson = text.replace(new RegExp('```json|```', 'gi'), '').trim();
      setExercise(JSON.parse(cleanJson));
    } catch (e) { alert("Fehler beim Generieren. Versuche es noch einmal."); }
    setLoading(false);
  };

  const checkAnswers = async () => {
    setChecking(true);
    const prompt = `Der Schüler hat folgende Lücken ausgefüllt im Text: "${exercise.text}".
Vom System erwartete richtige Wörter: ${JSON.stringify(exercise.correct)}.
Eingaben des Schülers: ${JSON.stringify(answers)}.
Überprüfe die Antworten des Schülers auf Deutsch. Sag kurz bei jeder Lücke, ob es richtig oder falsch ist. Falls falsch, nenne das richtige Wort und erkläre die Grammatik (z.B. Endung oder Fall), warum genau dieses Wort dorthin gehört.`;

    try {
      const fbText = await callGemini(prompt, apiKey);
      setFeedback(fbText);
    } catch (e) { setFeedback("Prüfungsfehler."); }
    setChecking(false);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Lückentext</h1>
        <p className="text-slate-500 text-sm mt-1">Fülle die Lücken im Text sinnvoll aus und lasse deine Grammatik korrigieren.</p>
      </div>
      <button onClick={generate} disabled={loading || words.length === 0} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors disabled:opacity-50">
        Übung erstellen
      </button>
      {loading && <LoadingSpinner />}
      {exercise && (
        <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm space-y-4">
          <p className="text-slate-800 leading-relaxed text-sm whitespace-pre-wrap">{exercise.text}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-4 border-t border-slate-50">
            {Object.keys(exercise.correct).map((num) => (
              <div key={num} className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-400">Lücke {num}:</span>
                <input
                  type="text"
                  value={answers[num] || ""}
                  onChange={(e) => setAnswers({ ...answers, [num]: e.target.value })}
                  placeholder="Wort eintragen..."
                  className="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-slate-900"
                />
              </div>
            ))}
          </div>
          <button onClick={checkAnswers} disabled={checking} className="w-full mt-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium">
            {checking ? "Prüfe..." : "Lücken prüfen"}
          </button>
        </div>
      )}
      {feedback && (
        <div className="bg-emerald-50/50 p-6 rounded-xl border border-emerald-100 text-sm"><SafeMarkdown text={feedback} /></div>
      )}
    </div>
  );
}

// ── MODULE 6: EIGENE ERKLÄRUNG ────────────────────────────────
function ExplainModule({ words, apiKey }) {
  const [wordObj, setWordObj] = useState(null);
  const [explanation, setExplanation] = useState("");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);

  const selectWord = () => {
    const randomWord = words[Math.floor(Math.random() * words.length)];
    setWordObj(randomWord); setExplanation(""); setFeedback("");
  };

  const check = async () => {
    setLoading(true); setFeedback("");
    const prompt = `Du bist ein präziser Deutschlehrer für das B1-Niveau (DTZ-Vorbereitung). 
Ein Schüler versucht das Wort "${wordObj.word}" mit eigenen Worten auf Deutsch zu erklären.
Die Erklärung des Schülers lautet: "${explanation}"

Bewerte diese Erklärung komplett auf Deutsch. Halte dich STRIKT an das folgende Format und verwende KEINE Listenpunkte wie "•", "-" oder "*". 

### 1. Inhaltliche Richtigkeit
[Schreibe hier, ob die Definition inhaltlich richtig ist und das Wort gut erklärt. Nutze **Fettdruck** für Schlüsselwörter.]

### 2. Fehlerkorrektur
Korrigiere kurz hier die Grammatik- oder Wortwahlfehler. Schreibe jeden Fehler in eine neue Zeile.
Wenn alles korrekt ist, schreibe einfach: Kein Fehler vorhanden. Gut gemacht!

### 3. Perfekte Definition
Hier ist eine einfache und klare Definition als Orientierung für das B1-Niveau:
[Schreibe hier die ideale Definition.]`;

    try {
      const fb = await callGemini(prompt, apiKey);
      setFeedback(fb);
    } catch (e) { setFeedback("Fehler bei der Prüfung."); }
    setLoading(false);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Eigene Erklärung</h1>
        <p className="text-slate-500 text-sm mt-1">Erhalte ein zufälliges Wort und versuche, es selbst auf Deutsch zu umschreiben.</p>
      </div>
      <button onClick={selectWord} disabled={words.length === 0} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors">
        🎲 Wort auslösen
      </button>
      {wordObj && (
        <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm space-y-4">
          <div className="text-center py-4 bg-slate-50 rounded-lg font-bold text-xl text-slate-900 tracking-wide">{wordObj.word}</div>
          <textarea
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Schreibe deine Erklärung auf Deutsch..."
            className="w-full h-28 p-3 border border-slate-200 rounded-lg text-sm outline-none focus:border-slate-900 resize-none"
          />
          <button onClick={check} disabled={loading || !explanation.trim()} className="w-full py-2 bg-slate-950 text-white rounded-lg text-sm font-medium">
            {loading ? "Wird geprüft..." : "Meine Erklärung prüfen"}
          </button>
        </div>
      )}
      {feedback && (
        <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm"><SafeMarkdown text={feedback} /></div>
      )}
    </div>
  );
}

// ── MODULE 7: GESCHICHTE SCHREIBEN ────────────────────────────
function StoryModule({ words, apiKey }) {
  const [selectedWords, setSelectedWords] = useState([]);
  const [story, setStory] = useState("");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);

  const select5Words = () => {
    const shuffled = [...words].sort(() => 0.5 - Math.random());
    setSelectedWords(shuffled.slice(0, 5)); setStory(""); setFeedback("");
  };

  const checkStory = async () => {
    setLoading(true); setFeedback("");
    const wordList = selectedWords.map((w) => w.word).join(", ");
    const prompt = `Bewerte die B1-Geschichte kurz und streng nach Format.
Wörter: ${wordList}.
Schülertext: "${story}"

Format-Regeln: KEINE Listenpunkte (•, -, *). KEINE Sternchen (**) am Zeilenanfang. Max. 5 Sätze pro Abschnitt.

### 1. Verwendung der Wörter
[Ob alle 5 Wörter korrekt verwendet wurden. Max. 4 Sätze auf Deutsch.]

### 2. Grammatikfehler und Korrektur
Fehler im Text: **Falsch:** "..." -> **Richtig:** "..." (Erklärung kurz)
[Wenn fehlerfrei: Kein Fehler vorhanden.]`;

    try {
      const fb = await callGemini(prompt, apiKey);
      setFeedback(fb);
    } catch (e) { setFeedback("Fehler bei der Überprüfung."); }
    setLoading(false);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Geschichte schreiben</h1>
        <p className="text-slate-500 text-sm mt-1">Schreibe eine kurze Alltagsepisode unter Verwendung von 5 zufälligen Wörtern.</p>
      </div>
      <button onClick={select5Words} disabled={words.length < 5} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors disabled:opacity-40">
        🎲 5 Wörter wählen
      </button>
      {words.length < 5 && <p className="text-xs text-amber-600 font-medium">Bitte füge mindestens 5 Wörter auf der Startseite hinzu.</p>}
      {selectedWords.length > 0 && (
        <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {selectedWords.map((w) => (
              <span key={w.id} className="px-2.5 py-1 bg-slate-100 text-slate-800 rounded-full font-medium text-xs border border-slate-200">{w.word}</span>
            ))}
          </div>
          <textarea
            value={story}
            onChange={(e) => setStory(e.target.value)}
            placeholder="Schreibe deine Geschichte (z.B. eine E-Mail, eine Alltagssituation)..."
            className="w-full h-40 p-3 border border-slate-200 rounded-lg text-sm outline-none focus:border-slate-900"
          />
          <button onClick={checkStory} disabled={loading || !story.trim()} className="w-full py-2 bg-slate-950 text-white rounded-lg text-sm font-medium">
            {loading ? "Geschichte wird analysiert..." : "Geschichte prüfen"}
          </button>
        </div>
      )}
      {feedback && (
        <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm"><SafeMarkdown text={feedback} /></div>
      )}
    </div>
  );
}

// ── MAIN APP CONTAINER ────────────────────────────────────────
export default function App() {
  const [words, setWords] = useState(() => {
    const local = localStorage.getItem("wordList");
    return local ? JSON.parse(local) : DEFAULT_WORDS;
  });
  
  const [apiKey, setApiKey] = useState(() => {
    return localStorage.getItem("geminiApiKey") || "";
  });

  const [activeModule, setActiveModule] = useState("words");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem("wordList", JSON.stringify(words));
  }, [words]);

  useEffect(() => {
    localStorage.setItem("geminiApiKey", apiKey);
  }, [apiKey]);

  const renderActiveModule = () => {
    switch (activeModule) {
      case "words": return <WordsModule words={words} setWords={setWords} />;
      case "intro": return <IntroModule words={words} apiKey={apiKey} />;
      case "text": return <TextModule words={words} apiKey={apiKey} />;
      case "quiz": return <QuizModule words={words} apiKey={apiKey} />;
      case "fill": return <FillBlanksModule words={words} apiKey={apiKey} />;
      case "explain": return <ExplainModule words={words} apiKey={apiKey} />;
      case "story": return <StoryModule words={words} apiKey={apiKey} />;
      default: return null;
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 font-sans antialiased overflow-hidden selection:bg-slate-200">
      
      
      {isSettingsOpen && (
        <SettingsModal 
          apiKey={apiKey} 
          setApiKey={setApiKey} 
          onClose={() => setIsSettingsOpen(false)} 
        />
      )}

      
      <div className={`bg-slate-950 text-slate-400 flex flex-col transition-all duration-300 ${sidebarOpen ? "w-64 min-w-64" : "w-0 min-w-0"} overflow-hidden z-20 absolute md:relative h-full`}>
        <div className="p-5 border-b border-slate-900 flex justify-between items-center">
          <div>
            <div className="text-white font-bold tracking-tight text-sm uppercase">🇩🇪 Deutsch B1</div>
            <p className="text-[10px] text-slate-500 mt-0.5">DTZ Vorbereitung</p>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="text-slate-500 hover:text-white md:hidden text-lg">✕</button>
        </div>
        
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {MODULES.map((m) => (
            <button
              key={m.id}
              onClick={() => { setActiveModule(m.id); if(window.innerWidth < 768) setSidebarOpen(false); }}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 ${activeModule === m.id ? "bg-white text-slate-950 font-semibold" : "hover:text-white hover:bg-slate-900"}`}
            >
              {m.label}
            </button>
          ))}
        </nav>
        
        
        <div className="p-4 border-t border-slate-900 flex items-center justify-between">
          <button 
            onClick={() => setIsSettingsOpen(true)} 
            className="text-slate-500 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-slate-800 focus:outline-none"
            title="Einstellungen"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
            </svg>
          </button>
          <span className="text-[11px] text-slate-600 font-medium">{words.length} / 10 Wörter aktiv</span>
        </div>
      </div>

      
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        
        <header className="bg-white border-b border-slate-100 px-5 py-3.5 flex items-center gap-4 shadow-sm">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-slate-600 hover:text-slate-950 p-1 text-sm focus:outline-none">
            ☰
          </button>
          <span className="font-bold text-slate-900 text-sm tracking-tight">
            {MODULES.find((m) => m.id === activeModule)?.label}
          </span>
        </header>

        
        <main className="flex-1 overflow-y-auto p-5 md:p-8">
          <div className="max-w-3xl mx-auto">
            {renderActiveModule()}
          </div>
        </main>
      </div>
    </div>
  );
}