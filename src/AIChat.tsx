import { memo, useEffect, useRef, useState } from "react";
import { ArrowUp, Sparkles } from "lucide-react";
import { Row, useDesk } from "./ui";
import { useResults } from "./Search";
import { answer, contextualQuery, exampleQuestions } from "./ask";

type Ask = (question: string) => void;

const Reply = memo(function Reply({ query, ask }: { query: string; ask: Ask }) {
  const desk = useDesk();
  const hits = useResults(query);
  const { text, links } = answer(desk, query, hits);
  return (
    <div className="ai-reply">
      <Sparkles size={19} />
      <div className="grow">
        <p>{text}</p>
        {links.map((a, i) => (
          <Row key={i} title={a.title} sub={a.note} click={() => desk.open(a.kind, a.id, a.arg)} />
        ))}
        {!links.length && (
          <div className="chips">
            {exampleQuestions(desk).filter((q) => q !== query).slice(0, 2).map((q) => (
              <button key={q} onClick={() => ask(q)}>{q}</button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

export function AIChat({ questions, ask }: { questions: string[]; ask: Ask }) {
  const { people } = useDesk();
  const [draft, setDraft] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const box = log.current;
      const latest = box?.lastElementChild;
      if (box && latest instanceof HTMLElement) box.scrollTop = latest.offsetTop;
      input.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [questions.length]);
  function send() {
    if (!draft.trim()) return;
    ask(draft.trim());
    setDraft("");
  }
  let query = "";
  return (
    <div className="ai-chat">
      <small>本地演示 · 仅根据当前身份可见的示例记录回答</small>
      <div className="ai-log" ref={log} role="log" aria-label="问答记录">
        {questions.map((q, i) => {
          query = contextualQuery(people, q, query);
          return (
            <div key={i}>
              <p className="ai-question">{q}</p>
              <Reply query={query} ask={ask} />
            </div>
          );
        })}
      </div>
      <div className="ai-compose">
        <textarea
          ref={input}
          rows={2}
          aria-label="继续提问"
          placeholder="继续提问…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || e.keyCode === 229) return;
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
        />
        <button aria-label="发送问题" disabled={!draft.trim()} onClick={send}>
          <ArrowUp size={20} />
        </button>
      </div>
    </div>
  );
}
