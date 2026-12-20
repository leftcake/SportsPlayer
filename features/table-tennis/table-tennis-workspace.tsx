"use client";
import { useState, useEffect } from "react";
import {
  Orbit,
  ArrowUpRight,
  ArrowRight,
  Moon,
  Sun,
  Layers3,
  SlidersHorizontal,
  Scale,
  Bookmark,
  Compass,
  Search,
} from "lucide-react";
import { motion } from "framer-motion";
import RacketPreview from "./racket-preview";
import { Button } from "../../components/ui/button";
import PerformanceRadar from "./performance-radar";
import { catalog, find, styles } from "../../lib/table-tennis/catalog";
import {
  initial,
  Build,
  estimate,
  recommend,
} from "../../lib/table-tennis/engine";
const pages = [
    "首页",
    "DIY 配拍",
    "智能推荐",
    "器材数据库",
    "配置对比",
    "我的球拍",
  ],
  routes = ["home", "builder", "recommend", "catalog", "compare", "collection"],
  slots = ["blade", "front", "back"] as const,
  labels = ["底板", "正手胶皮", "反手胶皮"];
type Saved = Build & { id: string; history?: Build[] };
function read<T>(k: string, d: T): T {
  try {
    return JSON.parse(localStorage.getItem("pl.v1." + k) || "null") ?? d;
  } catch {
    return d;
  }
}
export default function Page() {
  const [page, P] = useState(1),
    [b, B] = useState<Build>(initial),
    [dark, D] = useState(false),
    [saved, S] = useState<Saved[]>([]),
    [comp, C] = useState<Build[]>([]),
    [active, A] = useState(""),
    [editing, E] = useState(""),
    [msg, M] = useState(""),
    [slot, Q] = useState(-1),
    [query, F] = useState(""),
    [kind, K] = useState("全部"),
    [brand, G] = useState("全部"),
    [max, X] = useState(3000),
    [sort, O] = useState("默认"),
    [list, L] = useState(false),
    [split, V] = useState(false),
    [reverse, R] = useState(false),
    [ready, H] = useState(false);
  useEffect(() => {
    const change = () => {
      if (location.hash === "#home") {
        location.href = "/";
        return;
      }
      const index = routes.indexOf(location.hash.slice(1));
      P(index < 0 ? 1 : index);
      Q(-1);
    };
    change();
    window.addEventListener("hashchange", change);
    S(read("saved", []));
    C(read("compare", []));
    A(read("active", ""));
    D(read("dark", false));
    try {
      const params = new URLSearchParams(location.search);
      const shared = params.get("build");
      const editingId = params.get("edit");
      if (editingId) E(editingId);
      B(
        shared
          ? { ...initial, ...JSON.parse(shared) }
          : { ...initial, ...read("draft", initial) },
      );
    } catch {
      M("分享配置解析失败");
    }
    H(true);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        for (const [k, v] of Object.entries({
          saved,
          compare: comp,
          active,
          dark,
          draft: b,
        }))
          localStorage.setItem("pl.v1." + k, JSON.stringify(v));
      } catch {
        M("本地存储不可用");
      }
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [saved, comp, active, dark, b, ready]);
  useEffect(() => {
    if (msg) {
      const t = setTimeout(() => M(""), 2800);
      return () => clearTimeout(t);
    }
  }, [msg]);
  function go(i: number) {
    location.hash = routes[i];
    P(i);
    Q(-1);
    window.scrollTo(0, 0);
  }
  function set<K extends keyof Build>(k: K, v: Build[K]) {
    const next = { ...b, [k]: v };
    if (b[k] !== v && ["blade", "front", "back", "tape", "handle", "gap"].includes(k)) {
      next.actual = 0;
      if (k === "blade" || k === "front" || k === "back") {
        const index = ["blade", "front", "back"].indexOf(k);
        next.masses = b.masses.map((mass, i) => i === index ? 0 : mass);
        if (k === "front") { next.frontHardness = ""; next.frontThickness = ""; }
        if (k === "back") { next.backHardness = ""; next.backThickness = ""; }
        next.date = "";
        next.notes = "";
      }
    }
    B(next);
  }
  function updateUsage(id: string, patch: Partial<Pick<Build, "actual" | "date" | "notes">>) {
    S(saved.map(item => item.id === id ? { ...item, ...patch } : item));
    if (editing === id) B({ ...b, ...patch });
  }
  function edit(v: Build, id = "") {
    B({ ...v });
    E(id);
    go(1);
  }
  function compare(v: Build) {
    if (comp.length >= 3) return M("最多可比较三套配置");
    C([...comp, v]);
    M("已加入配置对比");
  }
  function save() {
    const id = editing || crypto.randomUUID();
    const previous = saved.find((x) => x.id === id);
    const history = previous
      ? [
          ...(previous.history || []),
          Object.fromEntries(
            Object.keys(initial).map((k) => [k, previous[k as keyof Build]]),
          ) as Build,
        ]
      : [];
    S([...saved.filter((x) => x.id !== id), { ...b, id, history }]);
    E(id);
    M("已保存至我的球拍");
  }
  const est = estimate(b);
  function select(
    label: string,
    value: string,
    opts: string[],
    fn: (s: string) => void,
  ) {
    return (
      <label>
        {label}
        <select value={value} onChange={(e) => fn(e.target.value)}>
          {opts.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
    );
  }
  const profile = (
    <section className="panel">
      <h3>
        <SlidersHorizontal size={17} /> 球员档案
      </h3>
      <p>按自己的打法填写。档案用于智能推荐，修改档案不会自动更换当前器材。</p>
      {select("握拍方式", b.grip, ["横拍", "直拍"], (v) =>
        B({
          ...b,
          grip: v,
          actual: 0,
          date: "", notes: "",
          masses: [0, b.masses[1], b.masses[2]],
          handle: v === "横拍" ? "FL" : "CS",
          blade:
            v === "直拍" && !find(b.blade)?.handleTypes.includes("CS")
              ? ""
              : b.blade,
        }),
      )}
      {select(
        "技术水平",
        b.level,
        ["初学者", "业余进阶", "高级业余", "专业训练"],
        (v) => set("level", v),
      )}
      {select("打法", b.style, styles, (v) => set("style", v))}
      {select("站位", b.stance, ["近台", "中台", "中远台"], (v) =>
        set("stance", v),
      )}
      {select(
        "正反手特点",
        b.strength,
        ["正手更强", "反手更强", "正反手均衡"],
        (v) => set("strength", v),
      )}
      {select(
        "器材偏好",
        b.prefer,
        ["控制优先", "速度优先", "旋转优先", "重量优先", "综合性能"],
        (v) => set("prefer", v),
      )}
      <label>
        预算（元）
        <input
          type="number"
          min="100"
          value={b.budget}
          onChange={(e) => set("budget", +e.target.value)}
        />
      </label>
      <input
        aria-label="预算滑块"
        type="range"
        min="100"
        max="3000"
        value={b.budget}
        onChange={(e) => set("budget", +e.target.value)}
      />
      <label>
        重量上限（克）
        <input
          type="number"
          value={b.limit}
          onChange={(e) => set("limit", +e.target.value)}
        />
      </label>
      <Button onClick={() => go(2)}>查看个性化推荐</Button>
    </section>
  );
  function summary(v: Build) {
    const e = estimate(v);
    return (
      <>
        <p>{e.parts.map((p) => p?.model || "未安装").join(" / ")}</p>
        <strong>{e.priceComplete ? "¥" + e.price : "暂无价格"}</strong>　
        <small>{e.range} · 系统估算</small>
      </>
    );
  }
  function picker(s: number) {
    Q(s);
    WM(120);
    PS("全部");
    HD("全部");
    TH("全部");
    F("");
    G("全部");
    K("全部");
    X(3000);
  }
  const [weightMax, WM] = useState(120),
    [play, PS] = useState("全部"),
    [hard, HD] = useState("全部"),
    [thick, TH] = useState("全部");
  const products = catalog
    .filter(
      (p) =>
        (p.averageWeight === null || p.averageWeight <= weightMax) &&
        (play === "全部" || p.playingStyles.includes(play)) &&
        (hard === "全部" || p.spongeHardness === null) &&
        (thick === "全部" || p.thickness === null),
    )
    .filter(
      (p) =>
        (slot < 0 || p.kind === (slot === 0 ? "底板" : "胶皮")) &&
        (slot !== 0 || p.handleTypes.includes(b.handle)) &&
        (kind === "全部" ||
          kind === p.kind ||
          kind === p.material ||
          kind === p.rubberType) &&
        (brand === "全部" || brand === p.brand) &&
        (p.referencePrice === null || p.referencePrice <= max) &&
        (p.brand + p.model).toLowerCase().includes(query.toLowerCase()),
    )
    .sort((a, c) =>
      sort === "价格升序"
        ? (a.referencePrice ?? Infinity) - (c.referencePrice ?? Infinity)
        : sort === "重量升序"
          ? (a.averageWeight ?? Infinity) - (c.averageWeight ?? Infinity)
          : 0,
    );
  const database = (
    <>
      <div className="filters">
        <label>
          <Search size={16} /> 搜索
          <input
            value={query}
            placeholder="品牌或型号"
            onChange={(e) => F(e.target.value)}
          />
        </label>
        {select(
          "分类",
          kind,
          [
            "全部",
            "底板",
            "胶皮",
            ...new Set(catalog.map((p) => p.material || p.rubberType || "")),
          ],
          K,
        )}
        {select(
          "品牌",
          brand,
          ["全部", ...new Set(catalog.map((p) => p.brand))],
          G,
        )}
        <label>
          最高参考价
          <input
            type="number"
            value={max}
            onChange={(e) => X(+e.target.value)}
          />
        </label>
        <label>
          最高重量（克）
          <input
            type="number"
            value={weightMax}
            onChange={(e) => WM(+e.target.value)}
          />
        </label>
        {select("适合打法", play, ["全部", ...styles], PS)}
        {select("硬度", hard, ["全部", "暂无数据"], HD)}
        {select("厚度", thick, ["全部", "暂无数据"], TH)}
        {select("排序", sort, ["默认", "价格升序", "重量升序"], O)}
        <Button onClick={() => L(!list)}>
          {list ? "网格视图" : "列表视图"}
        </Button>
      </div>
      <div className={list ? "rows" : "cards"}>
        {products.map((p) => (
          <article key={p.id}>
            <small>
              {p.brand} / {p.kind}
            </small>
            <h3>{p.model}</h3>
            {p.imageUrl && (
              <img
                src={p.imageUrl}
                alt={p.model}
                loading="lazy"
                style={{
                  width: "100%",
                  height: 150,
                  objectFit: "contain",
                  background: "white",
                }}
              />
            )}
            {p.sourceUrl && (
              <a href={p.sourceUrl} target="_blank" rel="noreferrer">
                官方来源 ↗
              </a>
            )}
            <p>
              {p.material || p.rubberType} ·{" "}
              {p.averageWeight === null ? "暂无重量" : p.averageWeight + " g"}
            </p>
            <strong>
              {p.referencePrice === null ? "暂无价格" : "¥" + p.referencePrice}
            </strong>
            <details>
              <summary>器材详情</summary>
              <p>
                适合{p.playingStyles} · {p.handleTypes.join(" / ")}
                　硬度与厚度暂无数据
              </p>
            </details>
            {(slot >= 0 ? [slot] : p.kind === "底板" ? [0] : [1, 2]).map(
              (i) => (
                <Button
                  key={i}
                  disabled={i === 0 && !p.handleTypes.includes(b.handle)}
                  onClick={() => {
                    set(slots[i], p.id);
                    go(1);
                  }}
                >
                  选为{labels[i]}
                </Button>
              ),
            )}
          </article>
        ))}
      </div>
      {!products.length && <p>没有匹配的器材，请调整筛选条件。</p>}
    </>
  );
  return (
    <>
      <header>
        <div className="bar">
          <a className="logo" href="/">
            <Orbit />
            PaddleLab
          </a>
          <nav>
            {pages.map((x, i) => (
              <a
                key={x}
                className={page === i ? "current" : ""}
                href={i === 0 ? "/" : "#" + routes[i]}
              >
                {x}
              </a>
            ))}
          </nav>
          <Button aria-label="切换主题" onClick={() => D(!dark)}>
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </Button>
        </div>
      </header>
      <main>
        {page === 0 ? (
          <>
            <div className="hero">
              <div>
                <small className="eyebrow">
                  <i /> PADDLELAB　/　球拍实验室
                </small>
                <h1>
                  打造属于你的
                  <br />
                  <em>专属球拍</em>
                  <span>。</span>
                </h1>
                <p>
                  从底板到胶皮，根据你的打法、预算和技术特点，
                  <br />
                  找到真正适合自己的乒乓球装备。
                </p>
                <Button className="primary" onClick={() => go(1)}>
                  开始 DIY 配拍 <ArrowRight size={16} />
                </Button>{" "}
                <Button onClick={() => go(2)}>获取智能推荐</Button>
              </div>
              <motion.div
                initial={{ opacity: 0.7, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="blueprint"
              >
                <small>FIG. 01　/　球拍结构分解</small>
                <RacketPreview split />
                <footer>01　反手胶皮　　 02　底板　　 03　正手胶皮</footer>
              </motion.div>
            </div>
            <div className="heading">
              <div>
                <small className="eyebrow">CONFIGURATION STUDIO</small>
                <h2>配拍工作台</h2>
              </div>
              <small>从这里开始你的器材探索</small>
            </div>
            <div className="tools">
              {[SlidersHorizontal, Compass, Layers3, Scale].map((Icon, i) => (
                <Button key={i} onClick={() => go(i + 1)}>
                  <Icon />
                  <ArrowUpRight className="corner" size={16} />
                  <h3>{pages[i + 1]}</h3>
                  <small>
                    {
                      [
                        "逐层搭建你的专属球拍",
                        "按打法与预算匹配配置",
                        "浏览底板与胶皮参数",
                        "并排查看搭配差异",
                      ][i]
                    }
                  </small>
                </Button>
              ))}
            </div>
            <h2>热门配置</h2>
            <div className="cards">
              {[300, 600, 1200].map((n, i) => {
                const v = recommend(
                  { ...initial, budget: n, style: styles[i] },
                  i,
                );
                return (
                  <article key={n}>
                    <small>
                      ¥{n} 预算 · {v.style}
                    </small>
                    <h3>{v.name}</h3>
                    {summary(v)}
                    <Button onClick={() => edit(v)}>载入配置</Button>
                  </article>
                );
              })}
            </div>
            <h2>按打法选拍</h2>
            <div className="filters">
              {styles.map((style) => (
                <Button
                  key={style}
                  onClick={() => {
                    B({
                      ...b,
                      style,
                      ...(style.includes("直拍")
                        ? { grip: "直拍", handle: "CS" }
                        : {}),
                    });
                    go(2);
                  }}
                >
                  {style}
                </Button>
              ))}
            </div>
            <h2>热门器材</h2>
            <div className="cards">
              {["0-0-0", "0-1-0", "1-0-0", "1-2-0"].map((id) => {
                const p = find(id)!;
                return (
                  <article key={id}>
                    <small>
                      {p.brand} / {p.kind}
                    </small>
                    <h3>{p.model}</h3>
                    <p>
                      {p.material || p.rubberType} · ¥{p.referencePrice} ·
                      演示数据
                    </p>
                    <Button
                      onClick={() => {
                        picker(-1);
                        F(p.model);
                        go(3);
                      }}
                    >
                      查看器材
                    </Button>
                  </article>
                );
              })}
            </div>
            {["底板", "胶皮"].map((k) => (
              <Button
                key={k}
                onClick={() => {
                  K(k);
                  go(3);
                }}
              >
                {k}目录 <ArrowRight size={14} />
              </Button>
            ))}
          </>
        ) : (
          <>
            <small className="eyebrow">PADDLELAB　/　WORKSPACE</small>
            <h2>{pages[page]}</h2>
            <p className="notice">
              器材规格来自品牌官网。价格与裁剪重量未知时留空；旧演示部件请重新选择真实型号。
            </p>
          </>
        )}
        {page === 1 && (
          <div className="builder">
            {profile}
            <section className="panel">
              <h3>球拍预览</h3>
              <div className="blueprint" id="preview">
                <RacketPreview
                  split={split}
                  short={b.grip === "直拍"}
                  color={
                    (reverse ? b.back : b.front)
                      ? reverse
                        ? "#262626"
                        : b.color
                      : "#c6a179"
                  }
                  wood={
                    ["#c89b64", "#d5b98d", "#ad8360"][
                      Number(b.blade.slice(-1)) % 3
                    ]
                  }
                  gap={b.grip === "直拍" ? b.gap : 0}
                  straight={b.handle === "ST"}
                  blade={!!b.blade}
                />
              </div>
              <Button onClick={() => V(!split)}>
                {split ? "组合视图" : "分解视图"}
              </Button>
              <Button onClick={() => R(!reverse)}>
                {reverse ? "查看正面" : "查看反面"}
              </Button>
              {select(
                "拍柄",
                b.handle,
                b.grip === "直拍" ? ["CS"] : ["FL", "ST"],
                (v) => set("handle", v),
              )}
              <label>
                正手颜色
                <input
                  type="color"
                  value={b.color}
                  onChange={(e) => set("color", e.target.value)}
                />
              </label>
              {b.grip === "直拍" && (
                <label>
                  胶皮留空 {b.gap} mm
                  <input
                    type="range"
                    min="0"
                    max="25"
                    value={b.gap}
                    onChange={(e) => set("gap", +e.target.value)}
                  />
                </label>
              )}
              <PerformanceRadar b={b} />
            </section>
            <section className="panel">
              <h3>当前配置</h3>
              {slots.map((s, i) => (
                <div className="part" key={s}>
                  <small>{labels[i]}</small>
                  <h4>
                    {find(b[s])?.model ||
                      (b[s] ? "旧器材未核验，请重新选择" : "未安装")}
                  </h4>
                  {s !== "blade" && b[s] && (
                    <details>
                      <summary>胶皮规格记录</summary>
                      <label>
                        包装标注硬度及标准
                        <input
                          placeholder="暂无数据，按包装填写"
                          value={
                            b[
                              s === "front" ? "frontHardness" : "backHardness"
                            ] || ""
                          }
                          onChange={(e) =>
                            set(
                              s === "front" ? "frontHardness" : "backHardness",
                              e.target.value,
                            )
                          }
                        />
                      </label>
                      <label>
                        海绵厚度 mm
                        <input
                          type="number"
                          min="0"
                          step=".1"
                          value={
                            b[
                              s === "front" ? "frontThickness" : "backThickness"
                            ] || ""
                          }
                          onChange={(e) =>
                            set(
                              s === "front"
                                ? "frontThickness"
                                : "backThickness",
                              e.target.value,
                            )
                          }
                        />
                      </label>
                    </details>
                  )}
                  <small>
                    {find(b[s])?.brand}　
                    {find(b[s])?.referencePrice == null
                      ? "暂无价格"
                      : "¥" + find(b[s])?.referencePrice}
                    　
                    {find(b[s])?.averageWeight == null
                      ? "暂无重量"
                      : find(b[s])?.averageWeight + " g"}
                  </small>
                  <div>
                    <Button onClick={() => picker(i)}>更换</Button>
                    <Button onClick={() => set(s, "")}>移除</Button>
                  </div>
                  <details><summary>可选 · 已称量此部件</summary>
                  <label>
                    部件实测重量 g（胶皮裁剪后）
                    <input
                      type="number"
                      min="0"
                      value={b.masses[i] || ""}
                      onChange={(e) =>
                        set(
                          "masses",
                          b.masses.map((x, j) =>
                            i === j ? +e.target.value : x,
                          ),
                        )
                      }
                    />
                  </label>
                  </details>
                </div>
              ))}
              <label>
                <input
                  type="checkbox"
                  checked={b.tape}
                  onChange={(e) => set("tape", e.target.checked)}
                />{" "}
                护边 ¥8
              </label>
              <h3>
                {est.priceComplete ? "¥" + est.price : "暂无完整报价"}　
                <small>
                  {est.priceComplete
                    ? Math.round((est.price / Math.max(1, b.budget)) * 100) +
                      "% 预算"
                    : "预算待核价"}
                </small>
              </h3>
              <p>
                {est.range} · 低置信度{" "}
                {est.effectiveWeight != null && est.effectiveWeight > b.limit ? "超出重量目标" : ""}
              </p>
              {b.grip === "直拍" && <p>直拍请结合腕部负担检查整拍重量。</p>}
              <label>配置名称
                <input value={b.name} onChange={e => set("name", e.target.value)} />
              </label>
              <p>装拍后的实测重量、安装日期和体验可在保存后到「我的球拍」记录。</p>
              <Button className="primary" onClick={save}>
                保存配置
              </Button>
              <Button onClick={() => compare(b)}>加入对比</Button>
              <Button onClick={() => edit(initial)}>重置配置</Button>
              <Button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      b.name +
                        " " +
                        est.parts.map((p) => p?.model || "无").join(" / ") +
                        " ¥" +
                        est.price +
                        " " +
                        est.range +
                        "\n" +
                        location.origin +
                        location.pathname +
                        "?build=" +
                        encodeURIComponent(JSON.stringify(b)) +
                        "#builder",
                    );
                    M("配置文字和链接已复制");
                  } catch {
                    M("浏览器未允许复制");
                  }
                }}
              >
                分享配置
              </Button>
              <Button
                onClick={async () => {
                  const { exportCard } =
                    await import("../../lib/table-tennis/export-card");
                  await exportCard(b);
                }}
              >
                导出配置卡
              </Button>
            </section>
          </div>
        )}
        {page === 2 && (
          <div className="rec">
            {profile}
            <div>
              {[0, 1, 2].map((i) => {
                const v = recommend(b, i);
                return (
                  <article key={i}>
                    <h3>{v.name}</h3>
                    {summary(v)}
                    <p>
                      按{b.style}、握拍与预算筛选。
                      {v.back
                        ? "双面配置兼顾攻防，需留意反面增加的重量。"
                        : "单面配置减轻重量，反面进攻选择有限。"}
                    </p>
                    <p>
                      替代底板：
                      {catalog.find(
                        (p) =>
                          p.kind === "底板" &&
                          p.id !== v.blade &&
                          p.handleTypes.includes(b.handle) &&
                          (p.referencePrice ?? Infinity) <=
                            b.budget -
                              estimate(v).price +
                              (find(v.blade)?.referencePrice || 0),
                      )?.model || "预算内暂无"}
                    </p>
                    <Button onClick={() => edit(v)}>使用并调整器材</Button>
                    <Button onClick={() => compare(v)}>加入对比</Button>
                  </article>
                );
              })}
            </div>
          </div>
        )}
        {page === 3 && database}
        {page === 4 && (
          <div className="cards">
            {comp.map((v, i) => (
              <article key={i}>
                <h3>{v.name}</h3>
                {summary(v)}
                <p>
                  {v.grip} · {v.style} · 已选
                  {estimate(v).parts.filter(Boolean).length}/3件
                </p>
                <p>
                  搭配优势：
                  {find(v.blade)?.material?.includes("纤维")
                    ? "强调支撑与速度"
                    : "强调控制与持球"}
                  。
                </p>
                <p>
                  取舍：
                  {v.back ? "双面覆盖增加整拍重量" : "单面配置限制反面进攻"}。
                </p>
                <p>数据完整度：已录入官网可查规格，未知价格与重量留空。</p>
                <PerformanceRadar b={v} />
                <Button onClick={() => C(comp.filter((_, j) => i !== j))}>
                  移除
                </Button>
              </article>
            ))}
            {!comp.length && (
              <article>
                对比栏为空。<Button onClick={() => go(1)}>选择配置</Button>
              </article>
            )}
          </div>
        )}
        {page === 5 && (
          <>
            <Button
              className="primary"
              onClick={() => edit({ ...initial, name: "新配置" })}
            >
              新建配置
            </Button>
            {!saved.length && <p>还没有保存的球拍。</p>}
            <div className="cards">
              {saved.map((v) => (
                <article key={v.id}>
                  <Bookmark size={18} />
                  <h3>{v.name}</h3>
                  {summary(v)}
                  <details>
                    <summary>使用记录</summary>
                    <p>完成装拍后填写，记录保存在当前浏览器。</p>
                    <label>整拍实测重量 g
                      <input type="number" min="0" step="0.1" value={v.actual || ""}
                        onChange={e => updateUsage(v.id, { actual: Math.max(0, Number(e.target.value)) })} />
                    </label>
                    <label>胶皮安装日期
                      <input type="date" value={v.date || ""} onChange={e => updateUsage(v.id, { date: e.target.value })} />
                    </label>
                    <label>使用体验
                      <textarea value={v.notes || ""} placeholder="例如正手偏硬、反手容易借力"
                        onChange={e => updateUsage(v.id, { notes: e.target.value })} />
                    </label>
                    <small>修改后自动保存到本机。</small>
                  </details>
                  {!!v.history?.length && (
                    <details>
                      <summary>历史配置（{v.history.length}）</summary>
                      {v.history.map((old, i) => (
                        <section key={i}>
                          <strong>{old.name}</strong>
                          {summary(old)}
                          <Button onClick={() => edit(old, v.id)}>
                            载入此版本
                          </Button>
                        </section>
                      ))}
                    </details>
                  )}
                  <Button onClick={() => edit(v, v.id)}>编辑</Button>
                  <Button
                    onClick={() =>
                      S([
                        ...saved,
                        {
                          ...v,
                          id: crypto.randomUUID(),
                          name: v.name + " 副本",
                        },
                      ])
                    }
                  >
                    复制
                  </Button>
                  <Button onClick={() => A(v.id)}>
                    {active === v.id ? "当前使用" : "设为当前"}
                  </Button>
                  <Button onClick={() => compare(v)}>对比</Button>
                  <Button onClick={() => S(saved.filter((x) => x.id !== v.id))}>
                    删除
                  </Button>
                </article>
              ))}
            </div>
          </>
        )}
      </main>
      {slot >= 0 && (
        <dialog
          open
          aria-label="选择器材"
          onKeyDown={(e) => {
            if (e.key === "Escape") Q(-1);
          }}
        >
          <Button autoFocus onClick={() => Q(-1)}>
            关闭
          </Button>
          <h2>选择{labels[slot]}</h2>
          <small>官方来源 · 未公布参数留空</small>
          {database}
        </dialog>
      )}
      {msg && <aside role="status">{msg}</aside>}
      <footer className="bottom">
        PaddleLab　球拍实验室 <small>器材数据仅供搭配参考</small>
      </footer>
    </>
  );
}



