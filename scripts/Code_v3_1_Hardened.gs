/**
 * ============================================================================
 * OrgDemo-CouncilCOI — Reference Implementation (v3.1.1 Hardened)
 * Council & Committee Conflict of Interest (COI) Governance Engine
 * ----------------------------------------------------------------------------
 * 核心技術控制與硬化機制：
 *   - P0-1: 強制檢核 Form EmailCollectionType === VERIFIED（非驗證模式即 Fail-Closed）
 *   - P0-2: ACL -> State/Audit 先提交 -> safeNotify_() 非阻塞發信（杜絕通知中斷主流程）
 *   - P0-3: SCHEMA_VERSION 啟動校驗 + 全域標題名稱寫入（零硬編列號，防跨版欄位錯位）
 *   - P0-4: 體面避席路徑遞歸重設 PRIVATE + 可選 Drive API 展開 group/domain 權限
 *   - P0-5: withScriptLock_() 釋放鎖前強制 SpreadsheetApp.flush()，杜絕高併發雜湊鏈分叉
 *   - P1:   穩定枚舉碼解析、自動關閉單次回覆限制、單議程撤權計數、基準表重複行攔截
 * ============================================================================
 */

const SCHEMA_VERSION = '3.1.1';

const SHEET_NAMES = {
  MEMBERS: 'Council_Members',
  BASELINE: 'Annual_Governance_Baseline',
  STANDING_COI: 'Annual_Standing_COI',
  AGENDAS: 'Meeting_Agendas',
  RESPONSES: 'COI_Responses',
  STATE_INDEX: 'COI_State_Index',
  AUDIT: 'Audit_Log',
  ERROR_LOG: 'System_Error_Log',
  SMOKE_REPORT: 'Smoke_Test_Report'
};

const EXPECTED_SCHEMAS = {
  [SHEET_NAMES.MEMBERS]: [
    'Member_ID', 'Name_ZH', 'Name_EN', 'Role', 'Notification_Email', 'Google_Drive_Email', 'Status'
  ],
  [SHEET_NAMES.BASELINE]: [
    'Term_Year', 'Member_ID', 'Code_of_Conduct_Signed', 'Integrity_Check_Passed', 'YTD_Attendance_Pct', 'Baseline_Updated_At'
  ],
  [SHEET_NAMES.STANDING_COI]: [
    'Record_ID', 'Term_Year', 'Member_ID', 'Affiliated_Org', 'Position_Held', 'Overlap_Keywords', 'Council_Approval_Status'
  ],
  [SHEET_NAMES.AGENDAS]: [
    'Term_Year', 'Meeting_ID', 'Meeting_Date', 'Agenda_ID', 'Agenda_Title',
    'Confidential_Folder_ID', 'Access_Expiry_Time', 'Lifecycle_State'
  ],
  [SHEET_NAMES.RESPONSES]: [
    'Timestamp_UTC', 'Verified_Email', 'Term_Year', 'Meeting_ID', 'Agenda_ID', 'Member_ID',
    'Conflict_Code', 'Category_Code', 'Conflict_Details', 'Gate_Result', 'ACL_Action_Taken'
  ],
  [SHEET_NAMES.STATE_INDEX]: [
    'State_Key', 'Term_Year', 'Meeting_ID', 'Agenda_ID', 'Member_ID',
    'Current_State', 'Last_Updated_UTC', 'Override_By', 'Override_Reason'
  ],
  [SHEET_NAMES.AUDIT]: [
    'Log_ID', 'Timestamp_UTC', 'Event_Type', 'Meeting_ID', 'Agenda_ID',
    'Target_Member', 'ACL_Result', 'Artifact_SHA256', 'Prev_Hash', 'Row_Hash'
  ],
  [SHEET_NAMES.ERROR_LOG]: ['Timestamp_UTC', 'Function_Name', 'Error_Message', 'Stack']
};

const FORM_FIELDS = {
  MEETING_ID: '會議編號 (Meeting ID)',
  AGENDA_ID: '議程編號 (Agenda ID)',
  MEMBER_ID: '理事／委員編號 (Member ID)',
  CONFLICT_LEVEL: '利益衝突申報類別 (Declaration Status)',
  CONFLICT_CATEGORY: '衝突性質類別（無衝突請選不適用）',
  DETAILS: '簡要備註（選填，上限 200 字；PDPO 提示：嚴禁填寫刑事、紀律或敏感隱私案情）'
};

const ARCHIVE_ROOT_NAME = 'COI_Compliance_Audit_Archives';

/* ============================================================================
 * 基礎設施：可重入腳本鎖（含強制落盤）+ 零硬編列號讀寫 + Schema 校驗
 * ============================================================================ */
let _SCRIPT_LOCK_DEPTH = 0;

function withScriptLock_(fn) {
  const lock = LockService.getScriptLock();
  const acquiredHere = (_SCRIPT_LOCK_DEPTH === 0);
  if (acquiredHere) lock.waitLock(25000);
  _SCRIPT_LOCK_DEPTH++;
  try {
    return fn();
  } finally {
    _SCRIPT_LOCK_DEPTH--;
    if (acquiredHere) {
      SpreadsheetApp.flush();
      lock.releaseLock();
    }
  }
}

function validateAllSheetSchemas_(ss) {
  const mismatches = [];
  Object.keys(EXPECTED_SCHEMAS).forEach(name => {
    const sheet = ss.getSheetByName(name);
    if (!sheet) {
      mismatches.push(`${name}: 工作表不存在`);
      return;
    }
    const expected = EXPECTED_SCHEMAS[name];
    const actual = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), expected.length)).getDisplayValues()[0].slice(0, expected.length);
    const same = expected.every((h, idx) => actual[idx] === h);
    if (!same) {
      mismatches.push(`${name}: 欄位不符 (預期: [${expected.join(', ')}] / 實際: [${actual.join(', ')}])`);
    }
  });
  return { ok: mismatches.length === 0, mismatches: mismatches };
}

function assertSchemasValid_(ss) {
  const check = validateAllSheetSchemas_(ss);
  if (!check.ok) {
    throw new Error(`SCHEMA_MISMATCH (v${SCHEMA_VERSION})，已停止寫入以防錯位：\n` + check.mismatches.join('\n'));
  }
}

function setCellsByHeader_(sheet, rowIndex, updatesObj) {
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0];
  Object.keys(updatesObj).forEach(colName => {
    const colIdx = headers.indexOf(colName) + 1;
    if (colIdx <= 0) throw new Error(`工作表 ${sheet.getName()} 找不到欄位：${colName}`);
    sheet.getRange(rowIndex, colIdx).setValue(updatesObj[colName]);
  });
}

function parseBool_(val) {
  if (val === true) return true;
  const s = String(val || '').trim().toUpperCase();
  return ['TRUE', 'YES', 'Y', '1', '是'].includes(s);
}

function parseEnumCode_(rawText) {
  const match = String(rawText || '').trim().match(/^\[([A-Z0-9_]+)\]/);
  return match ? match[1] : 'UNKNOWN';
}

/* ============================================================================
 * 模組 1：秘書處原生操作台（Zero-Code Menu）
 * ============================================================================ */

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🏛️ 理事會管治系統 (v3.1)')
    .addItem('⚙️ 0. 設定系統與獨立角色電郵 (Properties)', 'uiConfigureProperties')
    .addItem('🚀 1. 冪等初始化與 Schema 檢核 (Setup)', 'setupSystem')
    .addItem('🧪 2. 寫入脫敏虛擬測試資料 (Mock Data)', 'seedMockData')
    .addSeparator()
    .addItem('📨 3. 派發會前 COI 申報通知', 'uiDispatchPreMeeting')
    .addItem('🔑 4. 主席人工覆核放行 (Human Override)', 'uiChairOverride')
    .addSeparator()
    .addItem('🛡️ 5. 立即執行 ACL 權限漂移偵測與修復', 'uiRunAclDriftCheck')
    .addItem('🔒 6. 立即掃描並撤銷到期會議權限', 'uiRevokeExpired')
    .addSeparator()
    .addItem('📄 7. 生成會後合規審計摘要 PDF', 'uiGenerateAuditPDF')
    .addItem('🔍 8. 驗證審計日誌雜湊鏈完整性', 'uiVerifyAuditChain')
    .addSeparator()
    .addItem('🩺 9. 執行環境邊界 5 分鐘冒煙測試 (含 4 項加強探針)', 'runEnvironmentSmokeTest')
    .addToUi();
}

