import { useState } from "react";
import { ChevronLeft, ChevronRight, CalendarPlus, TriangleAlert } from "lucide-react";
import { addDays, dateText, dayName, done, has, lookup, roles } from "./model";
import { taskLabel, useDesk } from "./ui";
import {
  academic,
  calendarDays,
  calendarEntries,
  categories,
  monthStart,
  type CalendarEntry,
  type Category,
} from "./overview";

function useEntries() {
  const { d, sid, r, jobs, people } = useDesk();
  return calendarEntries(jobs, r === "student" ? [lookup(d, sid)] : people, r);
}

function EventButton({ event: e }: { event: CalendarEntry }) {
  const { d, open, r } = useDesk();
  let title, detail;
  if ("project" in e) {
    const { p, school } = e.project;
    title = (r === "student" ? "" : p.name + " · ") + school.name;
    detail = school.steps["网上提交"] ? "已提交" : school.choice;
  } else {
    const t = e.task;
    title = taskLabel(d, t, r);
    if (e.time && t.stage === "待确认时间")
      title = (r === "student" ? "" : lookup(d, t.sid).name + " · ") + t.course!.subject;
    detail = e.held ? "原时段保留" : t.stage;
    if (e.time) {
      const slot = e.held ? t.course!.held! : t.course!;
      detail += " · " + slot.teacher + " · " + slot.room;
    } else if (e.type === "跟进日") {
      detail = roles[t.follow!.by][1] + "跟进";
    } else if (e.type === "内部到期" && e.date && e.date < d.day && !done(t)) {
      detail = "已逾期 · " + detail;
    }
  }
  return (
    <button
      className="calendar-event"
      data-category={e.type}
      title={[e.date, e.time, title, detail].filter(Boolean).join(" · ")}
      onClick={() =>
        "task" in e
          ? open("任务", e.task.id)
          : open("院校", e.project.p.id, e.project.school.name)
      }
    >
      <span>{e.time} {e.type}</span>
      <strong>{title}</strong>
      <small>{detail}</small>
      {e.conflict && <em><TriangleAlert size={13} />时段冲突</em>}
    </button>
  );
}

export function DayAgenda({ day, category }: { day: string; category: string }) {
  const { r, d, open } = useDesk();
  const list = useEntries().filter((e) => e.date === day && (!category || category === e.type));
  return (
    <div className="day-agenda">
      {category && <small>当前筛选 · {category}</small>}
      {list.map((e, i) => <EventButton event={e} key={i} />)}
      {!list.length && <p>当天没有符合条件的安排。</p>}
      {day >= d.day && has(r, "senior", "supervisor") && (
        <div className="actions">
          <button className="soft" onClick={() => open("预约", "", day)}>安排一对一</button>
          <button className="soft" onClick={() => open("班课", "", day)}>开设班课</button>
        </div>
      )}
    </div>
  );
}

