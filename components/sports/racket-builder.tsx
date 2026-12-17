import { useState } from "react";
import type { GearBuild, SportId, SportProfile } from "../../lib/sports/domain";
import {
  metrics,
  slots,
  options,
  part,
  profile,
  recommended,
  selectProduct,
  buildWarnings,
} from "../../lib/sports/engine";
import { sports, sportById } from "../../lib/sports/registry";
import { styles, find } from "../../lib/table-tennis/catalog";
import EquipmentIllustration from "./equipment-illustration";
import ProductPhoto from "./product-photo";
export function Select({
  label,
  value,
  choices,
  onChange,
}: {
  label: string;
  value: string;
  choices: string[];
  onChange: (v: string) => void;
}) {
  return (
    <label>
      {label}
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {choices.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
export function Summary({ b }: { b: GearBuild }) {
  return (
    <>
      <p>
        {b.legacy
          ? [b.legacy.blade, b.legacy.front, b.legacy.back]
              .map((x) => find(x)?.model || "未安装")
              .join(" / ")
          : b.items.map((x) => part(x.productId)?.model).join(" / ")}
      </p>
      <dl className="measure">
        {Object.entries(metrics(b)).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
type Actions = {
  save: (b: GearBuild) => void;
  compare: (b: GearBuild) => void;
};
export function RacketBuilder({
  b,
  set,
  save,
  compare,
}: { b: GearBuild; set: (v: GearBuild) => void } & Actions) {
  const sport = sportById(b.sportId);
  return (
    <div className="workbench">
      <section className="panel">
        <h3>部件与规格</h3>
        <label>
          装备名称
          <input
            value={b.name}
            onChange={(e) => set({ ...b, name: e.target.value })}
          />
        </label>
        <div className="formgrid">
          {slots(b.sportId).map(([slot, c], i) => (
            <label key={slot}>
              {slot}
              <select
                value={b.items[i]?.productId}
                onChange={(e) => set(selectProduct(b, i, e.target.value))}
              >
                {options(b.sportId, c).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.model} ·{" "}
                    {p.referencePrice === null
                      ? "暂无价格"
                      : "¥" + p.referencePrice}
                  </option>
                ))}
              </select>
            </label>
          ))}
          {sport.fields
            .filter(
              (f) =>
                ![
                  "平衡点",
                  "中杆硬度",
                  "拍面 in²",
                  "空拍重量 g",
                  "空拍平衡 cm",
                  "空拍挥重 kg·cm²",
                  "拍框厚度 mm",
                  "线床",
                ].includes(f.label),
            )
            .map((f) => (
              <Select
                key={f.label}
                label={f.label}
                value={b.settings[f.label]}
                choices={[
                  ...new Set([b.settings[f.label] || "暂无数据", ...f.options]),
                ]}
                onChange={(v) =>
                  set({ ...b, settings: { ...b.settings, [f.label]: v } })
                }
              />
            ))}
        </div>
      </section>
      <section className="panel">
        <div className="gearart">
          <EquipmentIllustration id={b.sportId} />
        </div>
        <Summary b={b} />
        {b.items
          .filter((i) => part(i.productId))
          .map((i) => {
            const p = part(i.productId)!;
            return (
              <details key={i.slot}>
                <summary>
                  {i.slot} · {p.model} · 官网规格
                </summary>
                <ProductPhoto src={p.imageUrl!} name={p.model} />
                {Object.entries(p.specifications).map(([key, value]) => (
                  <p key={key}>
                    {key} · {value ?? "暂无数据"}
                  </p>
                ))}
                <a href={p.sourceUrl!} target="_blank" rel="noreferrer">
                  查看官方来源
                </a>
              </details>
            );
          })}
        {buildWarnings(b).map((w) => (
          <p key={w} role="status">
            {w}
          </p>
        ))}
        <p>{sport.warning}</p>
        {b.sportId === "tennis" && (
          <p>
            挥重按距柄底 10 cm
            转轴估算。球线分布、安装位置与空拍公差都会造成偏差。
          </p>
        )}
        {b.settings["护线管"] === "磨损" && (
          <strong>穿线前请检查并更换磨损护线管。</strong>
        )}
        <button className="primary" onClick={() => save(b)}>
          保存装备
        </button>
        <button onClick={() => compare(b)}>加入对比</button>
      </section>
    </div>
  );
}
export function Questionnaire({
  edit,
  save,
  compare,
}: { edit: (b: GearBuild) => void } & Actions) {
  const [step, S] = useState(0),
    [id, I] = useState<SportId>("badminton"),
    [p, P] = useState<SportProfile>(profile);
  const sport = sportById(id);
  const input = (key: keyof SportProfile, label: string, choices: string[]) => (
    <Select
      label={label}
      choices={choices}
      value={String(p[key])}
      onChange={(v) => P({ ...p, [key]: v })}
    />
  );
  const number = (key: "height" | "weight" | "budget", label: string) => (
    <label>
      {label}
      <input
        type="number"
        min="1"
        value={p[key] || ""}
        onChange={(e) => P({ ...p, [key]: Math.max(0, +e.target.value) })}
      />
    </label>
  );
  const headings = [
    "选择运动",
    "选择装备类型",
    "身体信息",
    "技术水平",
    "打法与场景",
    "性能偏好",
    "设定预算",
    "舒适度要求",
    "推荐方案",
  ];
  return (
    <>
      <div className="heading">
        <h3>{headings[step]}</h3>
        <small>{step + 1} / 9</small>
      </div>
      {step < 8 ? (
        <section className="panel survey">
          {
            [
              <Select
                key="sport"
                label="运动"
                value={sport.name}
                choices={sports.filter((x) => x.available).map((x) => x.name)}
                onChange={(v) => {
                  I(sports.find((s) => s.name === v)!.id);
                  P({ ...p, style: "均衡" });
                }}
              />,
              <Select
                key="type"
                label="装备类型"
                value={sport.equipment}
                choices={[sport.equipment]}
                onChange={() => {}}
              />,
              <div key="body">
                {number("height", "身高 cm")}
                {number("weight", "体重 kg")}
                {input("strength", "挥拍力量", ["较弱", "一般", "较强"])}
              </div>,
              input("level", "熟练程度", ["初学", "进阶", "熟练"]),
              <div key="style">
                {input("style", "主要场景", [
                  "均衡",
                  ...(id === "tt"
                    ? styles
                    : id === "badminton"
                      ? ["单打后场进攻", "双打前场", "双打后场", "防守"]
                      : ["底线型", "双打上网", "全场型"]),
                ])}
                {id === "tennis" && (
                  <>
                    {input("stroke", "击球方式", ["均衡", "上旋", "平击"])}
                    {input("hand", "反手方式", ["单反", "双反"])}
                  </>
                )}
                {id === "badminton" &&
                  input("breakage", "断线频率", ["偶尔", "频繁"])}
              </div>,
              input("preference", "优先考虑", ["容错", "控制", "速度", "旋转"]),
              number("budget", "预算 CNY"),
              input("comfort", "腕肘舒适度", [
                "无特别要求",
                "手腕敏感",
                "手肘敏感",
              ]),
            ][step]
          }
          {step > 0 && <button onClick={() => S(step - 1)}>上一步</button>}
          <button
            className="primary"
            disabled={
              (step === 2 && (!p.height || !p.weight)) ||
              (step === 6 && !p.budget)
            }
            onClick={() => S(step + 1)}
          >
            {step === 7 ? "生成三个方案" : "下一步"}
          </button>
        </section>
      ) : (
        <>
          <div className="cards">
            {[0, 1, 2].map((i) => {
              const { build, reasons, tradeoff } = recommended(id)(p, i);
              return (
                <article key={i}>
                  <h3>{build.name}</h3>
                  <Summary b={build} />
                  {reasons.map((r) => (
                    <p key={r}>{r}</p>
                  ))}
                  <p>取舍 · {tradeoff}</p>
                  <small>低置信度 · 请线下确认握柄、重量与舒适度。</small>
                  <details>
                    <summary>完整配置</summary>
                    {Object.entries(build.settings).map(([k, v]) => (
                      <p key={k}>
                        {k} · {v}
                      </p>
                    ))}
                  </details>
                  <button onClick={() => edit(build)}>调整配置</button>
                  <button onClick={() => save(build)}>保存装备</button>
                  <button onClick={() => compare(build)}>加入对比</button>
                </article>
              );
            })}
          </div>
          <button onClick={() => S(0)}>重新填写</button>
        </>
      )}
    </>
  );
}