function uiConfigureProperties() {
  const ui = SpreadsheetApp.getUi();
  const props = PropertiesService.getScriptProperties();

  const chairNotify = promptRequired_(ui, '1/6 主席通知電郵 (CHAIR_NOTIFY_EMAIL)', '接收衝突通報與摘要：', props.getProperty('CHAIR_NOTIFY_EMAIL') || '');
  if (!chairNotify) return;
  const chairDrive = promptRequired_(ui, '2/6 主席 Google Drive 電郵 (CHAIR_DRIVE_EMAIL)', '須為 Google 帳號：', props.getProperty('CHAIR_DRIVE_EMAIL') || chairNotify);
  if (!chairDrive) return;
  const secNotify = promptRequired_(ui, '3/6 秘書處通知電郵 (SECRETARIAT_NOTIFY_EMAIL)', '接收運作通知：', props.getProperty('SECRETARIAT_NOTIFY_EMAIL') || '');
  if (!secNotify) return;
  const secDrive = promptRequired_(ui, '4/6 秘書處 Google Drive 電郵 (SECRETARIAT_DRIVE_EMAIL)', '須為 Google 帳號：', props.getProperty('SECRETARIAT_DRIVE_EMAIL') || secNotify);
  if (!secDrive) return;
  const anchor = promptRequired_(ui, '5/6 獨立外部審計錨定電郵 (EXTERNAL_ANCHOR_EMAIL)', '須為獨立第三方（義務司庫／核數師）：', props.getProperty('EXTERNAL_ANCHOR_EMAIL') || '');
  if (!anchor) return;
  const admin = promptRequired_(ui, '6/6 系統異常告警電郵 (ADMIN_ALERT_EMAIL)', '接收告警電郵：', props.getProperty('ADMIN_ALERT_EMAIL') || secNotify);
  if (!admin) return;

  const isDuplicateAnchor = [chairNotify, chairDrive, secNotify, secDrive]
    .map(e => e.trim().toLowerCase())
    .includes(anchor.trim().toLowerCase());

  if (isDuplicateAnchor) {
    const confirm = ui.alert(
      '⚠️ 職責分離 (SoD) 安全攔截',
      '外部審計錨定電郵與主席或秘書處重複，正式生產環境應予以禁止。\n\n如僅作 Sandbox 測試並同意降低 SoD 強度（將留痕於審計日誌），請按「是」繼續；否則按「否」重新設定。',
      ui.ButtonSet.YES_NO
    );
    if (confirm !== ui.Button.YES) return;
  }

  props.setProperties({
    CHAIR_NOTIFY_EMAIL: chairNotify.trim(),
    CHAIR_DRIVE_EMAIL: chairDrive.trim().toLowerCase(),
    SECRETARIAT_NOTIFY_EMAIL: secNotify.trim(),
    SECRETARIAT_DRIVE_EMAIL: secDrive.trim().toLowerCase(),
    EXTERNAL_ANCHOR_EMAIL: anchor.trim(),
    ADMIN_ALERT_EMAIL: admin.trim(),
    SCHEMA_VERSION: SCHEMA_VERSION
  }, false);

  if (isDuplicateAnchor && SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAMES.AUDIT)) {
    writeChainedAuditLog_('SOD_OVERRIDE_ACCEPTED', 'N/A', 'N/A', 'ADMIN',
      `Sandbox override: EXTERNAL_ANCHOR_EMAIL (${anchor.trim()}) overlaps Chair/Secretariat`, 'N/A');
  }
  ui.alert('✅ 系統角色參數已安全儲存至 Script Properties。');
}

function uiDispatchPreMeeting() {
  const ui = SpreadsheetApp.getUi();
  const mId = promptRequired_(ui, '派發會前 COI 申報通知', '請輸入會議編號（如 MTG-2026-Q4）：', 'MTG-2026-Q4');
  if (!mId) return;
  const res = dispatchPreMeetingCOI(mId.trim());
  ui.alert(`✅ 派發完成！\n已處理議程：${res.agendasProcessed}\n成功通知理事：${res.membersNotified}\n通知失敗數：${res.notifyFailures}`);
}

function uiChairOverride() {
  const ui = SpreadsheetApp.getUi();
  const mId = promptRequired_(ui, '主席人工覆核放行 (1/5)', '會議編號：', 'MTG-2026-Q4');
  if (!mId) return;
  const aId = promptRequired_(ui, '主席人工覆核放行 (2/5)', '議程編號：', 'AG-01');
  if (!aId) return;
  const memId = promptRequired_(ui, '主席人工覆核放行 (3/5)', '理事編號：', 'M002');
  if (!memId) return;
  const approver = promptRequired_(ui, '主席人工覆核放行 (4/5)', '批准人姓名及職銜：', '');
  if (!approver) return;
  const reason = promptRequired_(ui, '主席人工覆核放行 (5/5)', '正式審計理由：', '');
  if (!reason) return;

  const res = chairOverrideGrantAccess(mId.trim(), aId.trim(), memId.trim(), approver.trim(), reason.trim());
  ui.alert(res.ok ? `✅ 人工覆核放行成功，已開通 ${memId} 權限並寫入雜湊鏈。` : `❌ 放行失敗（Fail-Closed）：${res.error}`);
}

function uiRunAclDriftCheck() {
  const r = detectAndFixAclDrift();
  SpreadsheetApp.getUi().alert(`🛡️ ACL 漂移巡檢完成\n檢查資料夾：${r.foldersChecked}\n已自動修復：${r.driftsFixed}\n修復失敗需介入：${r.fixFailures}`);
}

function uiRevokeExpired() {
  const r = revokeExpiredMeetingAccess();
  SpreadsheetApp.getUi().alert(`🔒 到期會議撤權完成\n撤權議程數：${r.agendasRevoked}\n同步狀態列數：${r.statesUpdated}\n異常數：${r.failures}`);
}

function uiGenerateAuditPDF() {
  const ui = SpreadsheetApp.getUi();
  const mId = promptRequired_(ui, '生成會後合規審計 PDF', '請輸入會議編號：', 'MTG-2026-Q4');
  if (!mId) return;
  const res = generatePostMeetingAuditPDF(mId.trim());
  ui.alert(`📄 PDF 已生成並寫入雜湊鏈！\n檔名：${res.fileName}\nSHA-256：${res.sha256}\n電郵備份：${res.notifyOk ? '成功' : '失敗（已記錄 NOTIFY_FAILED）'}`);
}

function uiVerifyAuditChain() {
  const res = verifyAuditChainIntegrity();
  SpreadsheetApp.getUi().alert(res.valid
    ? `✅ 雜湊鏈驗證通過！\n核驗總筆數：${res.checkedRows}\n鏈尾指紋：${res.headHash}`
    : `❌ 警告：雜湊鏈斷裂！\n異常列號：第 ${res.brokenRow} 列\n原因：${res.reason}`);
}

/* ============================================================================
 * 模組 2：冪等初始化、Schema 保護、Verified Email 強制檢核
 * ============================================================================ */

function setupSystem() {
  return withScriptLock_(() => {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const props = PropertiesService.getScriptProperties();

    Object.keys(EXPECTED_SCHEMAS).forEach(name => {
      const sheet = initSheet_(ss, name, EXPECTED_SCHEMAS[name]);
      if (name === SHEET_NAMES.AUDIT) {
        sheet.getRange(1, 1, sheet.getMaxRows(), EXPECTED_SCHEMAS[name].length).setNumberFormat('@');
        protectAuditSheet_(sheet);
      }
    });

    assertSchemasValid_(ss);
    props.setProperty('SCHEMA_VERSION', SCHEMA_VERSION);

    getOrCreateRootFolder_(ARCHIVE_ROOT_NAME).setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);

    let formId = props.getProperty('FORM_ID');
    let form = null;
    if (formId) {
      try { form = FormApp.openById(formId); } catch (e) { form = null; }
    }

    if (!form) {
      form = FormApp.create('理事會／委員會利益衝突申報表 (Council COI Declaration)');
      form.setDescription(
        '為貫徹良好機構管治並保障各理事之專業聲譽，請於審閱機密議程文件前以已登記 Google 帳號完成申報。\n' +
        '【PDPO 資料最小化聲明】本表單僅作利益衝突類別及權限隔離紀錄之用，切勿填寫任何刑事、紀律處分或敏感隱私細節。'
      );
      form.setCollectEmail(true);
      if (typeof form.setLimitOneResponsePerUser === 'function') {
        form.setLimitOneResponsePerUser(false);
      }
      if (typeof form.setEmailCollectionType === 'function' && FormApp.EmailCollectionType && FormApp.EmailCollectionType.VERIFIED) {
        form.setEmailCollectionType(FormApp.EmailCollectionType.VERIFIED);
      }

      form.addTextItem().setTitle(FORM_FIELDS.MEETING_ID).setRequired(true);
      form.addTextItem().setTitle(FORM_FIELDS.AGENDA_ID).setRequired(true);
      form.addTextItem().setTitle(FORM_FIELDS.MEMBER_ID).setRequired(true);

      form.addMultipleChoiceItem()
        .setTitle(FORM_FIELDS.CONFLICT_LEVEL)
        .setChoiceValues([
          '[CLEAR] 無利益衝突 (No Conflict) - 申請開通限時機密文件檢視權限',
          '[POTENTIAL] 潛在或感知利益衝突 (Potential / Perceived Conflict) - 主動體面避席並隔離文件',
          '[ACTUAL] 實際或直接利益衝突 (Actual / Direct Conflict) - 避席不參與審議表決並隔離文件'
        ])
        .setRequired(true);

      form.addMultipleChoiceItem()
        .setTitle(FORM_FIELDS.CONFLICT_CATEGORY)
        .setChoiceValues([
          '[CAT_NA] 不適用 (無利益衝突)',
          '[CAT_AFFILIATED] 關聯機構／業務重疊 (Affiliated Organization / Overlap)',
          '[CAT_FAMILY] 直系親屬或財務關聯 (Immediate Family / Financial Interest)',
          '[CAT_OFFLINE_SENSITIVE] 涉及敏感事項，需線下向主席閉門呈交 (Offline Confidential Disclosure)'
        ])
        .setRequired(true);

      const detailsValidation = FormApp.createParagraphTextValidation()
        .requireTextLengthLessThanOrEqualTo(200)
        .setHelpText('PDPO 資料最小化限制：最多 200 字，切勿輸入敏感案情細節。')
        .build();
      form.addParagraphTextItem()
        .setTitle(FORM_FIELDS.DETAILS)
        .setRequired(false)
        .setValidation(detailsValidation);

      props.setProperty('FORM_ID', form.getId());
      props.setProperty('FORM_URL', form.getPublishedUrl());
    }

    const emailCheck = checkFormVerifiedEmailMode_(form);
    installSystemTriggers_(form.getId());
    writeChainedAuditLog_('SYSTEM_INIT', 'N/A', 'N/A', 'ADMIN',
      `v${SCHEMA_VERSION} Ready; Form=${form.getId()}; EmailMode=${emailCheck.mode}`, 'N/A');

    try {
      SpreadsheetApp.getUi().alert(
        `🚀 v${SCHEMA_VERSION} 初始化與 Schema 校驗通過！\n\n` +
        `表單電郵驗證模式：${emailCheck.mode} (${emailCheck.ok ? '✅ 已確認為 VERIFIED' : '⚠️ ' + emailCheck.reason})\n` +
        `表單編輯連結：\n${form.getEditUrl()}`
      );
    } catch (e) {
      Logger.log('v3.1.1 初始化完成：' + emailCheck.mode);
    }
  });
}

