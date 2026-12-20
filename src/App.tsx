import { useEffect, useRef, useState } from "react";
import { get, update } from "idb-keyval";
import {
  ArrowLeftRight,
  Bell,
  ChevronDown,
  BriefcaseBusiness,
  ArrowRight,
  X,
  CheckCircle2,
} from "lucide-react";
import { Dashboard, pages, menuIcons, isHome } from "./Dashboard";
import { Dialogs, unread, visibleMessages } from "./Dialogs";
import { SmartSearch } from "./Search";
import {
  actorName,
  canPerson,
  canSee,
  has,
  inbox,
  lookup,
  roles,
  seed,
  setOperator,
  taskBy,
  type Role,
  type Store,
} from "./model";
import {
  Avatar,
  Desk,
  type Commit,
  type Next,
  type Open,
  type Page,
  type View,
} from "./ui";
import { restore } from "./workflow";
import "./workspace.css";
import "./overview.css";

const key = "yuxi-demo-v2";
export default function App() {
  const [d, D] = useState(seed),
    [ready, R] = useState(false);
  const [r, setRole] = useState<Role>("student"),
    [sid, S] = useState("S-0001");
  const [page, P] = useState<Page>("我的任务"),
    [stack, modals] = useState<View[]>([]);
  const [note, N] = useState(""),
    [next, link] = useState<Next>();
  const saving = useRef(false);
  const [meetingIds, setMeetingIds] = useState<string[]>();
  const current = stack[stack.length - 1];
  const people = d.people.filter((p) => canPerson(r, p));
  const jobs = d.jobs.filter((t) => canSee(t, r, sid, d));
  const queue = inbox(d, r, sid);
  const name = actorName(d, r, sid);
  const me = r === "dual" ? "supervisor" : r;
  const messages = visibleMessages(d, r, sid);
  const student = r === "student";
  useEffect(() => {
    let active = true;
    get<Store>(key)
      .then((s) => {
        if (active && s) D(restore(s));
      })
      .catch(() => N("浏览器存储不可用，本次进度仅在页面内保留"))
      .finally(() => {
        if (active) R(true);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (note) {
      const id = setTimeout(() => N(""), 4500);
      return () => clearTimeout(id);
    }
  }, [note]);
  function close() {
    modals([]);
  }
  function back() {
    modals((a) => a.slice(0, -1));
  }
  function nav(p: Page) {
    P(p);
    close();
    window.scrollTo(0, 0);
  }
  function changeRole(role: Role, id = sid, job?: string) {
    const activeId = lookup(d, id)?.active ? id : "S-0001";
    setRole(role);
    setMeetingIds(undefined);
    S(activeId);
    nav(pages[role][0]);
    link(undefined);
    N("");
    const t = job && taskBy(d, job);
    if (t && canSee(t, role, activeId, d))
      modals([{ kind: "任务", id: t.id, arg: "" }]);
  }
  async function persist(value: Store, notice: string, after: () => void) {
    if (saving.current) return;
    saving.current = true;
    value.revision = d.revision + 1;
    let stale: Store | undefined;
    try {
      await update<Store>(key, (prev) => {
        if (prev && prev.revision !== d.revision) {
          stale = prev;
          return prev;
        }
        return value;
      });
    } catch {
      notice = "本次操作已生效，但浏览器未能保存，请检查本地空间。";
    } finally {
      saving.current = false;
    }
    if (stale) {
      D(restore(stale));
      close();
      link(undefined);
      S("S-0001");
      N("其他页面已更新记录，请重新核对后再操作");
      return;
    }
    D(value);
    after();
    N(notice);
  }
  const save: Commit = (notice, change, stay) => {
    const draft = structuredClone(d);
    setOperator(draft, r);
    const to = change(draft);
    void persist(draft, notice, () => {
      if (stay) stay();
      else close();
      link(to && !has(r, to.role) ? to : undefined);
      if (to) window.scrollTo(0, 0);
    });
  };
  const open: Open = (kind, id = "", arg = "") => {
    N("");
    if (kind === "消息" && messages.some((m) => unread(m, r))) {
      const s = structuredClone(d);
      visibleMessages(s, r, sid).forEach((m) => {
        if (unread(m, r)) m.seen = true;
      });
      void persist(s, "", () => {});
    }
    modals((a) => [...a, { kind, id, arg }]);
  };
  function reset() {
    void persist(seed(), "演示已重置", () => changeRole("student", "S-0001"));
  }
  if (!ready) return <main>正在载入工作台…</main>;
  return (
    <Desk.Provider
      value={{
        d,
        r,
        sid,
        name,
        me,
        page,
        people,
        meetingIds,
        setMeetingIds,
        jobs,
        queue,
        view: current,
        next,
        nav,
        open,
        close,
        back,
        save,
        changeRole,
        reset,
      }}
    >
      <header className={student ? "" : "staff"}>
        <div className="bar">
          <button className="logo" onClick={() => nav(pages[r][0])}>
            <svg viewBox="0 0 42 42" width="40" height="40">
              <path
                fill="#eb4537"
                d="M2 17 38 3q3-1 2 3L29 38q-1 3-4 1L15 28l17-17L11 25l-9-5q-3-2 0-3"
              />
              <path fill="#b92524" d="m11 25 21-14-17 17-3 8z" />
            </svg>
            屿浠{student ? "留学" : "教务"}
          </button>
          <nav>
            {pages[r].map((p) => {
              const Icon = menuIcons[p] || BriefcaseBusiness;
              const active = p === page || (p === pages[r][0] && isHome(r, page));
              return (
                <button
                  key={p}
                  className={active ? "on" : ""}
                  aria-current={active ? "page" : undefined}
                  onClick={() => nav(p)}
                >
                  <Icon size={19} />
                  {p}
                </button>
              );
            })}
          </nav>
          {!student && <SmartSearch key={r} />}
          <div className="tools">
            <button
              className="switch"
              onClick={() => open("角色")}
              aria-label={student ? "切换演示身份，进入教务端" : "切换演示身份"}
            >
              <ArrowLeftRight size={16} />
              {student ? "教务端" : "切换身份"}
            </button>
            <button
              className="bell"
              aria-label="消息"
              onClick={() => open("消息")}
            >
              <Bell size={22} />
              {messages.some((m) => unread(m, r)) && <i />}
            </button>
            <button
              className="profile"
              aria-label="个人中心"
              onClick={() => open("个人中心")}
            >
              <Avatar teacher={!student} />
              <span>
                {name}
                {!student && <small>{roles[r][0]}</small>}
              </span>
              <ChevronDown size={15} />
            </button>
          </div>
        </div>
      </header>
      <main>
        {next && (
          <div className="relay">
            <CheckCircle2 size={19} />
            <span className="grow">
              {note || "已保存，继续体验下一位的工作"}
            </span>
            <button onClick={() => changeRole(next.role, next.sid, next.job)}>
              切到{actorName(d, next.role, next.sid)} · {roles[next.role][0]}
              <ArrowRight size={16} />
            </button>
            <button
              aria-label="收起"
              onClick={() => {
                link(undefined);
                N("");
              }}
            >
              <X size={17} />
            </button>
          </div>
        )}
        <Dashboard key={r + sid + page} />
      </main>
      {current && (
        <Dialogs
          key={r + current.kind + current.id + stack.length}
          depth={stack.length}
        />
      )}
      {note && !next && (
        <div className="toast" role="status">
          {note}
        </div>
      )}
    </Desk.Provider>
  );
}
