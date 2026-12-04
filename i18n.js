"use strict";

window.COUNCIL_COI_I18N = {
  "zh-HK": {
    pageTitle: "OrgDemo-CouncilCOI | 專業學會利益衝突管治參考架構原型 — 羅子淇 (Jacky Law)",
    langToggle: "English",
    repoBadge: "OrgDemo-CouncilCOI · 參考原型 v3.1.4",
    heroTitle: "專業學會利益衝突管治參考架構原型",
    heroSubtitle: "專為理事會、專責委員會及評審小組設計的零授權雲端權限隔離與防篡改偵測審計示範（Google Workspace 參考實作）",
    heroAuthor: "架構設計與參考實作：羅子淇 (Jacky Law)",
    pills: [
      "控制項對齊：香港防止賄賂條例及廉署指引",
      "對齊私隱條例資料最小化原則",
      "對齊 ISO 27001 / 27701 控制原則",
      "SHA-256 防篡改偵測雜湊鏈",
      "零 AI 確定性規則引擎"
    ],
    panelIntakeTitle: "1. 會前利益衝突申報與身份閘門模擬",
    lblAgenda: "敏感議程與機密資料夾",
    lblIdentity: "表單登入實名核驗模式",
    lblDecl: "理事利益衝突申報類別",
    lblDetails: "簡要備註（上限 200 字，嚴禁填寫刑事、紀律或敏感案情）",
    defaultRemark: "申請查閱評審委員會機密標書摘要文件",
    btnRun: "執行確定性管治閘門與雲端權限派發",
    agendas: {
      "AG-01": "[AG-01] 專業資格認證與課程評審標書",
      "AG-02": "[AG-02] 會員專業操守紀律聆訊小組",
      "AG-03": "[AG-03] 年度研討會贊助商及採購審批"
    },
    identities: {
      MATCH: "✅ 實名相符：M001 陳大文理事（已驗證帳號符合白名單）",
      MISMATCH: "🚨 冒名攔截：預填連結遭轉發至非登記帳號提交"
    },
    declarations: {
      CLEAR: "無利益衝突 — 申請開通限時唯讀權限",
      POTENTIAL: "潛在利益衝突 — 主動體面避席並隔離文件",
      STANDING_HIT: "申報無衝突，但命中年度常設利益關鍵字"
    },
    panelRbacTitle: "2. 職責分離與雲端權限隔離視角",
    tabs: {
      MEMBER: "申報理事",
      SECRETARIAT: "學會秘書處",
      CHAIR: "會長／主席",
      AUDITOR: "義務司庫／核數"
    },
    thResource: "受控 Google Workspace 資源",
    thAccess: "當前切換角色之實際權限",
    resFolder: "📁 機密議程資料夾（預設不公開）",
    resSheets: "📊 管治基準與狀態索引試算表",
    resAudit: "🔐 防篡改偵測審計日誌（SHA-256）",
    perms: {
      memberGranted: "✅ 限時唯讀（已限制複製與下載）",
      memberLocked: "🔒 零權限隔離（已避席或攔截）",
      memberNoBackend: "🔒 零後台存取權限",
      memberNoAudit: "🔒 零存取權限",
      secFolder: "✅ 編輯權限（僅限上載會議文件）",
      secSheets: "✅ 運作管理（透過原生選單操作）",
      secAudit: "👁️ 唯讀保護（禁止人手修改或刪列）",
      chairFolder: "✅ 唯讀檢視（主席全程監督）",
      chairSheets: "🔑 具備人工覆核放行權限",
      chairAudit: "👁️ 唯讀＋即時接收高風險警報電郵",
      auditorZeroFolder: "🔒 零資料夾權限（嚴格職責分離）",
      auditorZeroSheets: "🔒 零試算表權限（嚴格職責分離）",
      auditorAnchor: "⚓ 每日 23:00 接收鏈尾指紋與會後審計摘要"
    },
    panelAuditTitle: "3. SHA-256 防篡改偵測雜湊鏈與存證模擬",
    btnVerify: "🔍 驗證雜湊鏈完整性",
    btnTamper: "⚠️ 模擬人手竄改第 2 列紀錄（測試防篡改偵測）",
    btnRestore: "↩️ 還原第 2 列原始紀錄（恢復完整雜湊鏈）",
    auditHeaders: {
      logId: "日誌編號",
      eventType: "事件類別",
      target: "議程／對象",
      aclResult: "權限處置結果",
      prevHash: "前序指紋",
      rowHash: "本列指紋（SHA-256）"
    },
    eventLabels: {
      SYSTEM_INIT: "系統初始化",
      GRANTED: "合規開通權限",
      IDENTITY_FAIL: "身份核驗攔截",
      CONFLICT_LOCKED: "衝突體面避席",
      PENDING_CHAIR_OVERRIDE: "待主席人工覆核"
    },
    aclLabels: {
      INIT_READY: "v3.1.4 就緒；表單已鎖定實名驗證模式",
      GRANTED_VIEWER_VERIFIED: "已通過二次核驗並開通限時唯讀權限",
      IDENTITY_MISMATCH: "拒絕開權：提交帳號與白名單不符",
      GRACEFUL_RECUSAL_LOCKED: "已遞歸鎖定資料夾不公開並完成避席備案",
      HOLD_STANDING_COI: "暫緩開權：命中年度常設利益關鍵字",
      TAMPERED_MANUAL_OVERRIDE: "⚠️ 遭內部人員人手竄改紀錄"
    },
    chainStatus: {
      intact: (count) => `✅ 雜湊鏈核驗通過（共 ${count} 筆紀錄完整）`,
      brokenPrev: (row) => `❌ 雜湊鏈斷裂（第 ${row} 列）：前序指紋不銜接`,
      tampered: (row) => `❌ 偵測到人工竄改（第 ${row} 列）：紀錄內容與指紋不符`
    },
    metaPrefix: {
      stateKey: "狀態鍵值",
      aclAction: "處置結果",
      anchorTarget: "錨定對象",
      chainLength: "累計筆數",
      headHash: "鏈尾指紋"
    },
    notifications: {
      auditorTitle: "⚓ 獨立外部錨定視角：僅接收每日鏈尾指紋（嚴格職責分離）",
      auditorDesc: (head) =>
        `義務司庫／外部核數師對機密議程及理事申報備註維持零存取權限，僅於每晚 23:00 透過電郵獨立錨定雜湊鏈尾指紋（${head}...）及會後審計摘要校驗碼。`,
      secTitle: (stateLabel, agendaId) => `🗂️ 秘書處運作視角：狀態索引已同步為「${stateLabel}」（${agendaId}）`,
      secDesc: "秘書處僅以編輯身份上載議程文件；權限開通、衝突隔離及每 6 小時權限漂移修復均由腳本自動執行，且無法手動刪改已受保護的審計日誌。",
      idFailMemberTitle: (agendaId) => `🔒 存取被拒：非白名單帳號提交已遭系統攔截（${agendaId}）`,
      idFailMemberDesc: "實際登入的 Google 帳號與 M001 登記電郵不符，系統維持預設零權限隔離，並已自動向會長發出異常通報。",
      idFailChairTitle: (agendaId) => `🚨 會長安全警報：偵測到冒名或轉發連結提交（${agendaId}）`,
      idFailChairDesc: "M001 的預填申報連結由非白名單帳號提交，系統已在身份閘門攔截並寫入防篡改審計日誌，未授出任何文件權限。",
      conflictMemberTitle: (agendaId) => `🤝 體面避席確認：已自動隔離機密文件並妥為備案（${agendaId}）`,
      conflictMemberDesc: "感謝閣下主動申報潛在利益衝突。系統已遞歸將議程資料夾鎖定為不公開並寄出禮貌合規確認信，妥善保障閣下專業聲譽。",
      conflictChairTitle: (agendaId) => `📋 會長審閱通報：理事已主動體面避席（${agendaId}）`,
      conflictChairDesc: (remark) =>
        `M001 已申報潛在利益衝突${remark}。文件權限已遞歸隔離，且系統禁止理事自行重填清除狀態，須經主席覆核方可變更。`,
      holdMemberTitle: (agendaId) => `⏳ 權限暫緩開通：待會長／主席覆核常設利益紀錄（${agendaId}）`,
      holdMemberDesc: "系統已記錄您的申報，但由於議程命中您的年度常設利益關鍵字，機密資料夾目前維持零權限隔離，將由會長覆核後決定。",
      holdChairTitle: (agendaId) => `⚠️ 需主席覆核：命中年度常設利益關鍵字（${agendaId}）`,
      holdChairDesc: "M001 雖申報無衝突，但議程標題命中年度常設利益關鍵字（認證、評審、標書），系統暫緩開權，須填具正式審計理由方可人工放行。",
      grantMemberTitle: (agendaId) => `✅ 合規核驗通過：已開通限時唯讀權限（${agendaId}）`,
      grantMemberDesc: (remark) =>
        `實名白名單與年度管治基準均已通過${remark}，系統已開通限時唯讀權限，並將於會議結束後自動回收。`,
      grantChairTitle: (agendaId) => `✅ 會長監督視角：M001 通過全部閘門並獲授限時權限（${agendaId}）`,
      grantChairDesc: "M001 已通過實名核驗、年度守則基準與常設利益比對，系統完成二次雲端權限核實並寫入 SHA-256 審計鏈。"
    },
    footerCredit: "OrgDemo-CouncilCOI · 羅子淇 (Jacky Law) 開源參考實作 · 非官方認證之架構示範原型",
    footerLinks: {
      repo: "GitHub 儲存庫",
      compliance: "法規適用與零 AI 聲明",
      security: "安全政策與免責邊界"
    }
  },

  en: {
    pageTitle: "OrgDemo-CouncilCOI | Professional Body COI Governance Reference Prototype — 羅子淇 (Jacky Law)",
    langToggle: "繁體中文",
    repoBadge: "OrgDemo-CouncilCOI · Reference Prototype v3.1.4",
    heroTitle: "Professional Body COI Governance Reference Prototype",
    heroSubtitle: "Zero-License Google Workspace Reference Implementation for Council & Committee Drive ACL Isolation and Tamper-Evident Audit Logging",
    heroAuthor: "Reference Architecture & Implementation by 羅子淇 (Jacky Law)",
    pills: [
      "Control-Mapped: HK Cap. 201 & ICAC",
      "Aligned: PDPO (Cap. 486) Minimization",
      "Aligned: ISO 27001 / 27701 Controls",
      "Tamper-Evident SHA-256 Chain",
      "Zero-AI Deterministic Engine"
    ],
    panelIntakeTitle: "1. Pre-Meeting COI Declaration & Identity Gate",
    lblAgenda: "Confidential Agenda & Drive Folder",
    lblIdentity: "Verified Google Sign-In Check",
    lblDecl: "Member Declaration Status",
    lblDetails: "Brief Remarks (200-char limit; no sensitive case details)",
    defaultRemark: "Requesting time-bound access to confidential tender evaluation papers",
    btnRun: "Run Deterministic Gate & Drive ACL Provisioning",
    agendas: {
      "AG-01": "[AG-01] Professional Qualification & Accreditation Tender",
      "AG-02": "[AG-02] Member Disciplinary Committee Hearing Panel",
      "AG-03": "[AG-03] Annual Conference Sponsorship & Procurement"
    },
    identities: {
      MATCH: "✅ Verified Match: M001 Chan Tai Man (Whitelisted Account)",
      MISMATCH: "🚨 Spoofing Blocked: Pre-filled URL forwarded to non-whitelisted account"
    },
    declarations: {
      CLEAR: "No Conflict — Request Time-Bound Viewer Access",
      POTENTIAL: "Potential Conflict — Graceful Recusal & Folder Isolation",
      STANDING_HIT: "Declared Clear, but Matches Standing COI Keywords"
    },
    panelRbacTitle: "2. Maker-Checker Segregation & Drive ACL Matrix",
    tabs: {
      MEMBER: "Council Member",
      SECRETARIAT: "Secretariat",
      CHAIR: "President / Chair",
      AUDITOR: "Hon. Treasurer"
    },
    thResource: "Controlled Google Workspace Resource",
    thAccess: "Effective Permission for Selected Role",
    resFolder: "📁 Confidential Agenda Folder (Default Private)",
    resSheets: "📊 Governance Baseline & State Index Sheet",
    resAudit: "🔐 Tamper-Evident Audit Log (SHA-256)",
    perms: {
      memberGranted: "✅ Time-Bound Viewer (Copy/Download Restricted)",
      memberLocked: "🔒 Zero Access (Isolated / Recused)",
      memberNoBackend: "🔒 No Backend Access",
      memberNoAudit: "🔒 No Access",
      secFolder: "✅ Editor (Upload Board Papers Only)",
      secSheets: "✅ Operator (Zero-Code Native Menu)",
      secAudit: "👁️ Read-Only (Sheet Protection Active)",
      chairFolder: "✅ Viewer (Presiding Oversight)",
      chairSheets: "🔑 Human Override Authority",
      chairAudit: "👁️ Read-Only + Out-of-Band Security Alerts",
      auditorZeroFolder: "🔒 Zero Folder Access (Strict SoD)",
      auditorZeroSheets: "🔒 Zero Sheet Access (Strict SoD)",
      auditorAnchor: "⚓ Daily 23:00 HKT SHA-256 Anchor & Audit PDF"
    },
    panelAuditTitle: "3. SHA-256 Tamper-Evident Audit Chain Simulation",
    btnVerify: "🔍 Verify Hash Chain Integrity",
    btnTamper: "⚠️ Simulate Manual Tampering on Row 2",
    btnRestore: "↩️ Restore Untampered Row 2",
    auditHeaders: {
      logId: "Log ID",
      eventType: "Event Type",
      target: "Agenda / Target",
      aclResult: "ACL Disposition",
      prevHash: "Previous Hash",
      rowHash: "Row Hash (SHA-256)"
    },
    eventLabels: {
      SYSTEM_INIT: "SYSTEM_INIT",
      GRANTED: "GRANTED",
      IDENTITY_FAIL: "IDENTITY_FAIL",
      CONFLICT_LOCKED: "CONFLICT_LOCKED",
      PENDING_CHAIR_OVERRIDE: "PENDING_CHAIR_OVERRIDE"
    },
    aclLabels: {
      INIT_READY: "v3.1.4 Ready; EmailMode=VERIFIED",
      GRANTED_VIEWER_VERIFIED: "GRANTED_VIEWER_VERIFIED",
      IDENTITY_MISMATCH: "REJECTED: IDENTITY_MISMATCH",
      GRACEFUL_RECUSAL_LOCKED: "GRACEFUL_RECUSAL_LOCKED_PRIVATE",
      HOLD_STANDING_COI: "HOLD_AUTO_FLAG_STANDING_COI",
      TAMPERED_MANUAL_OVERRIDE: "⚠️ TAMPERED_BY_INSIDER (Manual Override)"
    },
    chainStatus: {
      intact: (count) => `✅ Hash Chain Intact (${count} records verified)`,
      brokenPrev: (row) => `❌ CHAIN BROKEN at Row ${row}: PREV_HASH_BROKEN`,
      tampered: (row) => `❌ TAMPER DETECTED at Row ${row}: ROW_CONTENT_MODIFIED`
    },
    metaPrefix: {
      stateKey: "State Key",
      aclAction: "Disposition",
      anchorTarget: "Anchor Recipient",
      chainLength: "Records",
      headHash: "Chain Head"
    },
    notifications: {
      auditorTitle: "⚓ Out-of-Band Daily Hash Anchor Only (Strict SoD)",
      auditorDesc: (head) =>
        `Honorary Treasurer / External Auditor holds zero access to agenda papers or member remarks. A daily 23:00 HKT email anchors the chain head (${head}...) and post-meeting PDF SHA-256.`,
      secTitle: (stateLabel, agendaId) => `🗂️ Secretariat Ledger Sync: ${stateLabel} (${agendaId})`,
      secDesc: "Secretariat uploads board papers as folder Editor, while Apps Script enforces automated ACL isolation, 6-hour drift remediation, and read-only Audit Log protection.",
      idFailMemberTitle: (agendaId) => `🔒 Access Denied: Unverified Account Blocked (${agendaId})`,
      idFailMemberDesc: "The signed-in Google account did not match M001's registered Drive email. Zero folder access was granted and an alert was dispatched to the Chair.",
      idFailChairTitle: (agendaId) => `🚨 Chair Security Alert: IDENTITY_MISMATCH Blocked (${agendaId})`,
      idFailChairDesc: "Pre-filled link for M001 was submitted by a non-whitelisted account. Blocked at the identity gate with zero Drive ACL provisioned.",
      conflictMemberTitle: (agendaId) => `🤝 Graceful Recusal Confirmed & Folder Isolated (${agendaId})`,
      conflictMemberDesc: "Thank you for declaring a potential conflict. The agenda folder is recursively locked PRIVATE and a courteous compliance receipt has been issued.",
      conflictChairTitle: (agendaId) => `📋 Chair Notice: Member Voluntarily Recused (${agendaId})`,
      conflictChairDesc: (remark) =>
        `M001 declared a potential conflict${remark}. Folder access is recursively isolated, and self-clearing via resubmission is blocked pending Chair Override.`,
      holdMemberTitle: (agendaId) => `⏳ Access Held Pending Chair Governance Review (${agendaId})`,
      holdMemberDesc: "Your declaration was recorded, but the agenda matches keywords in your term-bound Standing COI register. Folder access remains isolated pending review.",
      holdChairTitle: (agendaId) => `⚠️ Chair Action Required: Standing COI Overlap Flagged (${agendaId})`,
      holdChairDesc: "M001 declared clear, but the agenda matched registered keywords ('accreditation, tender'). Held in zero-access state until formal Chair Override with audit reason.",
      grantMemberTitle: (agendaId) => `✅ Compliant Clearance: Time-Bound Drive Viewer Granted (${agendaId})`,
      grantMemberDesc: (remark) =>
        `Verified identity and annual governance baseline passed${remark}. Viewer access is provisioned until meeting expiry, after which permissions auto-revoke.`,
      grantChairTitle: (agendaId) => `✅ Chair Oversight: M001 Cleared & Provisioned (${agendaId})`,
      grantChairDesc: "Identity verification, annual baseline check, and standing COI screening all passed. Secondary ACL verification confirmed Viewer grant."
    },
    footerCredit: "OrgDemo-CouncilCOI · Open-Source Reference Implementation by 羅子淇 (Jacky Law) · Non-Certified Architectural Prototype",
    footerLinks: {
      repo: "GitHub Repository",
      compliance: "Compliance & Zero-AI Statement",
      security: "Security Policy & Disclaimer"
    }
  }
};