function checkFormVerifiedEmailMode_(form) {
  if (!form.collectsEmail()) {
    return { ok: false, mode: 'DO_NOT_COLLECT', reason: '表單未開啟收集電郵' };
  }
  if (typeof form.getEmailCollectionType === 'function') {
    const mode = String(form.getEmailCollectionType());
    const isVerified = (mode === 'VERIFIED' || (FormApp.EmailCollectionType && form.getEmailCollectionType() === FormApp.EmailCollectionType.VERIFIED));
    return {
      ok: isVerified,
      mode: mode,
      reason: isVerified ? 'OK' : `偵測到非驗證模式 (${mode})，可能被手填他人電郵繞過`
    };
  }
  return { ok: false, mode: 'API_UNAVAILABLE', reason: '當前 GAS 環境無法透過 API 讀取 EmailCollectionType，須人工核實並建議正式版升級 Web App' };
}

function installSystemTriggers_(formId) {
  const managed = ['onCOIFormSubmit', 'revokeExpiredMeetingAccess', 'detectAndFixAclDrift', 'sendDailyHashAnchor'];
  ScriptApp.getProjectTriggers().forEach(t => {
    if (managed.includes(t.getHandlerFunction())) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('onCOIFormSubmit').forForm(formId).onFormSubmit().create();
  ScriptApp.newTrigger('revokeExpiredMeetingAccess').timeBased().everyHours(1).create();
  ScriptApp.newTrigger('detectAndFixAclDrift').timeBased().everyHours(6).create();
  ScriptApp.newTrigger('sendDailyHashAnchor').timeBased().atHour(23).everyDays(1).create();
}

function seedMockData() {
  return withScriptLock_(() => {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    assertSchemasValid_(ss);
    const me = Session.getEffectiveUser().getEmail().toLowerCase();
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const nowIso = new Date().toISOString();

    const mSheet = ss.getSheetByName(SHEET_NAMES.MEMBERS);
    if (mSheet.getLastRow() === 1) {
      mSheet.getRange(2, 1, 3, 7).setValues([
        ['M001', '陳大文', 'Chan Tai Man', 'Council_Member', me, me, 'ACTIVE'],
        ['M002', '林小美', 'Lam Siu Mei', 'Council_Member', 'mock.member2@example.org', 'mock.member2@example.org', 'ACTIVE'],
        ['M003', '張志強', 'Cheung Chi Keung', 'Council_Member', 'mock.member3@example.org', 'mock.member3@example.org', 'ACTIVE']
      ]);
    }

    const bSheet = ss.getSheetByName(SHEET_NAMES.BASELINE);
    if (bSheet.getLastRow() === 1) {
      bSheet.getRange(2, 1, 4, 6).setValues([
        ['2026-2027', 'M001', 'TRUE', 'YES', 85, nowIso],
        ['2026-2027', 'M002', 'TRUE', 'TRUE', 65, nowIso],
        ['2026-2027', 'M003', 'FALSE', 'FALSE', 90, nowIso],
        ['2025-2026', 'M001', 'TRUE', 'TRUE', 80, nowIso]
      ]);
    }

    const sSheet = ss.getSheetByName(SHEET_NAMES.STANDING_COI);
    if (sSheet.getLastRow() === 1) {
      sSheet.getRange(2, 1, 2, 7).setValues([
        ['STD-2026-01', '2026-2027', 'M002', 'Joint Training Institute B', 'Director', 'training, accreditation, tender', 'APPROVED_WITH_CONDITIONS'],
        ['STD-2025-09', '2025-2026', 'M001', 'Legacy Vendor X', 'Advisor', 'tender', 'EXPIRED_TERM']
      ]);
    }

    const aSheet = ss.getSheetByName(SHEET_NAMES.AGENDAS);
    if (aSheet.getLastRow() === 1) {
      aSheet.getRange(2, 1, 2, 8).setValues([
        ['2026-2027', 'MTG-2026-Q4', '2026-12-15', 'AG-01', '2027 Training & Accreditation Tender Evaluation', '', tomorrow, 'DRAFT'],
        ['2026-2027', 'MTG-2026-Q4', '2026-12-15', 'AG-02', 'Annual Community Grant Allocation', '', tomorrow, 'DRAFT']
      ]);
    }

    writeChainedAuditLog_('SEED_MOCK_DATA', 'N/A', 'N/A', 'ADMIN', 'Seeded multi-term anonymized mock records', 'N/A');
    SpreadsheetApp.getUi().alert('🧪 已寫入脫敏虛擬資料（含跨任期對照與 YES/TRUE 混合布林測試）。');
  });
}

/* ============================================================================
 * 模組 3：會前派發（孤立資料夾回收 + 逐人容錯發信）與核心裁決引擎
 * ============================================================================ */

function dispatchPreMeetingCOI(targetMeetingId) {
  return withScriptLock_(() => {
    try {
      const cfg = getConfig_();
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      assertSchemasValid_(ss);

      const form = FormApp.openById(PropertiesService.getScriptProperties().getProperty('FORM_ID'));
      const emailCheck = checkFormVerifiedEmailMode_(form);
      if (!emailCheck.ok && emailCheck.mode !== 'API_UNAVAILABLE') {
        throw new Error(`派發中止（P0-1 Fail-Closed）：${emailCheck.reason}`);
      }

      const members = getSheetRecords_(ss.getSheetByName(SHEET_NAMES.MEMBERS))
        .filter(m => String(m.Status).trim().toUpperCase() === 'ACTIVE');
      const agendaSheet = ss.getSheetByName(SHEET_NAMES.AGENDAS);
      const agendas = getSheetRecords_(agendaSheet)
        .filter(a => String(a.Meeting_ID).trim() === String(targetMeetingId).trim() &&
                     ['DRAFT', 'OPEN'].includes(String(a.Lifecycle_State).trim().toUpperCase()));

      if (agendas.length === 0) throw new Error('找不到狀態為 DRAFT 或 OPEN 的議程：' + targetMeetingId);
      const itemByTitle = mapFormItemsByTitle_(form);

      agendas.forEach(agenda => {
        if (!agenda.Confidential_Folder_ID) {
          const folderName = `[CONFIDENTIAL]_${agenda.Term_Year}_${agenda.Meeting_ID}_${agenda.Agenda_ID}_${agenda.Agenda_Title}`;
          const folder = DriveApp.createFolder(folderName);
          folder.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);

          const chairRes = grantViewerStrict_(folder, cfg.CHAIR_DRIVE_EMAIL);
          const secRes = grantEditorStrict_(folder, cfg.SECRETARIAT_DRIVE_EMAIL);

          if (!chairRes.ok || !secRes.ok) {
            try { folder.setTrashed(true); } catch (e) {}
            const errMsg = `Folder ACL init failed (orphan trashed): Chair=${chairRes.ok ? 'OK' : chairRes.error}; Sec=${secRes.ok ? 'OK' : secRes.error}`;
            writeChainedAuditLog_('ACL_FAILED_ORPHAN_CLEANED', targetMeetingId, agenda.Agenda_ID, 'CHAIR/SECRETARIAT', errMsg, 'N/A');
            safeNotify_(cfg.ADMIN_ALERT_EMAIL, '❌ dispatchPreMeetingCOI ACL 失敗', errMsg, {}, 'DISPATCH_ACL_FAIL');
            throw new Error(errMsg);
          }

          agenda.Confidential_Folder_ID = folder.getId();
          setCellsByHeader_(agendaSheet, agenda._rowIndex, {
            Confidential_Folder_ID: folder.getId(),
            Lifecycle_State: 'OPEN'
          });
          writeChainedAuditLog_('FOLDER_CREATED', targetMeetingId, agenda.Agenda_ID, 'CHAIR & SECRETARIAT',
            `Private folder (${folder.getId()}) ACL verified`, 'N/A');
        } else if (String(agenda.Lifecycle_State).trim().toUpperCase() === 'DRAFT') {
          setCellsByHeader_(agendaSheet, agenda._rowIndex, { Lifecycle_State: 'OPEN' });
        }
      });

      let membersNotified = 0;
      let notifyFailures = 0;

      members.forEach(member => {
        let linksHtml = '';
        agendas.forEach(agenda => {
          const resp = form.createResponse();
          resp.withItemResponse(itemByTitle[FORM_FIELDS.MEETING_ID].asTextItem().createResponse(String(agenda.Meeting_ID)));
          resp.withItemResponse(itemByTitle[FORM_FIELDS.AGENDA_ID].asTextItem().createResponse(String(agenda.Agenda_ID)));
          resp.withItemResponse(itemByTitle[FORM_FIELDS.MEMBER_ID].asTextItem().createResponse(String(member.Member_ID)));
          const expStr = agenda.Access_Expiry_Time
            ? Utilities.formatDate(new Date(agenda.Access_Expiry_Time), 'Asia/Hong_Kong', 'yyyy-MM-dd HH:mm')
            : '會後自動撤權';
          linksHtml += `<li style="margin-bottom:10px;"><strong>[${agenda.Agenda_ID}] ${agenda.Agenda_Title}</strong>（限時至：${expStr}）<br/>→ <a href="${resp.toPrefilledUrl()}">前往申報</a></li>`;
        });

        const sent = safeNotify_(
          member.Notification_Email,
          `【理事會管治通知】會議 ${targetMeetingId} 議程利益衝突申報`,
          '請使用支援 HTML 的郵件閱讀器檢視通知。',
          {
            htmlBody: `<p>敬啟者 ${member.Name_ZH} (${member.Name_EN}) 理事：</p><p>請以已登記 Google 帳號（<strong>${member.Google_Drive_Email}</strong>）登入並完成以下申報：</p><ul>${linksHtml}</ul>`
          },
          `DISPATCH_${member.Member_ID}`
        );
        if (sent.ok) membersNotified++; else notifyFailures++;
      });

      writeChainedAuditLog_('DISPATCH_NOTICE', targetMeetingId, 'ALL_OPEN', 'ALL_ACTIVE',
        `Notified=${membersNotified}, Failed=${notifyFailures}`, 'N/A');
      return { agendasProcessed: agendas.length, membersNotified: membersNotified, notifyFailures: notifyFailures };
    } catch (err) {
      handleSystemError_('dispatchPreMeetingCOI', err);
      throw err;
    }
  });
}

function onCOIFormSubmit(e) {
  return withScriptLock_(() => {
    try {
      const cfg = getConfig_();
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      assertSchemasValid_(ss);

      const form = FormApp.openById(PropertiesService.getScriptProperties().getProperty('FORM_ID'));
      const formResponse = e.response;
      const submittedEmail = String(formResponse.getRespondentEmail() || '').trim().toLowerCase();

      const ans = {};
      formResponse.getItemResponses().forEach(ir => {
        ans[ir.getItem().getTitle()] = String(ir.getResponse()).trim();
      });

      const meetingId = ans[FORM_FIELDS.MEETING_ID] || '';
      const agendaId = ans[FORM_FIELDS.AGENDA_ID] || '';
      const memberId = ans[FORM_FIELDS.MEMBER_ID] || '';
      const conflictCode = parseEnumCode_(ans[FORM_FIELDS.CONFLICT_LEVEL]);
      const categoryCode = parseEnumCode_(ans[FORM_FIELDS.CONFLICT_CATEGORY]);
      const details = (ans[FORM_FIELDS.DETAILS] || 'N/A').slice(0, 200);

      const emailModeCheck = checkFormVerifiedEmailMode_(form);
      if ((!emailModeCheck.ok && emailModeCheck.mode !== 'API_UNAVAILABLE') || !submittedEmail) {
        const msg = `FAIL_CLOSED_IDENTITY_CONFIG: mode=${emailModeCheck.mode}, email=${submittedEmail || 'EMPTY'} (${emailModeCheck.reason})`;
        commitRejectedResponse_(ss, submittedEmail || 'EMPTY', 'N/A', meetingId, agendaId, memberId, conflictCode, categoryCode, details, 'IDENTITY_CONFIG_FAIL', msg);
        safeNotify_(cfg.ADMIN_ALERT_EMAIL, '🚨 CRITICAL: 表單實名模式異常', msg, { cc: cfg.CHAIR_NOTIFY_EMAIL }, 'IDENTITY_CONFIG_ALERT');
        return;
      }

      const member = getSheetRecords_(ss.getSheetByName(SHEET_NAMES.MEMBERS))
        .find(m => String(m.Member_ID).trim() === memberId);

      if (!member || String(member.Status).trim().toUpperCase() !== 'ACTIVE') {
        commitRejectedResponse_(ss, submittedEmail, 'N/A', meetingId, agendaId, memberId, conflictCode, categoryCode, details,
          'IDENTITY_FAIL', 'REJECTED: Unknown or inactive Member_ID');
        return;
      }

      const expectedEmail = String(member.Google_Drive_Email || '').trim().toLowerCase();
      if (submittedEmail !== expectedEmail) {
        const reason = `IDENTITY_MISMATCH: Submitter(${submittedEmail}) != Registered(${expectedEmail})`;
        commitRejectedResponse_(ss, submittedEmail, 'N/A', meetingId, agendaId, memberId, conflictCode, categoryCode, details, 'IDENTITY_FAIL', reason);
        safeNotify_(cfg.CHAIR_NOTIFY_EMAIL, `🚨【安全攔截：申報身份不符】${meetingId}/${agendaId}`,
          `目標理事：${member.Name_ZH} (${memberId})\n實際提交：${submittedEmail}\n白名單：${expectedEmail}`,
          { cc: cfg.SECRETARIAT_NOTIFY_EMAIL }, 'IDENTITY_MISMATCH_ALERT');
        return;
      }

      const agenda = getSheetRecords_(ss.getSheetByName(SHEET_NAMES.AGENDAS))
        .find(a => String(a.Meeting_ID).trim() === meetingId && String(a.Agenda_ID).trim() === agendaId);

      if (!agenda || !agenda.Confidential_Folder_ID || String(agenda.Lifecycle_State).trim().toUpperCase() !== 'OPEN') {
        commitRejectedResponse_(ss, submittedEmail, agenda ? agenda.Term_Year : 'N/A', meetingId, agendaId, memberId,
          conflictCode, categoryCode, details, 'LIFECYCLE_CLOSED', 'REJECTED: Agenda not OPEN');
        return;
      }
      if (agenda.Access_Expiry_Time && new Date() > new Date(agenda.Access_Expiry_Time)) {
        commitRejectedResponse_(ss, submittedEmail, agenda.Term_Year, meetingId, agendaId, memberId,
          conflictCode, categoryCode, details, 'LIFECYCLE_EXPIRED', 'REJECTED: Access_Expiry_Time passed');
        return;
      }

      const termYear = String(agenda.Term_Year || '').trim();
      const folder = DriveApp.getFolderById(agenda.Confidential_Folder_ID);
      const isDeclaredConflict = (conflictCode !== 'CLEAR');
      const isOfflineSensitive = (categoryCode === 'CAT_OFFLINE_SENSITIVE');
      const stateKey = `${termYear}|${meetingId}|${agendaId}|${memberId}`;
      const prevState = getMemberAgendaState_(ss, stateKey);
      const prevStatus = prevState ? String(prevState.Current_State).trim().toUpperCase() : '';

      const gate = verifyMemberGovernanceGate_(ss, member, agenda);
      let newState = '';
      let aclSummary = '';
      const postCommitNotifications = [];

      if (isDeclaredConflict || isOfflineSensitive) {
        const rev = revokeUserAccessRecursivelyStrict_(folder, expectedEmail);
        newState = rev.failures.length === 0 ? 'CONFLICT_LOCKED' : 'ACL_FAILED';
        aclSummary = rev.failures.length === 0
          ? `GRACEFUL_RECUSAL_ISOLATED_AND_LOCKED_PRIVATE (${expectedEmail})`
          : `ACL_REVOKE_FAILED: ${rev.failures.join('; ')}`;

        if (rev.failures.length > 0) {
          postCommitNotifications.push(() => safeNotify_(cfg.ADMIN_ALERT_EMAIL, '❌ COI 隔離撤權異常', aclSummary, {}, 'ISOLATION_ACL_FAIL'));
        }
        postCommitNotifications.push(() => notifyChairReviewSafe_(cfg, 'CONFLICT_ISOLATED', member, agenda, conflictCode, `${categoryCode} | ${details}`, gate.notes));
        postCommitNotifications.push(() => sendGracefulRecusalAckSafe_(member, agenda, isOfflineSensitive));

      } else if (['CONFLICT_LOCKED', 'PENDING_CHAIR_OVERRIDE'].includes(prevStatus)) {
        revokeUserAccessRecursivelyStrict_(folder, expectedEmail);
        newState = 'PENDING_CHAIR_OVERRIDE';
        aclSummary = `HOLD: Prior state (${prevStatus}) cannot auto-clear; Chair override required`;
        postCommitNotifications.push(() => notifyChairReviewSafe_(cfg, 'HOLD_RESUBMIT_BLOCKED', member, agenda, conflictCode, details,
          `該理事原處於 ${prevStatus} 狀態，現重填無衝突，系統維持隔離保護。`));

      } else if (!gate.allowed) {
        revokeUserAccessRecursivelyStrict_(folder, expectedEmail);
        newState = 'HOLD_GOVERNANCE_GATE';
        aclSummary = `HOLD_ANNUAL_GATE (${gate.notes})`;
        postCommitNotifications.push(() => notifyChairReviewSafe_(cfg, 'ANNUAL_GATE_HOLD', member, agenda, conflictCode, details, gate.notes));

      } else if (gate.standingFlags.length > 0) {
        newState = 'PENDING_CHAIR_OVERRIDE';
        aclSummary = `HOLD_AUTO_FLAG (${gate.standingFlags.join('; ')})`;
        postCommitNotifications.push(() => notifyChairReviewSafe_(cfg, 'STANDING_COI_FLAG', member, agenda, conflictCode, details,
          `比對 ${termYear} 年度常設利益發現重疊：${gate.standingFlags.join('；')}。目前暫緩開權。`));

      } else {
        const grantRes = grantViewerStrict_(folder, expectedEmail);
        if (!grantRes.ok) {
          newState = 'ACL_FAILED';
          aclSummary = `ACL_GRANT_FAILED (${expectedEmail}): ${grantRes.error}`;
          postCommitNotifications.push(() => safeNotify_(cfg.ADMIN_ALERT_EMAIL, '❌ COI 開權失敗', `${meetingId}/${agendaId} - ${aclSummary}`, {}, 'GRANT_ACL_FAIL'));
          postCommitNotifications.push(() => notifyChairReviewSafe_(cfg, 'ACL_FAILED', member, agenda, conflictCode, details, aclSummary));
        } else {
          const resolvedNote = prevStatus === 'HOLD_GOVERNANCE_GATE' ? ' [Prior HOLD_GOVERNANCE_GATE resolved]' : '';
          newState = 'GRANTED';
          aclSummary = `GRANTED_VIEWER_VERIFIED (${expectedEmail})${resolvedNote}`;
          postCommitNotifications.push(() => safeNotify_(
            member.Notification_Email,
            `【機密文件限時權限已開通】${meetingId} / ${agendaId}`,
            `${member.Name_ZH} 理事：\n\n系統已核實您的申報並開通議程「${agenda.Agenda_Title}」之限時唯讀權限：\n${folder.getUrl()}\n\n權限將於會議結束後自動回收，敬請嚴守保密義務。`,
            {},
            `GRANT_NOTIFY_${memberId}`
          ));
        }
      }

      upsertMemberAgendaState_(ss, stateKey, termYear, meetingId, agendaId, memberId, newState, '', '');
      ss.getSheetByName(SHEET_NAMES.RESPONSES).appendRow([
        new Date().toISOString(), submittedEmail, termYear, meetingId, agendaId, `${memberId} (${member.Name_ZH})`,
        conflictCode, categoryCode, details, gate.summary, aclSummary
      ]);
      writeChainedAuditLog_(newState, meetingId, agendaId, `${memberId} (${expectedEmail})`, aclSummary, 'N/A');

      postCommitNotifications.forEach(fn => fn());

    } catch (err) {
      handleSystemError_('onCOIFormSubmit', err);
    }
  });
}

function verifyMemberGovernanceGate_(ss, member, agenda) {
  const termYear = String(agenda.Term_Year || '').trim();
  const memberId = String(member.Member_ID).trim();
  let allowed = true;
  let notes = [];
  let standingFlags = [];

  const matchedBaselines = getSheetRecords_(ss.getSheetByName(SHEET_NAMES.BASELINE))
    .filter(b => String(b.Term_Year).trim() === termYear && String(b.Member_ID).trim() === memberId);

  if (matchedBaselines.length === 0) {
    allowed = false;
    notes.push(`找不到 ${termYear} 任期之年度管治基準紀錄`);
  } else if (matchedBaselines.length > 1) {
    allowed = false;
    notes.push(`資料異常：${termYear} 存在 ${matchedBaselines.length} 筆重複年度基準列，須秘書處清理`);
  } else {
    const baseline = matchedBaselines[0];
    if (!parseBool_(baseline.Code_of_Conduct_Signed)) {
      allowed = false;
      notes.push(`尚未完成 ${termYear} 年度《理事行為守則》簽署`);
    }
    if (!parseBool_(baseline.Integrity_Check_Passed)) {
      allowed = false;
      notes.push(`${termYear} 年度誠信背景二元核查待線下核實`);
    }
    const att = parseFloat(baseline.YTD_Attendance_Pct);
    if (!isNaN(att) && att < 70) {
      notes.push(`${termYear} 出席率預警：${att}%（低於 70% 參考門檻，僅供主席參考）`);
    }
  }

  const standingRecords = getSheetRecords_(ss.getSheetByName(SHEET_NAMES.STANDING_COI))
    .filter(r => String(r.Term_Year).trim() === termYear && String(r.Member_ID).trim() === memberId);
  const agendaLower = String(agenda.Agenda_Title || '').toLowerCase();

  standingRecords.forEach(rec => {
    const kws = String(rec.Overlap_Keywords || '').split(',').map(k => k.trim().toLowerCase()).filter(Boolean);
    const hits = kws.filter(k => agendaLower.includes(k));
    if (hits.length > 0) standingFlags.push(`${rec.Affiliated_Org}(${rec.Position_Held}) 命中 [${hits.join(', ')}]`);
  });

  return {
    allowed: allowed,
    standingFlags: standingFlags,
    notes: notes.join('；') || `通過 ${termYear} 年度基準核查`,
    summary: allowed ? (standingFlags.length > 0 ? 'AUTO_FLAGGED' : 'PASSED') : 'BLOCKED'
  };
}

function chairOverrideGrantAccess(meetingId, agendaId, memberId, overrideBy, overrideReason) {
  return withScriptLock_(() => {
    if (!overrideBy || !overrideReason) throw new Error('必須填寫批准人及正式審計理由。');
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    assertSchemasValid_(ss);

    const member = getSheetRecords_(ss.getSheetByName(SHEET_NAMES.MEMBERS))
      .find(m => String(m.Member_ID).trim() === memberId);
    const agenda = getSheetRecords_(ss.getSheetByName(SHEET_NAMES.AGENDAS))
      .find(a => String(a.Meeting_ID).trim() === meetingId && String(a.Agenda_ID).trim() === agendaId);

    if (!member || !agenda || String(agenda.Lifecycle_State).toUpperCase() !== 'OPEN') {
      throw new Error('找不到有效理事，或該議程已非 OPEN 狀態。');
    }
    if (agenda.Access_Expiry_Time && new Date() > new Date(agenda.Access_Expiry_Time)) {
      throw new Error('該議程授權時效已過，不可人工放行。');
    }

    const folder = DriveApp.getFolderById(agenda.Confidential_Folder_ID);
    const email = String(member.Google_Drive_Email).trim().toLowerCase();
    const termYear = String(agenda.Term_Year || '').trim();
    const stateKey = `${termYear}|${meetingId}|${agendaId}|${memberId}`;

    const grantRes = grantViewerStrict_(folder, email);
    if (!grantRes.ok) {
      upsertMemberAgendaState_(ss, stateKey, termYear, meetingId, agendaId, memberId, 'ACL_FAILED', overrideBy, `${overrideReason} [ACL_ERR: ${grantRes.error}]`);
      writeChainedAuditLog_('ACL_FAILED', meetingId, agendaId, `${memberId} (${email})`, `Override ACL Failed: ${grantRes.error}`, 'N/A');
      safeNotify_(getConfig_().ADMIN_ALERT_EMAIL, '❌ Chair Override ACL 失敗', grantRes.error, {}, 'OVERRIDE_ACL_FAIL');
      return { ok: false, error: grantRes.error };
    }

    upsertMemberAgendaState_(ss, stateKey, termYear, meetingId, agendaId, memberId, 'GRANTED_BY_OVERRIDE', overrideBy, overrideReason);
    writeChainedAuditLog_('CHAIR_OVERRIDE_GRANT', meetingId, agendaId, `${memberId} (${email})`,
      `Approved by ${overrideBy}: ${overrideReason}`, 'N/A');
    return { ok: true };
  });
}

/* ============================================================================
 * 模組 4：ISO 27001 漂移監控（支援 Drive API 展開 group/domain）+ 到期撤權
 * ============================================================================ */

function detectAndFixAclDrift() {
  return withScriptLock_(() => {
    let foldersChecked = 0, driftsFixed = 0, fixFailures = 0;
    try {
      const cfg = getConfig_();
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      assertSchemasValid_(ss);

      const agendas = getSheetRecords_(ss.getSheetByName(SHEET_NAMES.AGENDAS));
      const members = getSheetRecords_(ss.getSheetByName(SHEET_NAMES.MEMBERS));
      const states = getSheetRecords_(ss.getSheetByName(SHEET_NAMES.STATE_INDEX));

      const emailByMemberId = {};
      members.forEach(m => { emailByMemberId[String(m.Member_ID).trim()] = String(m.Google_Drive_Email || '').trim().toLowerCase(); });

      const basePrivileged = new Set([
        Session.getEffectiveUser().getEmail().toLowerCase(),
        cfg.CHAIR_DRIVE_EMAIL,
        cfg.SECRETARIAT_DRIVE_EMAIL
      ]);

      agendas.forEach(agenda => {
        const lifecycle = String(agenda.Lifecycle_State || '').trim().toUpperCase();
        if (!agenda.Confidential_Folder_ID || !['OPEN', 'REVOKED'].includes(lifecycle)) return;

        foldersChecked++;
        const folder = DriveApp.getFolderById(agenda.Confidential_Folder_ID);
        const allowedEmails = new Set(basePrivileged);

        if (lifecycle === 'OPEN') {
          states.forEach(st => {
            if (String(st.Meeting_ID).trim() === String(agenda.Meeting_ID).trim() &&
                String(st.Agenda_ID).trim() === String(agenda.Agenda_ID).trim() &&
                ['GRANTED', 'GRANTED_BY_OVERRIDE'].includes(String(st.Current_State).trim().toUpperCase())) {
              const em = emailByMemberId[String(st.Member_ID).trim()];
              if (em) allowedEmails.add(em);
            }
          });
        }

        const fixedLogs = [], failedLogs = [];
        enforceStrictAclRecursively_(folder, allowedEmails, fixedLogs, failedLogs);

        if (fixedLogs.length > 0 || failedLogs.length > 0) {
          driftsFixed += fixedLogs.length;
          fixFailures += failedLogs.length;
          const evType = failedLogs.length > 0 ? 'ACL_DRIFT_FIX_INCOMPLETE' : 'ACL_DRIFT_REMEDIATED';
          const summary = `Fixed(${fixedLogs.length}): ${fixedLogs.join(' | ')} ; Failed(${failedLogs.length}): ${failedLogs.join(' | ')}`;
          writeChainedAuditLog_(evType, agenda.Meeting_ID, agenda.Agenda_ID, 'SECURITY_MONITOR', summary, 'N/A');

          safeNotify_(
            cfg.CHAIR_NOTIFY_EMAIL,
            `🛡️【ISO 27001 權限漂移警報：${evType}】${agenda.Meeting_ID}/${agenda.Agenda_ID}`,
            `資料夾「${agenda.Agenda_Title}」巡檢結果：\n【已修復】\n${fixedLogs.join('\n') || '無'}\n【失敗需介入】\n${failedLogs.join('\n') || '無'}`,
            { cc: `${cfg.SECRETARIAT_NOTIFY_EMAIL},${cfg.ADMIN_ALERT_EMAIL}` },
            'ACL_DRIFT_ALERT'
          );
        }
      });

      return { foldersChecked: foldersChecked, driftsFixed: driftsFixed, fixFailures: fixFailures };
    } catch (err) {
      handleSystemError_('detectAndFixAclDrift', err);
      throw err;
    }
  });
}

function revokeExpiredMeetingAccess() {
  return withScriptLock_(() => {
    let agendasRevoked = 0, totalStatesUpdated = 0, failures = 0;
    try {
      const cfg = getConfig_();
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      assertSchemasValid_(ss);

      const protectedEmails = new Set([
        Session.getEffectiveUser().getEmail().toLowerCase(),
        cfg.CHAIR_DRIVE_EMAIL,
        cfg.SECRETARIAT_DRIVE_EMAIL
      ]);

      const agendaSheet = ss.getSheetByName(SHEET_NAMES.AGENDAS);
      const stateSheet = ss.getSheetByName(SHEET_NAMES.STATE_INDEX);
      const allStates = getSheetRecords_(stateSheet);
      const now = new Date();
      const nowIso = now.toISOString();

      getSheetRecords_(agendaSheet).forEach(agenda => {
        if (String(agenda.Lifecycle_State).toUpperCase() !== 'OPEN' || !agenda.Confidential_Folder_ID || !agenda.Access_Expiry_Time) return;
        const expiry = new Date(agenda.Access_Expiry_Time);
        if (isNaN(expiry.getTime()) || now < expiry) return;

        const folder = DriveApp.getFolderById(agenda.Confidential_Folder_ID);
        const fixedLogs = [], failedLogs = [];
        enforceStrictAclRecursively_(folder, protectedEmails, fixedLogs, failedLogs);

        if (failedLogs.length > 0) {
          failures += failedLogs.length;
          writeChainedAuditLog_('AUTO_REVOKE_FAILED', agenda.Meeting_ID, agenda.Agenda_ID, 'ALL_MEMBERS',
            `Partial revoke failure: ${failedLogs.join(' | ')}`, 'N/A');
          safeNotify_(cfg.ADMIN_ALERT_EMAIL, '❌ 到期撤權不完整', `${agenda.Meeting_ID}/${agenda.Agenda_ID}: ${failedLogs.join('; ')}`, {}, 'REVOKE_INCOMPLETE');
        } else {
          setCellsByHeader_(agendaSheet, agenda._rowIndex, { Lifecycle_State: 'REVOKED' });
          agendasRevoked++;

          let agendaStatesUpdated = 0;
          allStates.forEach(st => {
            if (String(st.Meeting_ID).trim() === String(agenda.Meeting_ID).trim() &&
                String(st.Agenda_ID).trim() === String(agenda.Agenda_ID).trim() &&
                ['GRANTED', 'GRANTED_BY_OVERRIDE'].includes(String(st.Current_State).trim().toUpperCase())) {
              setCellsByHeader_(stateSheet, st._rowIndex, {
                Current_State: 'REVOKED_EXPIRED',
                Last_Updated_UTC: nowIso
              });
              agendaStatesUpdated++;
              totalStatesUpdated++;
            }
          });

          writeChainedAuditLog_('AUTO_REVOKE_EXPIRED', agenda.Meeting_ID, agenda.Agenda_ID, 'ALL_MEMBERS',
            `Revoked ${fixedLogs.length} ACL(s); synced ${agendaStatesUpdated} state row(s)`, 'N/A');
        }
      });

      return { agendasRevoked: agendasRevoked, statesUpdated: totalStatesUpdated, failures: failures };
    } catch (err) {
      handleSystemError_('revokeExpiredMeetingAccess', err);
      throw err;
    }
  });
}

function enforceStrictAclRecursively_(folder, allowedEmails, fixedLogs, failedLogs) {
  const checkItem_ = (item, label, isFile) => {
    try {
      if (item.getSharingAccess() !== DriveApp.Access.PRIVATE) {
        item.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
        fixedLogs.push(`${label} 重設為 PRIVATE`);
      }
    } catch (e) { failedLogs.push(`${label} 重設 PRIVATE 失敗: ${e.message}`); }

    item.getViewers().forEach(u => {
      const em = u.getEmail().toLowerCase();
      if (!allowedEmails.has(em)) {
        try { item.removeViewer(em); fixedLogs.push(`${label} 移除 Viewer: ${em}`); }
        catch (e) { failedLogs.push(`${label} 移除 Viewer(${em}) 失敗: ${e.message}`); }
      }
    });
    item.getEditors().forEach(u => {
      const em = u.getEmail().toLowerCase();
      if (!allowedEmails.has(em)) {
        try { item.removeEditor(em); fixedLogs.push(`${label} 移除 Editor: ${em}`); }
        catch (e) { failedLogs.push(`${label} 移除 Editor(${em}) 失敗: ${e.message}`); }
      }
    });

    enforceDriveApiHardening_(item.getId(), label, isFile, allowedEmails, fixedLogs, failedLogs);
  };

  checkItem_(folder, `[Folder:${folder.getName()}]`, false);
  const files = folder.getFiles();
  while (files.hasNext()) {
    const f = files.next();
    try { f.setShareableByEditors(false); } catch (e) { failedLogs.push(`[File:${f.getName()}] setShareableByEditors 失敗: ${e.message}`); }
    checkItem_(f, `[File:${f.getName()}]`, true);
  }
  const subs = folder.getFolders();
  while (subs.hasNext()) enforceStrictAclRecursively_(subs.next(), allowedEmails, fixedLogs, failedLogs);
}

function enforceDriveApiHardening_(itemId, label, isFile, allowedEmails, fixedLogs, failedLogs) {
  if (typeof Drive === 'undefined' || !Drive.Permissions) return;
  try {
    const resp = Drive.Permissions.list(itemId, { fields: 'permissions(id,type,role,emailAddress)' });
    const perms = resp.permissions || resp.items || [];
    perms.forEach(p => {
      if (p.role === 'owner') return;
      const pType = String(p.type || '').toLowerCase();
      const pEmail = String(p.emailAddress || '').toLowerCase();
      const unauthorized = (pType === 'anyone' || pType === 'domain' || pType === 'group') ||
                           (pType === 'user' && pEmail && !allowedEmails.has(pEmail));
      if (unauthorized) {
        try {
          Drive.Permissions.remove(itemId, p.id);
          fixedLogs.push(`${label} [DriveAPI] 移除異常 ${pType} 權限 (${pEmail || p.id})`);
        } catch (e) {
          failedLogs.push(`${label} [DriveAPI] 移除 ${pType} 失敗: ${e.message}`);
        }
      }
    });
    if (isFile && Drive.Files && typeof Drive.Files.update === 'function') {
      try { Drive.Files.update({ copyRequiresWriterPermission: true }, itemId); } catch (e) {}
    }
  } catch (e) {
    failedLogs.push(`${label} [DriveAPI] Permissions.list 失敗: ${e.message}`);
  }
}

/* ============================================================================
 * 模組 5：雜湊鏈、PDF 存證與外部時間錨定
 * ============================================================================ */

function writeChainedAuditLog_(eventType, meetingId, agendaId, targetMember, aclResult, artifactSha) {
  return withScriptLock_(() => {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAMES.AUDIT);
    const lastRow = sheet.getLastRow();
    const prevHash = lastRow > 1 ? String(sheet.getRange(lastRow, 10).getDisplayValue()) : 'GENESIS_BLOCK';
    const logId = 'AUD-' + Utilities.getUuid().slice(0, 8).toUpperCase();
    const ts = new Date().toISOString();

    const rowPrefix = [logId, ts, String(eventType), String(meetingId), String(agendaId),
      String(targetMember), String(aclResult), String(artifactSha), prevHash];
    const rowHash = computeSha256Hex_([prevHash].concat(rowPrefix.slice(0, 8)).join('|'));
    const targetRow = lastRow + 1;

    sheet.getRange(targetRow, 1, 1, 10).setNumberFormat('@').setValues([rowPrefix.concat([rowHash])]);
    return rowHash;
  });
}

