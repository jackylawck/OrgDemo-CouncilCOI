"use strict";

window.COUNCIL_COI_I18N = {
  "zh-HK": {
    pageTitle: "OrgDemo-CouncilCOI | 理事會及委員會利益衝突申報系統（互動示範）",
    langToggle: "English",
    repoBadge: "OrgDemo-CouncilCOI · 互動示範原型 v3.1.6",
    heroTitle: "理事會及委員會利益衝突申報系統（互動示範）",
    heroSubtitle: "開會前先申報，無衝突才可檢視機密文件；申報衝突即自動隔離並體面避席，全程保留不可偷改的審計紀錄（Google Workspace 零額外授權參考原型）。",
    pills: [
      "對齊防止賄賂條例及廉署指引",
      "對齊私隱條例資料最小化原則",
      "對齊 ISO 27001 / 27701 控制原則",
      "數碼封條防篡改偵測",
      "純規則運作・零 AI 幻覺風險"
    ],
    stepsTitle: "30 秒看懂：系統如何幫學會減輕秘書處負擔？",
    steps: [
      {
        title: "會前實名申報",
        desc: "秘書處一鍵發出專屬表單，理事必須用已登記的 Google 帳號登入申報，防止連結被誤轉他人。"
      },
      {
        title: "自動開通或體面避席",
        desc: "無衝突者自動獲得限時唯讀權限；申報衝突者系統會自動鎖起機密資料夾並發出禮貌確認信。"
      },
      {
        title: "會後自動收權及留存證據",
        desc: "會議結束後自動收回文件權限，並生成帶數碼封條的審計紀錄，方便義務司庫及核數師查核。"
      }
    ],
    quickTitle: "快速體驗：按一下常見學會情境，即時看系統如何處理",
    quickHint: "無需熟悉技術設定，直接點擊下方任意情境，系統會自動套用設定並展示各方畫面：",
    scenarios: {
      clear: {
        tag: "常見情況",
        title: "✅ 無利益衝突，正常開會",
        desc: "實名核對無誤，自動開通限時唯讀文件",
        remark: "申請查閱評審委員會機密標書摘要文件"
      },
      conflict: {
        tag: "體面避席",
        title: "🤝 主動申報關聯利益",
        desc: "自動鎖起機密文件並發出禮貌備案確認信",
        remark: "本人與其中一間投標培訓機構有業務往來，主動申請避席"
      },
      spoof: {
        tag: "防誤轉／冒名",
        title: "🚨 連結被轉發給其他人填寫",
        desc: "偵測登入帳號不符，即時攔截並通報主席",
        remark: "嘗試用非登記的私人帳號開啟轉發連結"
      },
      overlap: {
        tag: "自動把關",
        title: "⚠️ 理事忘記申報關聯機構",
        desc: "系統比對年度紀錄發現重疊，暫緩開權待主席決定",
        remark: "本人認為無直接利益衝突，申請檢視標書文件"
      }
    },
    panelIntakeTitle: "1. 模擬理事填寫會前申報表",
    panelIntakeHint: "你亦可以手動更改以下選項，測試不同組合下的處理結果：",
    lblAgenda: "會議議程（對應獨立機密資料夾）",
    lblIdentity: "提交人登入的 Google 帳號",
    lblDecl: "申報選項",
    lblDetails: "簡要備註（上限 200 字，為保障私隱請勿填寫敏感案情）",
    defaultRemark: "申請查閱評審委員會機密標書摘要文件",
    btnRun: "模擬提交申報表，查看系統處理結果",
    agendas: {
      "AG-01": "[AG-01] 專業資格認證與課程評審標書",
      "AG-02": "[AG-02] 會員專業操守紀律聆訊小組",
      "AG-03": "[AG-03] 年度研討會贊助商及採購審批"
    },
    identities: {
      MATCH: "✅ 本人帳號：M001 陳大文理事（與學會名冊一致）",
      MISMATCH: "🚨 非本人帳號：表單連結被轉發至外人或私人帳號提交"
    },
    declarations: {
      CLEAR: "無利益衝突 — 申請檢視是次議程機密文件",
      POTENTIAL: "有潛在利益衝突 — 主動避席，不檢視機密文件",
      STANDING_HIT: "申報無衝突，但議程涉及理事年度已登記的關聯機構"
    },
    panelRbacTitle: "2. 切換角色：4 類同事實際會見到甚麼？",
    panelRbacHint: "同一份機密議程文件，不同身份看到的畫面與權限完全分開（職責分離）：",
    tabs: {
      MEMBER: "申報理事",
      SECRETARIAT: "學會秘書處",
      CHAIR: "會長／主席",
      AUDITOR: "義務司庫／核數"
    },
    thResource: "學會 Google Workspace 檔案",
    thAccess: "該角色實際獲得的權限",
    resFolder: "📁 機密議程資料夾（預設鎖定不公開）",
    resSheets: "📊 理事名冊與申報狀態總表",
    resAudit: "🔐 防改動審計紀錄表",
    perms: {
      memberGranted: "✅ 限時唯讀（不能下載或轉傳，會後自動收回）",
      memberLocked: "🔒 無法開啟（已自動隔離或攔截）",
      memberNoBackend: "🔒 無法進入後台名冊",
      memberNoAudit: "🔒 無法查看審計總表",
      secFolder: "✅ 編輯權限（僅負責上載會議文件）",
      secSheets: "✅ 日常操作（透過簡單選單派發通知）",
      secAudit: "👁️ 僅可檢視（已鎖定，不能人手修改或刪除）",
      chairFolder: "✅ 唯讀檢視（主持會議監督）",
      chairSheets: "🔑 具備主席覆核及例外批准權限",
      chairAudit: "👁️ 僅可檢視＋即時收到異常電郵通報",
      auditorZeroFolder: "🔒 無法開啟會議文件（避免接觸機密內容）",
      auditorZeroSheets: "🔒 無法修改後台名冊（保持獨立抽查身份）",
      auditorAnchor: "⚓ 每晚 23:00 透過電郵收到封條備份及會後審計摘要"
    },
    panelAuditTitle: "3. 防偷改審計紀錄（如何向核數師證明無人修改？）",
    panelAuditHint: "系統會為每筆紀錄蓋上連環「數碼封條（SHA-256）」，每一列都扣住上一列的封條編號。試按下方紅色按鈕模擬「偷改第 2 筆紀錄」，看看系統如何即時偵測異常：",
    btnVerify: "🔍 檢查全部數碼封條",
    btnTamper: "⚠️ 試試「偷改」第 2 筆紀錄（看系統點捉）",
    btnRestore: "↩️ 還原第 2 筆紀錄（恢復正常）",
    auditHeaders: {
      logId: "紀錄編號",
      eventType: "處理事件",
      target: "議程／理事",
      aclResult: "權限處理結果",
      prevHash: "連接上列封條",
      rowHash: "本列數碼封條 (SHA-256)"
    },
    eventLabels: {
      SYSTEM_INIT: "系統就緒",
      GRANTED: "開通限時檢視",
      IDENTITY_FAIL: "攔截非本人提交",
      CONFLICT_LOCKED: "避席並鎖起文件",
      PENDING_CHAIR_OVERRIDE: "暫緩待主席覆核"
    },
    aclLabels: {
      INIT_READY: "表單已鎖定實名登入模式",
      GRANTED_VIEWER_VERIFIED: "已核對身份並開通限時唯讀權限",
      IDENTITY_MISMATCH: "拒絕開權：登入帳號與名冊不符",
      GRACEFUL_RECUSAL_LOCKED: "已鎖定資料夾不公開並發出避席確認信",
      HOLD_STANDING_COI: "暫緩開權：命中年度已登記關聯機構",
      TAMPERED_MANUAL_OVERRIDE: "⚠️ 紀錄被人手偷改（試圖偽造放行結果）"
    },
    chainStatus: {
      intact: (count) => `✅ 全部 ${count} 筆紀錄封條完好，無人改動`,
      brokenPrev: (row) => `❌ 警報：第 ${row} 列封條接駁斷裂`,
      tampered: (row) => `❌ 警報：第 ${row} 列內容與數碼封條不符，偵測到人手偷改！`
    },
    metaPrefix: {
      stateKey: "檔案編號",
      aclAction: "系統處理",
      anchorTarget: "獨立收件人",
      chainLength: "累計紀錄",
      headHash: "最新封條"
    },
    notifications: {
      auditorTitle: "⚓ 義務司庫／核數師視角：不看會議機密，只收每日封條備份",
      auditorDesc: (head) =>
        `義務司庫或外部核數師不會接觸任何機密標書或理事申報備註，每晚 23:00 只會收到一封載有最新數碼封條（${head}...）的電郵作為獨立對照，確保無人能事後偷改紀錄。`,
      secTitle: (stateLabel, agendaId) => `🗂️ 秘書處視角：已自動更新狀態為「${stateLabel}」（${agendaId}）`,
      secDesc: "秘書處只需負責上載議程文件，不用逐個手動設定 Google Drive 分享權限，亦不用擔心漏手收回權限；系統每 6 小時自動巡查，確保無錯開分享。",
      idFailMemberTitle: (agendaId) => `🔒 無法開啟文件：登入帳號與學會登記不符（${agendaId}）`,
      idFailMemberDesc: "目前登入的 Google 帳號不是 M001 陳大文理事在學會登記的電郵。為防連結被誤轉他人，系統沒有開通文件權限，並已通知會長。",
      idFailChairTitle: (agendaId) => `🚨 會長收到警報：疑有人轉發申報連結（${agendaId}）`,
      idFailChairDesc: "有人用非登記的 Google 帳號嘗試提交 M001 的申報表。系統已即時攔截，沒有向對方開通任何機密文件權限，事件亦已寫入審計紀錄。",
      conflictMemberTitle: (agendaId) => `🤝 理事收到體面避席確認信（${agendaId}）`,
      conflictMemberDesc: "感謝閣下主動申報潛在利益衝突。系統已自動將是次議程的機密資料夾隔離並留存合規備案，保障閣下專業聲譽，無需擔心誤閱敏感文件。",
      conflictChairTitle: (agendaId) => `📋 會長收到避席通報：M001 已主動避席（${agendaId}）`,
      conflictChairDesc: (remark) =>
        `M001 已申報潛在利益衝突${remark}。系統已鎖定其檢視權限；即使理事稍後重填表單亦不會自動解鎖，必須由主席覆核決定。`,
      holdMemberTitle: (agendaId) => `⏳ 權限暫緩開通：待會長核對年度申報紀錄（${agendaId}）`,
      holdMemberDesc: "系統已收到您的申報，但留意到是次議程與您年度登記的關聯機構有重疊字眼。為妥善保護理事，資料夾暫時維持鎖定，待會長覆核後會再通知您。",
      holdChairTitle: (agendaId) => `⚠️ 需會長覆核：系統發現年度關聯機構重疊（${agendaId}）`,
      holdChairDesc: "M001 雖選填了無衝突，但系統比對年度常設利益名冊時，發現議程涉及相關關鍵字（認證、評審、標書）。系統已自動暫緩開權，須由主席決定是否例外放行。",
      grantMemberTitle: (agendaId) => `✅ 理事收到通知：已開通限時檢視權限（${agendaId}）`,
      grantMemberDesc: (remark) =>
        `身份核對及年度守則紀錄均已通過${remark}。閣下現可於限時內以唯讀模式檢視議程文件，會議結束後系統會自動收回權限。`,
      grantChairTitle: (agendaId) => `✅ 會長總覽：M001 已合規通過並獲開通文件（${agendaId}）`,
      grantChairDesc: "M001 已完成實名申報，並通過年度守則與關聯機構比對。系統已自動開通限時唯讀權限並記下審計封條。"
    },
    footerCredit: "OrgDemo-CouncilCOI · 開源參考實作 · 非官方認證之架構示範原型",
    footerLinks: {
      repo: "GitHub 儲存庫",
      compliance: "法規適用與零 AI 聲明",
      security: "安全政策與免責邊界"
    }
  },

  en: {
    pageTitle: "OrgDemo-CouncilCOI | Council & Committee COI Governance Simulator",
    langToggle: "繁體中文",
    repoBadge: "OrgDemo-CouncilCOI · Interactive Prototype v3.1.6",
    heroTitle: "Council & Committee COI Governance Simulator",
    heroSubtitle: "Declare conflicts before opening confidential board papers. Cleared members get time-bound read-only access; declared conflicts trigger automatic folder isolation and graceful recusal—with a tamper-evident audit trail on Google Workspace.",
    pills: [
      "Control-Mapped: HK Cap. 201 & ICAC",
      "Aligned: PDPO (Cap. 486) Minimization",
      "Aligned: ISO 27001 / 27701 Controls",
      "Tamper-Evident Digital Seal",
      "Rule-Based · Zero AI Hallucination"
    ],
    stepsTitle: "How It Helps Your Secretariat in 30 Seconds",
    steps: [
      {
        title: "Verified Pre-Meeting Declaration",
        desc: "Secretariat sends personalized forms in one click. Members must sign in with their registered Google account so forwarded links cannot be misused."
      },
      {
        title: "Auto Access or Graceful Recusal",
        desc: "Cleared members receive time-bound read-only access; members declaring a conflict are courteously recused with the confidential folder kept locked."
      },
      {
        title: "Auto-Revocation & Audit Evidence",
        desc: "Access expires automatically after the meeting, leaving a digitally sealed audit trail ready for the Honorary Treasurer and external auditors."
      }
    ],
    quickTitle: "Try a Real-World Scenario (One Click)",
    quickHint: "No technical background needed—pick any common council situation below to see how each role responds:",
    scenarios: {
      clear: {
        tag: "Standard",
        title: "✅ No Conflict — Normal Clearance",
        desc: "Identity verified; grants time-bound read-only folder access",
        remark: "Requesting time-bound access to confidential tender evaluation papers"
      },
      conflict: {
        tag: "Graceful Recusal",
        title: "🤝 Member Declares Potential Conflict",
        desc: "Keeps folder locked and sends a courteous compliance receipt",
        remark: "Declared affiliation with one of the bidding training institutes; voluntarily recusing"
      },
      spoof: {
        tag: "Anti-Forwarding",
        title: "🚨 Link Forwarded to Another Person",
        desc: "Blocks unverified sign-in immediately and alerts the Chair",
        remark: "Attempted submission using a non-whitelisted personal account"
      },
      overlap: {
        tag: "Safety Net",
        title: "⚠️ Unmentioned Annual Affiliation",
        desc: "Matches Standing COI register and holds access for Chair review",
        remark: "Declared no direct conflict; requesting access to tender papers"
      }
    },
    panelIntakeTitle: "1. Simulate a Pre-Meeting Declaration",
    panelIntakeHint: "You can also adjust the options below to test custom combinations:",
    lblAgenda: "Meeting Agenda (Dedicated Confidential Folder)",
    lblIdentity: "Signed-In Google Account",
    lblDecl: "Declaration Choice",
    lblDetails: "Brief Remarks (200-char max; do not enter sensitive case details)",
    defaultRemark: "Requesting time-bound access to confidential tender evaluation papers",
    btnRun: "Submit Declaration & Preview System Action",
    agendas: {
      "AG-01": "[AG-01] Professional Qualification & Accreditation Tender",
      "AG-02": "[AG-02] Member Disciplinary Committee Hearing Panel",
      "AG-03": "[AG-03] Annual Conference Sponsorship & Procurement"
    },
    identities: {
      MATCH: "✅ Verified Member: M001 Chan Tai Man (Matches Registry)",
      MISMATCH: "🚨 Different Account: Link forwarded to an unregistered account"
    },
    declarations: {
      CLEAR: "No Conflict — Request read-only access to agenda papers",
      POTENTIAL: "Potential Conflict — Voluntarily recuse and block folder access",
      STANDING_HIT: "Declared Clear, but agenda matches registered annual affiliation"
    },
    panelRbacTitle: "2. Switch Role: What Does Each Person Actually See?",
    panelRbacHint: "Permissions are strictly separated across four roles so no single person holds unchecked access:",
    tabs: {
      MEMBER: "Council Member",
      SECRETARIAT: "Secretariat",
      CHAIR: "President / Chair",
      AUDITOR: "Hon. Treasurer"
    },
    thResource: "Google Workspace Resource",
    thAccess: "Effective Access for Selected Role",
    resFolder: "📁 Confidential Agenda Folder (Locked by Default)",
    resSheets: "📊 Member Registry & Status Tracker",
    resAudit: "🔐 Tamper-Evident Audit Log",
    perms: {
      memberGranted: "✅ Time-Bound Read-Only (Download restricted; auto-expires)",
      memberLocked: "🔒 No Access (Isolated or Blocked)",
      memberNoBackend: "🔒 No Access to Registry",
      memberNoAudit: "🔒 No Access to Audit Log",
      secFolder: "✅ Editor (Uploads meeting papers only)",
      secSheets: "✅ Daily Operations (Zero-code menu actions)",
      secAudit: "👁️ Read-Only (Protected against manual edits)",
      chairFolder: "✅ Read-Only (Presiding oversight)",
      chairSheets: "🔑 Chair Review & Override Authority",
      chairAudit: "👁️ Read-Only + Real-Time Alert Emails",
      auditorZeroFolder: "🔒 No Folder Access (Never sees confidential papers)",
      auditorZeroSheets: "🔒 No Registry Edit Access (Independent oversight)",
      auditorAnchor: "⚓ Receives Daily 23:00 HKT Seal Backup & Audit PDF"
    },
    panelAuditTitle: "3. Tamper-Evident Audit Log (Proof That Records Were Never Altered)",
    panelAuditHint: "Every entry is linked to the previous one using a cryptographic digital seal (SHA-256). Click the red button below to simulate tampering with Row 2 and watch the check catch it instantly:",
    btnVerify: "🔍 Check All Digital Seals",
    btnTamper: "⚠️ Try Tampering with Row 2 (Test Detection)",
    btnRestore: "↩️ Restore Row 2 (Recover Intact Chain)",
    auditHeaders: {
      logId: "Record ID",
      eventType: "Action",
      target: "Agenda / Member",
      aclResult: "Access Outcome",
      prevHash: "Previous Seal",
      rowHash: "Digital Seal (SHA-256)"
    },
    eventLabels: {
      SYSTEM_INIT: "System Ready",
      GRANTED: "Access Granted",
      IDENTITY_FAIL: "Blocked (ID Mismatch)",
      CONFLICT_LOCKED: "Recused & Isolated",
      PENDING_CHAIR_OVERRIDE: "Held for Chair Review"
    },
    aclLabels: {
      INIT_READY: "Form locked to verified Google sign-in",
      GRANTED_VIEWER_VERIFIED: "Identity checked; time-bound Viewer granted",
      IDENTITY_MISMATCH: "Blocked: signed-in email did not match registry",
      GRACEFUL_RECUSAL_LOCKED: "Folder locked private; recusal receipt issued",
      HOLD_STANDING_COI: "Held: matched annual Standing COI register",
      TAMPERED_MANUAL_OVERRIDE: "⚠️ Manually altered record (simulated tampering)"
    },
    chainStatus: {
      intact: (count) => `✅ All ${count} audit records intact — no tampering detected`,
      brokenPrev: (row) => `❌ Alert: Seal chain broken at Row ${row}`,
      tampered: (row) => `❌ Alert: Row ${row} content does not match its digital seal — tampering detected!`
    },
    metaPrefix: {
      stateKey: "Case Key",
      aclAction: "Outcome",
      anchorTarget: "Independent Recipient",
      chainLength: "Total Records",
      headHash: "Latest Seal"
    },
    notifications: {
      auditorTitle: "⚓ Honorary Treasurer / Auditor View: Daily Seal Backup Only",
      auditorDesc: (head) =>
        `The Honorary Treasurer or External Auditor never accesses confidential papers or member remarks. They only receive a daily 23:00 HKT email anchoring the latest digital seal (${head}...) so no one can quietly alter records later.`,
      secTitle: (stateLabel, agendaId) => `🗂️ Secretariat View: Status Synced as "${stateLabel}" (${agendaId})`,
      secDesc: "Secretariat only uploads meeting papers—no manual Drive sharing or chasing expired permissions. Automated checks run every 6 hours to clean up any accidental shares.",
      idFailMemberTitle: (agendaId) => `🔒 Access Denied: Unrecognized Google Account (${agendaId})`,
      idFailMemberDesc: "The signed-in Google account does not match M001's registered email. No folder access was granted, and the Chair has been notified automatically.",
      idFailChairTitle: (agendaId) => `🚨 Chair Alert: Possible Forwarded Declaration Link (${agendaId})`,
      idFailChairDesc: "An unregistered Google account attempted to submit M001's pre-filled link. The system blocked access immediately and logged the incident.",
      conflictMemberTitle: (agendaId) => `🤝 Member Receipt: Graceful Recusal Confirmed (${agendaId})`,
      conflictMemberDesc: "Thank you for declaring a potential conflict. The confidential folder has been kept isolated and your compliance record is saved to protect your professional standing.",
      conflictChairTitle: (agendaId) => `📋 Chair Notice: M001 Voluntarily Recused (${agendaId})`,
      conflictChairDesc: (remark) =>
        `M001 declared a potential conflict${remark}. Folder access remains locked, and resubmitting the form cannot self-clear the lock without Chair approval.`,
      holdMemberTitle: (agendaId) => `⏳ Access On Hold: Pending Chair Check (${agendaId})`,
      holdMemberDesc: "Your declaration was received, but this agenda overlaps with an organization listed in your annual Standing COI register. Folder access stays locked pending Chair review.",
      holdChairTitle: (agendaId) => `⚠️ Chair Review Needed: Annual Affiliation Overlap (${agendaId})`,
      holdChairDesc: "M001 declared clear, but the agenda matched registered Standing COI keywords ('accreditation, tender'). Access is held until you approve or maintain recusal.",
      grantMemberTitle: (agendaId) => `✅ Member Notice: Read-Only Access Granted (${agendaId})`,
      grantMemberDesc: (remark) =>
        `Identity and annual governance checks passed${remark}. You now have time-bound read-only access to the agenda folder until the meeting concludes.`,
      grantChairTitle: (agendaId) => `✅ Chair Oversight: M001 Cleared & Provisioned (${agendaId})`,
      grantChairDesc: "M001 passed identity verification, annual code-of-conduct baseline, and Standing COI screening. Time-bound Viewer access has been recorded in the audit log."
    },
    footerCredit: "OrgDemo-CouncilCOI · Open-Source Reference Implementation · Non-Certified Architectural Prototype",
    footerLinks: {
      repo: "GitHub Repository",
      compliance: "Compliance & Zero-AI Statement",
      security: "Security Policy & Disclaimer"
    }
  }
};
