"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);

  const simAgenda = $("simAgenda");
  const simIdentity = $("simIdentity");
  const simDecl = $("simDecl");
  const simDetails = $("simDetails");
  const simRunBtn = $("simRunBtn");
  const langBtn = $("langBtn");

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

  const DEFAULT_REMARK_ZH = "申請查閱評審委員會機密標書摘要文件";
  const DEFAULT_REMARK_EN = "Requesting time-bound access to confidential tender evaluation papers";

  let currentRole = "MEMBER";
  let isTampered = false;
  let originalRow2Acl = null;
  let isBusy = false;

  let lastOutcome = {
    agendaId: "AG-01",
    state: "GRANTED",
    aclSummary: "GRANTED_VIEWER_VERIFIED (member1@orgdemo.org)",
    details: DEFAULT_REMARK_ZH
  };

  let auditLedger = [];

  const isEnglish = () => document.body.classList.contains("lang-en");

  // 單一雜湊序列化規格：保證寫入與驗算 100% 一致
  function buildHashPayload(prevHash, logId, eventType, target, aclResult) {
    return [prevHash, logId, eventType, target, aclResult].join("|");
  }

  // 使用密碼學安全亂數 (CSPRNG) 產生 Log_ID
  function generateAuditLogId() {
    if (window.crypto && typeof window.crypto.getRandomValues === "function") {
      const bytes = new Uint8Array(4);
      window.crypto.getRandomValues(bytes);
      const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
      return "AUD-" + hex;
    }
    return "AUD-" + Date.now().toString(36).slice(-8).toUpperCase();
  }

  // 瀏覽器原生 Web Crypto SHA-256（含 file:// 非安全來源之確定性離線回退）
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
    originalRow2Acl = null;

    const r1 = {
      logId: "AUD-INIT0001",
      eventType: "SYSTEM_INIT",
      target: "ALL / ADMIN",
      aclResult: "v3.1.1 Ready; EmailMode=VERIFIED",
      prevHash: "GENESIS_BLOCK"
    };
    r1.rowHash = await computeSha256Hex(
      buildHashPayload(r1.prevHash, r1.logId, r1.eventType, r1.target, r1.aclResult)
    );
    auditLedger.push(r1);

    const r2 = {
      logId: "AUD-GRNT0002",
      eventType: "GRANTED",
      target: "AG-01 / M001",
      aclResult: "GRANTED_VIEWER_VERIFIED",
      prevHash: r1.rowHash
    };
    r2.rowHash = await computeSha256Hex(
      buildHashPayload(r2.prevHash, r2.logId, r2.eventType, r2.target, r2.aclResult)
    );
    auditLedger.push(r2);

    renderAuditTable();
    await verifyAuditChain();
  }

  async function appendAuditEvent(eventType, target, aclResult) {
    const prevHash = auditLedger.length > 0 ? auditLedger[auditLedger.length - 1].rowHash : "GENESIS_BLOCK";
    const logId = generateAuditLogId();
    const rowHash = await computeSha256Hex(
      buildHashPayload(prevHash, logId, eventType, target, aclResult)
    );

    auditLedger.push({
      logId,
      eventType,
      target,
      aclResult,
      prevHash,
      rowHash
    });

    renderAuditTable();
    await verifyAuditChain();
  }

  // 純 DOM API 渲染（徹底杜絕 innerHTML 注入風險）
  function renderAuditTable() {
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
      tdEvent.textContent = row.eventType;

      const tdTarget = document.createElement("td");
      tdTarget.textContent = row.target;

      const tdAcl = document.createElement("td");
      tdAcl.textContent = row.aclResult;

      const tdPrev = document.createElement("td");
      tdPrev.className = "hash-mono";
      tdPrev.title = row.prevHash;
      tdPrev.textContent = row.prevHash === "GENESIS_BLOCK" ? "GENESIS_BLOCK" : `${row.prevHash.slice(0, 16)}...`;

      const tdHash = document.createElement("td");
      tdHash.className = "hash-mono";
      tdHash.title = row.rowHash;
      tdHash.textContent = `${row.rowHash.slice(0, 22)}...`;

      tr.append(tdId, tdEvent, tdTarget, tdAcl, tdPrev, tdHash);
      fragment.appendChild(tr);
    });

    auditTableBody.appendChild(fragment);
  }

  async function verifyAuditChain() {
    const en = isEnglish();
    let expectedPrev = "GENESIS_BLOCK";

    for (let i = 0; i < auditLedger.length; i += 1) {
      const row = auditLedger[i];
      if (row.prevHash !== expectedPrev) {
        chainStatusBadge.className = "status-locked status-badge";
        chainStatusBadge.textContent = en
          ? `❌ CHAIN BROKEN at Row ${i + 1}: PREV_HASH_BROKEN`
          : `❌ 雜湊鏈斷裂（第 ${i + 1} 列）：PREV_HASH_BROKEN`;
        return false;
      }

      const recomputed = await computeSha256Hex(
        buildHashPayload(row.prevHash, row.logId, row.eventType, row.target, row.aclResult)
      );
      if (recomputed !== row.rowHash) {
        chainStatusBadge.className = "status-locked status-badge";
        chainStatusBadge.textContent = en
          ? `❌ TAMPER DETECTED at Row ${i + 1}: ROW_CONTENT_MODIFIED`
          : `❌ 偵測到人工竄改（第 ${i + 1} 列）：ROW_CONTENT_MODIFIED`;
        return false;
      }
      expectedPrev = row.rowHash;
    }

    chainStatusBadge.className = "status-ok status-badge";
    chainStatusBadge.textContent = en
      ? `✅ Hash Chain Intact (${auditLedger.length} records verified)`
      : `✅ 雜湊鏈核驗通過（共 ${auditLedger.length} 筆紀錄完整）`;
    return true;
  }

  function updateTamperButtonLabel() {
    const en = isEnglish();
    if (isTampered) {
      tamperRowBtn.textContent = en
        ? "↩️ Restore Untampered Row 2"
        : "↩️ 還原第 2 列原始紀錄（恢復完整雜湊鏈）";
    } else {
      tamperRowBtn.textContent = en
        ? "⚠️ Simulate Manual Tampering on Row 2"
        : "⚠️ 模擬人手竄改第 2 列紀錄（測試防篡改偵測）";
    }
  }

  function syncLanguageControls() {
    const en = isEnglish();
    document.documentElement.lang = en ? "en" : "zh-HK";
    document.title = en
      ? "OrgDemo-CouncilCOI | Professional Body COI Governance Reference Prototype"
      : "OrgDemo-CouncilCOI | 專業學會利益衝突管治參考架構原型 (Google Workspace)";
    langBtn.textContent = en ? "切換至繁體中文" : "Switch to English";

    $("heroTitle").textContent = en
      ? "Professional Body COI Governance Reference Prototype (OrgDemo-CouncilCOI)"
      : "專業學會利益衝突管治參考架構（CouncilCOI Reference Prototype）";
    $("heroSubtitle").textContent = en
      ? "Zero-License Google Workspace Reference Implementation for Drive ACL Isolation & Tamper-Evident Audit Logging"
      : "專為理事會、專責委員會及評審小組設計的零授權 Drive ACL 隔離與防篡改偵測審計原型（Google Workspace 參考實作）";

    $("panelIntakeTitle").textContent = en
      ? "1. Pre-Meeting COI Declaration & Identity Gate"
      : "1. 會前利益衝突申報與身份閘門模擬";
    $("lblAgenda").textContent = en
      ? "Confidential Agenda & Folder (Meeting_Agendas)"
      : "敏感議程與機密資料夾 (Meeting_Agendas)";
    $("lblIdentity").textContent = en
      ? "Verified Google Sign-In Check (EmailCollectionType.VERIFIED)"
      : "表單登入實名核驗 (EmailCollectionType.VERIFIED)";
    $("lblDecl").textContent = en
      ? "Member Declaration Status"
      : "理事申報類別 (Declaration Status)";
    $("lblDetails").textContent = en
      ? "Brief Remarks (PDPO 200-char limit; no sensitive case details)"
      : "簡要備註（PDPO 上限 200 字，嚴禁填寫敏感情節）";
    simRunBtn.textContent = en
      ? "Run Deterministic Gate & Drive ACL Provisioning"
      : "執行確定性管治閘門與 Drive ACL 派發";

    $("panelRbacTitle").textContent = en
      ? "2. Maker-Checker Segregation & Drive ACL Matrix"
      : "2. Maker-Checker 職責分離與 Drive ACL 隔離視角";
    tabMember.textContent = en ? "Council Member" : "申報理事";
    tabSec.textContent = en ? "Secretariat" : "學會秘書處";
    tabChair.textContent = en ? "President / Chair" : "會長／主席";
    tabAuditor.textContent = en ? "Hon. Treasurer" : "義務司庫／核數";

    $("thResource").textContent = en
      ? "Controlled Google Workspace Resource"
      : "受控 Google Workspace 資源";
    $("thAccess").textContent = en
      ? "Effective Permission for Selected Role"
      : "當前切換角色之實際權限";
    $("resFolder").textContent = en
      ? "📁 Confidential Agenda Folder ([CONFIDENTIAL]_AG-XX)"
      : "📁 機密議程資料夾 ([CONFIDENTIAL]_AG-XX)";
    $("resSheets").textContent = en
      ? "📊 Governance Baseline & State Index Sheet"
      : "📊 管治基準與狀態試算表 (Council_COI_Governance)";
    $("resAudit").textContent = en
      ? "🔐 Tamper-Evident Audit Log (SHA-256 Chain)"
      : "🔐 防篡改偵測審計日誌 (Audit_Log · SHA-256)";

    $("panelAuditTitle").textContent = en
      ? "3. SHA-256 Tamper-Evident Audit Chain (Audit_Log)"
      : "3. SHA-256 防篡改偵測雜湊鏈 (Audit_Log) 與存證模擬";
    verifyChainBtn.textContent = en ? "🔍 Verify Hash Chain" : "🔍 驗證雜湊鏈完整性";
    updateTamperButtonLabel();

    simAgenda.options[0].text = en
      ? "[AG-01] Professional Qualification & Accreditation Tender"
      : "[AG-01] 專業資格認證與課程評審標書 (Accreditation Tender)";
    simAgenda.options[1].text = en
      ? "[AG-02] Member Disciplinary Committee Hearing Panel"
      : "[AG-02] 會員專業操守紀律聆訊小組 (Disciplinary Hearing)";
    simAgenda.options[2].text = en
      ? "[AG-03] Annual Conference Sponsorship & Procurement"
      : "[AG-03] 年度研討會贊助商及採購審批 (Annual Conference Procurement)";

    simIdentity.options[0].text = en
      ? "✅ Verified Match: M001 Chan Tai Man (verified == whitelist)"
      : "✅ 實名相符：M001 陳大文理事 (verified == whitelist)";
    simIdentity.options[1].text = en
      ? "🚨 Spoofing Blocked: Pre-filled URL forwarded to non-whitelisted account"
      : "🚨 冒名攔截：預填連結遭轉發至非登記 Google 帳號提交";

    simDecl.options[0].text = en
      ? "[CLEAR] No Conflict — Request Time-Bound Viewer Access"
      : "[CLEAR] 無利益衝突 — 申請開通限時唯讀權限";
    simDecl.options[1].text = en
      ? "[POTENTIAL] Potential Conflict — Graceful Recusal & Folder Isolation"
      : "[POTENTIAL] 潛在利益衝突 — 主動體面避席並隔離文件";
    simDecl.options[2].text = en
      ? "[CLEAR + OVERLAP] Declared Clear, but Hits Standing COI Keyword"
      : "[CLEAR + OVERLAP] 申報無衝突，但命中年度常設利益關鍵字";

    if (en && simDetails.value === DEFAULT_REMARK_ZH) {
      simDetails.value = DEFAULT_REMARK_EN;
    } else if (!en && simDetails.value === DEFAULT_REMARK_EN) {
      simDetails.value = DEFAULT_REMARK_ZH;
    }
  }

  function renderRoleScopedNotification(en) {
    const headHash = auditLedger.length > 0 ? auditLedger[auditLedger.length - 1].rowHash.slice(0, 20) : "GENESIS_BLOCK";
    const remarkNote = lastOutcome.details ? ` (${lastOutcome.details})` : "";

    // 義務司庫／外部核數師視角：嚴格 SoD，永遠看不到具體申報案情，僅收每日雜湊錨定
    if (currentRole === "AUDITOR") {
      notifyPreview.className = "adaptive-card-preview";
      cardTitle.textContent = en
        ? "⚓ Out-of-Band Daily Hash Anchor Only (Strict SoD)"
        : "⚓ 獨立外部錨定視角：僅接收每日鏈尾指紋（嚴格職責分離）";
      cardDesc.textContent = en
        ? `Honorary Treasurer / External Auditor receives zero agenda documents or member remarks. Daily 23:00 HKT email anchors chain head (${headHash}...) & post-meeting PDF SHA-256.`
        : `義務司庫／外部核數師對機密議程及理事申報備註維持零存取權限，僅於每晚 23:00 透過電郵獨立錨定雜湊鏈尾指紋（${headHash}...）及會後摘要 PDF 校驗碼。`;
      cardMeta.textContent = `Anchor_Target: hon.treasurer@orgdemo.org · Chain_Length: ${auditLedger.length} · Head: ${headHash}...`;
      return;
    }

    // 秘書處操作員視角：僅負責派發與合規監控，無權竄改 Audit_Log 或自動放行衝突
    if (currentRole === "SECRETARIAT") {
      notifyPreview.className = lastOutcome.state === "GRANTED"
        ? "adaptive-card-preview med-alert"
        : "adaptive-card-preview boss-alert";
      cardTitle.textContent = en
        ? `🗂️ Secretariat Ledger Sync: ${lastOutcome.state} (${lastOutcome.agendaId})`
        : `🗂️ 秘書處運作視角：狀態索引已更新為 ${lastOutcome.state}（${lastOutcome.agendaId}）`;
      cardDesc.textContent = en
        ? "Secretariat uploads board papers as folder Editor, while Apps Script enforces automated ACL isolation and protects Audit_Log as read-only."
        : "秘書處僅以 Editor 身份上載議程文件；權限開通、衝突隔離及 6 小時漂移修復均由腳本自動執行，且無法手動刪改已保護的審計日誌。";
      cardMeta.textContent = `State_Key: 2026-2027|MTG-2026-Q4|${lastOutcome.agendaId}|M001 · ACL: ${lastOutcome.aclSummary}`;
      return;
    }

    // 申報理事 vs 會長／主席視角：呈現各情境下的實際隔離與通知差異
    if (lastOutcome.state === "IDENTITY_FAIL") {
      notifyPreview.className = "adaptive-card-preview boss-alert";
      if (currentRole === "MEMBER") {
        cardTitle.textContent = en
          ? `🔒 Access Denied: Unverified Account Blocked (${lastOutcome.agendaId})`
          : `🔒 存取被拒：非白名單帳號提交已遭系統攔截（${lastOutcome.agendaId}）`;
        cardDesc.textContent = en
          ? "The signed-in Google account did not match M001's registered Drive email. Zero folder access was granted."
          : "實際登入的 Google 帳號與 M001 登記電郵不符，系統維持預設零權限隔離，並已自動向會長發出異常通報。";
      } else {
        cardTitle.textContent = en
          ? `🚨 Chair Security Alert: IDENTITY_MISMATCH Blocked (${lastOutcome.agendaId})`
          : `🚨 會長安全警報：偵測到冒名或轉發連結提交（${lastOutcome.agendaId}）`;
        cardDesc.textContent = en
          ? "Pre-filled link for M001 was submitted by a non-whitelisted account. Zero Drive ACL granted; incident chained to Audit_Log."
          : "M001 的預填申報連結由非白名單 Google 帳號提交，系統已在 Gate 2 攔截並寫入防篡改審計日誌，未授出任何文件權限。";
      }
    } else if (lastOutcome.state === "CONFLICT_LOCKED") {
      notifyPreview.className = "adaptive-card-preview med-alert";
      if (currentRole === "MEMBER") {
        cardTitle.textContent = en
          ? `🤝 Graceful Recusal Confirmed & Folder Isolated (${lastOutcome.agendaId})`
          : `🤝 體面避席確認：已自動隔離機密文件並妥為備案（${lastOutcome.agendaId}）`;
        cardDesc.textContent = en
          ? "Thank you for declaring a potential conflict. Drive folder is recursively locked PRIVATE to safeguard your professional reputation."
          : "感謝閣下主動申報潛在利益衝突。系統已遞歸將議程資料夾鎖定為 PRIVATE 並寄出禮貌合規確認信，妥善保障閣下專業聲譽。";
      } else {
        cardTitle.textContent = en
          ? `📋 Chair Notice: Member Voluntarily Recused (${lastOutcome.agendaId})`
          : `📋 會長審閱通報：理事已主動體面避席（${lastOutcome.agendaId}）`;
        cardDesc.textContent = en
          ? `M001 declared [POTENTIAL] conflict${remarkNote}. Folder locked PRIVATE; self-clearing via resubmission is blocked pending Chair Override.`
          : `M001 已申報 [POTENTIAL] 利益衝突${remarkNote}。文件權限已遞歸隔離，且系統禁止理事自行重填清除狀態。`;
      }
    } else if (lastOutcome.state === "PENDING_CHAIR_OVERRIDE") {
      notifyPreview.className = "adaptive-card-preview boss-alert";
      if (currentRole === "MEMBER") {
        cardTitle.textContent = en
          ? `⏳ Access Held Pending Chair Governance Review (${lastOutcome.agendaId})`
          : `⏳ 權限暫緩開通：待會長／主席覆核年度常設利益紀錄（${lastOutcome.agendaId}）`;
        cardDesc.textContent = en
          ? "Your declaration was recorded, but the agenda matches keywords in your term-bound Standing COI register. Folder access remains isolated pending review."
          : "系統已記錄您的申報，但由於議程命中您的年度常設利益關鍵字，機密資料夾目前維持零權限隔離，將由會長覆核後決定。";
      } else {
        cardTitle.textContent = en
          ? `⚠️ Chair Action Required: Standing COI Overlap Flagged (${lastOutcome.agendaId})`
          : `⚠️ 需主席覆核：命中年度常設利益關鍵字（${lastOutcome.agendaId}）`;
        cardDesc.textContent = en
          ? `M001 declared [CLEAR], but agenda matched registered keywords ('accreditation, tender'). Held in zero-access state until formal Chair Override with audit reason.`
          : "M001 雖申報無衝突，但議程標題命中年度常設利益關鍵字（accreditation, tender），系統暫緩開權，須透過選單 4 填具理由方可人工放行。";
      }
    } else {
      notifyPreview.className = "adaptive-card-preview";
      if (currentRole === "MEMBER") {
        cardTitle.textContent = en
          ? `✅ Compliant Clearance: Time-Bound Drive Viewer Granted (${lastOutcome.agendaId})`
          : `✅ 合規核驗通過：已開通限時唯讀權限（${lastOutcome.agendaId}）`;
        cardDesc.textContent = en
          ? `Verified identity & annual governance baseline passed${remarkNote}. Viewer access provisioned until meeting expiry, after which permissions auto-revoke.`
          : `實名白名單與年度管治基準均已通過${remarkNote}，系統已開通限時唯讀權限，並將於會議結束後自動回收。`;
      } else {
        cardTitle.textContent = en
          ? `✅ Chair Oversight: M001 Cleared & Provisioned (${lastOutcome.agendaId})`
          : `✅ 會長監督視角：M001 通過全部閘門並獲授限時權限（${lastOutcome.agendaId}）`;
        cardDesc.textContent = en
          ? "Identity verification, annual baseline check, and standing COI screening all passed. Secondary ACL verification confirmed Viewer grant."
          : "M001 已通過實名核驗、年度守則基準與常設利益比對，系統完成二次 Drive ACL 核實並寫入 SHA-256 審計鏈。";
      }
    }

    cardMeta.textContent = `State_Key: 2026-2027|MTG-2026-Q4|${lastOutcome.agendaId}|M001 · ACL: ${lastOutcome.aclSummary}`;
  }

  function renderSimulation() {
    const en = isEnglish();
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
      if (isGranted) {
        permFolder.className = "status-ok";
        permFolder.textContent = en ? "✅ Time-Bound Viewer (Copy/Download Restricted)" : "✅ 限時唯讀 Viewer（已限制複製下載）";
      } else {
        permFolder.className = "status-locked";
        permFolder.textContent = en ? "🔒 Zero Access (Isolated / Recused)" : "🔒 零權限隔離（已避席或攔截）";
      }
      permSheets.className = "status-locked";
      permSheets.textContent = en ? "🔒 No Backend Access" : "🔒 零後台存取權限";
      permAudit.className = "status-locked";
      permAudit.textContent = en ? "🔒 No Access" : "🔒 零存取權限";
    } else if (currentRole === "SECRETARIAT") {
      permFolder.className = "status-ok";
      permFolder.textContent = en ? "✅ Editor (Upload Board Papers Only)" : "✅ Editor（僅限上載會議文件）";
      permSheets.className = "status-ok";
      permSheets.textContent = en ? "✅ Operator (Zero-Code Menu)" : "✅ 運作管理（透過原生選單操作）";
      permAudit.className = "status-warn";
      permAudit.textContent = en ? "👁️ Read-Only (Sheet Protection Active)" : "👁️ 唯讀保護（禁止人手修改或刪列）";
    } else if (currentRole === "CHAIR") {
      permFolder.className = "status-ok";
      permFolder.textContent = en ? "✅ Viewer (Presiding Oversight)" : "✅ Viewer（主席全程監督檢視）";
      permSheets.className = "status-warn";
      permSheets.textContent = en ? "🔑 Human Override Authority" : "🔑 具備人工覆核放行權限";
      permAudit.className = "status-warn";
      permAudit.textContent = en ? "👁️ Read-Only + Out-of-Band Alerts" : "👁️ 唯讀＋即時接收高風險警報電郵";
    } else {
      permFolder.className = "status-locked";
      permFolder.textContent = en ? "🔒 Zero Folder Access (SoD Enforced)" : "🔒 零資料夾權限（嚴格職責分離）";
      permSheets.className = "status-locked";
      permSheets.textContent = en ? "🔒 Zero Sheet Access (SoD Enforced)" : "🔒 零試算表權限（嚴格職責分離）";
      permAudit.className = "status-ok";
      permAudit.textContent = en ? "⚓ Daily 23:00 HKT SHA-256 Anchor & PDF" : "⚓ 每日 23:00 接收鏈尾指紋與會後審計 PDF";
    }

    renderRoleScopedNotification(en);
  }

  simRunBtn.addEventListener("click", async () => {
    if (isBusy) return;
    isBusy = true;
    simRunBtn.disabled = true;

    try {
      const agendaId = simAgenda.value;
      const idMode = simIdentity.value;
      const decl = simDecl.value;
      const details = simDetails.value.trim().slice(0, 200);

      if (idMode === "MISMATCH") {
        lastOutcome = {
          agendaId,
          state: "IDENTITY_FAIL",
          aclSummary: "IDENTITY_MISMATCH: Submitter != Registered",
          details
        };
        currentRole = "CHAIR";
        await appendAuditEvent("IDENTITY_FAIL", `${agendaId} / M001`, "REJECTED: IDENTITY_MISMATCH");
      } else if (decl === "POTENTIAL") {
        lastOutcome = {
          agendaId,
          state: "CONFLICT_LOCKED",
          aclSummary: "GRACEFUL_RECUSAL_ISOLATED_AND_LOCKED_PRIVATE",
          details
        };
        currentRole = "MEMBER";
        await appendAuditEvent("CONFLICT_LOCKED", `${agendaId} / M001`, "GRACEFUL_RECUSAL_LOCKED_PRIVATE");
      } else if (decl === "STANDING_HIT") {
        lastOutcome = {
          agendaId,
          state: "PENDING_CHAIR_OVERRIDE",
          aclSummary: "HOLD_AUTO_FLAG (Overlap: accreditation, tender)",
          details
        };
        currentRole = "CHAIR";
        await appendAuditEvent("PENDING_CHAIR_OVERRIDE", `${agendaId} / M001`, "HOLD_AUTO_FLAG_STANDING_COI");
      } else {
        lastOutcome = {
          agendaId,
          state: "GRANTED",
          aclSummary: "GRANTED_VIEWER_VERIFIED",
          details
        };
        currentRole = "MEMBER";
        await appendAuditEvent("GRANTED", `${agendaId} / M001`, "GRANTED_VIEWER_VERIFIED");
      }

      renderSimulation();
    } finally {
      isBusy = false;
      simRunBtn.disabled = false;
    }
  });

  langBtn.addEventListener("click", async () => {
    document.body.classList.toggle("lang-en");
    syncLanguageControls();
    renderSimulation();
    await verifyAuditChain();
  });

  tabMember.addEventListener("click", () => { currentRole = "MEMBER"; renderSimulation(); });
  tabSec.addEventListener("click", () => { currentRole = "SECRETARIAT"; renderSimulation(); });
  tabChair.addEventListener("click", () => { currentRole = "CHAIR"; renderSimulation(); });
  tabAuditor.addEventListener("click", () => { currentRole = "AUDITOR"; renderSimulation(); });

  verifyChainBtn.addEventListener("click", async () => {
    await verifyAuditChain();
  });

  // 支援一鍵竄改／還原切換，方便反覆演示
  tamperRowBtn.addEventListener("click", async () => {
    if (auditLedger.length < 2) return;
    if (!isTampered) {
      originalRow2Acl = auditLedger[1].aclResult;
      auditLedger[1].aclResult = "TAMPERED_BY_INSIDER (Manual Override)";
      isTampered = true;
    } else {
      auditLedger[1].aclResult = originalRow2Acl;
      isTampered = false;
    }
    updateTamperButtonLabel();
    renderAuditTable();
    await verifyAuditChain();
  });

  syncLanguageControls();
  initDefaultAuditChain().then(() => renderSimulation());
});

// PWA Service Worker 註冊（配合 index.html 嚴格 CSP script-src 'self'）
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
