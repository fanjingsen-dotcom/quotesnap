"use strict";
/* QuoteSnap 秒报价 — zero-dependency demo.
   Pure pricing/encoding logic is separated from DOM code so it can be
   unit-tested in Node (see README) and later moved behind an Amplify API. */

const GST_RATE = 0.15;
const TRAVEL_FREE_KM = 10;
const TRAVEL_PER_KM = 1.2;

const SERVICES = {
  lawn: {
    nameEn: "Lawn & Garden", nameZh: "割草与花园",
    qtyLabelEn: "Lawn size (m²)", qtyLabelZh: "草坪面积（平方米）",
    qtyMin: 50, qtyMax: 1500, qtyStep: 50, qtyDefault: 400, qtyUnit: "m²",
    base: 45, includedQty: 300, unitRate: 0.08,
    sizeLabelEn: "Extra area over 300 m²", sizeLabelZh: "超过 300 平方米的部分",
    extras: [
      { id: "edges", en: "Edges & trimming", zh: "修边", price: 25 },
      { id: "greenwaste", en: "Green waste removal", zh: "清理草屑绿植垃圾", price: 30 },
      { id: "hedge", en: "Hedge trimming", zh: "修剪树篱", price: 60 },
      { id: "fertiliser", en: "Fertiliser application", zh: "施肥", price: 40 },
    ],
  },
  cleaning: {
    nameEn: "House Cleaning", nameZh: "房屋清洁",
    qtyLabelEn: "Bedrooms", qtyLabelZh: "卧室数量",
    qtyMin: 1, qtyMax: 6, qtyStep: 1, qtyDefault: 3, qtyUnit: "",
    base: 90, includedQty: 2, unitRate: 30,
    sizeLabelEn: "Extra bedrooms over 2", sizeLabelZh: "超过 2 间卧室的部分",
    extras: [
      { id: "deep", en: "Deep clean", zh: "深度清洁", price: 80 },
      { id: "oven", en: "Oven clean", zh: "烤箱清洁", price: 45 },
      { id: "windows", en: "Inside windows", zh: "室内玻璃", price: 55 },
      { id: "carpet", en: "Carpet shampoo (1 room)", zh: "地毯清洗（1 间）", price: 70 },
    ],
  },
  handyman: {
    nameEn: "Handyman", nameZh: "维修师傅",
    qtyLabelEn: "Hours needed", qtyLabelZh: "预计工时（小时）",
    qtyMin: 1, qtyMax: 8, qtyStep: 0.5, qtyDefault: 2, qtyUnit: "h",
    base: 85, includedQty: 1, unitRate: 65,
    sizeLabelEn: "Extra hours over 1", sizeLabelZh: "超过 1 小时的部分",
    extras: [
      { id: "materials", en: "Materials shopping trip", zh: "代购材料", price: 35 },
      { id: "helper", en: "Second pair of hands", zh: "多一位帮手", price: 60 },
      { id: "disposal", en: "Rubbish disposal", zh: "垃圾清运", price: 40 },
      { id: "ladder", en: "High / ladder work", zh: "高处作业", price: 30 },
    ],
  },
};

function round2(n) { return Math.round(n * 100) / 100; }

