import { applies, balance, dateText, done, has, slotText, type Job, type Person } from "./model.ts";
import { academic, overdue } from "./overview.ts";
import type { useDesk } from "./desk";
import type { Result } from "./Search";

type Scope = Pick<ReturnType<typeof useDesk>, "d" | "r" | "people" | "jobs" | "queue">;
type Link = Pick<Result, "kind" | "id" | "arg" | "title" | "note">;
type Reply = { text: string; links: Link[] };

export function exampleQuestions({ r, people, jobs }: Scope) {
  const examples = ["我有哪些待办？", "哪些任务已逾期？"];
  const student = academic(r) && people.find((p) => p.active);
  if (student) {
    examples.push(student.name + "还有多少课时？");
    if (jobs.some((t) => t.sid === student.id && t.kind === "推荐信"))
      examples.push(student.name + "的推荐信进展如何？");
  } else if (jobs.length) examples.push(jobs[0].id + " 现在是什么进度？");
  return examples;
}

const mentions = (people: Person[], q: string) =>
  people.filter((p) => q.includes(p.name) || q.toUpperCase().includes(p.id));
const hours = /课时|还剩几节课|剩多少节课/;

export function contextualQuery(people: Person[], text: string, last: string) {
  const q = text.replace(/\s+/g, "");
  if (!last) return q;
  const previous = mentions(people, last);
  const named = mentions(people, q);
  if (named.length === 1) {
    const student = named[0];
    const nameOnly = q.replace(/^那/, "").replace(/呢?[?？]?$/, "");
    if (nameOnly === student.name || nameOnly.toUpperCase() === student.id) {
      if (hours.test(last)) return student.id + "课时";
      if (previous.length === 1)
        return last.replace(previous[0].name, student.id).replace(previous[0].id, student.id);
    }
  }
  if (previous.length === 1 && !named.length && !/小[\u4e00-\u9fa5]|[stc]-\d/i.test(q)) {
    if (/^(那)?([他她]|还剩|还缺|还有多少|推荐信|成绩单|计划书|课时)|(?:催|提醒)(?:一下)?[他她]/.test(q))
      return previous[0].id + q;
  }
  return q;
}

export function answer({ d, r, people, jobs, queue }: Scope, q: string, hits: Result[]): Reply {
  const named = mentions(people, q);
  const p = named[0];
  const taskLink = (t: Job): Link => {
    const name = !["班课", "截止变更"].includes(t.kind) && people.find((a) => a.id === t.sid)?.name;
    const time = t.course ? slotText(t.course.slot) : t.due && "到期 " + dateText(t.due);
    return {
      kind: "任务", id: t.id, title: (name ? name + " · " : "") + (t.course?.subject || t.title),
      note: [t.id, t.stage, time].filter(Boolean).join(" · "),
    };
  };
  if (named.length > 1)
    return { text: "请用学生编号指定一位学生，再告诉我想查什么。", links: hits };
  if (!p && /小[\u4e00-\u9fa5]|s-\d/i.test(q))
    return { text: "在当前可见范围内没有找到这位学生，请核对姓名或编号。", links: [] };
  const relevant = (t: Job) => !p || applies(t, p.id);
  const who = p ? p.name + "的" : "";
  if (/逾期|超期/.test(q)) {
    const tasks = jobs.filter((t) => relevant(t) && overdue(t, d.day));
    return tasks.length ? { text: who + "逾期任务有 " + tasks.length + " 项。", links: tasks.map(taskLink) } :
      { text: "截至" + dateText(d.day) + "，" + (p?.name || "当前可见范围内") + "没有逾期任务。", links: [] };
  }
  if (/待办|先做|要做什么|需要我|我(的|有哪些)任务|今天.*(处理|任务|跟进|做什么)/.test(q)) {
    const tasks = queue.filter(relevant);
    if (!tasks.length) return { text: p ? "目前没有与" + p.name + "相关的待办。" : "目前没有需要你处理的待办。", links: [] };
    const links = (p ? tasks : tasks.slice(0, 3)).map(taskLink);
    if (links.length < tasks.length)
      links.push({ kind: "全部任务", title: "查看全部待办", note: "按工作台优先级排列" });
    return { text: "你有 " + tasks.length + " 项" + (p ? "与" + p.name + "相关的" : "") + "待办，建议先处理「" + links[0].title + "」。", links };
  }
  if (hours.test(q) && !/核对/.test(q)) {
    if (!academic(r)) return { text: "当前岗位无法查看学生的课时余额。", links: [] };
    if (!p?.active) return { text: "请告诉我在读学生的姓名或编号，我可以帮你查剩余课时。", links: [] };
    const b = balance(d, p);
    return {
      text: p.name + "还有 " + b.free + " 小时可用，已用 " + b.used + " 小时，预约占用 " + b.booked + " 小时。",
      links: [{ kind: "课时", id: p.id, title: "查看课时明细", note: p.name + " · " + p.id }],
    };
  }
  if (p && /缺什么|哪些材料|什么材料|材料.*没交/.test(q) && !/催|提醒|承诺/.test(q)) {
    const tasks = jobs.filter((t) => relevant(t) && !done(t) && t.actor === "student" &&
      ["成绩", "计划书", "推荐信"].includes(t.kind));
    return tasks.length ? { text: p.name + "还有 " + tasks.length + " 项材料需要处理。", links: tasks.map(taskLink) } :
      { text: "暂时没有查到需要" + p.name + "处理的成绩、计划书或推荐信。", links: [] };
  }
  const first = hits[0];
  if (!first) return { text: "暂时没找到相关记录。可以补充学生姓名、事项编号，或试试下面的问题。", links: [] };
  if (first.kind === "名单") {
    const tasks = jobs.filter((t) => !done(t) && (first.arg === "承诺未完成"
      ? t.promise : t.follow && !has(r, t.actor)));
    return { text: "「" + first.title + "」中有 " + tasks.length + " 项，可以打开名单逐一跟进。", links: hits };
  }
  if (first.kind === "提醒")
    return { text: "请选择要提醒的事项，核对收件人和内容后再发送。", links: hits };
  const tasks = hits.filter((a) => a.kind === "任务");
  if (tasks.length === 1) {
    const match = tasks[0];
    const t = jobs.find((t) => t.id === match.id)!;
    const subject = p && t.kind === "推荐信" ? p.name + "的推荐信" : "「" + match.title + "」";
    const due = !done(t) && t.due ? "内部到期日为 " + dateText(t.due) + "。" : "";
    const follow = !done(t) && t.follow && has(r, t.follow.by)
      ? (t.follow.on === d.day ? "今天需要跟进。" : "跟进日为 " + dateText(t.follow.on) + "。") : "";
    return { text: subject + "目前的状态是「" + t.stage + "」。" + follow + due, links: tasks };
  }
  return { text: "找到了以下相关记录和操作，点开可以查看详情。", links: hits };
}