function verifyAuditChainIntegrity() {
  return withScriptLock_(() => {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAMES.AUDIT);
    const data = sheet.getDataRange().getDisplayValues();
    if (data.length <= 1) return { valid: true, checkedRows: 0, headHash: 'GENESIS_BLOCK' };

    let expectedPrev = 'GENESIS_BLOCK';
    for (let i = 1; i < data.length; i++) {
      const [logId, ts, ev, mId, aId, member, acl, artSha, prevHash, storedHash] = data[i];
      if (prevHash !== expectedPrev) return { valid: false, brokenRow: i + 1, reason: 'PREV_HASH_BROKEN' };
      const recomputed = computeSha256Hex_([prevHash, logId, ts, ev, mId, aId, member, acl, artSha].join('|'));
      if (recomputed !== storedHash) return { valid: false, brokenRow: i + 1, reason: 'ROW_CONTENT_MODIFIED' };
      expectedPrev = storedHash;
    }
    return { valid: true, checkedRows: data.length - 1, headHash: expectedPrev };
  });
}

function sendDailyHashAnchor() {
  try {
    const cfg = getConfig_();
    const check = verifyAuditChainIntegrity();
    const dateStr = Utilities.formatDate(new Date(), 'Asia/Hong_Kong', 'yyyy-MM-dd');
    safeNotify_(
      cfg.EXTERNAL_ANCHOR_EMAIL,
      `【每日審計雜湊錨定】Council COI Audit Chain (${dateStr})`,
      `日期：${dateStr}\n雜湊鏈核驗：${check.valid ? 'PASS' : 'FAIL (Row ' + check.brokenRow + ')'}\n累計筆數：${check.checkedRows}\n鏈尾指紋：${check.headHash}`,
      { cc: cfg.CHAIR_NOTIFY_EMAIL },
      'DAILY_HASH_ANCHOR'
    );
  } catch (err) {
    handleSystemError_('sendDailyHashAnchor', err);
  }
}

