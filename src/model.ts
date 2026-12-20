export const roles = {
  student: ["学生", "小李", "交材料、回消息、确认时间"],
  head: ["班主任", "陈老师", "跟进学生、核对提交"],
  senior: ["大教务", "林老师", "排课、核对课时和申请材料"],
  supervisor: ["统管 / 监督人", "李老师", "分配工作、检查进度和风险"],
  consult: ["咨询", "孙老师", "建档、签约交接、补充资料"],
  teacher: ["专业 / 文书老师", "王老师", "上课、修改文书、交反馈"],
  assistant: ["小助手", "小许", "基础答疑、收件、转交"],
  admin: ["机构管理员", "张老师", "负责人、服务规则和授权"],
  resource: ["屿浠资源人员", "吴老师", "接收已确认的委托并交付"],
  dual: ["统管兼大教务", "李老师", "合并处理两种岗位的工作"],
} as const;
export type Role = keyof typeof roles;
export type Actor = Exclude<Role, "dual">;
export const roleKeys = Object.keys(roles) as Role[];
export const has = (role: Role, ...actors: Role[]) =>
  actors.includes(role) ||
  (role === "dual" &&
    (actors.includes("supervisor") || actors.includes("senior")));
export const start = "2026-12-13";
export const dateText = (s: string) =>
  s ? Number(s.slice(5, 7)) + "月" + Number(s.slice(8, 10)) + "日" : "待公布";
