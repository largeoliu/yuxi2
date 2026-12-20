import { useState } from "react";
import {
  create, disciplines, done, faculty, has, lookup, notify, person,
  record, roleKeys, roles, services, templates, times, type Actor, type Evidence,
  type Person, type Template,
} from "./model";
import {
  EvidenceRow, FileField, Pick, Primary, StudentPick, TextField, useDesk,
} from "./ui";
import { firstContact, parseStudents } from "./workflow";

export function Config() {
  const { d, save } = useDesk();
  const [interval, I] = useState(String(d.interval || "")),
    [escalation, E] = useState(String(d.escalation || "")),
    [amount, P] = useState(d.amount || ""),
    [currency, C] = useState(d.currency || "日元"),
    [reason, T] = useState(""),
    [basis, B] = useState("");
  const rules = [
    { label: "默认几天后跟进", value: interval, set: I, old: d.interval },
    { label: "逾期几天后提示升级", value: escalation, set: E, old: d.escalation },
  ];
  const valid = (s: string) => !s || (/^\d+$/.test(s) && +s >= 1 && +s <= 365);
  const priceChange = amount !== (d.amount || "") || (!!amount && currency !== (d.currency || "日元"));
  const price = amount ? amount + " " + currency : "按签约方案";
  const amountOk = !priceChange || !amount || (/^\d+(\.\d{1,2})?$/.test(amount) && Number.isFinite(+amount) && +amount > 0);
  const days = (v: number) => v ? v + " 天" : "逐次确认";
  const changes = rules.filter((a) => valid(a.value) && +a.value !== a.old)
    .map((a) => a.label + " · " + days(a.old) + " → " + days(+a.value));
  if (priceChange && amountOk)
    changes.push("在售套餐 v" + d.version + " " + d.price + " → v" + (d.version + 1) + " " + price +
      " · 适用 " + services.join("、"));
  const error = rules.some((a) => !valid(a.value)) || !amountOk;
  return (
    <>
      <strong>本机构提醒策略</strong>
      <small>留空时由经办人逐次确认。</small>
      {rules.map((a, i) => (
        <label key={a.label}>{a.label}
          <input value={a.value} onChange={(e) => a.set(e.target.value)} inputMode="numeric"
            aria-invalid={!valid(a.value)} aria-describedby={"rule-" + i} />
          <small id={"rule-" + i} className={valid(a.value) ? "" : "urgent"}>
            {valid(a.value) ? days(+a.value) : "请输入 1–365 的整数，或留空逐次确认。"}
          </small>
        </label>
      ))}
      <p>在售套餐 v{d.version} · {d.price}</p>
      <div className="field-grid">
        <label>报价金额
          <input inputMode="decimal" value={amount} onChange={(e) => P(e.target.value)}
            placeholder="按签约方案" aria-invalid={!amountOk} />
          {!amountOk && <small className="urgent">请填写正数，最多两位小数。</small>}
        </label>
        <Pick label="币种" value={currency} set={C} options={["日元", "人民币", "美元"]} />
      </div>
      {priceChange && <>
        <TextField single label="改价原因（必填）" value={reason} set={T} />
        <TextField single label="依据或审批编号（必填）" value={basis} set={B} />
      </>}
      {changes.map((s) => <p className="info" key={s}>{s}</p>)}
      <small>改价只影响后续新签约，原合同及报价保持不变。</small>
      {error ? <button className="soft" onClick={() =>
        document.querySelector<HTMLInputElement>('dialog [aria-invalid="true"]')?.focus()
      }>定位第一个错误</button> : null}
      <Primary disabled={error || !changes.length || (priceChange && (!reason.trim() || !basis.trim()))}
        click={() => save("机构配置已保存", (s) => {
          s.interval = +interval;
          s.escalation = +escalation;
          if (priceChange) {
            s.price = price;
            s.amount = amount;
            s.currency = currency;
            s.version++;
          }
          record(s, "admin", "修改机构规则 · " + changes.join("；") +
            (priceChange ? " · 原因 " + reason + " · 依据 " + basis : ""));
        })}>保存配置</Primary>
    </>
  );
}

