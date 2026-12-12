import { useEffect, useRef, useState } from 'react';

export default function FreeTextAnswer({ question, onConfirm, onUrgent, formatAnswer }) {
  const [text, setText] = useState('');
  const [proposal, setProposal] = useState(null);
  const [loading, setLoading] = useState(false);
  const pending = useRef(null);
  const feedback = useRef(null);

  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => {
    if (proposal) feedback.current?.focus();
  }, [proposal]);

  async function interpret(event) {
    event.preventDefault();
    if (pending.current || !text.trim()) return;
    const request = new AbortController();
    pending.current = request;
    setLoading(true);
    setProposal(null);
    try {
      const response = await fetch('/api/interview/interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ field: question.field, text }),
        signal: request.signal,
      });
      if (!response.ok) throw new Error('Interpretation failed.');
      const result = await response.json();
      if (request.signal.aborted) return;
      if (result.status === 'urgent') {
        onUrgent();
      } else {
        setProposal(result);
      }
    } catch {
      if (!request.signal.aborted) setProposal({ status: 'unavailable' });
    } finally {
      if (!request.signal.aborted) {
        pending.current = null;
        setLoading(false);
      }
    }
  }

  let message;
  if (proposal?.status === 'answer') {
    message = `Use “${formatAnswer(question, proposal)}” for ${question.label.toLowerCase()}?`;
  } else if (proposal?.status === 'clarify') {
    if (question.cholesterol) {
      message = 'Give one cholesterol value with its unit, mg/dL or mmol/L, or use the fields above.';
    } else if (question.field === 'prior_cvd') {
      message = 'Answer for all five conditions, or choose an option above.';
    } else {
      message = 'I couldn’t identify a single answer. Try rephrasing it or use the controls above.';
    }
  } else if (proposal?.status === 'unavailable') {
    message = 'The local language model is unavailable. You can continue with the controls above.';
  }

  return (
    <details className="interview-free-text">
      <summary>Answer in your own words</summary>
      <form onSubmit={interpret}>
        <label className="field">
          <span className="field-label">Fictional reply</span>
          <textarea
            rows="2" maxLength={300} required value={text} disabled={loading}
            placeholder="Enter an answer to this question"
            onChange={(event) => {
              setText(event.target.value);
              setProposal(null);
            }}
          />
        </label>
        <button type="submit" disabled={loading}>
          {loading ? 'Interpreting…' : 'Interpret answer'}
        </button>
        {message && <p className="interview-hint" ref={feedback} tabIndex="-1">{message}</p>}
        {proposal?.status === 'answer' && (
          <button
            type="button" className="use-interpreted-answer"
            onClick={() => onConfirm(proposal.value, proposal.unit)}
          >
            Use this answer
          </button>
        )}
      </form>
    </details>
  );
}
