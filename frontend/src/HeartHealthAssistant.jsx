import PreventionExplainer from './PreventionExplainer';
import PressureAlert from './PressureAlert';
import { useEffect, useRef, useState } from 'react';
import { RiskExplanation } from './PatientSummary';

const starterQuestions = [
  'How do I check my blood pressure at home?',
  'What is the difference between LDL and HDL?',
  'What support can help me quit smoking?',
];

const modelNames = {
  'medgemma:4b': 'MedGemma 4B',
  'qwen3:latest': 'Qwen3 8B',
  'qwen3:8b': 'Qwen3 8B',
};

function AssistantReply({ answer, assessment }) {
  if (!answer) return <p className="advice-message" role="status">Looking up guidance…</p>;
  if (answer.status === 'unavailable') {
    return (
      <p className="advice-message">
        The assistant is unavailable. You can still read the{' '}
        <a href="https://www.cdc.gov/heart-disease/prevention/" target="_blank" rel="noreferrer">CDC’s prevention guidance</a>.
      </p>
    );
  }
  const modelName = modelNames[answer.model] ?? answer.model;
  return (
    <div className={`advice-message advice-${answer.status}`} role={answer.status === 'emergency' ? 'alert' : undefined}>
      {answer.status === 'explain_risk' && assessment && <RiskExplanation result={assessment.result} />}
      {answer.status === 'prevention' && assessment && <PreventionExplainer inputs={assessment.inputs} />}
      {answer.status === 'clarify' && !answer.guidance.length && (
        <p>Ask a specific question about heart-health habits, blood pressure, cholesterol, tobacco, sleep, or preparing for a visit.</p>
      )}
      {answer.guidance.map((item) => (
        <div className="advice-card" key={item.title}>
          <h3>{item.title}</h3>
          <p>{item.text}</p>
          <a href={item.url} target="_blank" rel="noreferrer">{item.source}</a>
        </div>
      ))}
      <p className="advice-provenance">{modelName ? `Selected by ${modelName} locally` : 'Built-in CardioRisk guidance'}</p>
    </div>
  );
}

export default function HeartHealthAssistant({ assessment }) {
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState([]);
  const [attached, setAttached] = useState(false);
  const activeCase = attached ? assessment : null;
  const pending = useRef(null);
  const sequence = useRef(0);
  const log = useRef(null);
  const input = useRef(null);
  const lastTurn = turns.at(-1);
  const loading = Boolean(lastTurn && !lastTurn.answer);
  const stopped = lastTurn?.answer?.status === 'emergency';

  useEffect(() => () => {
    pending.current?.abort();
    pending.current = null;
  }, []);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [turns]);

  async function ask(question) {
    const text = question.trim();
    if (!text || pending.current || stopped) return;
    const request = new AbortController();
    pending.current = request;
    const id = ++sequence.current;
    const previousTopics = lastTurn?.answer?.topics ?? [];
    setDraft('');
    setTurns((current) => [...current.slice(-11), { id, text, answer: null }]);

    const payload = { question: text, previous_topics: previousTopics };
    if (lastTurn?.answer?.follow_up) payload.follow_up = lastTurn.answer.follow_up;
    if (activeCase) {
      const { profile, inputs } = activeCase;
      payload.case_measurements = {
        diabetes: profile.diabetes || 'unknown',
        systolic_bp_mmhg: inputs.systolic_bp_mmhg,
        diastolic_bp_mmhg: profile.diastolic_bp_mmhg ? Number(profile.diastolic_bp_mmhg) : null,
        pulse_bpm: profile.pulse_bpm ? Number(profile.pulse_bpm) : null,
        measurement_condition: profile.measurement_condition || null,
      };
    }

    let answer;
    try {
      const response = await fetch('/api/advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: request.signal,
      });
      if (!response.ok) throw new Error('Advice request failed.');
      answer = await response.json();
    } catch {
      answer = { status: 'unavailable' };
    }
    if (pending.current !== request || request.signal.aborted) return;
    pending.current = null;
    setTurns((current) => current.map((turn) => turn.id === id ? { ...turn, answer } : turn));
  }

  function clear() {
    pending.current?.abort();
    pending.current = null;
    setTurns([]);
    setDraft('');
    requestAnimationFrame(() => input.current?.focus());
  }

  return (
    <section className="panel advice-section" id="heart-health" aria-labelledby="advice-title">
      <div className="advice-intro">
        <h2 id="advice-title">Heart health assistant</h2>
        <p>Ask about prevention, understand common measurements, or prepare questions for a clinician.</p>
        {import.meta.env.MODE === 'hosted' ? (
          <p>This demo uses built-in guidance. Questions and attached readings go to the server. Use fictional details only.</p>
        ) : <p>For general education. Keep names and identifying details out of the chat.</p>}
        <a href="https://www.heart.org/en/about-us/heart-attack-and-stroke-symptoms" target="_blank" rel="noreferrer">Heart attack and stroke warning signs</a>
      </div>
      <div className="advice-conversation">
        {assessment && (
          <div className="advice-context">
            <label>
              <input type="checkbox" checked={attached} disabled={stopped}
                onChange={(event) => { setAttached(event.target.checked); clear(); }} />
              Use this fictional assessment
            </label>
            <p>{activeCase ? 'Chat can use this case’s readings, diabetes history, prevention guidance and research estimate.' : 'General questions. Attach the assessment to ask about this case.'}</p>
          </div>
        )}
        {activeCase && <PressureAlert profile={activeCase.profile} />}
        {turns.length > 0 && (
          <div className="advice-log" ref={log} role="log" aria-label="Heart health conversation" tabIndex="0">
            {turns.map(({ id, text, answer }) => (
              <div className="advice-turn" key={id}>
                <p className="advice-question">{text}</p>
                <AssistantReply answer={answer} assessment={activeCase} />
              </div>
            ))}
          </div>
        )}
        {turns.length === 0 && (
          <div className="advice-examples" aria-label="Example questions" role="group">
            {(activeCase ? ['Why did I get this result?', 'Is my blood pressure good?', 'Is my pulse normal?'] : starterQuestions).map((question) => (
              <button key={question} type="button" onClick={() => ask(question)}>{question}</button>
            ))}
          </div>
        )}
        <form className="advice-compose" onSubmit={(event) => { event.preventDefault(); ask(draft); }}>
          <label className="field" htmlFor="advice-question">
            <span className="field-label">Ask a heart-health question</span>
            <textarea
              id="advice-question" ref={input} rows="2" maxLength={800}
              value={draft} disabled={stopped} required
              onChange={(event) => setDraft(event.target.value)}
            />
          </label>
          <div className="advice-actions">
            <button type="submit" className="advice-send" disabled={loading || stopped}>Send question</button>
            {turns.length > 0 && <button type="button" className="advice-clear" onClick={clear}>Clear conversation</button>}
          </div>
        </form>
      </div>
    </section>
  );
}