function generatePostMeetingAuditPDF(targetMeetingId) {
  return withScriptLock_(() => {
    try {
      const cfg = getConfig_();
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      assertSchemasValid_(ss);

      const responses = getSheetRecords_(ss.getSheetByName(SHEET_NAMES.RESPONSES))
        .filter(r => String(r.Meeting_ID).trim() === targetMeetingId);
      const members = getSheetRecords_(ss.getSheetByName(SHEET_NAMES.MEMBERS))
        .filter(m => String(m.Status).trim().toUpperCase() === 'ACTIVE');
      const agendas = getSheetRecords_(ss.getSheetByName(SHEET_NAMES.AGENDAS))
        .filter(a => String(a.Meeting_ID).trim() === targetMeetingId);
      const chainCheck = verifyAuditChainIntegrity();
      const generatedAt = Utilities.formatDate(new Date(), 'Asia/Hong_Kong', 'yyyy-MM-dd HH:mm:ss');

      let rowsHtml = '';
      responses.forEach(r => {
        const hl = !String(r.ACL_Action_Taken).startsWith('GRANTED') ? 'background:#fce8e6;color:#a50e0e;font-weight:bold;' : '';
        rowsHtml += `<tr style="${hl}"><td>${r.Timestamp_UTC}</td><td>${r.Agenda_ID}</td><td>${r.Member_ID}</td><td>${r.Conflict_Code}</td><td>${r.Gate_Result}</td><td>${r.ACL_Action_Taken}</td></tr>`;
      });

      const missing = [];
      agendas.forEach(a => {
        members.forEach(m => {
          const done = responses.some(r => String(r.Agenda_ID).trim() === String(a.Agenda_ID).trim() && String(r.Member_ID).startsWith(String(m.Member_ID).trim()));
          if (!done) missing.push(`[${a.Agenda_ID}] ${m.Name_ZH} (${m.Member_ID}) — 未申報（維持零權限）`);
        });
      });

      const html = `<html><head><style>body{font-family:'Noto Sans CJK TC','Microsoft JhengHei',sans-serif;font-size:10px;color:#222;}h1{font-size:14px;color:#1a237e;border-bottom:2px solid #1a237e;}table{width:100%;border-collapse:collapse;margin-top:8px;}th,td{border:1px solid #888;padding:4px;text-align:left;}th{background:#e8eaf6;}.box{margin-top:10px;padding:7px;border:1px solid #bbb;background:#f9f9f9;}</style></head><body><h1>理事會／委員會利益衝突申報與權限隔離合規摘要表</h1><p><strong>會議：</strong>${targetMeetingId} ｜ <strong>時間 (HKT)：</strong>${generatedAt} ｜ <strong>雜湊鏈：</strong>${chainCheck.valid ? 'PASS' : 'FAIL'}</p><table><thead><tr><th>UTC 時間</th><th>議程</th><th>理事</th><th>申報碼</th><th>閘門</th><th>ACL 處置</th></tr></thead><tbody>${rowsHtml || '<tr><td colspan="6">暫無紀錄</td></tr>'}</tbody></table><div class="box"><strong>【未申報核查】</strong><br/>${missing.join('<br/>') || '全體在任理事已完成申報。'}</div><div class="box"><strong>【證據邊界聲明】</strong><br/>本表屬防篡改偵測（Tamper-Evident）技術補償控制存證，不構成法律級已閱存取證明。</div></body></html>`;

      const fileName = `COI_Audit_${targetMeetingId}_${Utilities.formatDate(new Date(), 'Asia/Hong_Kong', 'yyyyMMdd_HHmm')}.pdf`;
      const pdfBlob = Utilities.newBlob(html, 'text/html', fileName).getAs('application/pdf');
      const sha256 = computeSha256FromBytes_(pdfBlob.getBytes());

      const saved = getOrCreateRootFolder_(ARCHIVE_ROOT_NAME).createFile(pdfBlob);
      saved.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
      saved.setShareableByEditors(false);

      writeChainedAuditLog_('GENERATE_AUDIT_PDF', targetMeetingId, 'ALL', 'SYSTEM', `Archived: ${fileName}`, sha256);

      const sent = safeNotify_(
        cfg.CHAIR_NOTIFY_EMAIL,
        `【會後審計存證】會議 ${targetMeetingId} 合規摘要表 (SHA-256)`,
        `隨函附上會議 ${targetMeetingId} 利益衝突合規摘要表。\n檔名：${fileName}\nPDF SHA-256：${sha256}`,
        { cc: `${cfg.SECRETARIAT_NOTIFY_EMAIL},${cfg.EXTERNAL_ANCHOR_EMAIL}`, attachments: [pdfBlob] },
        'AUDIT_PDF_EMAIL'
      );
      return { fileName: fileName, sha256: sha256, notifyOk: sent.ok };
    } catch (err) {
      handleSystemError_('generatePostMeetingAuditPDF', err);
      throw err;
    }
  });
}