export function dayName(s: string) {
  const day = new Date(s.slice(0, 10) + "T12:00:00Z").getUTCDay();
  return Number.isNaN(day) ? "星期待确认" : "星期" + "日一二三四五六"[day];
}
export function addDays(s: string, n: number) {
  const date = new Date(s + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
}
export const schoolNames = ["东京大学", "早稻田大学", "京都大学"];
export const subjects = [
  "研究计划书指导",
  "面试练习",
  "专业课辅导",
  "计算机面试模拟",
];
export const services = [
  "班课＋一对一＋申请",
  "一对一＋申请",
  "班课",
  "一对一",
  "SGU A · 面试辅导",
  "SGU B · 计划书指导",
  "SGU C · 指定校申请",
  "SGU D · 指定校申请",
];
export type School = {
  name: string;
  deadline: string;
  choice: "准备中" | "待确认" | "再想想" | "已确认报考" | "暂不报考" | "已停止";
  batch: string;
  steps: Record<string, string>;
  result?: string;
  evidence?: string;
  closed?: string;
  nextRound?: string;
};
export function school(i: number, deadline?: string): School {
  return {
    name: schoolNames[i],
    deadline: deadline || ["2027-01-10", "2027-01-17", "2027-01-24"][i],
    choice: i === 2 ? "待确认" : "准备中",
    batch: "2027 年 4 月入学 · " + (i === 1 ? "一般选拔" : "A 批次"),
    steps: {},
  };
}
export type Person = {
  id: string;
  name: string;
  target: string;
  service: string;
  active: boolean;
  head: boolean;
  lead?: "supervisor" | "senior";
  schools: School[];
  hours: number;
  gift: number;
  initialUsed: number;
  expiry: string;
  serviceUntil?: string;
  materialsUntil?: string;
  discipline?: string;
  version: number;
  quote?: string;
  assumption?: string;
  contract?: string;
  adjustment?: string;
  paid?: string;
  promise?: string;
  ended?: boolean;
  score?: string;
  enroll?: boolean;
  namedSchools?: string[];
};
export const formats = [
  "成绩",
  "推荐信",
  "报考意向",
  "计划书",
  "任务",
  "预约",
  "交接",
  "分配",
  "答疑",
  "联系",
  "委托",
  "截止变更",
  "班课",
  "权益变更",
  "收件",
  "结项",
] as const;
export type Kind = (typeof formats)[number];
export type Stage =
  | "待提交"
  | "待回复"
  | "已约定"
  | "草稿"
  | "等学生回复"
  | "待补资料"
  | "待检查"
  | "待修改"
  | "等待帮助"
  | "待确认"
  | "待确认时间"
  | "待上课"
  | "申请改期"
  | "待核对课时"
  | "待专业反馈"
  | "待确认最终稿"
  | "待教务核对"
  | "待接收"
  | "待补充"
  | "待分配"
  | "待审批"
  | "待交付"
  | "待验收"
  | "待处理"
  | "已完成"
  | "已取消"
  | "待决定"
  | "待转交"
  | "暂缓"
  | "待补课件";
export type Material = "课件" | "视频";
export type Evidence = {
  material?: Material;
  verified?: boolean;
  name: string;
  file?: File;
  by: Actor;
  day: string;
  text?: string;
};
export type Event = {
  operator?: Role;
  owner?: Actor;
  day: string;
  by: Actor;
  text: string;
  student?: boolean;
  private?: boolean;
};
export type Course = {
  slot: string;
  held?: { slot: string; room: string; teacher: string };
  subject: string;
  actual?: number;
  attendance?: string;
  work?: string;
  feedback?: string;
  room: string;
  teacher: string;
  roster?: string[];
  discipline?: string;
  required?: Material[];
};
export type Job = {
  id: string;
  sid: string;
  kind: Kind;
  title: string;
  stage: Stage;
  actor: Actor;
  due: string;
  checker: Actor;
  schools?: string[];
  note?: string;
  answer?: string;
  promise?: string;
  follow?: { by: Actor; on: string };
  events: Event[];
  versions: Evidence[];
  course?: Course;
  value?: string;
  proposed?: string;
  assigned?: Actor[];
  suspended?: string;
  previous?: Actor;
  private?: boolean;
  reminder?: string;
  evidenceFor?: string;
  source?: string;
  lastContact?: string;
  checkOn?: string;
  internalNote?: string;
  reviews?: (Event & { version: number; revision?: number })[];
};
export type Message = {
  sid: string;
  from: Actor;
  operator?: Role;
  to: Actor;
  day: string;
  body: string;
  seen: boolean;
  job?: string;
};
export type Meeting = { day: string; topic: string; ids: string[]; by?: Actor };
export type Store = {
  day: string;
  serial: number;
  people: Person[];
  jobs: Job[];
  messages: Message[];
  meetings: Meeting[];
  log: (Event & { sid?: string; job?: string })[];
  version: number;
  price: string;
  interval: number;
  escalation: number;
  deadline: string;
  library: string[];
  templates?: Template[];
  faculty?: Faculty;
  members?: { name: string; role: Actor }[];
  amount?: string;
  currency?: string;
  revision: number;
};
export type Template = {
  name: string;
  version: string;
  access: Actor[];
  evidence?: Evidence;
  retired?: boolean;
};
export type Faculty = { disciplines: string[]; hours: string[] };
export const disciplines = ["经济学", "计算机", "日语", "英语", "文书指导"];
export const times = ["10:00", "14:00", "16:00", "19:00"];
export const faculty = (d: Store) => d.faculty || {
  disciplines: ["经济学", "文书指导"], hours: times,
};
export const templates = (d: Store): Template[] => d.templates || d.library.map((name) => ({
  name, version: "原始版本", access: ["head", "senior", "teacher", "supervisor"],
}));
export const lookup = (d: Store, id: string) =>
  d.people.find((p) => p.id === id)!;
export const taskBy = (d: Store, id: string) =>
  d.jobs.find((t) => t.id === id)!;
export function uid(d: Store, prefix = "T") {
  let id: string;
  do {
    id = prefix + "-" + String(++d.serial).padStart(4, "0");
  } while (
    d.people.some((p) => p.id === id) ||
    d.jobs.some((t) => t.id === id)
  );
  return id;
}
export function person(
  id: string,
  name: string,
  target: string,
  service: string = services[0],
): Person {
  return {
    id,
    name,
    target,
    service,
    active: false,
    head: false,
    hours: 0,
    gift: 0,
    initialUsed: 0,
    expiry: "",
    schools: [],
    version: 1,
  };
}
export function create(
  d: Store,
  sid: string,
  kind: Kind,
  title: string,
  actor: Actor,
  stage: Stage,
  due: string,
  extra: Partial<Job> = {},
) {
  const t: Job = {
    id: uid(d, kind === "预约" || kind === "班课" ? "C" : "T"),
    sid,
    kind,
    title,
    actor,
    stage,
    due,
    checker: "head",
    events: [],
    versions: [],
    ...extra,
  };
  d.jobs.unshift(t);
  return t;
}
export const actorName = (d: Store, role: Role, sid: string) =>
  role === "student" ? lookup(d, sid)?.name : roles[role][1];
export const done = (t: Job) => t.stage === "已完成" || t.stage === "已取消";
export const applies = (t: Job, sid: string) =>
  t.sid === sid || !!t.course?.roster?.includes(sid);
export const current = (s: School) =>
  !s.closed && !["已停止", "暂不报考"].includes(s.choice);
export const canRoster = (r: Role) =>
  has(r, "admin", "consult", "senior", "supervisor", "head");
export function canPerson(r: Role, p: Person) {
  if (r === "consult") return true;
  if (r === "admin") return true;
  if (!p.active) return false;
  return r === "head" ? p.head : has(r, "supervisor", "senior");
}
export function canSee(t: Job, r: Role, sid: string, d: Store) {
  if (r === "student")
    return (
      applies(t, sid) &&
      !t.private &&
      !["交接", "分配", "截止变更", "权益变更", "结项"].includes(t.kind) &&
      (t.kind !== "委托" || t.stage === "已完成")
    );
  if (t.kind === "截止变更") return has(r, "supervisor");
  if (t.stage === "草稿") return r === "consult" || r === "admin";
  if (r === "consult")
    return (
      t.kind === "交接" ||
      (t.kind === "权益变更" && !!t.assigned?.includes("consult"))
    );
  if (r === "resource")
    return (
      t.kind === "委托" &&
      !done(t) &&
      t.stage !== "待审批" &&
      t.assigned?.includes("resource") === true
    );
  if (r === "teacher" || r === "assistant")
    return t.actor === r || t.assigned?.includes(r) === true;
  if (r === "head" && ["交接", "权益变更", "结项"].includes(t.kind))
    return false;
  if (has(r, t.actor) || r === "admin") return true;
  if (t.kind === "交接" && t.stage === "待补充" && !t.events.length)
    return false;
  if (t.kind === "交接") return has(r, "supervisor", "senior");
  return d.people.some((p) => applies(t, p.id) && canPerson(r, p));
}
const operators = new WeakMap<Store, Role>();
export function setOperator(d: Store, role: Role) {
  operators.set(d, role);
}
function operatorFor(d: Store, by: Actor) {
  const role = operators.get(d);
  return role && has(role, by) ? role : by;
}
export function signedBy(d: Store, e: Event, sid: string) {
  const name = actorName(d, e.operator || e.by, sid);
  return e.operator === "dual" ? name + "（以" + roles[e.by][0] + "身份）" : name;
}
export function notify(
  d: Store,
  from: Actor,
  to: Actor,
  sid: string,
  body: string,
  job?: string,
) {
  if (from !== to)
    d.messages.push({ from, operator: operatorFor(d, from), to, sid, body, job, day: d.day, seen: false });
}
export function record(
  d: Store,
  by: Actor,
  text: string,
  job?: Job,
  student = false,
  privateEvent = false,
  owner = job?.actor,
) {
  const e = { day: d.day, by, owner, operator: operatorFor(d, by), text, student, private: privateEvent };
  d.log.unshift({ ...e, sid: job?.sid, job: job?.id });
  if (job) job.events.unshift(e);
}
export function route(
  d: Store,
  t: Job,
  by: Actor,
  next: Actor,
  stage: Stage,
  text: string,
  share = true,
) {
  const last = t.actor;
  if (t.kind === "预约" && t.course) {
    if (stage === "申请改期" && t.stage === "待上课") {
      const { slot, room, teacher } = t.course;
      t.course.held = { slot, room, teacher };
    }
    if (stage === "待上课" || stage === "已取消") t.course.held = undefined;
  }
  t.actor = next;
  t.stage = stage;
  t.follow = undefined;
  t.reminder = undefined;
  for (const a of [by, last, next])
    if (has(a, "teacher", "resource", "assistant"))
      t.assigned = [...new Set([...(t.assigned || []), a])];
  record(d, by, text, t, share, false, last);
  if (!done(t)) notify(d, by, next, t.sid, t.title + " · " + text, t.id);
  else if (share && !t.private)
    notify(d, by, "student", t.sid, t.title + " · " + text, t.id);
}
export function remind(
  d: Store,
  t: Job,
  by: Actor,
  on: string,
  message: string,
) {
  t.follow = { by, on };
  t.reminder = message;
  t.lastContact = d.day;
  notify(d, by, t.actor, t.sid, message, t.id);
  record(
    d,
    by,
    "已提醒" +
      actorName(d, t.actor, t.sid) +
      " · " +
      message +
      " · " +
      dateText(on) +
      "再跟进",
    t,
  );
}
export function promiseDate(d: Store, t: Job, date: string) {
  const by = t.follow?.by || t.checker;
  t.promise = date;
  if (t.kind === "推荐信") t.stage = "已约定";
  t.reminder = undefined;
  t.answer = "预计 " + dateText(date) + " 完成";
  t.follow = { by, on: date > t.due && t.due ? d.day : date };
  record(d, "student", t.answer, t, true);
  notify(d, "student", by, t.sid, t.title + " · " + t.answer, t.id);
}
export function waiting(t: Job, r: Role) {
  return !done(t) && !!t.follow && has(r, t.follow.by) && !has(r, t.actor);
}
export const upcoming = (d: Store, t: Job) =>
  t.stage === "待上课" && !!t.course && t.course.slot.slice(0, 10) > d.day;
export const myAction = (d: Store, t: Job, r: Role) =>
  !done(t) &&
  !t.suspended &&
  t.stage !== "草稿" && t.stage !== "等学生回复" &&
  (has(r, t.actor) || (waiting(t, r) && t.follow!.on <= d.day) ||
    (!!t.checkOn && t.checkOn <= d.day && has(r, t.checker)));
export const canFollow = (r: Role, t: Job) =>
  has(r, "head", "supervisor", "senior") &&
  !done(t) &&
  t.stage !== "待上课" &&
  !t.suspended &&
  !has(r, t.actor) &&
  !t.private &&
  has(t.actor, "student", "teacher", "assistant");
export function priority(d: Store, t: Job, r: Role) {
  if (upcoming(d, t)) return 8;
  if (r === "student" && t.stage === "已约定" && t.promise && t.promise > d.day) return 6;
  if (t.stage === "待专业反馈" || t.stage === "待补资料" || t.stage === "待补课件") return 1;
  if (t.stage === "等待帮助" || t.kind === "截止变更" || t.stage === "申请改期")
    return 0;
  if (t.follow && waiting(t, r) && t.follow.on <= d.day) return 1;
  if (t.checkOn && has(r, t.checker) && t.checkOn <= d.day) return 1;
  if (t.due && t.due < d.day) return 2;
  if (
    t.stage === "待检查" ||
    t.stage === "待教务核对" ||
    t.stage === "待核对课时" ||
    t.stage === "待验收"
  )
    return 3;
  return 4;
}
export function inbox(d: Store, r: Role, sid: string) {
  return d.jobs
    .filter((t) => canSee(t, r, sid, d) && myAction(d, t, r))
    .sort(
      (a, b) =>
        priority(d, a, r) - priority(d, b, r) ||
        (a.due || "9999").localeCompare(b.due || "9999"),
    );
}
export function balance(d: Store, p: Person) {
  const courses = d.jobs.filter((t) => t.sid === p.id && t.kind === "预约");
  const used = courses.reduce(
    (n, t) => n + (t.stage === "已完成" ? t.course?.actual || 0 : 0),
    p.initialUsed,
  );
  const booked = courses.filter(
    (t) => ["待上课", "待核对课时"].includes(t.stage) || !!t.course?.held,
  ).length;
  return { used, booked, free: p.hours + p.gift - used - booked };
}
export const slotText = (slot: string) => dateText(slot) + " " + slot.slice(11);
export function conflict(
  d: Store,
  sid: string,
  slot: string,
  except = "",
  room = "线上",
  teacher = "王老师",
) {
  return slotConflict(d.jobs, [sid], slot, except, room, teacher);
}
export function slotConflict(
  jobs: Job[],
  students: string[],
  slot: string,
  except: string,
  room: string,
  teacher: string,
) {
  return jobs.find(
    (t) =>
      t.id !== except &&
      t.stage !== "已取消" &&
      [t.course?.held, t.stage !== "申请改期" ? t.course : undefined].some(
        (c) =>
          c?.slot === slot &&
          (c.teacher === teacher ||
            students.some((id) => applies(t, id)) ||
            (room !== "线上" && c.room === room)),
      ),
  );
}
export function settle(d: Store, t: Job, by: Actor) {
  if (t.kind !== "预约" || t.stage !== "待核对课时" || !t.course?.actual)
    return false;
  if (balance(d, lookup(d, t.sid)).free + 1 < t.course.actual) return false;
  route(
    d,
    t,
    by,
    by,
    "已完成",
    "课时已核对 · 实际使用 " + t.course.actual + " 小时",
  );
  return true;
}
export function stopSchool(
  d: Store,
  p: Person,
  s: School,
  by: Actor,
  reason: string,
) {
  if (s.steps["网上提交"] || s.closed) return;
  s.choice = "已停止";
  endSchoolTasks(d, p, s, by, reason);
}
function endSchoolTasks(
  d: Store,
  p: Person,
  s: School,
  by: Actor,
  reason: string,
) {
  for (const t of d.jobs.filter(
    (t) => t.sid === p.id && !done(t) && t.schools?.includes(s.name),
  )) {
    if (!p.schools.some((a) => current(a) && t.schools!.includes(a.name)))
      route(d, t, by, by, "已取消", s.name + "已结束 · " + reason);
    else record(d, by, s.name + "结束，保留其他学校共用任务", t, true);
  }
}
export function closeProject(d: Store, t: Job, by: Actor, why: string) {
  const p = lookup(d, t.sid);
  const a = p.schools.find((s) => s.name === t.value);
  if (!a || !a.result?.includes("已核验") || a.closed || !why.trim())
    return false;
  a.closed = why;
  endSchoolTasks(d, p, a, by, why);
  notify(d, by, "student", p.id, a.name + "申请已结项，其他服务不变。");
  return true;
}
export function confirmProof(s: Store, t: Job) {
  const target = t.schools?.[0];
  const a = lookup(s, t.sid).schools.find((a) => a.name === target);
  const proof = t.versions.at(-1);
  if (a && t.evidenceFor && proof && !a.steps[t.evidenceFor]) {
    a.steps[t.evidenceFor] = proof.name + " · " + proof.day + " · " + t.id;
  }
}
export function seed(): Store {
  const d: Store = {
    day: start,
    serial: 230,
    people: [],
    jobs: [],
    messages: [],
    meetings: [],
    log: [],
    version: 1,
    price: "按签约方案",
    interval: 0,
    escalation: 0,
    deadline: "2027-01-10",
    library: ["研究计划书 · 基础模板 v3", "经济学过去问 · 2026 版"],
    revision: 0,
  };
  const li = "S-0001",
    zhou = "S-0002",
    lin = "S-0003",
    an = "S-0004";
  const a = person(li, "小李", "大学院 · 经济学");
  Object.assign(a, {
    active: true,
    head: true,
    lead: "supervisor",
    hours: 28,
    gift: 2,
    initialUsed: 16,
    expiry: "2027-12-12",
    schools: [school(0), school(1), school(2)],
    contract: "班课与一对一，含两校申请服务",
    discipline: "经济学",
    serviceUntil: "2027-12-12",
    materialsUntil: "2027-12-12",
    enroll: true,
  });
  const b = person(zhou, "小周", "大学院 · 计算机", services[1]);
  Object.assign(b, {
    active: true,
    head: false,
    lead: "senior",
    hours: 10,
    expiry: "2027-12-12",
    contract: "示例合同 · 计算机方向一对一及申请",
    promise: "示例约定 · 按学校分别确认申请结项，剩余一对一按课时有效期继续使用。",
    schools: [school(0)],
  });
  const c = person(lin, "小林", "大学院 · 经济学", services[2]);
  Object.assign(c, {
    active: true,
    head: true,
    lead: "supervisor",
    schools: [school(1)],
    discipline: "经济学",
    serviceUntil: "2027-12-12",
    materialsUntil: "2027-12-12",
    enroll: true,
  });
  const guest = person(an, "小安", "学部 · 商科", services[2]);
  guest.assumption = "预计取得日语 N2，成绩待核实";
  d.people = [a, b, c, guest];
  const due = (day: number) => "2026-12-" + day;
  const shared = schoolNames.slice(0, 2);
  create(d, li, "成绩", "上传托福成绩单", "student", "待提交", due(15), {
    schools: shared,
    note: "东京大学、早稻田大学共用，上传一次就好。",
  });
  create(d, li, "推荐信", "回复推荐信进展", "student", "待回复", due(16), {
    schools: [schoolNames[0]],
    note: "请确认能否拿到教授签名的原件。",
    follow: { by: "head", on: start },
    lastContact: "2026-12-11",
    events: [
      {
        by: "head",
        day: "2026-12-11",
        text: "已联系小李，等待教授回复。",
        student: true,
      },
    ],
  });
  create(
    d,
    li,
    "报考意向",
    "确认是否报考京都大学",
    "student",
    "待决定",
    due(20),
    { schools: [schoolNames[2]], note: "研究方向匹配，可沿用现有研究计划书。" },
  );
  create(d, li, "计划书", "修改研究计划书", "student", "待修改", due(22), {
    schools: shared,
    note: "请补充研究方法和参考文献。",
    checker: "teacher",
    assigned: ["teacher"],
    versions: [1, 2, 3].map((n) => ({
      name: "研究计划书 · 第 " + n + " 版",
      day: "2026-12-0" + n * 3,
      by: "student",
      text: "请老师核对第 " + n + " 版",
    })),
    reviews: [{ by: "teacher", version: 3, day: "2026-12-10", text: "请补充研究方法和参考文献。" }],
  });
  for (const [day, hour, subject, teacher] of [
    [16, "19:00", subjects[0], "王老师"],
    [19, "14:00", subjects[0], "王老师"],
    [20, "14:00", subjects[1], "王老师"],
  ] as const) {
    create(
      d,
      li,
      "预约",
      "确认一对一上课时间",
      day === 19 ? "student" : "teacher",
      day === 19 ? "待确认时间" : "待上课",
      due(day === 19 ? 18 : day),
      {
        checker: "senior",
        assigned: ["teacher"],
        course: { slot: due(day) + "T" + hour, subject, room: "线上", teacher },
      },
    );
  }
  create(d, zhou, "预约", "课后核对", "senior", "待核对课时", start, {
    checker: "senior",
    assigned: ["teacher"],
    course: {
      slot: "2026-12-12T14:00",
      subject: subjects[1],
      teacher: "王老师",
      room: "线上",
      actual: 1,
      feedback: "请补充研究动机。",
    },
  });
  create(d, lin, "答疑", "如何找到上课资料？", "assistant", "待回复", due(14), {
    checker: "head",
    assigned: ["assistant"],
    note: "上周的讲义可以在哪里下载？",
  });
  create(d, lin, "任务", "提交本周学习计划", "student", "待提交", due(15), {
    note: "说说这周想补强的科目。",
  });
  create(d, an, "交接", "补齐签约交接", "consult", "待补充", due(14), {
    private: true,
    note: "缺合同附件，补齐后重新提交。",
    events: [{ by: "supervisor", day: start, text: "已退回交接 · 缺合同附件" }],
    checker: "supervisor",
  });
  create(d, li, "班课", "经济学基础班", "teacher", "待上课", due(17), {
    checker: "senior",
    assigned: ["teacher"],
    course: {
      slot: due(17) + "T19:00",
      room: "教室 A",
      subject: "经济学基础班",
      teacher: "王老师",
      roster: [li, lin],
      discipline: "经济学",
      required: ["课件", "视频"],
    },
  });
  create(d, zhou, "委托", "计算机面试模拟", "resource", "待交付", due(16), {
    assigned: ["resource"],
    note: "机构 A · 计算机方向，已授权本次面试提纲。",
    checker: "senior",
    versions: [
      {
        by: "senior",
        day: start,
        name: "面试提纲 · 示例",
        text: "介绍研究方向与项目经历。",
      },
    ],
  });
  create(
    d,
    li,
    "截止变更",
    "东京大学提前截止",
    "supervisor",
    "待处理",
    due(14),
    { private: true, proposed: "2027-01-05", checker: "supervisor" },
  );
  create(d, zhou, "权益变更", "赠课", "admin", "待审批", due(14), {
    private: true,
    checker: "admin",
    assigned: ["senior"],
    value: "2",
    note: "2 小时 · 签约赠送，需核对补充约定。",
  });
  notify(
    d,
    "head",
    "student",
    li,
    "有问题随时问我，成绩单截图也可以，记得保留姓名和分数。",
  );
  return d;
}
