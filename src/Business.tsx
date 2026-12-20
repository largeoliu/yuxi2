import { useState } from "react";
import { firstContact } from "./workflow";
import {
  balance,
  disciplines,
  roles,
  applies,
  slotText,
  closeProject,
  schoolNames,
  addDays,
  create,
  current,
  dateText,
  done,
  has,
  lookup,
  notify,
  person,
  record,
  route,
  services,
  taskBy,
  uid,
  type Job,
  type Actor,
  type Evidence,
  type Person,
} from "./model";
import {
  useDesk,
  useBeforeClose,
  EvidenceRow,
  Primary,
  Pick,
  TextField,
  FileField,
  DateField,
  Row,
  Tasks,
} from "./ui";
import { useAction } from "./desk";

export function Intake({ t }: { t?: Job }) {
  const { d, save } = useDesk();
  const p = t ? lookup(d, t.sid) : undefined;
  const [name, N] = useState(p?.name || ""),
    [target, T] = useState(p?.target || ""),
    [plan, P] = useState(p?.assumption || "");
  const [service, S] = useState(p?.service || ""),
    [promise, M] = useState(p?.promise || ""),
    [paid, B] = useState(p?.paid || "待核实");
  const [file, F] = useState<Evidence | undefined>(t?.versions.at(-1));
  const [hours, H] = useState(String(p?.hours || "")),
    [expiry, E] = useState(p?.expiry || ""),
    [until, U] = useState(p?.serviceUntil || ""),
    [materials, A] = useState(p?.materialsUntil || ""),
    [discipline, G] = useState(p?.discipline || "待确认");
  const [same, C] = useState(false);
  const [leave, L] = useState<() => void>();
  const [schools, select] = useState<string[]>(p?.namedSchools || []);
  const dirty = name !== (p?.name || "") || target !== (p?.target || "") ||
    plan !== (p?.assumption || "") || service !== (p?.service || "") ||
    promise !== (p?.promise || "") || paid !== (p?.paid || "待核实") ||
    file !== t?.versions.at(-1) || hours !== String(p?.hours || "") ||
    expiry !== (p?.expiry || "") || until !== (p?.serviceUntil || "") ||
    materials !== (p?.materialsUntil || "") || discipline !== (p?.discipline || "待确认") ||
    schools.join() !== (p?.namedSchools || []).join();
  useBeforeClose(dirty ? (finish) => L(() => finish) : undefined);

  const dupe = d.people.find((a) => a.name === name.trim() && p?.id !== a.id);
  const one = service.includes("一对一") || /SGU [AB]/.test(service);
  const cls = service.includes("班课");
  const limited = /SGU [CD]/.test(service);
  const next = cls ? "supervisor" : "senior";
  const missing = [
    !name.trim() && "姓名",
    dupe && !same && "核对同名",
    !target.trim() && "学段与方向",
  ].filter((v): v is string => !!v);
  const validHours = Number(hours) > 0 && Number.isFinite(+hours);
  const required = [...missing,
    !service && "签约服务",
    limited && !schools.length && "指定学校",
    one && !validHours && "签约小时数",
    one && expiry && expiry < d.day && "课时可用期",
    until && until < d.day && "服务期限",
    cls && materials && materials < d.day && "资料开放期",
    !file && "合同附件",
  ].filter((v): v is string => !!v);
  const send = (draft: boolean) =>
    save(draft ? "草稿已保存，可在签约交接中继续" : "已交给总负责人核对", (s) => {
      const a = p ? lookup(s, p.id) : person(uid(s, "S"), name, target);
      if (!p) s.people.push(a);
      Object.assign(a, {
        namedSchools: limited ? schools : undefined,
        name: name.trim(), target: target.trim(), assumption: plan,
        service, paid, contract: file?.name, promise,
        hours: one && validHours ? Number(hours) : 0,
        expiry: one ? expiry : "", serviceUntil: until,
        materialsUntil: cls ? materials : "",
        discipline: cls && discipline !== "待确认" ? discipline : undefined,
        version: a.quote ? a.version : s.version,
        quote: a.quote || s.price,
      });
      const j = t ? taskBy(s, t.id) :
        create(s, a.id, "交接", "补齐签约交接", "consult", "草稿", "", {
          private: true, checker: "supervisor",
        });
      if (file && file !== t?.versions.at(-1)) j.versions.push(file);
      if (draft) {
        record(s, "consult", "保存交接草稿", j);
        return;
      }
      a.lead = next;
      j.checker = next;
      j.due = s.day;
      j.note = promise || "无额外承诺";
      route(s, j, "consult", next, "待接收", "请核对合同、服务和约定", false);
      return { role: next, sid: a.id, job: j.id };
    });
  if (leave)
    return (
      <>
        <strong>交接资料尚未保存</strong>
        <p>{missing.length ? "还需填写或确认" + missing.join("、") + "才能保存草稿。继续编辑会保留已填内容。" : "保存草稿后，可以从签约交接继续填写。"}</p>
        <Primary disabled={!!missing.length} click={() => send(true)}>保存草稿</Primary>
        <button className="soft" onClick={() => L(undefined)}>继续编辑</button>
        <button className="link" onClick={leave}>放弃修改</button>
      </>
    );
  const jump = (key: string) => {
    const field = document.querySelector<HTMLElement>('[data-field="' + key + '"]');
    field?.querySelector<HTMLElement>("input,select,button,textarea")?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center" });
  };
  return (
    <>
      {p && <strong>{p.name} · {p.id}</strong>}
      <div data-field="签约服务">
        <Pick label={"签约服务 · v" + (p?.quote ? p.version : d.version) + " · " + (p?.quote || d.price)}
          value={service || "请选择签约服务"} set={(v) => S(services.includes(v) ? v : "")}
          options={["请选择签约服务", ...services]} />
      </div>
      <div data-field="姓名">
        <TextField label="学生姓名或显示名" single value={name} set={(s) => { N(s); C(false); }} hint="如，小杨" />
      </div>
      {dupe && (
        <div data-field="核对同名">
          <small>已有同名档案 · {dupe.target} · {dupe.id}</small>
          <button className={"option " + (same ? "selected" : "")} onClick={() => C(!same)}>
            {same ? "已确认" : "确认"}是另一位学生
          </button>
        </div>
      )}
      <div data-field="学段与方向">
        <TextField label="学段与方向" single value={target} set={T} hint="如，大学院 · 经济学" />
      </div>
      {limited && <div data-field="指定学校">
        <label>合同指定学校（可多选）</label>
        <div className="chips">
          {schoolNames.map((n) => (
            <button className={schools.includes(n) ? "picked" : ""} key={n}
              onClick={() => select(schools.includes(n) ? schools.filter((a) => a !== n) : [...schools, n])}>{n}</button>
          ))}
        </div>
      </div>}
      {service && <>
        {cls && <Pick label="签约班课科目" value={discipline} set={G} options={["待确认", ...disciplines]} />}
        <div className="field-grid">
          <div data-field="服务期限"><DateField label="服务期限至" value={until} set={U} min={d.day} /></div>
          {cls && <div data-field="资料开放期"><DateField label="资料开放期至" value={materials} set={A} min={d.day} /></div>}
          {one && <>
            <div data-field="签约小时数"><TextField single label="签约小时数" value={hours} set={H} /></div>
            <div data-field="课时可用期"><DateField label="课时可用期至" value={expiry} set={E} min={d.day} /></div>
          </>}
        </div>
        <small>期限留空表示待确认。排课前须核实对应科目和有效期。</small>
      </>}
      <TextField label="初步规划（预计成绩不作资格依据）" value={plan} set={P} />
      <Pick label="收款进度" value={paid} set={B} options={["待核实", "已付部分", "已结清"]} />
      <TextField label="特别约定（选填，每行一项）" value={promise} set={M}
        hint="只填可交给执行老师的服务约定，如入班测评。付款明细另行登记。" />
      <div data-field="合同附件">
        <label>合同附件</label>
        <FileField sample="合同" value={file} set={F} />
      </div>
      <div className="submit-bar">
        <small aria-live="polite">{required.length ? <>待补或修正 · {required.map((key) =>
          <button className="jump" key={key} onClick={() => jump(key)}>{key}</button>)}</> : "将交给" + roles[next][1] + "接收并核对服务"}</small>
        <div className="actions">
          <button className="soft" disabled={!!missing.length} onClick={() => send(true)}>先保存草稿</button>
          <Primary disabled={!!required.length} click={() => send(false)}>提交交接</Primary>
        </div>
      </div>
    </>
  );
}
export const deadlineImpact = (people: Person[]) =>
  people.filter(
    (p) =>
      p.active &&
      p.schools.some(
        (a) => a.name === "东京大学" && current(a) && !a.steps["网上提交"],
      ),
  );