export function Calendar() {
  const { d, r, open } = useDesk();
  const [date, setDate] = useState(d.day);
  const [month, setMonth] = useState(false);
  const [expanded, expand] = useState(false);
  const [type, setType] = useState<Category | "">("");
  const entries = useEntries();
  const days = calendarDays(date, month);
  const last = days[days.length - 1];
  const period = month ? "月" : "周";
  const inMonth = (day: string) => day.slice(0, 7) === date.slice(0, 7);
  const visible = entries.filter((e) => e.date >= days[0] && e.date <= last);
  const range = visible.filter((e) => !month || inMonth(e.date));
  const matches = (e: CalendarEntry) => !type || type === e.type;
  const unknown = entries.filter((e) => !e.date && matches(e));
  const filters = categories.filter((c) =>
    (academic(r) || (r === "student" && c !== "跟进日")) ||
    entries.some((e) => e.type === c),
  );
  const today = entries.filter((e) => e.date === d.day);
  const next = entries.find((e) => e.date > d.day && e.time);
  const step = (n: number) => setDate(month ? monthStart(date, n) : addDays(date, n * 7));
  const year = (s: string) => s.slice(0, 4) + "年";
  return (
    <section className={"panel calendar-panel" + (expanded ? " expanded" : "")} aria-label="日历视图">
      <div className="mobile-agenda">
        <div className="heading">
          <h2>今天 · {dateText(d.day)}</h2>
          <button className="more" onClick={() => open("日程", d.day)}>查看当天</button>
        </div>
        {today.slice(0, 2).map((e, i) => <EventButton key={i} event={e} />)}
        {!today.length && <small>今天没有安排</small>}
        {today.length > 2 && <button className="link" onClick={() => open("日程", d.day)}>另有 {today.length - 2} 条安排</button>}
        {next && <>
          <h2>下一节课 · {dateText(next.date)}</h2>
          <EventButton event={next} />
        </>}
        <div className="actions">
          <button className="soft" aria-expanded={expanded} onClick={() => expand(!expanded)}>{expanded ? "收起日历" : "展开周历"}</button>
          {has(r, "senior", "supervisor") && <button className="soft" onClick={() => open("预约")}>安排一对一</button>}
        </div>
      </div>
      <div className="calendar-toolbar">
        <h2 aria-live="polite">
          {month
            ? year(date) + Number(date.slice(5, 7)) + "月"
            : year(days[0]) + dateText(days[0]) + " – " +
              (year(days[0]) === year(last) ? "" : year(last)) + dateText(last)}
        </h2>
        <div className="calendar-controls">
          <button aria-label={"上一" + period} onClick={() => step(-1)}><ChevronLeft size={18} /></button>
          <button onClick={() => setDate(d.day)}>今天</button>
          <button aria-label={"下一" + period} onClick={() => step(1)}><ChevronRight size={18} /></button>
        </div>
        <div className="calendar-tools">
          {has(r, "senior", "supervisor") && (
            <button className="board-action" onClick={() => open("预约")}>
              <CalendarPlus size={16} />安排一对一
            </button>
          )}
          <div className="segments">
            <button aria-pressed={!month} onClick={() => setMonth(false)}>周历</button>
            <button aria-pressed={month} onClick={() => setMonth(true)}>月历</button>
          </div>
        </div>
      </div>
      <div className="category-filters" aria-label="按日程类型筛选">
        <button aria-pressed={!type} onClick={() => setType("")}>全部 {range.length}</button>
        {filters.map((c) => (
          <button
            key={c}
            aria-pressed={type === c}
            data-category={c}
            onClick={() => setType(type === c ? "" : c)}
          >
            <i />{c} {range.filter((e) => e.type === c).length}
          </button>
        ))}
      </div>
      <div className={"calendar-grid " + (month ? "month-grid" : "week-grid")}>
        {month && days.slice(0, 7).map((s) =>
          <div className="month-heading" key={s}>周{dayName(s).slice(-1)}</div>,
        )}
        {days.map((s) => {
          const list = visible.filter((e) => e.date === s && matches(e));
          const summary = [...new Set(list.map((e) => e.type))];
          const day = () => open("日程", s, type);
          return (
            <div
              key={s}
              className={"calendar-cell" + (s === d.day ? " today" : "") +
                (month && !inMonth(s) ? " outside" : "")}
            >
              <button
                className="day-button"
                aria-label={s + " " + dayName(s) + "，" + list.length + " 条日程"}
                aria-current={s === d.day ? "date" : undefined}
                onClick={day}
              >
                {!month && <span>周{dayName(s).slice(-1)}</span>}
                <time dateTime={s}>{Number(s.slice(-2))}</time>
                {month && <span className="day-marks">
                  {summary.slice(0, 4).map((c) => <i key={c} data-category={c} />)}
                </span>}
              </button>
              <div className="day-events">
                {list.slice(0, month ? 2 : list.length).map((e, i) => <EventButton key={i} event={e} />)}
                {month && list.length > 2 && (
                  <button className="day-more" onClick={day}>另有 {list.length - 2} 项</button>
                )}
                {!month && !list.length && <small>暂无安排</small>}
              </div>
            </div>
          );
        })}
      </div>
      <div className="calendar-foot">
        <small>点日期查看当日安排{has(r, "senior", "supervisor") ? "或排课" : ""}。同一事项的不同日期分别列出。</small>
        {!!unknown.length && <button onClick={() => open("日程", "", type)}>日期待定 {unknown.length} 项</button>}
      </div>
    </section>
  );
}
