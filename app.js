"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const I18N = window.COUNCIL_COI_I18N;
  const $ = (id) => document.getElementById(id);

  const simAgenda = $("simAgenda");
  const simIdentity = $("simIdentity");
  const simDecl = $("simDecl");
  const simDetails = $("simDetails");
  const simRunBtn = $("simRunBtn");
  const langBtn = $("langBtn");

  const scenarioButtons = Array.from(document.querySelectorAll(".scenario-btn"));

  const tabMember = $("tabMember");
  const tabSec = $("tabSec");
  const tabChair = $("tabChair");
  const tabAuditor = $("tabAuditor");

  const notifyPreview = $("notifyPreview");
  const cardTitle = $("cardTitle");
  const cardDesc = $("cardDesc");
  const cardMeta = $("cardMeta");

  const permFolder = $("permFolder");
  const permSheets = $("permSheets");
  const permAudit = $("permAudit");

  const auditTableBody = $("auditTableBody");
  const verifyChainBtn = $("verifyChainBtn");
  const tamperRowBtn = $("tamperRowBtn");
  const chainStatusBadge = $("chainStatusBadge");

  const SCENARIO_PRESETS = {
    clear: { agenda: "AG-01", identity: "MATCH", decl: "CLEAR" },
    conflict: { agenda: "AG-01", identity: "MATCH", decl: "POTENTIAL" },
    spoof: { agenda: "AG-02", identity: "MISMATCH", decl: "CLEAR" },
    overlap: { agenda: "AG-01", identity: "MATCH", decl: "STANDING_HIT" }
  };

  function resolveInitialLang() {
    const param = new URLSearchParams(window.location.search).get("lang");
    if (param === "en") return "en";
    if (param === "zh" || param === "zh-HK") return "zh-HK";
    try {
      const saved = window.localStorage.getItem("councilcoi_lang");
      if (saved && I18N[saved]) return saved;
    } catch (e) {}
    return "zh-HK";
  }

  let currentLang = resolveInitialLang();
  let currentRole = "MEMBER";
  let activeScenario = "clear";
  let isTampered = false;
  let originalRow2AclCode = null;
  let isBusy = false;

  let lastOutcome = {
    agendaId: "AG-01",
    state: "GRANTED",
    aclCode: "GRANTED_VIEWER_VERIFIED",
    details: I18N[currentLang].scenarios.clear.remark
  };

  let auditLedger = [];

  const t = () => I18N[currentLang];

  function resolvePath(obj, path) {
    return path.split(".").reduce((acc, part) => (acc != null ? acc[part] : undefined), obj);
  }

  function buildHashPayload(prevHash, logId, eventCode, target, aclCode) {
    return [prevHash, logId, eventCode, target, aclCode].join("|");
  }

  function generateAuditLogId() {
    if (window.crypto && typeof window.crypto.getRandomValues === "function") {
      const bytes = new Uint8Array(4);
      window.crypto.getRandomValues(bytes);
      const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
      return "AUD-" + hex;
    }
    return "AUD-" + Date.now().toString(36).slice(-8).toUpperCase();
  }

  async function computeSha256Hex(message) {
    if (window.crypto && window.crypto.subtle) {
      const msgBuffer = new TextEncoder().encode(message);
      const hashBuffer = await window.crypto.subtle.digest("SHA-256", msgBuffer);
      return Array.from(new Uint8Array(hashBuffer), (b) => b.toString(16).padStart(2, "0")).join("");
    }
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    for (let i = 0; i < message.length; i += 1) {
      const ch = message.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (
      (h2 >>> 0).toString(16).padStart(8, "0") +
      (h1 >>> 0).toString(16).padStart(8, "0") +
      "_offline_fallback"
    );
  }

  async function initDefaultAuditChain() {
    auditLedger = [];
    isTampered = false;
    originalRow2AclCode = null;

    const r1 = {
      logId: "AUD-INIT0001",
      eventCode: "SYSTEM_INIT",
      target: "ALL / ADMIN",
      aclCode: "INIT_READY",
      prevHash: "GENESIS_BLOCK"
    };
    r1.rowHash = await computeSha256Hex(
      buildHashPayload(r1.prevHash, r1.logId, r1.eventCode, r1.target, r1.aclCode)
    );
    auditLedger.push(r1);

    const r2 = {
      logId: "AUD-GRNT0002",
      eventCode: "GRANTED",
      target: "AG-01 / M001",
      aclCode: "GRANTED_VIEWER_VERIFIED",
      prevHash: r1.rowHash
    };
    r2.rowHash = await computeSha256Hex(
      buildHashPayload(r2.prevHash, r2.logId, r2.eventCode, r2.target, r2.aclCode)
    );
    auditLedger.push(r2);

    renderAuditTable();
    await verifyAuditChain();
  }

  async function appendAuditEvent(eventCode, target, aclCode) {
    const prevHash = auditLedger.length > 0 ? auditLedger[auditLedger.length - 1].rowHash : "GENESIS_BLOCK";
    const logId = generateAuditLogId();
    const rowHash = await computeSha256Hex(
      buildHashPayload(prevHash, logId, eventCode, target, aclCode)
    );

    auditLedger.push({
      logId,
      eventCode,
      target,
      aclCode,
      prevHash,
      rowHash
    });

    renderAuditTable();
    await verifyAuditChain();
  }

  function renderAuditTable() {
    const dict = t();
    auditTableBody.textContent = "";
    const fragment = document.createDocumentFragment();

    auditLedger.forEach((row, idx) => {
      const tr = document.createElement("tr");
      if (isTampered && idx === 1) {
        tr.className = "status-locked";
      }

      const tdId = document.createElement("td");
      const strongId = document.createElement("strong");
      strongId.textContent = row.logId;
      tdId.appendChild(strongId);

      const tdEvent = document.createElement("td");
      tdEvent.textContent = dict.eventLabels[row.eventCode] || row.eventCode;

      const tdTarget = document.createElement("td");
      tdTarget.textContent = row.target;

      const tdAcl = document.createElement("td");
      tdAcl.textContent = dict.aclLabels[row.aclCode] || row.aclCode;

      const tdPrev = document.createElement("td");
      tdPrev.className = "hash-mono";
      tdPrev.title = row.prevHash;
      tdPrev.textContent = row.prevHash === "GENESIS_BLOCK" ? "GENESIS_BLOCK" : `${row.prevHash.slice(0, 14)}...`;

      const tdHash = document.createElement("td");
      tdHash.className = "hash-mono";
      tdHash.title = row.rowHash;
      tdHash.textContent = `${row.rowHash.slice(0, 20)}...`;

      tr.append(tdId, tdEvent, tdTarget, tdAcl, tdPrev, tdHash);
      fragment.appendChild(tr);
    });

    auditTableBody.appendChild(fragment);
  }

  async function verifyAuditChain() {
    const dict = t();
    let expectedPrev = "GENESIS_BLOCK";

    for (let i = 0; i < auditLedger.length; i += 1) {
      const row = auditLedger[i];
      if (row.prevHash !== expectedPrev) {
        chainStatusBadge.className = "status-locked status-badge";
        chainStatusBadge.textContent = dict.chainStatus.brokenPrev(i + 1);
        return false;
      }

      const recomputed = await computeSha256Hex(
        buildHashPayload(row.prevHash, row.logId, row.eventCode, row.target, row.aclCode)
      );
      if (recomputed !== row.rowHash) {
        chainStatusBadge.className = "status-locked status-badge";
        chainStatusBadge.textContent = dict.chainStatus.tampered(i + 1);
        return false;
      }
      expectedPrev = row.rowHash;
    }

    chainStatusBadge.className = "status-ok status-badge";
    chainStatusBadge.textContent = dict.chainStatus.intact(auditLedger.length);
    return true;
  }

  function updateTamperButtonLabel() {
    const dict = t();
    tamperRowBtn.textContent = isTampered ? dict.btnRestore : dict.btnTamper;
  }

  function syncActiveScenarioButtons() {
    scenarioButtons.forEach((btn) => {
      const isActive = btn.getAttribute("data-scenario") === activeScenario;
      btn.classList.toggle("active-scenario", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
  }

  function translatePresetRemarkIfMatched(prevLang, nextLang) {
    const prevScenarios = I18N[prevLang].scenarios;
    const nextScenarios = I18N[nextLang].scenarios;
    Object.keys(prevScenarios).forEach((key) => {
      if (simDetails.value === prevScenarios[key].remark) {
        simDetails.value = nextScenarios[key].remark;
      }
      if (lastOutcome.details === prevScenarios[key].remark) {
        lastOutcome.details = nextScenarios[key].remark;
      }
    });
  }

  function applyStaticI18n() {
    const dict = t();
    document.documentElement.lang = currentLang;
    document.title = dict.pageTitle;

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = resolvePath(dict, key);
      if (typeof val === "string") {
        el.textContent = val;
      }
    });

    Array.from(simAgenda.options).forEach((opt) => {
      if (dict.agendas[opt.value]) opt.text = dict.agendas[opt.value];
    });
    Array.from(simIdentity.options).forEach((opt) => {
      if (dict.identities[opt.value]) opt.text = dict.identities[opt.value];
    });
    Array.from(simDecl.options).forEach((opt) => {
      if (dict.declarations[opt.value]) opt.text = dict.declarations[opt.value];
    });

    updateTamperButtonLabel();
    syncActiveScenarioButtons();
  }

  function renderRoleScopedNotification() {
    const dict = t();
    const n = dict.notifications;
    const mp = dict.metaPrefix;
    const headHash = auditLedger.length > 0 ? auditLedger[auditLedger.length - 1].rowHash.slice(0, 18) : "GENESIS_BLOCK";
    const remark = lastOutcome.details
      ? (currentLang === "en" ? ` (${lastOutcome.details})` : `（${lastOutcome.details}）`)
      : "";
    const aclDisplay = dict.aclLabels[lastOutcome.aclCode] || lastOutcome.aclCode;
    const stateDisplay = dict.eventLabels[lastOutcome.state] || lastOutcome.state;

    if (currentRole === "AUDITOR") {
      notifyPreview.className = "adaptive-card-preview";
      cardTitle.textContent = n.auditorTitle;
      cardDesc.textContent = n.auditorDesc(headHash);
      cardMeta.textContent = `${mp.anchorTarget}: hon.treasurer@orgdemo.org · ${mp.chainLength}: ${auditLedger.length} · ${mp.headHash}: ${headHash}...`;
      return;
    }

    if (currentRole === "SECRETARIAT") {
      notifyPreview.className = lastOutcome.state === "GRANTED"
        ? "adaptive-card-preview med-alert"
        : "adaptive-card-preview boss-alert";
      cardTitle.textContent = n.secTitle(stateDisplay, lastOutcome.agendaId);
      cardDesc.textContent = n.secDesc;
      cardMeta.textContent = `${mp.stateKey}: 2026-2027|MTG-2026-Q4|${lastOutcome.agendaId}|M001 · ${mp.aclAction}: ${aclDisplay}`;
      return;
    }

    if (lastOutcome.state === "IDENTITY_FAIL") {
      notifyPreview.className = "adaptive-card-preview boss-alert";
      if (currentRole === "MEMBER") {
        cardTitle.textContent = n.idFailMemberTitle(lastOutcome.agendaId);
        cardDesc.textContent = n.idFailMemberDesc;
      } else {
        cardTitle.textContent = n.idFailChairTitle(lastOutcome.agendaId);
        cardDesc.textContent = n.idFailChairDesc;
      }
    } else if (lastOutcome.state === "CONFLICT_LOCKED") {
      notifyPreview.className = "adaptive-card-preview med-alert";
      if (currentRole === "MEMBER") {
        cardTitle.textContent = n.conflictMemberTitle(lastOutcome.agendaId);
        cardDesc.textContent = n.conflictMemberDesc;
      } else {
        cardTitle.textContent = n.conflictChairTitle(lastOutcome.agendaId);
        cardDesc.textContent = n.conflictChairDesc(remark);
      }
    } else if (lastOutcome.state === "PENDING_CHAIR_OVERRIDE") {
      notifyPreview.className = "adaptive-card-preview boss-alert";
      if (currentRole === "MEMBER") {
        cardTitle.textContent = n.holdMemberTitle(lastOutcome.agendaId);
        cardDesc.textContent = n.holdMemberDesc;
      } else {
        cardTitle.textContent = n.holdChairTitle(lastOutcome.agendaId);
        cardDesc.textContent = n.holdChairDesc;
      }
    } else {
      notifyPreview.className = "adaptive-card-preview";
      if (currentRole === "MEMBER") {
        cardTitle.textContent = n.grantMemberTitle(lastOutcome.agendaId);
        cardDesc.textContent = n.grantMemberDesc(remark);
      } else {
        cardTitle.textContent = n.grantChairTitle(lastOutcome.agendaId);
        cardDesc.textContent = n.grantChairDesc;
      }
    }

    cardMeta.textContent = `${mp.stateKey}: 2026-2027|MTG-2026-Q4|${lastOutcome.agendaId}|M001 · ${mp.aclAction}: ${aclDisplay}`;
  }

  function renderSimulation() {
    const p = t().perms;
    const tabs = [
      { el: tabMember, role: "MEMBER", activeClass: "active-member" },
      { el: tabSec, role: "SECRETARIAT", activeClass: "active-sec" },
      { el: tabChair, role: "CHAIR", activeClass: "active-chair" },
      { el: tabAuditor, role: "AUDITOR", activeClass: "active-auditor" }
    ];

    tabs.forEach(({ el, role, activeClass }) => {
      const isActive = currentRole === role;
      el.className = isActive ? `role-tab ${activeClass}` : "role-tab";
      el.setAttribute("aria-pressed", String(isActive));
    });

    const isGranted = lastOutcome.state === "GRANTED";

    if (currentRole === "MEMBER") {
      permFolder.className = isGranted ? "status-ok" : "status-locked";
      permFolder.textContent = isGranted ? p.memberGranted : p.memberLocked;
      permSheets.className = "status-locked";
      permSheets.textContent = p.memberNoBackend;
      permAudit.className = "status-locked";
      permAudit.textContent = p.memberNoAudit;
    } else if (currentRole === "SECRETARIAT") {
      permFolder.className = "status-ok";
      permFolder.textContent = p.secFolder;
      permSheets.className = "status-ok";
      permSheets.textContent = p.secSheets;
      permAudit.className = "status-warn";
      permAudit.textContent = p.secAudit;
    } else if (currentRole === "CHAIR") {
      permFolder.className = "status-ok";
      permFolder.textContent = p.chairFolder;
      permSheets.className = "status-warn";
      permSheets.textContent = p.chairSheets;
      permAudit.className = "status-warn";
      permAudit.textContent = p.chairAudit;
    } else {
      permFolder.className = "status-locked";
      permFolder.textContent = p.auditorZeroFolder;
      permSheets.className = "status-locked";
      permSheets.textContent = p.auditorZeroSheets;
      permAudit.className = "status-ok";
      permAudit.textContent = p.auditorAnchor;
    }

    renderRoleScopedNotification();
  }

  async function executeSimulation() {
    if (isBusy) return;
    isBusy = true;
    simRunBtn.disabled = true;

    try {
      const agendaId = simAgenda.value;
      const idMode = simIdentity.value;
      const decl = simDecl.value;
      const details = simDetails.value.trim().slice(0, 200);

      if (idMode === "MISMATCH") {
        lastOutcome = { agendaId, state: "IDENTITY_FAIL", aclCode: "IDENTITY_MISMATCH", details };
        currentRole = "CHAIR";
        await appendAuditEvent("IDENTITY_FAIL", `${agendaId} / M001`, "IDENTITY_MISMATCH");
      } else if (decl === "POTENTIAL") {
        lastOutcome = { agendaId, state: "CONFLICT_LOCKED", aclCode: "GRACEFUL_RECUSAL_LOCKED", details };
        currentRole = "MEMBER";
        await appendAuditEvent("CONFLICT_LOCKED", `${agendaId} / M001`, "GRACEFUL_RECUSAL_LOCKED");
      } else if (decl === "STANDING_HIT") {
        lastOutcome = { agendaId, state: "PENDING_CHAIR_OVERRIDE", aclCode: "HOLD_STANDING_COI", details };
        currentRole = "CHAIR";
        await appendAuditEvent("PENDING_CHAIR_OVERRIDE", `${agendaId} / M001`, "HOLD_STANDING_COI");
      } else {
        lastOutcome = { agendaId, state: "GRANTED", aclCode: "GRANTED_VIEWER_VERIFIED", details };
        currentRole = "MEMBER";
        await appendAuditEvent("GRANTED", `${agendaId} / M001`, "GRANTED_VIEWER_VERIFIED");
      }

      renderSimulation();
    } finally {
      isBusy = false;
      simRunBtn.disabled = false;
    }
  }

  scenarioButtons.forEach((btn) => {
    btn.addEventListener("click", async () => {
      const key = btn.getAttribute("data-scenario");
      const preset = SCENARIO_PRESETS[key];
      if (!preset) return;

      activeScenario = key;
      syncActiveScenarioButtons();

      simAgenda.value = preset.agenda;
      simIdentity.value = preset.identity;
      simDecl.value = preset.decl;
      simDetails.value = t().scenarios[key].remark;

      await executeSimulation();
    });
  });

  [simAgenda, simIdentity, simDecl].forEach((control) => {
    control.addEventListener("change", () => {
      activeScenario = null;
      syncActiveScenarioButtons();
    });
  });

  simRunBtn.addEventListener("click", executeSimulation);

  langBtn.addEventListener("click", async () => {
    const prevLang = currentLang;
    currentLang = currentLang === "zh-HK" ? "en" : "zh-HK";
    try { window.localStorage.setItem("councilcoi_lang", currentLang); } catch (e) {}
    translatePresetRemarkIfMatched(prevLang, currentLang);
    applyStaticI18n();
    renderSimulation();
    renderAuditTable();
    await verifyAuditChain();
  });

  tabMember.addEventListener("click", () => { currentRole = "MEMBER"; renderSimulation(); });
  tabSec.addEventListener("click", () => { currentRole = "SECRETARIAT"; renderSimulation(); });
  tabChair.addEventListener("click", () => { currentRole = "CHAIR"; renderSimulation(); });
  tabAuditor.addEventListener("click", () => { currentRole = "AUDITOR"; renderSimulation(); });

  verifyChainBtn.addEventListener("click", async () => {
    await verifyAuditChain();
  });

  tamperRowBtn.addEventListener("click", async () => {
    if (auditLedger.length < 2) return;
    if (!isTampered) {
      originalRow2AclCode = auditLedger[1].aclCode;
      auditLedger[1].aclCode = "TAMPERED_MANUAL_OVERRIDE";
      isTampered = true;
    } else {
      auditLedger[1].aclCode = originalRow2AclCode;
      isTampered = false;
    }
    updateTamperButtonLabel();
    renderAuditTable();
    await verifyAuditChain();
  });

  simDetails.value = t().scenarios.clear.remark;
  applyStaticI18n();
  initDefaultAuditChain().then(() => renderSimulation());
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