function ChangeDeadline({ t }: { t: Job }) {
  const { d, save, r, open } = useDesk();
  const { by } = useAction(t);
  const [why, T] = useState("");
  const target = t.proposed!;
  const list = deadlineImpact(d.people);
  const apply = (accept: boolean) =>
    save(accept ? "已更新截止并通知经办人" : "已保留原依据，等待复核", (s) => {
      const j = taskBy(s, t.id);
      if (!accept) {
        j.note = why;
        record(s, by, "保留原依据 · " + why, j);
        return;
      }
      const prior = s.deadline;
      s.deadline = target;
      for (const a of list) {
        const p = lookup(s, a.id);
        p.schools.find((x) => x.name === "东京大学")!.deadline = target;
        const who = p.head ? "head" : "senior";
        const review = create(
          s,
          p.id,
          "任务",
          "复核东京大学新截止",
          who,
          "待处理",
          addDays(d.day, 1),
          {
            note: "核对寄达、送分和预约 · " + dateText(target) + "前",
            private: true,
            checker: "supervisor",
          },
        );
        route(s, review, by, who, "待处理", "请检查早于截止的事项", false);
        notify(
          s,
          by,
          "student",
          p.id,
          "东京大学截止已调整至" + dateText(target) + "，老师将协助复核计划。",
        );
      }
      route(
        s,
        j,
        by,
        by,
        "已完成",
        prior + " → " + target + " · " + (why || "已核对院校通知 v2"),
        false,
      );
      if (list[0])
        return { role: list[0].head ? "head" : "senior", sid: list[0].id };
    });
  return (
    <>
      <p className="warning">
        东京大学 · 2027 年 4 月入学 A 批次
        <br />
        原截止 {dateText(d.deadline)} → 新截止 {dateText(target)}
        <br />
        依据为演示通知 v2，沿用原件寄达要求。
      </p>
      <strong>需调整 {list.length} 名学生</strong>
      {list.map((p) => {
        const tasks = d.jobs.filter((j) =>
          j.sid === p.id && !done(j) && j.schools?.includes("东京大学"));
        const dates = tasks.flatMap((j) => [j.due, j.promise || ""]).filter(Boolean).sort();
        const conflicts = d.jobs.filter((j) => applies(j, p.id) && j.course && !done(j) &&
          j.course.slot.slice(0, 10) >= target && j.course.slot.slice(0, 10) <= d.deadline);
        const owner = roles[p.head ? "head" : "senior"][1];
        return (
          <div className="summary" key={p.id}>
            <button className="link" onClick={() => open("学生", p.id)}>{p.name} · {p.id}</button>
            <small>最早前置日 {dates[0] || "尚未核实"} · {tasks.map((j) => j.title).join("、") || "待核对寄达和送分"}</small>
            <small>新旧截止之间的预约 · {conflicts.map((j) => slotText(j.course!.slot)).join("、") || "无"}，与申请的关联待核实</small>
            <small>{owner}经办复核 · 通知{owner}和{p.name}</small>
          </div>
        );
      })}
      {d.people.map((p) => {
        const a = p.schools.find((a) => a.name === "东京大学");
        return a && !list.includes(p) && <small key={p.id}>{p.name} · {a.steps["网上提交"] ? "已网上提交，保留回执和原依据" : "项目未启用或已结束"}，不调整</small>;
      })}
      <small>变更仅更新截止和复核任务，保留全部预约。</small>
      {has(r, "supervisor") && (
        <>
          <TextField
            label="处理说明"
            value={why}
            set={T}
            hint="默认按院校通知 v2 调整"
          />
          <Primary click={() => apply(true)}>确认变更并通知</Primary>
          <button
            className="soft"
            disabled={!why.trim()}
            onClick={() => apply(false)}
          >
            保留原依据，稍后核实
          </button>
        </>
      )}
    </>
  );
}
export function BusinessAction({ t }: { t: Job }) {
  const { r, d, open, save } = useDesk();
  const { by, move } = useAction(t);
  const p = lookup(d, t.sid);
  const [text, T] = useState(""),
    [cost, V] = useState(""),
    [file, F] = useState<Evidence>();
  const [picked, choose] = useState<string[]>([]);
  if (t.kind === "截止变更") return <ChangeDeadline t={t} />;
  const mine = has(r, t.actor);
  if (t.kind === "交接") {
    if (r === "consult" && ["待补充", "草稿"].includes(t.stage)) return <Intake t={t} />;
    const promises = [...new Set(p.promise?.split(/[\n；;]/).map((v) => v.trim()).filter(Boolean))];
    return (
      <>
        <p>
          {p.target} · {p.assumption || "初步规划待补充"}
        </p>
        <p>
          {p.service} {p.namedSchools?.join("、")} · v{p.version} ·{" "}
          {p.quote || "按签约方案"} · {p.paid}
        </p>
        <ServiceTerms p={p} />
        {mine && (
          <>
            <small>首次联系会带入规划和服务约定，付款及合同附件仅供交接核对。</small>
            {!!promises.length && <strong>另建跟进任务（可多选）</strong>}
            {promises.map((v) => {
              const existing = d.jobs.find((j) => j.sid === p.id && !done(j) && j.title === v);
              return <button key={v} className={"option" + (picked.includes(v) ? " selected" : "")}
                aria-pressed={picked.includes(v)} disabled={!!existing}
                onClick={() => choose(picked.includes(v) ? picked.filter((n) => n !== v) : [...picked, v])}>
                {v} · {existing ? "已有 " + existing.id : picked.includes(v) ? "已选" : "选择"}
              </button>;
            })}
            <Primary
              click={() =>
                save("交接已接收，沿用原档案", (s) => {
                  const a = lookup(s, p.id);
                  a.active = true;
                  const cls = a.service.includes("班课");
                  a.head = cls;
                  route(
                    s,
                    taskBy(s, t.id),
                    by,
                    by,
                    "已完成",
                    "交接已接收",
                    false,
                  );
                  notify(
                    s,
                    by,
                    "consult",
                    a.id,
                    "已接收" + a.name + "的交接",
                    t.id,
                  );
                  const role = cls ? "head" : "senior";
                  const j = firstContact(s, a, by, picked);
                  return { role, sid: a.id, job: j.id };
                })
              }
            >
              {p.service.includes("班课")
                ? "接收并分配陈老师跟进"
                : "接收并建立跟进任务"}
            </Primary>
            <TextField label="如需补充，请指出缺项" value={text} set={T} />
            <button
              disabled={!text.trim()}
              className="soft"
              onClick={() =>
                move(
                  "consult",
                  "待补充",
                  "已退回交接 · " + text,
                  (j) => {
                    j.note = text;
                  },
                  false,
                )
              }
            >
              退回咨询补充
            </button>
          </>
        )}
      </>
    );
  }
  if (t.kind === "分配" && mine)
    return (
      <>
        <p>按签约服务分配总负责人并将任务交给负责老师。</p>
        <Primary
          click={() =>
            move(
              "supervisor",
              "待处理",
              "请安排班主任",
              (j, s) => {
                const a = lookup(s, j.sid);
                a.lead = "supervisor";
                j.kind = "任务";
                j.title = "跟进新学员";
                j.checker = "admin";
              },
              false,
            )
          }
        >
          指定李老师负责
        </Primary>
      </>
    );
  if (t.kind === "委托" && mine) {
    if (t.stage === "待审批")
      return (
        <>
          <p>
            本次只开放已填写的模拟要求和本次稿件。请与资源方确认承接人、时限和费用。
          </p>
          <TextField
            label="机构采购费用及币种"
            single
            value={cost}
            set={V}
            hint="按实际约定填写"
          />
          <Primary
            disabled={!cost.trim()}
            click={() =>
              move(
                "resource",
                "待交付",
                "机构已确认本次委托",
                (j, s) => {
                  j.value = cost;
                  record(s, by, "采购费用 " + cost, j, false, true);
                },
                false,
              )
            }
          >
            确认范围与费用，交给吴老师
          </Primary>
        </>
      );
    if (t.stage === "待交付")
      return (
        <>
          <p className="info">回传给林老师验收 · 仅含本次模拟反馈和所选附件，通过后发给{p.name}。</p>
          <TextField label="模拟反馈与改进建议（必填）" value={text} set={T} />
          <FileField sample="模拟反馈" value={file} set={F} />
          <div className="submit-bar">
          {!text.trim() && <small className="urgent">请填写反馈正文，附件选填。</small>}
          <Primary
            disabled={!text.trim()}
            click={() =>
              move(
                "senior",
                "待验收",
                "已回传给机构教务",
                (j) => {
                  j.answer = text;
                  j.versions.push(file ? { ...file, text } : { name: "文字反馈", by, text, day: d.day });
                },
                false,
              )
            }
          >
            回传反馈与交付
          </Primary>
          </div>
        </>
      );
    return (
      <>
        <Primary
          click={() =>
            move(by, "已完成", "反馈已回到学生档案", (j) => {
              j.note = "专业模拟反馈";
            })
          }
        >
          验收并发送给学生
        </Primary>
        <TextField label="如需补充，填写原因" value={text} set={T} />
        <button
          disabled={!text.trim()}
          className="soft"
          onClick={() =>
            move(
              "resource",
              "待交付",
              "请补充反馈",
              (j) => {
                j.note = text;
              },
              false,
            )
          }
        >
          请资源老师补充
        </button>
      </>
    );
  }
  if (t.kind === "权益变更" && mine)
    return (
      <>
        <p>
          {p.service} · 原合同版本 v{p.version} · 已赠 {p.gift} 小时
        </p>
        <Primary
          click={() =>
            move(
              by,
              "已完成",
              "已批准" + t.title,
              (j, s) => {
                const a = lookup(s, p.id);
                if (j.title === "赠课") a.gift += Number(j.value);
                else if (j.title === "延长有效期") a.expiry = j.value!;
                a.adjustment = j.title + " · " + j.value;
                notify(s, by, "senior", p.id, "已批准" + j.title, j.id);
              },
              false,
            )
          }
        >
          确认批准{t.title === "退款申请" ? "（另行登记付款）" : ""}
        </Primary>
        <TextField label="驳回原因" value={text} set={T} />
        <button
          className="soft"
          disabled={!text.trim()}
          onClick={() =>
            move(
              by,
              "已取消",
              "未通过 · " + text,
              (j, s) => {
                notify(s, by, j.assigned?.[0] || "senior", p.id, text, j.id);
              },
              false,
            )
          }
        >
          驳回申请
        </button>
      </>
    );
  const target = p.schools.find((a) => a.name === t.value);
  if (
    t.kind === "结项" &&
    mine &&
    target?.result?.startsWith("不合格") &&
    p.service.includes("SGU D")
  )
    return (
      <>
        <p>
          本次未合格。请确认是否为首次失败，再依据合同和学生选择安排后续。此处不会自动增加轮次或退款。
        </p>
        <ClosingCheck p={p} t={t} />
        <Pick
          label="后续选择"
          options={[
            "选择处理方式",
            "申请下一轮",
            "发起退款核对",
            "结束本校申请",
          ]}
          value={cost}
          set={V}
        />
        <TextField label="轮次、合同与学生确认依据" value={text} set={T} />
        <Primary
          disabled={!text.trim() || !cost || cost === "选择处理方式"}
          click={() =>
            save("已登记决定，后续服务按合同核对", (s) => {
              const j = taskBy(s, t.id),
                a = lookup(s, p.id).schools.find((x) => x.name === t.value)!;
              a.nextRound = cost + " · 等待机构确认";
              if (cost === "结束本校申请") {
                closeProject(s, j, by, text);
                a.nextRound = undefined;
                route(s, j, by, by, "已完成", cost + " · " + text, false);
                return;
              }
              route(s, j, by, by, "已完成", cost + " · " + text, false);
              const follow = create(
                s,
                p.id,
                "任务",
                cost + " · " + a.name,
                "admin",
                "待处理",
                s.day,
                { private: true, checker: by, note: text },
              );
              return { role: "admin", sid: p.id, job: follow.id };
            })
          }
        >
          确认处理方式
        </Primary>
      </>
    );
  if (t.kind === "结项" && mine)
    return (
      <>
        <p>
          只结束 {t.value}{" "}
          申请，课程和其他学校不受影响。需人工核对合同，不自动退款。
        </p>
        <ClosingCheck p={p} t={t} />
        <TextField label="确认依据" value={text} set={T} />
        <Primary
          disabled={!text.trim()}
          click={() =>
            move(
              by,
              "已完成",
              "单校结项 · " + text,
              (j, s) => {
                closeProject(s, j, by, text);
              },
              false,
            )
          }
        >
          确认本校结项
        </Primary>
      </>
    );
  return (
    <button className="soft" onClick={() => open("记录")}>
      查看办理记录
    </button>
  );
}
function ServiceTerms({ p }: { p: Person }) {
  return (
    <div className="summary">
      <strong>服务期限至 {p.serviceUntil || "待确认"}</strong>
      {p.service.includes("班课") && <small>班课 · {p.discipline || "科目待确认"} · 资料开放至 {p.materialsUntil || "待确认"}</small>}
      {!!p.hours && <small>签约 {p.hours} 小时 · 课时可用至 {p.expiry || "待确认"}</small>}
    </div>
  );
}