/** input: {service, qty, extras:[ids], distanceKm, urgency, gstInclusive} */
function calcQuote(input) {
  const svc = SERVICES[input.service];
  if (!svc) throw new Error("Unknown service: " + input.service);
  const qty = Math.min(svc.qtyMax, Math.max(svc.qtyMin, Number(input.qty) || svc.qtyDefault));
  const lines = [{ key: "base", en: svc.nameEn + " (base)", zh: svc.nameZh + "（基础价）", amount: svc.base }];

  const extraQty = Math.max(0, qty - svc.includedQty);
  if (extraQty > 0) {
    lines.push({ key: "size", en: svc.sizeLabelEn, zh: svc.sizeLabelZh, amount: round2(extraQty * svc.unitRate) });
  }
  for (const id of input.extras || []) {
    const ex = svc.extras.find((e) => e.id === id);
    if (ex) lines.push({ key: "extra:" + id, en: ex.en, zh: ex.zh, amount: ex.price });
  }
  const travelKm = Math.max(0, (Number(input.distanceKm) || 0) - TRAVEL_FREE_KM);
  if (travelKm > 0) {
    lines.push({
      key: "travel",
      en: `Travel (${travelKm} km beyond ${TRAVEL_FREE_KM} km free)`,
      zh: `路程费（超出免费 ${TRAVEL_FREE_KM} 公里部分 ${travelKm} 公里）`,
      amount: round2(travelKm * TRAVEL_PER_KM),
    });
  }
  let subtotal = lines.reduce((s, l) => s + l.amount, 0);
  const urgency = Number(input.urgency) || 1;
  if (urgency > 1) {
    const adj = round2(subtotal * (urgency - 1));
    lines.push({
      key: "urgency",
      en: urgency >= 1.5 ? "Urgent / today (+50%)" : "Within 48 hours (+20%)",
      zh: urgency >= 1.5 ? "加急／今天（+50%）" : "48 小时内（+20%）",
      amount: adj,
    });
    subtotal += adj;
  }
  let total, gstAmount;
  if (input.gstInclusive) {
    total = round2(subtotal);
    gstAmount = round2(total - total / (1 + GST_RATE));
  } else {
    gstAmount = round2(subtotal * GST_RATE);
    lines.push({ key: "gst", en: "GST (15%)", zh: "消费税 GST（15%）", amount: gstAmount });
    total = round2(subtotal + gstAmount);
  }
  return { lines, subtotal: round2(subtotal), gstAmount, total, qty };
}