const team = roleKeys.filter((r): r is Actor => !has(r, "student", "resource") && r !== "dual");

function Members() {
  const { d, save } = useDesk();
  const [name, N] = useState("");
  const [role, R] = useState<Actor>("head");
  const list = d.members || [];
  const duplicate = list.some((m) => m.name === name.trim() && m.role === role) ||
    team.some((key) => roles[key][1] === name.trim() && key === role);
  return (
    <>
      <small>演示账号固定。新增成员按岗位登记资料授权，工作台仍使用示例账号。</small>
      {team.map((key) => <div className="entry" key={key}>
        {roles[key][1]} · {roles[key][0]}
      </div>)}
      {list.map((m, i) => (
        <div className="entry" key={i}>
          {m.name} · {roles[m.role][0]}
          <button className="link" onClick={() => save("已移除岗位授权", (s) => {
            s.members!.splice(i, 1);
            record(s, "admin", "移除岗位 · " + m.name + " · " + roles[m.role][0]);
          })}>移除岗位</button>
        </div>
      ))}
      <TextField single label="新增成员姓名" value={name} set={N} />
      <Pick label="成员岗位" options={team.map((r) => roles[r][0])} value={roles[role][0]}
        set={(v) => R(team.find((r) => roles[r][0] === v)!)} />
      {duplicate && <small>该成员已有此岗位</small>}
      <Primary disabled={!name.trim() || duplicate} click={() => save("已登记成员与岗位", (s) => {
        (s.members ??= []).push({ name: name.trim(), role });
        record(s, "admin", "增加岗位 · " + name.trim() + " · " + roles[role][0]);
      })}>登记成员</Primary>
    </>
  );
}

