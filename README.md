# OrgDemo-CouncilCOI

**Language:** **English** | [繁體中文](./README.zh-HK.md)

### Council & Committee Conflict of Interest (COI) Governance Reference Implementation (Google Workspace)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Status: Reference Implementation](https://img.shields.io/badge/Status-Reference%20Implementation-1A365D.svg)](#)
[![Platform: Google Workspace](https://img.shields.io/badge/Platform-Google%20Workspace-34A853.svg)](#)
[![Engine: Apps Script v3.1.1](https://img.shields.io/badge/Script-Apps%20Script%20v3.1.1-4285F4.svg)](scripts/Code_v3_1_Hardened.gs)
[![AI Scope: Zero-AI Deterministic](https://img.shields.io/badge/AI%20Scope-Zero--AI%20Deterministic-0F172A.svg)](COMPLIANCE.md)

> **Interactive Browser Prototype (English):**  
> [https://jackylawck.github.io/OrgDemo-CouncilCOI/?lang=en](https://jackylawck.github.io/OrgDemo-CouncilCOI/?lang=en)  
> *Simulates verified identity gating, graceful recusal folder lockout, four-role segregation of duties (SoD), and browser-side SHA-256 tamper-evident chain verification.*

---

## 1. Purpose & Target Sector

Professional bodies, learned societies, trade associations, and charitable boards in Hong Kong routinely manage high-stakes committee decisions—such as qualification accreditation, disciplinary hearings, and vendor tender evaluations—with volunteer Council Members and lean secretariat teams.

`OrgDemo-CouncilCOI` is a **zero-license, auditable reference implementation** built natively on **Google Workspace** (Sheets, Forms, Drive, Gmail, and Apps Script). It demonstrates how organizations without dedicated commercial board-portal budgets can implement deterministic access gating, default-deny folder isolation, and tamper-evident audit trails using existing cloud tooling.

> **Important Scope Clarification:** This repository is an open-source **reference implementation and control-mapped prototype**, not a certified commercial software product. ISO standards certify organizational management systems and operating processes—not standalone scripts. See [`COMPLIANCE.md`](COMPLIANCE.md) and [`SECURITY.md`](SECURITY.md) for formal control boundaries and disclaimers.

---

## 2. Deterministic Five-Stage Governance Architecture

The system intentionally avoids probabilistic AI/ML models, relying strictly on deterministic rules, verified Google account identity checks, and mandatory human-in-the-loop oversight.

```text
[Stage 1: Pre-Meeting Dispatch] Secretariat Native Menu (Zero-Code)
      │  Creates per-agenda Drive folders initialized as PRIVATE / NONE
      │  Dispatches personalized pre-filled Demo-Form-COI-01 links via safeNotify_()
      ▼
[Stage 2: Identity & COI Gate] Google Forms (EmailCollectionType.VERIFIED) -> onCOIFormSubmit
      │  ├─ Verified email != whitelist ────▶ IDENTITY_FAIL (Zero access + Chair alert)
      │  ├─ Declared conflict / sensitive ──▶ CONFLICT_LOCKED (Recursive PRIVATE lock + recusal receipt)
      │  ├─ Standing COI keyword overlap ───▶ PENDING_CHAIR_OVERRIDE (Held pending Chair review)
      │  └─ All baseline gates passed ──────▶ GRANTED (Time-bound Viewer + secondary ACL check)
      ▼
[Stage 3: Continuous Controls] Time-Driven Triggers
      │  ├─ Every 6 hours: detectAndFixAclDrift() remediates unauthorized manual sharing
      │  └─ Every 1 hour:  revokeExpiredMeetingAccess() revokes access after expiry timestamp
      ▼
[Stage 4: Atomic Commit] LockService + SpreadsheetApp.flush() ──▶ SHA-256 Audit_Log
      ▼
[Stage 5: Out-of-Band Anchoring] Post-meeting Audit PDF (SHA-256) + Daily 23:00 HKT Hash Anchor

```

---

## 3. Hardened Technical Controls (`v3.1.1`)

| Control ID | Mechanism | Reference Implementation (`scripts/Code_v3_1_Hardened.gs`) |
| --- | --- | --- |
| **P0-1** | **Fail-Closed Identity Verification** | `checkFormVerifiedEmailMode_()` verifies that Google Forms enforces `EmailCollectionType.VERIFIED`. Forwarded pre-filled links submitted by non-whitelisted accounts are rejected as `IDENTITY_MISMATCH`. |
| **P0-2** | **Commit-Then-Notify Ordering** | Drive ACL updates, `COI_State_Index`, and `Audit_Log` entries commit prior to executing non-blocking `safeNotify_()`. Email delivery failures log `NOTIFY_FAILED` without rolling back or halting core controls. |
| **P0-3** | **Schema Mismatch Guard** | `assertSchemasValid_()` validates worksheet headers against `EXPECTED_SCHEMAS` before writes, writing strictly by header name to prevent column-shift corruption. |
| **P0-4** | **Recursive Isolation & Drive API Hardening** | Conflict recusal recursively resets folders and child files to `PRIVATE`. When Drive Advanced Service is enabled, `enforceDriveApiHardening_()` strips unauthorized `group`/`domain`/`anyone` permissions and sets `copyRequiresWriterPermission: true`. |
| **P0-5** | **Concurrency Flush Before Unlock** | `withScriptLock_()` invokes `SpreadsheetApp.flush()` in its `finally` block prior to releasing `LockService`, preventing `PREV_HASH_BROKEN` hash-chain forks during rapid consecutive submissions. |

---

## 4. Control Alignment & Regulatory Scope

This prototype is **control-mapped** to relevant governance, privacy, and information security frameworks while explicitly documenting out-of-scope regulations:

* **Directly Relevant Frameworks (Control-Mapped):**
* Hong Kong Prevention of Bribery Ordinance (Cap. 201) & ICAC Governance Best Practice Checklists
* Hong Kong Personal Data (Privacy) Ordinance (PDPO, Cap. 486 — DPP1–DPP4 data minimization via binary clearance flags and a 200-character remark cap)
* Control principles aligned with selected Annex A controls of **ISO/IEC 27001:2022**, **ISO/IEC 27701:2019**, and **ISO 37000:2021**


* **Formally Scoped-Out AI Regulations (Zero-AI by Design):**
* **EU AI Act (Regulation (EU) 2024/1689)**, **ISO/IEC 42001:2023**, and **CAC Generative AI Regulations** do not apply because the codebase contains zero machine learning, inference, or generative AI components.



Detailed control mappings and shared-responsibility boundaries are documented in [`COMPLIANCE.md`](COMPLIANCE.md) and [`docs/drive-acl-permissions-matrix.md`](https://www.google.com/search?q=docs/drive-acl-permissions-matrix.md).

---

## 5. Known Platform Limitations & Residual Risks

To support transparent risk assessment by technical reviewers and auditors, this reference architecture explicitly discloses its platform boundaries:

* **Tamper-Evident, Not Tamper-Proof:** The SHA-256 hash chain detects manual edits or row deletions in `Audit_Log`, especially when paired with daily out-of-band email anchoring to an independent Honorary Treasurer or external auditor. It cannot physically prevent a malicious tenant administrator from modifying sheets, only expose the tampering.
* **No Legal-Grade Viewing Telemetry:** Standard Drive APIs do not provide court-admissible proof of whether an authorized viewer opened, printed, or photographed a file; technical controls must be paired with signed Council Codes of Conduct.
* **Organizational Tenancy Required for Live Use:** Live deployment must occur within an organization-owned **Google Workspace for Nonprofits / Business** tenant—never a personal `@gmail.com` or academic account.

---

## 6. Repository Structure

```text
OrgDemo-CouncilCOI/
├── README.md                                  # Project overview (English)
├── README.zh-HK.md                            # Project overview (Traditional Chinese)
├── COMPLIANCE.md                              # Regulatory applicability matrix & Zero-AI scope-out
├── SECURITY.md                                # Security policy, dual-environment isolation & residual risks
├── LICENSE                                    # MIT License
├── index.html                                 # Interactive bilingual simulator (Strict CSP, PWA-ready)
├── i18n.js                                    # Pure EN / zh-HK localization dictionary
├── app.js                                     # Deterministic state simulator & Web Crypto SHA-256 verifier
├── manifest.webmanifest                       # PWA installability manifest
├── sw.js                                      # Network-first Service Worker
├── icon.svg                                   # Vector app icon
├── docs/
│   └── drive-acl-permissions-matrix.md        # Four-role ACL matrix & Shared Responsibility Model
├── schemas/
│   └── council_coi_governance_schema.json     # JSON Schema (Draft 2020-12) data & RBAC contract
├── flows/
│   └── coi_workflow_orchestration.json        # Declarative trigger & 8-gate state machine specification
├── scripts/
│   └── Code_v3_1_Hardened.gs                  # Hardened Google Apps Script reference engine (v3.1.1)
└── evidence/
    ├── smoke-test-report-sanitized.txt        # Sanitized 4-probe environment boundary test report
    └── sample-audit-chain.csv                 # Sanitized E2E audit trail sample

```

---

## 7. Quick Sandbox Deployment (5 Minutes)

1. Create a blank Google Sheet named `Council_COI_Governance` inside a sandbox **Google Workspace** account.
2. Open **Extensions → Apps Script**, paste [`scripts/Code_v3_1_Hardened.gs`](https://www.google.com/search?q=scripts/Code_v3_1_Hardened.gs), and save.
3. *(Recommended)* Under **Services `+**` in Apps Script, enable **Google Drive API** to activate group/domain ACL inspection and copy/download restrictions.
4. Reload the spreadsheet and run the native menu **`🏛️ 理事會管治系統 (v3.1)`** in sequence:
* `0. Configure System & Independent Role Emails (Properties)`
* `1. Idempotent Initialization & Schema Check (Setup)`
* `2. Seed Anonymized Mock Data`
* `9. Run 5-Minute Environment Boundary Smoke Test`


5. Review the mandatory pre-deployment checklist in [`docs/drive-acl-permissions-matrix.md`](https://www.google.com/search?q=docs/drive-acl-permissions-matrix.md) before any organizational adoption.

---

## 8. Proof of Work & Portfolio Context

* **Verified Sandbox Execution:** End-to-end testing—covering 4 environment boundary probes, positive clearance (`M001`), negative spoofing interception (`IDENTITY_MISMATCH`), CJK audit PDF archival, and post-flush hash-chain verification—is documented in [`evidence/smoke-test-report-sanitized.txt`](https://www.google.com/search?q=evidence/smoke-test-report-sanitized.txt) and [`evidence/sample-audit-chain.csv`](https://www.google.com/search?q=evidence/sample-audit-chain.csv).
* **Cross-Platform Reference Series:** `OrgDemo-CouncilCOI` is part of the **`OrgDemo-*`** Google Workspace governance series for professional bodies and NGOs, complementing the **`EnterpriseDemo-*`** Microsoft 365 governance reference series by **Jacky Law (羅子淇)**.

```

---

### 2. `README.zh-HK.md`（全繁體中文版，請新建於儲存庫根目錄）

```markdown
# OrgDemo-CouncilCOI

**語言：** [English](./README.md) | **繁體中文**

### 專業學會利益衝突管治參考實作（Google Workspace 版）

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Status: 參考實作原型](https://img.shields.io/badge/狀態-參考實作原型-1A365D.svg)](#)
[![Platform: Google Workspace](https://img.shields.io/badge/平台-Google%20Workspace-34A853.svg)](#)
[![Engine: Apps Script v3.1.1](https://img.shields.io/badge/腳本-Apps%20Script%20v3.1.1-4285F4.svg)](scripts/Code_v3_1_Hardened.gs)
[![AI Scope: 零 AI 確定性規則](https://img.shields.io/badge/AI%20範圍-零%20AI%20確定性規則-0F172A.svg)](COMPLIANCE.md)

> **互動式網頁示範原型（繁體中文）：**  
> [https://jackylawck.github.io/OrgDemo-CouncilCOI/](https://jackylawck.github.io/OrgDemo-CouncilCOI/)  
> *可即時演練「實名冒名攔截」、「體面避席權限隔離」、「四角色職責分離」及「瀏覽器端 SHA-256 防篡改偵測雜湊鏈驗證」。*

---

## 1. 專案背景與目標場景

香港的**專業學會、商會及非牟利機構**在處理專業資格認證、紀律操守聆訊及採購標書評審時，均面臨嚴格的防貪與管治問責要求；然而理事及專責委員會成員多屬義務服務的業界人士，秘書處亦往往人手精簡且缺乏商業董事會門戶（Board Portal）的採購預算。

**`OrgDemo-CouncilCOI`** 是一套建基於 **Google Workspace**（試算表、表單、雲端硬碟、電郵與 Apps Script）的**零額外授權費參考實作與可審計原型**，示範如何以確定性規則引擎落實事前利益衝突申報閘門、預設不公開資料夾隔離及防篡改偵測審計存證。

> **重要定位與非認證聲明：** 本儲存庫屬開源**參考實作（Reference Implementation）及控制項對齊原型（Control-Mapped Prototype）**，並非商業軟件或已獲官方認證之合規產品。ISO 標準的認證對象為機構管理體系與營運流程，而非單一開源程式碼。詳情請參閱 [`COMPLIANCE.md`](COMPLIANCE.md) 與 [`SECURITY.md`](SECURITY.md)。

---

## 2. 五階段確定性管治閉環架構

本架構刻意不引入機率型人工智能（AI/ML）模型，全程採用確定性布林閘門、精確關鍵字比對、Google 實名白名單核驗，並配合必須由主席執行的「人工覆核（Human-in-the-Loop）」機制。

```text
[階段 1：會前派發] 秘書處原生選單（零程式碼操作）
      │  建立預設不公開（PRIVATE / NONE）之議程機密資料夾
      │  透過 safeNotify_() 容錯派發個人化預填申報連結（Demo-Form-COI-01）
      ▼
[階段 2：實名與申報閘門] Google 表單（強制實名驗證模式）──▶ onCOIFormSubmit
      │  ├─ 實名帳號不符白名單 ──▶ IDENTITY_FAIL（維持零權限＋即時警報主席）
      │  ├─ 申報衝突或敏感事項 ──▶ CONFLICT_LOCKED（遞歸鎖定不公開＋體面避席確認信）
      │  ├─ 命中常設利益關鍵字 ──▶ PENDING_CHAIR_OVERRIDE（暫緩開權待主席裁決）
      │  └─ 全數合規基準通過 ────▶ GRANTED（開通限時唯讀＋二次權限核實）
      ▼
[階段 3：持續控制巡檢] 定時自動化觸發器
      │  ├─ 每 6 小時：detectAndFixAclDrift() 自動清理未授權共享與權限漂移
      │  └─ 每 1 小時：revokeExpiredMeetingAccess() 到期自動撤銷全體理事權限
      ▼
[階段 4：原子寫入落盤] LockService + SpreadsheetApp.flush() ──▶ SHA-256 審計日誌
      ▼
[階段 5：獨立外部錨定] 會後合規摘要 PDF（SHA-256）＋ 每日 23:00 義務司庫電郵錨定

```

---

## 3. 經邊界硬化之核心技術控制（`v3.1.1`）

| 編號 | 技術控制機制 | 參考腳本實作方式（`scripts/Code_v3_1_Hardened.gs`） |
| --- | --- | --- |
| **P0-1** | **實名驗證失效關閉（Fail-Closed）** | `checkFormVerifiedEmailMode_()` 強制檢核表單處於 `VERIFIED` 實名收集模式；若預填連結遭轉發並由非白名單帳號提交，系統即攔截為 `IDENTITY_MISMATCH`。 |
| **P0-2** | **先提交、後非阻塞通知** | 雲端硬碟權限變更、狀態索引與雜湊鏈永久寫入後，才執行 `safeNotify_()`；單一電郵寄送異常僅記錄 `NOTIFY_FAILED`，絕不中斷或回滾主流程。 |
| **P0-3** | **資料表結構防錯位檢核** | 每次寫入前執行 `assertSchemasValid_()` 核對欄位標題，並全面按欄位名稱寫入，防止跨版本欄位移動導致資料錯位。 |
| **P0-4** | **遞歸權限隔離與 Drive API 加固** | 衝突避席路徑遞歸將資料夾與子檔案鎖定為不公開；啟用 Drive 進階服務後，`enforceDriveApiHardening_()` 會同步移除未授權群組／網域共享並限制下載複製。 |
| **P0-5** | **釋放鎖前強制緩衝落盤** | `withScriptLock_()` 於釋放腳本鎖前強制呼叫 `SpreadsheetApp.flush()`，杜絕連續快速提交造成審計雜湊鏈分叉（`PREV_HASH_BROKEN`）。 |

---

## 4. 控制項對齊與法規適用邊界

本原型在架構層面對齊相關防貪、私隱與資安控制原則，同時明確列明不適用之 AI 法規範圍：

* **直接相關並進行控制項對齊之框架：**
* 香港《防止賄賂條例》（第 201 章）及廉政公署（ICAC）專業團體／非政府機構防貪指引
* 香港《個人資料（私隱）條例》（PDPO，第 486 章）：以二元合規標記取代雲端儲存刑事／紀律詳情、限制備註上限 200 字並提供線下閉門渠道
* 支援並對齊 **ISO/IEC 27001:2022**（存取控制、權限漂移修復及審計日誌）、**ISO/IEC 27701:2019**（私隱最小化與限時存取）及 **ISO 37000:2021**（機構管治問責）之特定控制原則


* **正式排除於適用範圍之外（源頭零 AI 設計）：**
* **歐盟《人工智能法案》（EU AI Act）**、**ISO/IEC 42001:2023** 及 **國家網信辦生成式 AI 相關規定** 均不適用於本專案，因程式碼完全不含機器學習、推論評分或生成式 AI 元件。



完整法規適用矩陣與責任共擔模型請參閱 [`COMPLIANCE.md`](COMPLIANCE.md) 與 [`docs/drive-acl-permissions-matrix.md`](https://www.google.com/search?q=docs/drive-acl-permissions-matrix.md)。

---

## 5. 已知平台限制與殘餘風險（透明揭露）

為協助技術審閱者、核數師與學會管治層客觀評估風險，本參考架構明確列出以下底層邊界：

* **屬「防篡改偵測（Tamper-Evident）」而非「絕對防篡改」：** SHA-256 雜湊鏈配合每日向義務司庫／外部核數師電郵錨定鏈尾指紋，可在事後精準偵測人手竄改或刪列，但無法從物理上阻止具最高權限的網域管理員修改試算表。
* **不構成法律級「已閱／下載」存取證明：** 標準雲端硬碟介面無法證明獲授權理事是否曾翻拍螢幕或離線外洩文件，技術隔離必須配合已簽署的《理事行為守則》與會章紀律機制共同運作。
* **正式運作須部署於機構租戶：** 任何真實學會部署均須使用機構名下的 **Google Workspace for Nonprofits / Business** 帳號，切勿使用個人 `@gmail.com` 或學術帳號處理真實理事資料。

---

## 6. 儲存庫目錄結構

```text
OrgDemo-CouncilCOI/
├── README.md                                  # 專案總覽（英文）
├── README.zh-HK.md                            # 專案總覽（繁體中文）
├── COMPLIANCE.md                              # 全球及香港法規適用性評估與零 AI 豁免聲明
├── SECURITY.md                                # 安全政策、雙環境隔離規範與殘餘風險聲明
├── LICENSE                                    # MIT 開源授權
├── index.html                                 # 互動式雙語模擬原型（嚴格 CSP、支援 PWA）
├── i18n.js                                    # 全中文／全英文獨立本地化字典
├── app.js                                     # 確定性狀態機模擬與 Web Crypto SHA-256 驗鏈器
├── manifest.webmanifest                       # 手機加入主畫面（PWA）清單
├── sw.js                                      # 網路優先 Service Worker
├── icon.svg                                   # 向量應用程式圖示
├── docs/
│   └── drive-acl-permissions-matrix.md        # 四角色雲端權限隔離矩陣與責任共擔模型
├── schemas/
│   └── council_coi_governance_schema.json     # Draft 2020-12 資料模型與權限契約
├── flows/
│   └── coi_workflow_orchestration.json        # 六組觸發器與八道確定性閘門編排規格
├── scripts/
│   └── Code_v3_1_Hardened.gs                  # 經邊界硬化之 Google Apps Script 參考腳本（v3.1.1）
└── evidence/
    ├── smoke-test-report-sanitized.txt        # 脫敏四項邊界探針冒煙測試實證報告
    └── sample-audit-chain.csv                 # 脫敏端到端審計紀錄與雜湊鏈樣本

```

---

## 7. 快速沙盒部署步驟（約 5 分鐘）

1. 於測試用 **Google Workspace** 帳號建立空白 Google 試算表並命名為 `Council_COI_Governance`。
2. 點選頂部選單 **擴充功能 → Apps Script**，貼上 [`scripts/Code_v3_1_Hardened.gs`](https://www.google.com/search?q=scripts/Code_v3_1_Hardened.gs) 並儲存。
3. *（建議）* 於 Apps Script 左側 **服務（Services `+`）** 啟用 **Google Drive API**，以解鎖群組／網域權限展開及限制下載保護。
4. 重新整理試算表，依序執行頂部原生選單 **`🏛️ 理事會管治系統 (v3.1)`**：
* `0. 設定系統與獨立角色電郵 (Properties)`
* `1. 冪等初始化與 Schema 檢核 (Setup)`
* `2. 寫入脫敏虛擬測試資料 (Mock Data)`
* `9. 執行環境邊界 5 分鐘冒煙測試`


5. 正式部署於機構環境前，請務必逐項核對 [`docs/drive-acl-permissions-matrix.md`](https://www.google.com/search?q=docs/drive-acl-permissions-matrix.md) 內的合規前置清單。

---

## 8. 沙盒實測實證與系列架構定位

* **端到端實測存證：** 本參考實作已於託管 Google Workspace 沙盒完成 4 大環境邊界探針、正向合規放行（`M001`）、負向轉發連結防冒名攔截（`IDENTITY_MISMATCH`）、中文審計摘要 PDF 歸檔及寫入落盤後全鏈驗證，脫敏紀錄見 [`evidence/smoke-test-report-sanitized.txt`](https://www.google.com/search?q=evidence/smoke-test-report-sanitized.txt) 與 [`evidence/sample-audit-chain.csv`](https://www.google.com/search?q=evidence/sample-audit-chain.csv)。
* **跨平台參考系列：** 本專案屬 **羅子淇（Jacky Law）** 維護之 **`OrgDemo-*`**（面向專業學會與非牟利機構之 Google Workspace 管治參考系列），與 **`EnterpriseDemo-*`**（Microsoft 365 企業管治參考系列）形成雙平台對稱示範。