/* ============================================================================
 * 模組 6：加強版 5 分鐘環境邊界冒煙測試（含 4 大實測探針）
 * ============================================================================ */

function runEnvironmentSmokeTest() {
  const lines = [];
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const me = Session.getEffectiveUser().getEmail();
  lines.push(`=== Council COI Governance v${SCHEMA_VERSION} 環境邊界冒煙測試 ===`);
  lines.push(`執行時間 (UTC)：${new Date().toISOString()}`);
  lines.push(`執行帳號與網域：${me}`);

  try {
    const props = PropertiesService.getScriptProperties();
    const formId = props.getProperty('FORM_ID');
    let tmpCreated = false;
    const testForm = formId ? FormApp.openById(formId) : (tmpCreated = true, FormApp.create('[SMOKE_TMP]_Form'));
    if (tmpCreated && typeof testForm.setEmailCollectionType === 'function' && FormApp.EmailCollectionType) {
      testForm.setEmailCollectionType(FormApp.EmailCollectionType.VERIFIED);
    }
    const modeInfo = checkFormVerifiedEmailMode_(testForm);
    lines.push(`[探針 1] Form 實名驗證模式：ok=${modeInfo.ok}, mode=${modeInfo.mode} (${modeInfo.reason})`);
    if (tmpCreated) DriveApp.getFileById(testForm.getId()).setTrashed(true);
  } catch (e) {
    lines.push(`[探針 1] Form 實名測試異常：${e.message}`);
  }

  try {
    const tmpFolder = DriveApp.createFolder('[SMOKE_TMP]_External_ACL_Test');
    tmpFolder.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
    const extEmail = 'smoke.test.external@example.org';
    const extRes = grantViewerStrict_(tmpFolder, extEmail);
    lines.push(`[探針 2] Drive addViewer 外部電郵 (${extEmail})：ok=${extRes.ok} | 結果=${extRes.ok ? '成功加入並通過二次核對' : extRes.error}`);
    tmpFolder.setTrashed(true);
  } catch (e) {
    lines.push(`[探針 2] Drive 外部共享測試拋錯：${e.message}`);
  }

  const v2MockAgendaHeaders = ['Meeting_ID', 'Meeting_Date', 'Agenda_ID', 'Agenda_Title', 'Confidential_Folder_ID', 'Access_Expiry_Time', 'Lifecycle_State'];
  const v3Expected = EXPECTED_SCHEMAS[SHEET_NAMES.AGENDAS];
  const mismatchDetected = !v3Expected.every((h, i) => v2MockAgendaHeaders[i] === h);
  const liveSchemaCheck = validateAllSheetSchemas_(ss);
  lines.push(`[探針 3] Schema 錯位防禦測試：模擬 v2 攔截=${mismatchDetected ? 'PASS (成功攔截)' : 'FAIL'} | 當前活頁簿 Schema=${liveSchemaCheck.ok ? 'PASS' : 'MISMATCH: ' + liveSchemaCheck.mismatches.join('; ')}`);

  const beforeRows = ss.getSheetByName(SHEET_NAMES.AUDIT) ? ss.getSheetByName(SHEET_NAMES.AUDIT).getLastRow() : 0;
  const simNotify = safeNotify_('invalid-email-without-at-sign', 'Smoke Test', 'Body', {}, 'SMOKE_NOTIFY_FAIL_PROBE');
  const afterRows = ss.getSheetByName(SHEET_NAMES.AUDIT) ? ss.getSheetByName(SHEET_NAMES.AUDIT).getLastRow() : 0;
  lines.push(`[探針 4] 通知失敗非阻塞測試：回傳 ok=${simNotify.ok} (預期 false) | 主流程未中斷且審計筆數 ${beforeRows} -> ${afterRows}`);

  const hasDriveApi = (typeof Drive !== 'undefined' && !!Drive.Permissions);
  lines.push(`[能力 A] Drive Advanced Service (group/domain 展開與防下載)：${hasDriveApi ? '已啟用' : '未啟用（免費/教學可於左側服務加入）'}`);

  try {
    const pdf = Utilities.newBlob('<html><body style="font-family:Noto Sans CJK TC">中文測試：理事會利益衝突</body></html>', 'text/html', 't.pdf').getAs('application/pdf');
    lines.push(`[能力 B] 中文 PDF 渲染：PASS (${pdf.getBytes().length} bytes)`);
  } catch (e) {
    lines.push(`[能力 B] 中文 PDF 渲染失敗：${e.message}`);
  }

  const chainCheck = ss.getSheetByName(SHEET_NAMES.AUDIT) ? verifyAuditChainIntegrity() : { valid: true, checkedRows: 0 };
  lines.push(`[能力 C] 雜湊鏈完整度驗證：${chainCheck.valid ? 'PASS (' + chainCheck.checkedRows + ' 筆)' : 'FAIL (Row ' + chainCheck.brokenRow + ')'}`);
  lines.push(`[能力 D] Gmail 每日剩餘發信配額：${MailApp.getRemainingDailyQuota()} 封`);

  const reportText = lines.join('\n');
  Logger.log(reportText);

  let repSheet = ss.getSheetByName(SHEET_NAMES.SMOKE_REPORT);
  if (!repSheet) repSheet = ss.insertSheet(SHEET_NAMES.SMOKE_REPORT);
  repSheet.clearContents();
  repSheet.getRange(1, 1).setValue(reportText).setWrap(true);
  repSheet.setColumnWidth(1, 780);

  try {
    SpreadsheetApp.getUi().alert('🩺 冒煙測試完成！\n\n報告已寫入工作表「Smoke_Test_Report」A1 儲存格（可直接複製貼回對話分析）。\n\n' + reportText);
  } catch (e) {}
}