function encodeQuote(quote) {
  const json = JSON.stringify(quote);
  const b64 = typeof Buffer !== "undefined"
    ? Buffer.from(json, "utf8").toString("base64")
    : btoa(unescape(encodeURIComponent(json)));
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function decodeQuote(code) {
  const b64 = code.replace(/-/g, "+").replace(/_/g, "/");
  const json = typeof Buffer !== "undefined"
    ? Buffer.from(b64, "base64").toString("utf8")
    : decodeURIComponent(escape(atob(b64)));
  return JSON.parse(json);
}
function makeQuoteId() {
  return "QS-" + Math.random().toString(36).slice(2, 6).toUpperCase();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { SERVICES, calcQuote, encodeQuote, decodeQuote, GST_RATE };
}

/* ---------------- Browser UI ---------------- */
if (typeof document !== "undefined") {
  const I18N = {
    en: {
      navQuote: "New quote", navJobs: "My jobs", navHow: "How it works",
      custTitle: "You received a quote", accept: "Accept this quote", accepted: "✓ Accepted — see you then!",
      heroTitle: "Quote in 60 seconds. Booked in one tap.",
      heroSub: "For lawn, cleaning and handyman businesses in New Zealand — send a clear bilingual quote link instead of 20 text messages. Your customer sees the price, picks a time, and accepts. No app, no sign-up.",
      statQuotes: "quotes sent", statAccepted: "jobs accepted", statRevenue: "accepted value (NZD)",
      step1: "1 · Your business & service", bizName: "Business name",
      svcLawn: "Lawn & Garden", svcLawnSub: "from $45 / visit",
      svcClean: "House Cleaning", svcCleanSub: "from $90 / visit",
      svcHandy: "Handyman", svcHandySub: "from $85 / hour",
      step2: "2 · Job details", extras: "Extras", distance: "Travel distance (km)", urgency: "When?",
      urgNormal: "Flexible (standard price)", urgSoon: "Within 48 hours (+20%)", urgToday: "Today / urgent (+50%)",
      gst: "Price includes GST (15%)", step3: "3 · Customer & time",
      custName: "Customer name", suburb: "Suburb", pickTime: "Pick a time slot", notes: "Notes (optional)",
      generate: "Generate quote link ⚡", yourQuote: "Your quote", quoteNo: "Quote", total: "Total",
      shareLink: "Shareable quote link", copyLink: "Copy link", copyMsg: "Copy message", print: "Print / PDF",
      shareHint: "Paste the message into WhatsApp, WeChat or SMS. The link carries the whole quote — your customer needs no account.",
      dashTitle: "My jobs", seed: "Load sample jobs", clear: "Clear all",
      dashSub: "Saved on this device for the demo. In production this syncs via AWS Amplify (auth + database) so quotes follow you across phone and computer.",
      jobEmpty: "No jobs yet — generate your first quote above.",
      howTitle: "How it works", how1t: "Price it",
      how1: "Pick a service, drag the size, tick extras. The price breakdown updates live — including GST.",
      how2t: "Send one link", how2: "Copy a ready-made message in English or 中文 and paste it into WhatsApp, WeChat or SMS.",
      how3t: "Customer accepts", how3: "They open the link, see the same breakdown, and accept in one tap. No sign-up, no app download.",
      pricingNote: "Free for your first 10 quotes a month · Pro NZ$19/month for unlimited quotes, reminders and payment links. (Planned pricing — demo is free.)",
      footerNote: "Demo prices are examples — always confirm the final price on site.",
      errBiz: "Please enter your business name.", errCust: "Please enter the customer name.", errSlot: "Please pick a time slot.",
      copied: "Copied ✓", booked: "Booked", new: "New", done: "Done", markAccepted: "Mark accepted", markDone: "Mark done", del: "Delete",
      gstIncl: (g) => `Includes GST of $${g}. Final price confirmed on site.`,
      gstExcl: (g) => `Plus GST — GST amount $${g} included in total above. Final price confirmed on site.`,
      msg: (q, link) => `Hi ${q.custName}, this is ${q.bizName}. Your ${SERVICES[q.service].nameEn} quote is $${q.total.toFixed(2)} for ${q.slotLabel}. See the full breakdown and accept here: ${link}`,
      bannerText: (q) => ` — ${q.bizName} · $${q.total.toFixed(2)} · ${q.slotLabel}`,
      toastAccepted: "Quote accepted 🎉", toastGenerated: "Quote link ready — copy and send it!",
    },
    zh: {
      navQuote: "新建报价", navJobs: "我的订单", navHow: "使用方法",
      custTitle: "您收到一份报价", accept: "接受这份报价", accepted: "✓ 已接受 — 到时见！",
      heroTitle: "60 秒出报价，客户一键确认。",
      heroSub: "为新西兰的割草、清洁、维修小生意而做 — 发一个中英双语报价链接，不用再来回发 20 条短信。客户看清价格、选好时间、一键接受。不用下载 App，不用注册。",
      statQuotes: "已发报价", statAccepted: "已确认订单", statRevenue: "已确认金额（纽币）",
      step1: "1 · 您的生意与服务", bizName: "商家名称",
      svcLawn: "割草与花园", svcLawnSub: "$45 起 / 次",
      svcClean: "房屋清洁", svcCleanSub: "$90 起 / 次",
      svcHandy: "维修师傅", svcHandySub: "$85 起 / 小时",
      step2: "2 · 工作详情", extras: "附加项目", distance: "路程距离（公里）", urgency: "时间要求",
      urgNormal: "时间灵活（标准价）", urgSoon: "48 小时内（+20%）", urgToday: "今天／加急（+50%）",
      gst: "价格含 GST 消费税（15%）", step3: "3 · 客户与时间",
      custName: "客户姓名", suburb: "所在区", pickTime: "选择时间", notes: "备注（可选）",
      generate: "生成报价链接 ⚡", yourQuote: "报价单", quoteNo: "报价编号", total: "总计",
      shareLink: "可分享的报价链接", copyLink: "复制链接", copyMsg: "复制消息", print: "打印 / PDF",
      shareHint: "把消息粘贴到 WhatsApp、微信或短信即可。链接里包含完整报价 — 客户无需注册账号。",
      dashTitle: "我的订单", seed: "载入示例订单", clear: "清空",
      dashSub: "演示版保存在本设备。正式版将通过 AWS Amplify（登录 + 数据库）同步，手机电脑都能看。",
      jobEmpty: "暂无订单 — 在上方生成您的第一份报价。",
      howTitle: "使用方法", how1t: "算价格",
      how1: "选服务、拖动规模、勾选附加项目，价格明细实时更新（含 GST）。",
      how2t: "发一个链接", how2: "复制现成的中英文消息，粘贴到 WhatsApp、微信或短信。",
      how3t: "客户确认", how3: "客户打开链接，看到同样的明细，一键接受。无需注册，无需下载。",
      pricingNote: "每月前 10 份报价免费 · Pro 版每月 NZ$19，无限报价、自动提醒、收款链接。（规划定价 — 演示免费）",
      footerNote: "演示价格为示例 — 最终价格请现场确认。",
      errBiz: "请填写商家名称。", errCust: "请填写客户姓名。", errSlot: "请选择一个时间。",
      copied: "已复制 ✓", booked: "已订", new: "新报价", done: "已完成", markAccepted: "标记已确认", markDone: "标记已完成", del: "删除",
      gstIncl: (g) => `含 GST $${g}。最终价格现场确认。`,
      gstExcl: (g) => `另加 GST — 上方总计已含 GST $${g}。最终价格现场确认。`,
      msg: (q, link) => `您好 ${q.custName}，这里是 ${q.bizName}。您的${SERVICES[q.service].nameZh}报价为 $${q.total.toFixed(2)}，时间 ${q.slotLabel}。点击链接查看明细并确认：${link}`,
      bannerText: (q) => ` — ${q.bizName} · $${q.total.toFixed(2)} · ${q.slotLabel}`,
      toastAccepted: "报价已接受 🎉", toastGenerated: "报价链接已生成 — 复制发送吧！",
    },
  };

  const $ = (id) => document.getElementById(id);
  const store = {
    get jobs() { try { return JSON.parse(localStorage.getItem("quotesnap_jobs_v1")) || []; } catch { return []; } },
    set jobs(v) { localStorage.setItem("quotesnap_jobs_v1", JSON.stringify(v)); },
  };
  let lang = localStorage.getItem("quotesnap_lang") || "en";
  let service = "lawn";
  let selectedSlot = null;
  let currentQuote = null;
  const t = () => I18N[lang];
  const money = (n) => "$" + n.toFixed(2);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function toast(msg) {
    const el = $("toast"); el.textContent = msg; el.hidden = false;
    setTimeout(() => { el.hidden = true; }, 2600);
  }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); }
    catch {
      const ta = document.createElement("textarea");
      ta.value = text; document.body.appendChild(ta); ta.select();
      document.execCommand("copy"); ta.remove();
    }
    toast(t().copied);
  }

  function slotOptions() {
    const slots = [];
    const times = ["09:00", "11:00", "13:00", "15:00"];
    for (let d = 1; d <= 4; d++) {
      const date = new Date(); date.setDate(date.getDate() + d);
      times.forEach((time, i) => {
        const label = date.toLocaleDateString(lang === "zh" ? "zh-CN" : "en-NZ",
          { weekday: "short", day: "numeric", month: "short" }) + " " + time;
        slots.push({ id: date.toISOString().slice(0, 10) + "T" + time, label, booked: (d * 4 + i) % 7 === 3 });
      });
    }
    return slots;
  }
  function renderSlots() {
    const grid = $("slotGrid"); grid.innerHTML = "";
    for (const s of slotOptions()) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "slot" + (selectedSlot && selectedSlot.id === s.id ? " selected" : "");
      b.textContent = s.label + (s.booked ? " · " + t().booked : "");
      b.disabled = s.booked;
      b.setAttribute("role", "radio"); b.setAttribute("aria-checked", selectedSlot && selectedSlot.id === s.id ? "true" : "false");
      b.addEventListener("click", () => { selectedSlot = s; renderSlots(); });
      grid.appendChild(b);
    }
  }
  function renderExtras() {
    const box = $("extrasList"); box.innerHTML = "";
    for (const ex of SERVICES[service].extras) {
      const label = document.createElement("label");
      label.className = "check-row";
      label.innerHTML = `<input type="checkbox" value="${ex.id}"> <span>${esc(lang === "zh" ? ex.zh : ex.en)}</span> <span class="price">+${money(ex.price)}</span>`;
      label.querySelector("input").addEventListener("change", updateQuote);
      box.appendChild(label);
    }
  }
  function readInput() {
    return {
      service,
      qty: Number($("qty").value),
      extras: [...$("extrasList").querySelectorAll("input:checked")].map((i) => i.value),
      distanceKm: Number($("distance").value),
      urgency: Number($("urgency").value),
      gstInclusive: $("gstInclusive").checked,
    };
  }
  function updateQuote() {
    const svc = SERVICES[service];
    $("qtyLabel").textContent = lang === "zh" ? svc.qtyLabelZh : svc.qtyLabelEn;
    $("qtyOut").textContent = $("qty").value + (svc.qtyUnit ? " " + svc.qtyUnit : "");
    $("quoteBiz").textContent = $("bizName").value || "—";
    const r = calcQuote(readInput());
    $("breakdownBody").innerHTML = r.lines.map((l) =>
      `<tr><td>${esc(lang === "zh" ? l.zh : l.en)}</td><td>${money(l.amount)}</td></tr>`).join("");
    $("totalOut").textContent = money(r.total);
    $("totalNote").textContent = ($("gstInclusive").checked ? t().gstIncl : t().gstExcl)(r.gstAmount.toFixed(2));
    return r;
  }
  function applyService(next, keepQty) {
    service = next;
    document.querySelectorAll(".service-card").forEach((c) => {
      const on = c.dataset.service === next;
      c.classList.toggle("selected", on); c.setAttribute("aria-checked", on ? "true" : "false");
    });
    const svc = SERVICES[next], qty = $("qty");
    qty.min = svc.qtyMin; qty.max = svc.qtyMax; qty.step = svc.qtyStep;
    if (!keepQty) qty.value = svc.qtyDefault;
    renderExtras(); updateQuote();
  }
  function renderJobs() {
    const jobs = store.jobs;
    $("jobEmpty").hidden = jobs.length > 0;
    $("statQuotes").textContent = jobs.length;
    const accepted = jobs.filter((j) => j.status === "accepted" || j.status === "done");
    $("statAccepted").textContent = accepted.length;
    $("statRevenue").textContent = "$" + accepted.reduce((s, j) => s + j.total, 0).toFixed(0);
    $("jobList").innerHTML = jobs.map((j) => `
      <div class="job">
        <div>
          <strong>${esc(j.custName)}</strong> · ${esc(lang === "zh" ? SERVICES[j.service].nameZh : SERVICES[j.service].nameEn)}
          <span class="badge badge-${j.status}">${j.status === "new" ? t().new : j.status === "accepted" ? t().accepted.split(" ")[1] || "Accepted" : t().done}</span>
          <div class="meta">${esc(j.id)} · ${esc(j.slotLabel)}${j.suburb ? " · " + esc(j.suburb) : ""}</div>
        </div>
        <div class="actions">
          <span class="amount">${money(j.total)}</span>
          ${j.status !== "done" ? `<button class="btn" data-act="advance" data-id="${esc(j.id)}">${j.status === "new" ? t().markAccepted : t().markDone}</button>` : ""}
          <button class="btn btn-ghost" data-act="delete" data-id="${esc(j.id)}">${t().del}</button>
        </div>
      </div>`).join("");
    $("jobList").querySelectorAll("button[data-act]").forEach((b) => b.addEventListener("click", () => {
      let jobs2 = store.jobs;
      if (b.dataset.act === "delete") jobs2 = jobs2.filter((j) => j.id !== b.dataset.id);
      else jobs2 = jobs2.map((j) => j.id === b.dataset.id
        ? { ...j, status: j.status === "new" ? "accepted" : "done" } : j);
      store.jobs = jobs2; renderJobs();
    }));
  }
  function applyLang() {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const v = t()[el.dataset.i18n];
      if (typeof v === "string") el.textContent = v;
    });
    $("langToggle").textContent = lang === "zh" ? "EN" : "中文";
    localStorage.setItem("quotesnap_lang", lang);
    renderExtras(); renderSlots(); updateQuote(); renderJobs();
    if (currentQuote) $("customerBannerText").textContent = t().bannerText(currentQuote);
  }

  document.querySelectorAll(".service-card").forEach((c) =>
    c.addEventListener("click", () => applyService(c.dataset.service)));
  ["qty", "distance", "urgency", "gstInclusive", "bizName"].forEach((id) =>
    $(id).addEventListener("input", updateQuote));
  $("langToggle").addEventListener("click", () => { lang = lang === "zh" ? "en" : "zh"; applyLang(); });
  $("printBtn").addEventListener("click", () => window.print());
  $("copyLinkBtn").addEventListener("click", () => copyText($("shareLink").value));
  $("copyMsgBtn").addEventListener("click", () => {
    if (currentQuote) copyText(t().msg(currentQuote, $("shareLink").value));
  });
  $("seedBtn").addEventListener("click", () => {
    const slots = slotOptions().filter((s) => !s.booked);
    const samples = [
      { id: makeQuoteId(), bizName: $("bizName").value, service: "lawn", custName: "Sarah (sample)", suburb: "Mt Eden", slotLabel: slots[0].label, total: 97.5, status: "accepted" },
      { id: makeQuoteId(), bizName: $("bizName").value, service: "cleaning", custName: "Wei (sample)", suburb: "Albany", slotLabel: slots[2].label, total: 175, status: "new" },
      { id: makeQuoteId(), bizName: $("bizName").value, service: "handyman", custName: "Tom (sample)", suburb: "Newtown", slotLabel: slots[4].label, total: 150, status: "done" },
    ];
    store.jobs = [...samples, ...store.jobs]; renderJobs();
  });
  $("clearBtn").addEventListener("click", () => { store.jobs = []; renderJobs(); });

  $("quoteForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const err = $("formError");
    const bizName = $("bizName").value.trim(), custName = $("custName").value.trim();
    const problem = !bizName ? t().errBiz : !custName ? t().errCust : !selectedSlot ? t().errSlot : null;
    if (problem) { err.textContent = problem; err.hidden = false; return; }
    err.hidden = true;
    const input = readInput();
    const r = calcQuote(input);
    currentQuote = {
      id: makeQuoteId(), bizName, custName, suburb: $("suburb").value.trim(),
      notes: $("notes").value.trim(), ...input, slotId: selectedSlot.id, slotLabel: selectedSlot.label,
      total: r.total, status: "new",
    };
    $("quoteId").textContent = currentQuote.id;
    const link = location.origin + location.pathname + "#q=" + encodeQuote(currentQuote);
    $("shareLink").value = link;
    $("shareBox").hidden = false;
    store.jobs = [currentQuote, ...store.jobs.filter((j) => j.id !== currentQuote.id)];
    renderJobs(); toast(t().toastGenerated);
    $("shareBox").scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  $("acceptQuoteBtn").addEventListener("click", () => {
    if (!currentQuote) return;
    const jobs = store.jobs;
    const existing = jobs.find((j) => j.id === currentQuote.id);
    if (existing) store.jobs = jobs.map((j) => j.id === currentQuote.id ? { ...j, status: "accepted" } : j);
    else store.jobs = [{ ...currentQuote, status: "accepted" }, ...jobs];
    $("acceptQuoteBtn").textContent = t().accepted;
    $("acceptQuoteBtn").disabled = true;
    renderJobs(); toast(t().toastAccepted);
  });

  // Customer view: a shared link carries the whole quote in the URL hash.
  function loadFromHash() {
    const m = location.hash.match(/#q=([A-Za-z0-9\-_]+)/);
    if (!m) return;
    try {
      const q = decodeQuote(m[1]);
      if (!SERVICES[q.service]) return;
      currentQuote = q;
      $("bizName").value = q.bizName || "";
      $("custName").value = q.custName || "";
      $("suburb").value = q.suburb || "";
      $("notes").value = q.notes || "";
      $("distance").value = q.distanceKm ?? 0;
      $("urgency").value = String(q.urgency || 1);
      $("gstInclusive").checked = !!q.gstInclusive;
      applyService(q.service, true);
      $("qty").value = q.qty;
      (q.extras || []).forEach((id) => {
        const box = $("extrasList").querySelector(`input[value="${id}"]`);
        if (box) box.checked = true;
      });
      selectedSlot = { id: q.slotId, label: q.slotLabel };
      $("quoteId").textContent = q.id;
      updateQuote(); renderSlots();
      $("customerBanner").hidden = false;
      $("customerBannerText").textContent = t().bannerText(q);
    } catch { /* malformed link: just show the normal builder */ }
  }

  applyLang();
  loadFromHash();
}