function Choices({ options, values, set }: { options: string[]; values: string[]; set: (v: string[]) => void }) {
  return <div className="chips">{options.map((v) => (
    <button key={v} className={values.includes(v) ? "picked" : ""} aria-pressed={values.includes(v)}
      onClick={() => set(values.includes(v) ? values.filter((i) => i !== v) : [...values, v])}>{v}</button>
  ))}</div>;
}
function FacultySchedule() {
  const { d, save, r } = useDesk();
  const [profile, P] = useState(faculty(d));
  const detail = (f: typeof profile) => f.disciplines.join("、") + " · " + f.hours.join("、");
  return (
    <>
      <strong>王老师 · {detail(faculty(d))}</strong>
      {r === "admin" && <>
        <label>可授科目</label>
        <Choices options={disciplines} values={profile.disciplines} set={(v) => P({ ...profile, disciplines: v })} />
        <label>每日开放时段（日本时间）</label>
        <Choices options={times} values={profile.hours} set={(v) => P({ ...profile, hours: v })} />
        <small>仅影响后续排课，保留原预约。至少选择一个科目和时段。</small>
        <Primary disabled={!profile.disciplines.length || !profile.hours.length || detail(profile) === detail(faculty(d))}
          click={() => save("已更新讲师方向与可用时段", (s) => {
            record(s, "admin", "王老师排期 · " + detail(faculty(s)) + " → " + detail(profile));
            s.faculty = profile;
          })}>保存师资排期</Primary>
      </>}
    </>
  );
}
function Templates() {
  const { d, r, save } = useDesk();
  const [name, N] = useState(""), [version, V] = useState("");
  const [file, F] = useState<Evidence>();
  const [access, A] = useState<string[]>([]);
  const items = templates(d);
  const permitted = (a: Template) => r === "admin" || (!a.retired && has(r, ...a.access));
  const duplicate = items.some((a) => a.name === name.trim() && a.version === version.trim());
  return (
    <>
      {items.map((a, i) => permitted(a) && (
        <div className="entry" key={i}>
          <strong>{a.name} · {a.version} {a.retired && "（已停用）"}</strong>
          <small>授权 · {a.access.map((key) => roles[key][0]).join("、")}</small>
          {a.evidence ? <EvidenceRow item={a.evidence} /> : <small>仅供演示，无正文</small>}
          {r === "admin" && !a.retired &&
            <button className="link" onClick={() => save("旧版已停用，历史记录保留", (s) => {
              s.templates = templates(s);
              s.templates[i].retired = true;
              record(s, "admin", "停用资料 · " + a.name + " · " + a.version);
            })}>停用此版本</button>}
        </div>
      ))}
      {!items.some(permitted) && <p>暂无授权资料。</p>}
      {r === "admin" && <>
        <TextField single label="资料或模板名称" value={name} set={N} />
        <TextField single label="版本" value={version} set={V} />
        <FileField sample="模板" value={file} set={F} />
        <label>授权岗位（管理员可维护全部版本）</label>
        <Choices options={team.filter((v) => v !== "admin").map((v) => roles[v][0])} values={access} set={A} />
        <small>{duplicate ? "已有同名版本，请更换版本号" : "需填写名称、版本，选择附件和授权岗位"}</small>
        <Primary disabled={duplicate || !name.trim() || !version.trim() || !file || !access.length} click={() =>
          save("资料已授权，旧版保留", (s) => {
            s.templates = templates(s);
            s.templates.push({ name: name.trim(), version: version.trim(), evidence: file,
              access: team.filter((v) => access.includes(roles[v][0])) });
            record(s, "admin", "登记资料 · " + name + " · " + version + " · 授权 " + access.join("、"));
          })}>保存新版本</Primary>
      </>}
    </>
  );
}
export function Library() {
  const { r } = useDesk();
  const [tab, select] = useState("模板与授权");
  const tabs = ["模板与授权", "师资与排期", ...(r === "admin" ? ["成员与角色"] : [])];
  return (
    <>
      <div className="chips">{tabs.map((v) =>
        <button key={v} className={v === tab ? "picked" : ""} onClick={() => select(v)}>{v}</button>)}</div>
      {tab === tabs[0] ? <Templates /> : tab === tabs[1] ? <FacultySchedule /> : <Members />}
    </>
  );
}

export function ImportPeople() {
  const { save, d } = useDesk();
  const [v, T] = useState("");
  const [imported, count] = useState(0);
  const rows = parseStudents(d, v);
  const valid = rows.filter((a) => !a.header && !a.error);
  const errors = rows.filter((a) => a.error).map((a) => a.raw).join("\n");
  return (
    <>
      <TextField label="学生编号、姓名、学段方向（恰好三列）" value={v}
        set={(s) => { T(s); count(0); }} hint="粘贴表格，支持逗号、制表符和表头" />
      <button className="link" onClick={() => {
        count(0);
        T("学生编号,姓名,学段方向\nS-0811,小魏,学部 · 文科\nS-0001,小李,大学院\nS-0812,小吴,");
      }}>填入示例数据</button>
      {imported > 0 && <p className="success">已新增 {imported} 条咨询档案，错误行保留在输入框中。</p>}
      {rows.map((a) => <div className="entry" key={a.line}>
        第 {a.line} 行 · {a.raw}
        <small className={a.error ? "urgent" : ""}>{a.header ? "已跳过表头" : a.error || "可导入"}</small>
      </div>)}
      {errors && <a download="待修正学生档案.txt" href={"data:text/plain;charset=utf-8," + encodeURIComponent(errors)}>下载错误行</a>}
      <small>只创建咨询档案，签约交接后启用服务。</small>
      <Primary disabled={!valid.length} click={() =>
        save("已导入有效行", (s) => {
          for (const { id, name, target } of valid) {
            s.people.push(person(id, name, target, ""));
            const j = create(s, id, "交接", "补齐签约交接", "consult", "草稿", "", {
              private: true, checker: "supervisor",
            });
            record(s, "admin", "导入咨询档案", j);
          }
        }, () => { T(errors); count(valid.length); })
      }>导入 {valid.length} 条有效记录</Primary>
    </>
  );
}