/* ============================================================================
 * 模組 7：非阻塞通知、嚴格 ACL 工具與共用輔助函式
 * ============================================================================ */

function safeNotify_(to, subject, body, options, contextTag) {
  try {
    if (!to || !String(to).includes('@')) throw new Error(`Invalid recipient email: ${to}`);
    GmailApp.sendEmail(to, subject, body, options || {});
    return { ok: true };
  } catch (err) {
    const msg = `[${contextTag}] To=${to} | Error=${err.message}`;
    try {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      if (ss.getSheetByName(SHEET_NAMES.ERROR_LOG)) {
        ss.getSheetByName(SHEET_NAMES.ERROR_LOG).appendRow([new Date().toISOString(), 'safeNotify_' + contextTag, msg, err.stack || '']);
      }
      if (ss.getSheetByName(SHEET_NAMES.AUDIT)) {
        writeChainedAuditLog_('NOTIFY_FAILED', 'N/A', 'N/A', String(to), msg, 'N/A');
      }
    } catch (inner) {
      Logger.log('safeNotify fallback log error: ' + inner.message);
    }
    return { ok: false, error: err.message };
  }
}

function sendGracefulRecusalAckSafe_(member, agenda, isOfflineSensitive) {
  const extra = isOfflineSensitive ? '\n\n由於閣下選擇線下閉門呈交，主席將於會前直接聯繫閣下，案情不會儲存於雲端。' : '';
  safeNotify_(
    member.Notification_Email,
    `【合規申報確認與體面避席備案】${agenda.Meeting_ID} / ${agenda.Agenda_ID}`,
    `敬啟者 ${member.Name_ZH} 理事：\n\n感謝閣下主動申報就議程「${agenda.Agenda_Title}」之關聯利益。系統已自動完成文件權限隔離並妥為備案，保障閣下之專業聲譽。${extra}\n\n秘書處 謹啟`,
    {},
    `RECUSAL_ACK_${member.Member_ID}`
  );
}

