import {
  addDays,
  applies,
  current,
  done,
  has,
  slotConflict,
  type Job,
  type Person,
  type Role,
  type School,
} from "./model.ts";

export const academic = (r: Role) =>
  has(r, "admin", "supervisor", "senior", "head");

export const overdue = (t: Job, day: string) =>
  !done(t) && !!t.due && t.due < day;

export const teacherPending = (t: Job) =>
  !done(t) && t.actor === "teacher" && t.stage !== "待上课";

export type Project = { p: Person; school: School };
export const projectFilters = {
  全部: () => true,
  在办: current,
  意向待定: (s: School) =>
    current(s) && (s.choice === "再想想" || s.choice === "待确认"),
  确认报考: (s: School) => s.choice === "已确认报考",
  已提交: (s: School) => !!s.steps["网上提交"],
  已应考: (s: School) => !!s.steps["实际应考"],
  核验合格: (s: School) => s.result === "合格 · 已核验",
};
export function projects(people: Person[]) {
  return people.flatMap((p) => p.schools.map((school) => ({ p, school })));
}
export function projectCount(rows: Project[]) {
  return { students: new Set(rows.map(({ p }) => p.id)).size, total: rows.length };
}

export function studentStages(p: Person, jobs: Job[]) {
  const list = jobs.filter((t) => !done(t) && applies(t, p.id) && t.kind !== "截止变更");
  const handover = list.filter((t) => t.kind === "交接" || t.kind === "分配");
  const submitted = p.schools.filter(
    (a) => a.closed || a.result || a.steps["网上提交"] || a.steps["实际应考"],
  );
  const preparing = p.schools.filter((a) => current(a) && !submitted.includes(a));
  const prep = list.filter((t) =>
    t.schools?.some((name) => preparing.some((a) => a.name === name)),
  );
  const review = list.filter((t) =>
    t.kind === "结项" ||
    t.schools?.some((name) => submitted.some((a) => a.name === name)),
  );
  const learning = list.filter((t) =>
    !handover.includes(t) && !prep.includes(t) && !review.includes(t),
  );
  const assign = !p.active || !p.lead || (!p.head && p.service.includes("班课"));
  return [
    { title: "交接与分配", tasks: handover, show: assign || !!handover.length },
    {
      title: "学习与课程",
      tasks: learning,
      show: p.active && (!!learning.length || (!assign && !preparing.length && !submitted.length)),
    },
    { title: "材料与报考", tasks: prep, show: !!preparing.length, schools: preparing },
    { title: "提交与结果", tasks: review, show: !!submitted.length, schools: submitted },
  ];
}

export const categories = ["一对一", "班课", "内部到期", "承诺日", "跟进日", "官方截止"] as const;
export type Category = (typeof categories)[number];
export type CalendarEntry = {
  date: string;
  type: Category;
  time?: string;
  held?: boolean;
  conflict?: boolean;
} & ({ task: Job } | { project: Project });

export function calendarEntries(jobs: Job[], people: Person[], r: Role) {
  const entries: CalendarEntry[] = [];
  for (const t of jobs) {
    if (t.stage === "已取消") continue;
    const course = t.course;
    if (course) {
      const slots = [
        ...(t.stage !== "申请改期" ? [course] : []),
        ...(course.held ? [course.held] : []),
      ];
      for (const c of slots) {
        entries.push({
          date: c.slot.slice(0, 10),
          time: c.slot.slice(11),
          type: t.kind === "班课" ? "班课" : "一对一",
          task: t,
          held: c === course.held,
          conflict: !!slotConflict(
            jobs, course.roster || [t.sid], c.slot, t.id, c.room, c.teacher,
          ),
        });
      }
    }
    if (done(t)) continue;
    if (!course || (t.due && t.due !== course.slot.slice(0, 10)))
      entries.push({ date: t.due, type: "内部到期", task: t });
    if (t.promise && (academic(r) || r === "student"))
      entries.push({ date: t.promise, type: "承诺日", task: t });
    if (academic(r) && t.follow)
      entries.push({ date: t.follow.on, type: "跟进日", task: t });
  }
  if (academic(r) || r === "student") {
    for (const project of projects(people)) {
      const { school } = project;
      if (current(school))
        entries.push({ date: school.deadline, type: "官方截止", project });
    }
  }
  return entries.sort((a, b) =>
    a.date.localeCompare(b.date) || (a.time || "").localeCompare(b.time || ""),
  );
}

export function monthStart(date: string, offset = 0) {
  const first = new Date(date.slice(0, 7) + "-01T00:00:00Z");
  first.setUTCMonth(first.getUTCMonth() + offset);
  return first.toISOString().slice(0, 10);
}

export function calendarDays(date: string, month: boolean) {
  const first = month ? monthStart(date) : date;
  const offset = new Date(first + "T00:00:00Z").getUTCDay();
  const last = month ? Number(addDays(monthStart(date, 1), -1).slice(-2)) : 0;
  const length = month ? Math.ceil((offset + last) / 7) * 7 : 7;
  return Array.from({ length }, (_, i) => addDays(first, i - offset));
}
