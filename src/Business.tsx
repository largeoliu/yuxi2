import { useState } from "react";
import {
  closeProject,
  schoolNames,
  addDays,
  canPerson,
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
  type Evidence,
  type Person,
} from "./model";
import {
  useDesk,
  Primary,
  Pick,
  TextField,
  FileField,
  DateField,
  Row,
  StudentPick,
  Tasks,
} from "./ui";
import { useAction } from "./desk";

export function Intake({ t }: { t?: Job }) {
  const { d, save, open } = useDesk();
  const p = t ? lookup(d, t.sid) : undefined;
  const [name, N] = useState(p?.name || ""),
    [target, T] = useState(p?.target || ""),
    [plan, P] = useState(p?.assumption || "");
  const [service, S] = useState(p?.service || services[0]),
    [promise, M] = useState(p?.promise || ""),
    [paid, B] = useState(p?.paid || "待核实");
  const [file, F] = useState<Evidence | undefined>(t?.versions.at(-1));
  const [hours, H] = useState(String(p?.hours || 10)),
    [expiry, E] = useState(p?.expiry || "");
  const [same, C] = useState(false);
  const [editDetails, expand] = useState(!p);

  const dupe = d.people.find((a) => a.name === name.trim() && p?.id !== a.id);
  const one =
    service.includes("一对一") ||
    service.startsWith("SGU A") ||
    service.startsWith("SGU B");
  const [schools, select] = useState<string[]>(p?.namedSchools || []);
  const limited = /SGU [CD]/.test(service);
  const valid = name.trim() && target.trim() && (!dupe || same);
  const send = (draft: boolean) =>
    save(draft ? "草稿已保存" : "已交给总负责人核对", (s) => {
      const a = p ? lookup(s, p.id) : person(uid(s, "S"), name, target);
      if (!p) s.people.push(a);
      Object.assign(a, {
        namedSchools: limited ? schools : undefined,
        name: name.trim(),
        target: target.trim(),
        assumption: plan,
        service,
        paid,
        contract: file?.name,
        promise,
        hours: one ? Number(hours) : 0,
        expiry,
        version: a.quote ? a.version : s.version,
        quote: a.quote || s.price,
      });
      const j = t
        ? taskBy(s, t.id)
        : create(s, a.id, "交接", "补齐签约交接", "consult", "待补充", s.day, {
            private: true,
            checker: "supervisor",
          });
      if (file && file !== t?.versions.at(-1)) j.versions.push(file);
      if (draft) {
        record(s, "consult", "保存交接草稿", j);
        return;
      }
      const next = service.includes("班课") ? "supervisor" : "senior";
      a.lead = next;
      j.checker = next;
      j.note = promise || "无额外承诺";
      route(s, j, "consult", next, "待接收", "请核对合同、服务和约定", false);
      return { role: next, sid: a.id, job: j.id };
    });
  return (
    <>
      {p && (
        <Row
          title={name + " · " + p.id}
          sub={
            target +
            " · " +
            service +
            " · " +
            (editDetails ? "收起基本信息" : "修改基本信息与服务")
          }
          click={() => expand(!editDetails)}
        />
      )}
      {editDetails && (
        <>
          <TextField
            label="学生姓名或显示名"
            single
            value={name}
            set={(s) => {
              N(s);
              C(false);
            }}
            hint="如，小杨"
          />
          {dupe && (
            <>
              <Row
                title="已有同名档案，请先核对"
                sub={dupe.target + " · " + dupe.id}
                click={() => open("学生", dupe.id)}
              />
              <button
                className={"option " + (same ? "selected" : "")}
                onClick={() => C(!same)}
              >
                {same ? "已确认" : "确认"}是另一位学生
              </button>
            </>
          )}
          <TextField
            label="学段与方向"
            single
            value={target}
            set={T}
            hint="如，大学院 · 经济学"
          />
          <TextField
            label="初步规划（预计成绩不作资格依据）"
            value={plan}
            set={P}
          />
          <Pick
            label={
              "签约服务 · 版本 " +
              (p?.quote ? p.version : d.version) +
              " · " +
              (p?.quote || d.price)
            }
            value={service}
            set={S}
            options={services}
          />
          {limited && (
            <>
              <label>合同指定学校（可多选）</label>
              <div className="chips">
                {schoolNames.map((n) => (
                  <button
                    className={schools.includes(n) ? "picked" : ""}
                    key={n}
                    onClick={() =>
                      select(
                        schools.includes(n)
                          ? schools.filter((a) => a !== n)
                          : [...schools, n],
                      )
                    }
                  >
                    {n}
                  </button>
                ))}
              </div>
            </>
          )}
          {one && (
            <>
              <TextField single label="签约小时数" value={hours} set={H} />
              <DateField
                label="课时有效期"
                value={expiry}
                set={E}
                min={d.day}
              />
            </>
          )}
        </>
      )}
      <Pick
        label="收款进度"
        value={paid}
        set={B}
        options={["待核实", "已付部分", "已结清"]}
      />
      <TextField
        label="特别约定（选填）"
        value={promise}
        set={M}
        hint="指定学校、服务期限或其他承诺"
      />
      <label>合同附件</label>
      <FileField sample="合同" value={file} set={F} />
      <small>
        签约前可保存草稿。提交后由{service.includes("班课") ? "统管" : "大教务"}
        接收。
      </small>
      <Primary
        disabled={
          !valid ||
          !file ||
          (limited && !schools.length) ||
          (one &&
            (!(Number(hours) > 0) ||
              !Number.isFinite(+hours) ||
              expiry < d.day))
        }
        click={() => send(false)}
      >
        提交交接
      </Primary>
      <button className="soft" disabled={!valid} onClick={() => send(true)}>
        先保存草稿
      </button>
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
      {list.map((p) => (
        <Row
          key={p.id}
          title={p.name}
          sub={
            d.jobs
              .filter(
                (j) =>
                  j.sid === p.id && !done(j) && j.schools?.includes("东京大学"),
              )
              .map((j) => j.title)
              .join("、") || "待核对前置要求"
          }
          click={() => open("学生", p.id)}
        />
      ))}
      <small>保留已经提交的记录与预约。确认后请各经办人核对校内计划。</small>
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
  if (t.kind === "截止变更") return <ChangeDeadline t={t} />;
  const mine = has(r, t.actor);
  if (t.kind === "交接") {
    if (r === "consult" && t.stage === "待补充") return <Intake t={t} />;
    return (
      <>
        <p>
          {p.target} · {p.assumption || "初步规划待补充"}
        </p>
        <p>
          {p.service} {p.namedSchools?.join("、")} · v{p.version} ·{" "}
          {p.quote || "按签约方案"} · {p.paid}
          <br />
          {p.hours
            ? p.hours + " 小时 · 有效期至 " + p.expiry
            : "不含一对一课时"}
        </p>
        {mine && (
          <>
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
                  const j = create(
                    s,
                    a.id,
                    "任务",
                    cls ? "首次联系并确认学习目标" : "确认签约服务安排",
                    role,
                    "待处理",
                    addDays(s.day, 1),
                    {
                      checker: cls ? "supervisor" : "admin",
                      note: a.assumption || a.target,
                      private: true,
                    },
                  );
                  route(s, j, by, role, "待处理", "请建立执行计划", false);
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
          <TextField label="模拟反馈与改进建议" value={text} set={T} />
          <FileField sample="模拟反馈" value={file} set={F} />
          <Primary
            disabled={!text.trim()}
            click={() =>
              move(
                "senior",
                "待验收",
                "已回传给机构教务",
                (j) => {
                  j.answer = text;
                  if (file) j.versions.push({ ...file, text });
                },
                false,
              )
            }
          >
            回传反馈与交付
          </Primary>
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
export function Order({ p }: { p: Person }) {
  const { me, d, r, save, jobs } = useDesk();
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
export function Meeting() {
  const { people, d, save, me, open } = useDesk();
  const [list, A] = useState<string[]>([]);
  const [topic, S] = useState("经济学班主任会议"),
    [action, T] = useState(""),
    [due, D] = useState(addDays(d.day, 1));
  const items = d.meetings
    .flatMap((m) => m.ids.map((i) => taskBy(d, i)))
    .filter((t) => !done(t) && canPerson(me, lookup(d, t.sid)));
  return (
    <>
      <strong>上次会议还没办完 · {items.length}</strong>
      <Tasks list={items} empty="上次没有遗留事项。" />
      <TextField single label="会议主题" value={topic} set={S} />
      <p>选择本次需要跟进的学生</p>
      {people
        .filter((a) => a.active)
        .map((p) => (
          <button
            className={"option " + (list.includes(p.id) ? "selected" : "")}
            key={p.id}
            onClick={() =>
              A(
                list.includes(p.id)
                  ? list.filter((x) => x !== p.id)
                  : [...list, p.id],
              )
            }
          >
            {p.name} · {p.target} {list.includes(p.id) ? "已选" : ""}
          </button>
        ))}
      <TextField
        label="会议决定"
        hint="如，联系学生确认报考意向"
        value={action}
        set={T}
      />
      <DateField label="下次检查" value={due} set={D} min={d.day} />
      <small>按学生逐条交给班主任或大教务，分别记录答复和进展。</small>
      <Primary
        disabled={
          !list.length || !action.trim() || !topic.trim() || due < d.day
        }
        click={() =>
          save("已生成 " + list.length + " 条跟进任务", (s) => {
            const ids = list.map((id) => {
              const to = lookup(s, id).head ? "head" : "senior";
              const t = create(s, id, "任务", action, to, "待处理", due, {
                private: true,
                note: topic,
                checker: "supervisor",
              });
              route(s, t, me, to, "待处理", topic, false);
              return t.id;
            });
            s.meetings.unshift({ day: s.day, topic, ids });
            return { role: taskBy(s, ids[0]).actor, sid: list[0], job: ids[0] };
          })
        }
      >
        生成逐生跟进任务
      </Primary>
      {d.meetings.map((m, i) => (
        <Row
          key={i}
          title={m.topic}
          sub={dateText(m.day) + " · " + m.ids.length + " 项"}
          click={() => open("任务", m.ids[0])}
        />
      ))}
    </>
  );
}
export function Config() {
  const { d, save } = useDesk();
  const [interval, I] = useState(String(d.interval || "")),
    [escalation, E] = useState(String(d.escalation || "")),
    [price, P] = useState(d.price);
  return (
    <>
      <strong>本机构提醒策略</strong>
      <small>留空时由经办人逐次确认。</small>
      <TextField single label="默认几天后跟进" value={interval} set={I} />
      <TextField single label="逾期几天后提示升级" value={escalation} set={E} />
      <TextField
        single
        label={"当前套餐报价 · v" + d.version}
        value={price}
        set={P}
      />
      <small>改价仅用于后续签约。已签约学生保留原合同版本。</small>
      <Primary
        disabled={
          !price.trim() ||
          [interval, escalation].some(
            (i) =>
              i !== "" && (!Number.isInteger(Number(i)) || +i < 1 || +i > 365),
          )
        }
        click={() =>
          save("机构配置已保存", (s) => {
            s.interval = +interval;
            s.escalation = +escalation;
            if (price !== s.price) {
              s.price = price;
              s.version++;
            }
            record(
              s,
              "admin",
              "修改机构规则 · 报价 v" + s.version + " " + price,
            );
          })
        }
      >
        保存配置
      </Primary>
    </>
  );
}
export function Library() {
  const { d, save } = useDesk();
  const [v, T] = useState("");
  return (
    <>
      <strong>王老师 · 经济学、文书指导</strong>
      <small>缺少匹配方向时，可从排课申请屿浠讲师。</small>
      {d.library.map((n, i) => (
        <p key={i} className="info">
          {n}
        </p>
      ))}
      <TextField
        label="新增师资或模板名称、专业与版本"
        value={v}
        set={T}
        single
      />
      <Primary
        disabled={!v.trim() || d.library.includes(v)}
        click={() =>
          save("已新增并保留原版本", (s) => {
            s.library.push(v);
            record(s, "admin", "登记机构资源 " + v);
          })
        }
      >
        保存到机构资源
      </Primary>
    </>
  );
}
export function ImportPeople() {
  const { save, d } = useDesk();
  const [v, T] = useState("");
  const rows = v
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split(/[,，\t]/).map((s) => s.trim()));
  const ok = rows.map(
    ([id, name, target], i) =>
      !!id &&
      !!name &&
      !!target &&
      !d.people.some((p) => p.id === id) &&
      !rows.slice(0, i).some((a) => a[0] === id),
  );
  return (
    <>
      <TextField
        label="每行填写学生编号、姓名、学段方向，用逗号隔开"
        value={v}
        set={T}
      />
      <button
        className="link"
        onClick={() =>
          T("S-0811,小魏,学部 · 文科\nS-0001,小李,大学院\nS-0812,小吴,")
        }
      >
        填入示例数据
      </button>
      {v &&
        rows.map((a, i) => (
          <p className="info" key={i}>
            第 {i + 1} 行 · {a.join(" ")} ·{" "}
            {ok[i]
              ? "可导入"
              : a.filter(Boolean).length < 3
                ? "需补齐字段"
                : "编号已存在"}
          </p>
        ))}
      <small>只创建咨询档案，签约交接后启用服务。</small>
      <Primary
        disabled={!ok.some(Boolean)}
        click={() =>
          save("已导入可用行，等待咨询补齐", (s) => {
            rows.forEach(([id, name, target], i) => {
              if (ok[i]) {
                s.people.push(person(id, name, target));
                const j = create(
                  s,
                  id,
                  "交接",
                  "补齐签约交接",
                  "consult",
                  "待补充",
                  s.day,
                  { private: true, checker: "supervisor" },
                );
                record(s, "admin", "导入咨询档案", j);
              }
            });
            return { role: "consult", sid: rows[ok.indexOf(true)][0] };
          })
        }
      >
        导入 {ok.filter(Boolean).length} 条有效记录
      </Primary>
    </>
  );
}
export function Assign() {
  const { d, save, people } = useDesk();
  const candidates = people.filter((p) => p.active);
  const [id, I] = useState(
    candidates.find((p) => !p.head)?.id || candidates[0]?.id,
  );
  const [by, S] = useState("统管 · 李老师"),
    [reason, T] = useState("");
  return (
    <>
      <StudentPick list={candidates} id={id} set={I} />
      <p>{lookup(d, id).service}</p>
      <Pick
        label="总负责人"
        options={["统管 · 李老师", "大教务 · 林老师"]}
        value={by}
        set={S}
      />
      <TextField
        label="分配说明"
        value={reason}
        set={T}
        hint="分配陈老师担任班主任的原因"
      />
      <Primary
        disabled={!reason.trim()}
        click={() =>
          save("已分配总负责人和班主任", (s) => {
            const p = lookup(s, id);
            p.lead = by.startsWith("统管") ? "supervisor" : "senior";
            p.head = true;
            const j = create(
              s,
              id,
              "任务",
              "首次联系" + p.name,
              "head",
              "待处理",
              addDays(s.day, 1),
              { private: true, checker: p.lead, note: reason },
            );
            route(
              s,
              j,
              "admin",
              "head",
              "待处理",
              "已分配陈老师 · " + reason,
              false,
            );
            return { role: "head", sid: id, job: j.id };
          })
        }
      >
        指定负责人并交陈老师跟进
      </Primary>
    </>
  );
}