function ClosingCheck({ p, t }: { p: Person; t: Job }) {
  const { d, jobs, open } = useDesk();
  const pending = jobs.filter((j) => j.id !== t.id && !done(j) && applies(j, p.id) && j.kind !== "截止变更");
  const hours = balance(d, p);
  return (
    <>
      <ServiceTerms p={p} />
      <p>合同 v{p.version} · {p.contract || "合同待核实"}<br />
        {p.promise || "结束条款待人工确认"}<br />
        可约 {hours.free} 小时 · 已占用 {hours.booked} 小时</p>
      <small>在途事项 · {pending.map((j) => j.title + "（" + j.stage + "）").join("、") || "无"}</small>
      <button className="soft" onClick={() => open("订单", p.id)}>查看合同与订单</button>
    </>
  );
}

function VerifyClass({ p }: { p: Person }) {
  const { save, me } = useDesk();
  const [discipline, G] = useState(p.discipline || "待确认");
  const [until, U] = useState(p.serviceUntil || "");
  const [materials, M] = useState(p.materialsUntil || "");
  const [basis, B] = useState("");
  return (
    <details className="history">
      <summary>按合同核对班课科目和期限</summary>
      <Pick label="班课科目" options={["待确认", ...disciplines]} value={discipline} set={G} />
      <DateField label="服务期限至" value={until} set={U} />
      <DateField label="资料开放期至" value={materials} set={M} />
      <TextField label="合同核对依据" value={basis} set={B} />
      <Primary disabled={!basis.trim() || !until || discipline === "待确认"}
        click={() => save("已记录班课权益依据", (s) => {
          const a = lookup(s, p.id);
          record(s, me, p.name + " · 班课权益 " +
            [a.discipline, a.serviceUntil, a.materialsUntil].map((v) => v || "待确认").join(" / ") +
            " → " + [discipline, until, materials || "待确认"].join(" / ") + " · " + basis);
          Object.assign(a, { discipline, serviceUntil: until, materialsUntil: materials });
        })}>确认合同信息</Primary>
    </details>
  );
}