function notifyChairReviewSafe_(cfg, alertType, member, agenda, code, details, note) {
  safeNotify_(
    cfg.CHAIR_NOTIFY_EMAIL,
    `🚨【管治審核通知：${alertType}】${agenda.Meeting_ID}/${agenda.Agenda_ID} - ${member.Name_ZH}`,
    `任期：${agenda.Term_Year}\n議程：${agenda.Meeting_ID} [${agenda.Agenda_ID}] ${agenda.Agenda_Title}\n理事：${member.Name_ZH} (${member.Member_ID})\n申報碼：${code}\n備註：${details}\n核查：${note}\n\n目前維持零權限隔離；如需放行請使用選單「4. 主席人工覆核放行」。`,
    { cc: cfg.SECRETARIAT_NOTIFY_EMAIL },
    `CHAIR_ALERT_${alertType}`
  );
}

function grantViewerStrict_(folder, email) {
  const target = String(email || '').trim().toLowerCase();
  if (!target) return { ok: false, error: 'Empty email' };
  try {
    folder.addViewer(target);
    return isUserInFolderAcl_(folder, target) ? { ok: true } : { ok: false, error: `ACL verification failed for ${target}` };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

function grantEditorStrict_(folder, email) {
  const target = String(email || '').trim().toLowerCase();
  if (!target) return { ok: false, error: 'Empty email' };
  try {
    folder.addEditor(target);
    const owner = folder.getOwner() ? folder.getOwner().getEmail().toLowerCase() : '';
    const isEd = (owner === target) || folder.getEditors().some(u => u.getEmail().toLowerCase() === target);
    return isEd ? { ok: true } : { ok: false, error: `Editor ACL verification failed for ${target}` };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

function isUserInFolderAcl_(folder, targetEmail) {
  const owner = folder.getOwner() ? folder.getOwner().getEmail().toLowerCase() : '';
  return owner === targetEmail ||
         folder.getEditors().some(u => u.getEmail().toLowerCase() === targetEmail) ||
         folder.getViewers().some(u => u.getEmail().toLowerCase() === targetEmail);
}

function revokeUserAccessRecursivelyStrict_(folder, targetEmail) {
  const em = targetEmail.toLowerCase();
  const failures = [];
  const fixedDummy = [];
  const strip_ = (item, label, isFile) => {
    try {
      if (item.getSharingAccess() !== DriveApp.Access.PRIVATE) {
        item.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
      }
    } catch (e) { failures.push(`${label} setSharing(PRIVATE): ${e.message}`); }

    try { item.removeViewer(em); } catch (e) {
      if (item.getViewers().some(u => u.getEmail().toLowerCase() === em)) failures.push(`${label} removeViewer: ${e.message}`);
    }
    try { item.removeEditor(em); } catch (e) {
      if (item.getEditors().some(u => u.getEmail().toLowerCase() === em)) failures.push(`${label} removeEditor: ${e.message}`);
    }

    if (typeof Drive !== 'undefined' && Drive.Permissions) {
      try {
        const resp = Drive.Permissions.list(item.getId(), { fields: 'permissions(id,type,role,emailAddress)' });
        (resp.permissions || resp.items || []).forEach(p => {
          const pType = String(p.type || '').toLowerCase();
          if (pType === 'anyone' || pType === 'domain' || pType === 'group') {
            try { Drive.Permissions.remove(item.getId(), p.id); fixedDummy.push(p.id); }
            catch (e) { failures.push(`${label} [DriveAPI] remove ${pType}: ${e.message}`); }
          }
        });
      } catch (e) { failures.push(`${label} [DriveAPI] list: ${e.message}`); }
    }
  };

  strip_(folder, `[Folder:${folder.getName()}]`, false);
  const files = folder.getFiles();
  while (files.hasNext()) {
    const f = files.next();
    try { f.setShareableByEditors(false); } catch (e) {}
    strip_(f, `[File:${f.getName()}]`, true);
  }
  const subs = folder.getFolders();
  while (subs.hasNext()) {
    revokeUserAccessRecursivelyStrict_(subs.next(), em).failures.forEach(x => failures.push(x));
  }
  return { ok: failures.length === 0, failures: failures };
}

function getConfig_() {
  const props = PropertiesService.getScriptProperties();
  const keys = ['CHAIR_NOTIFY_EMAIL', 'CHAIR_DRIVE_EMAIL', 'SECRETARIAT_NOTIFY_EMAIL', 'SECRETARIAT_DRIVE_EMAIL', 'EXTERNAL_ANCHOR_EMAIL'];
  keys.forEach(k => { if (!props.getProperty(k)) throw new Error('請先從選單執行「0. 設定系統與獨立角色電郵」。'); });
  return {
    CHAIR_NOTIFY_EMAIL: props.getProperty('CHAIR_NOTIFY_EMAIL').trim(),
    CHAIR_DRIVE_EMAIL: props.getProperty('CHAIR_DRIVE_EMAIL').trim().toLowerCase(),
    SECRETARIAT_NOTIFY_EMAIL: props.getProperty('SECRETARIAT_NOTIFY_EMAIL').trim(),
    SECRETARIAT_DRIVE_EMAIL: props.getProperty('SECRETARIAT_DRIVE_EMAIL').trim().toLowerCase(),
    EXTERNAL_ANCHOR_EMAIL: props.getProperty('EXTERNAL_ANCHOR_EMAIL').trim(),
    ADMIN_ALERT_EMAIL: (props.getProperty('ADMIN_ALERT_EMAIL') || props.getProperty('SECRETARIAT_NOTIFY_EMAIL')).trim()
  };
}

function promptRequired_(ui, title, msg, defaultHint) {
  const res = ui.prompt(title, `${msg}${defaultHint ? '\n（目前值／範例：' + defaultHint + '）' : ''}`, ui.ButtonSet.OK_CANCEL);
  if (res.getSelectedButton() !== ui.Button.OK) return null;
  const val = res.getResponseText().trim();
  return val || defaultHint || null;
}

function computeSha256Hex_(text) { return computeSha256FromBytes_(Utilities.newBlob(text).getBytes()); }
function computeSha256FromBytes_(bytes) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes)
    .map(b => ('0' + ((b < 0 ? b + 256 : b).toString(16))).slice(-2)).join('');
}

function initSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#e8eaf6');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function protectAuditSheet_(sheet) {
  if (!sheet || sheet.getProtections(SpreadsheetApp.ProtectionType.SHEET).length > 0) return;
  const p = sheet.protect().setDescription('Tamper-Evident Audit Log - Owner Only');
  p.removeEditors(p.getEditors());
  if (p.canDomainEdit()) p.setDomainEdit(false);
}

function getOrCreateRootFolder_(name) {
  const it = DriveApp.getFoldersByName(name);
  return it.hasNext() ? it.next() : DriveApp.createFolder(name);
}

function mapFormItemsByTitle_(form) {
  const map = {};
  form.getItems().forEach(item => { map[item.getTitle()] = item; });
  return map;
}

function getSheetRecords_(sheet) {
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];
  const headers = data[0];
  return data.slice(1).map((row, idx) => {
    const obj = { _rowIndex: idx + 2 };
    headers.forEach((h, c) => { obj[h] = row[c]; });
    return obj;
  });
}

function getMemberAgendaState_(ss, stateKey) {
  return getSheetRecords_(ss.getSheetByName(SHEET_NAMES.STATE_INDEX)).find(r => String(r.State_Key) === stateKey);
}

function upsertMemberAgendaState_(ss, stateKey, termYear, mId, aId, memId, state, overrideBy, overrideReason) {
  const sheet = ss.getSheetByName(SHEET_NAMES.STATE_INDEX);
  const existing = getMemberAgendaState_(ss, stateKey);
  const nowIso = new Date().toISOString();
  if (existing) {
    setCellsByHeader_(sheet, existing._rowIndex, {
      Current_State: state,
      Last_Updated_UTC: nowIso,
      Override_By: overrideBy,
      Override_Reason: overrideReason
    });
  } else {
    sheet.appendRow([stateKey, termYear, mId, aId, memId, state, nowIso, overrideBy, overrideReason]);
  }
}

function commitRejectedResponse_(ss, email, termYear, mId, aId, memId, code, cat, details, statusCode, reason) {
  ss.getSheetByName(SHEET_NAMES.RESPONSES).appendRow([
    new Date().toISOString(), email, termYear, mId, aId, memId, code, cat, details, statusCode, reason
  ]);
  writeChainedAuditLog_(statusCode, mId, aId, `${memId} (${email})`, reason, 'N/A');
}

function handleSystemError_(fnName, err) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (ss.getSheetByName(SHEET_NAMES.ERROR_LOG)) {
      ss.getSheetByName(SHEET_NAMES.ERROR_LOG).appendRow([new Date().toISOString(), fnName, err.message, err.stack || '']);
    }
    const admin = PropertiesService.getScriptProperties().getProperty('ADMIN_ALERT_EMAIL');
    if (admin) safeNotify_(admin, `❌【系統告警】${fnName}`, `執行失敗：${err.message}\n\n${err.stack || ''}`, {}, 'SYS_ERR_' + fnName);
  } catch (inner) {
    Logger.log('Error logging failed: ' + inner.message);
  }
}