export function Assign() {
  const { people, view } = useDesk();
  const candidates = people.filter((p) => p.active);
  const [id, I] = useState(view.id || candidates.find((p) => !p.head)?.id || candidates[0]?.id);
  const p = candidates.find((a) => a.id === id);
  return p ? <>
    <StudentPick list={candidates} id={id} set={I} />
    <Assignment key={p.id} p={p} />
  </> : <p>暂无可分配的在读学生。</p>;
}

function Assignment({ p }: { p: Person }) {
  const { save, me, jobs } = useDesk();
  const [lead, S] = useState(p.lead);
  const [head, H] = useState(p.head);
  const [reason, T] = useState("");
  const leadName = (v: Person["lead"]) => v ? roles[v][1] : "待分配";
  const headName = (v: boolean) => v ? "陈老师" : "未分配";
  const changed = lead !== p.lead || head !== p.head;
  const affected = jobs.filter((t) => t.sid === p.id && !done(t) && t.kind !== "截止变更" &&
    p.head && !head && (t.actor === "head" || t.checker === "head" || t.follow?.by === "head"));
  const first = !p.head && head && !jobs.some((t) => t.sid === p.id && t.title.startsWith("首次联系"));
  const recipients = new Set<Actor>();
  if (lead !== p.lead) {
    if (p.lead) recipients.add(p.lead);
    if (lead) recipients.add(lead);
  }
  if (head !== p.head) {
    recipients.add("head");
    recipients.add("student");
    if (!head) recipients.add("senior");
  }
  recipients.delete(me);
  return (
    <>
      <p>{p.service} · 当前总负责人 {leadName(p.lead)} · 班主任 {headName(p.head)}</p>
      <Pick label="总负责人" options={p.lead ? ["李老师", "林老师"] : ["待分配", "李老师", "林老师"]}
        value={leadName(lead)} set={(v) => S(v === "李老师" ? "supervisor" : v === "林老师" ? "senior" : undefined)} />
      <Pick label="班主任" value={headName(head)} options={["未分配", "陈老师"]} set={(v) => H(v === "陈老师")} />
      {changed && <div className="summary">
        <strong>{leadName(p.lead)} → {leadName(lead)} · {headName(p.head)} → {headName(head)}</strong>
        <small>{first ? "将新增首次联系，交陈老师执行" : "不新增首次联系"}</small>
        <small>{affected.length ? "林老师接手班主任职责 · " + affected.map((t) => t.id + " " + t.title).join("、") : "现有任务分工不变"}</small>
        <small>通知 · {[...recipients].map((a) => a === "student" ? p.name : roles[a][1]).join("、")}</small>
      </div>}
      <TextField label="分配说明（必填）" value={reason} set={T} />
      <Primary disabled={!changed || !reason.trim() || !lead} click={() =>
        save("分工已更新", (s) => {
          const a = lookup(s, p.id);
          const summary = p.name + " · 总负责人 " + leadName(p.lead) + " → " + leadName(lead) +
            " · 班主任 " + headName(p.head) + " → " + headName(head);
          a.lead = lead;
          a.head = head;
          for (const j of s.jobs.filter((j) => affected.some((t) => t.id === j.id))) {
            record(s, me, "班主任职责交林老师 · " + reason, j);
            if (j.actor === "head") j.actor = "senior";
            if (j.checker === "head") j.checker = "senior";
            if (j.follow?.by === "head") j.follow.by = "senior";
          }
          record(s, me, summary + " · " + reason);
          for (const role of recipients) notify(s, me, role, a.id, summary);
          if (first) {
            const j = firstContact(s, a, me, []);
            return { role: "head", sid: a.id, job: j.id };
          }
        })}>{changed ? "确认变更并通知" : "分工未变化"}</Primary>
    </>
  );
}