export function Order({ p }: { p: Person }) {
  const { me, d, r, save, jobs, open } = useDesk();
  const contract = jobs.find((j) => j.kind === "交接" && j.sid === p.id)?.versions.at(-1);
  const [type, K] = useState(r === "consult" ? "退款申请" : "赠课"),
    [value, V] = useState(""),
    [why, T] = useState("");
  const valid =
    type === "赠课"
      ? +value > 0 && Number.isFinite(+value)
      : type === "延长有效期"
        ? value > p.expiry && value >= d.day
        : !!value.trim();
  return (
    <>
      <p className="info">
        {p.name} · {p.service} {p.namedSchools?.join("、")} · 签约版本 v
        {p.version} · {p.quote || "按签约方案"}
        <br />
        {p.contract || "合同待核实"} · {p.paid || "收款按合同核对"}
        <br />
        {p.promise || "无其他约定"}
        <br />
        {p.adjustment}
      </p>
      <ServiceTerms p={p} />
      {contract && <EvidenceRow item={contract} />}
      {r !== "consult" && p.service.includes("班课") && <VerifyClass p={p} />}
      {r !== "consult" && <Row title="查看课时明细与冲正记录" click={() => open("课时", p.id)} />}
      <Tasks
        list={jobs.filter((t) => t.sid === p.id && t.kind === "权益变更")}
        empty="暂无变更记录"
      />
      <Pick
        label="发起变更"
        options={
          r === "consult" ? ["退款申请"] : ["赠课", "延长有效期", "退款申请"]
        }
        value={type}
        set={(s) => {
          K(s);
          V("");
        }}
      />
      {type === "延长有效期" ? (
        <DateField label="新有效期" value={value} set={V} />
      ) : (
        <TextField
          single
          label={type === "赠课" ? "赠送小时数" : "申请金额及币种"}
          value={value}
          set={V}
        />
      )}
      <TextField label="原因与依据" value={why} set={T} />
      <Primary
        disabled={
          !valid || !why.trim() || (r === "consult" && type !== "退款申请")
        }
        click={() =>
          save("已交给机构管理员审批", (s) => {
            const j = create(
              s,
              p.id,
              "权益变更",
              type,
              "admin",
              "待审批",
              s.day,
              {
                value,
                private: true,
                checker: "admin",
                assigned: [me],
                note: value + " · " + why,
              },
            );
            route(s, j, me, "admin", "待审批", "请核对变更依据", false);
            return { role: "admin", sid: p.id, job: j.id };
          })
        }
      >
        提交申请
      </Primary>
    </>
  );
}
type Decision = {
  actor: Actor;
  checker: Actor;
  due: string;
  checkOn: string;
};
export function Meeting() {
  const { people, jobs, d, save, me, open, meetingIds } = useDesk();
  const candidates = people.filter((p) => p.active);
  const [list, A] = useState(candidates.filter((p) => meetingIds?.includes(p.id)).map((p) => p.id));
  const [topic, S] = useState("学生跟进会议"),
    [action, T] = useState("");
  const [decisions, set] = useState<Record<string, Decision>>({});
  const plan = (id: string): Decision => decisions[id] || {
    actor: lookup(d, id).head ? "head" : "senior",
    checker: "supervisor",
    due: addDays(d.day, 1), checkOn: addDays(d.day, 1),
  };
  const update = (id: string, changes: Partial<Decision>) =>
    set({ ...decisions, [id]: { ...plan(id), ...changes } });
  const ids = new Set(d.meetings.flatMap((m) => m.ids));
  const items = jobs.filter((t) => ids.has(t.id) && !done(t) && (!list.length || list.includes(t.sid)));
  const duplicate = jobs.find((t) => !done(t) && list.includes(t.sid) && t.title === action.trim());
  const invalid = list.some((id) => plan(id).due < d.day || plan(id).checkOn < d.day);
  return (
    <>
      <TextField single label="会议主题" value={topic} set={S} />
      <p>选择需要跟进的学生{meetingIds && " · 已带入看板筛选"}</p>
      <div className="chips">
        {candidates.map((p) => (
          <button className={list.includes(p.id) ? "picked" : ""} key={p.id}
            aria-pressed={list.includes(p.id)}
            onClick={() => A(list.includes(p.id) ? list.filter((x) => x !== p.id) : [...list, p.id])}>
            {p.name} · {p.target}
          </button>
        ))}
      </div>
      <strong>上次会议还没办完 · {items.length}</strong>
      <Tasks list={items} empty="上次没有遗留事项。" />
      <TextField label="会议决定" hint="如，联系学生确认报考意向" value={action} set={T} />
      {list.map((id) => {
        const { actor, checker, due, checkOn } = plan(id);
        return (
          <div className="summary" key={id}>
            <strong>{lookup(d, id).name} · {id}</strong>
            <div className="field-grid">
              <Pick label="执行人" value={roles[actor][1]} options={["陈老师", "林老师"]}
                set={(v) => update(id, { actor: v === "陈老师" ? "head" : "senior" })} />
              <Pick label="检查人" value={roles[checker][1]} options={["李老师", "林老师", "张老师"]}
                set={(v) => update(id, { checker: v === "李老师" ? "supervisor" : v === "林老师" ? "senior" : "admin" })} />
              <DateField label="执行承诺日" value={due} set={(v) => update(id, { due: v })} min={d.day} />
              <DateField label="下次检查" value={checkOn} set={(v) => update(id, { checkOn: v })} min={d.day} />
            </div>
            <small>交{roles[actor][1]}在{dateText(due)}前执行，{roles[checker][1]}于{dateText(checkOn)}检查。</small>
          </div>
        );
      })}
      <div className="submit-bar">
        <small>{duplicate ? "已有同名任务 " + duplicate.id : invalid ? "日期需为今天或之后" :
          !list.length ? "请先选择学生" : !action.trim() || !topic.trim() ? "请填写会议主题和决定" : "将生成 " + list.length + " 条内部任务"}</small>
        <Primary disabled={!list.length || !action.trim() || !topic.trim() || invalid || !!duplicate}
          click={() => save("已生成 " + list.length + " 条跟进任务", (s) => {
            const ids = list.map((id) => {
              const { actor, checker, due, checkOn } = plan(id);
              const t = create(s, id, "任务", action.trim(), actor, "待处理", due, {
                private: true, note: topic, checker, checkOn,
              });
              route(s, t, me, actor, "待处理", topic + " · " + roles[actor][1] + "执行，" + roles[checker][1] + "检查", false);
              return t.id;
            });
            s.meetings.unshift({ day: s.day, topic, ids, by: me });
            return { role: taskBy(s, ids[0]).actor, sid: list[0], job: ids[0] };
          })}>
          生成逐生跟进任务
        </Primary>
      </div>
      {d.meetings.map((m) => {
        const tasks = jobs.filter((t) => m.ids.includes(t.id));
        return tasks.length ? <Row key={tasks[0].id} title={m.topic}
          sub={dateText(m.day) + " · " + tasks.length + " 项"} click={() => open("任务", tasks[0].id)} /> : null;
      })}
    </>
  );
}
