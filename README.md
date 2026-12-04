# OrgDemo-CouncilCOI

### Council & Committee Conflict of Interest (COI) Governance Reference Implementation (Google Workspace)
### 專業學會理事會及委員會利益衝突管治參考實作（Google Workspace 版）

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Status: Reference Implementation](https://img.shields.io/badge/Status-Reference%20Implementation-1A365D.svg)](#)
[![Platform: Google Workspace](https://img.shields.io/badge/Platform-Google%20Workspace-34A853.svg)](#)
[![Engine: Apps Script v3.1.1](https://img.shields.io/badge/Script-Apps%20Script%20v3.1.1-4285F4.svg)](scripts/Code_v3_1_Hardened.gs)
[![AI Scope: Zero-AI Deterministic](https://img.shields.io/badge/AI%20Scope-Zero--AI%20Deterministic-0F172A.svg)](COMPLIANCE.md)

> **Interactive Browser Prototype（互動式網頁示範原型）：**  
> 🇭🇰 **繁體中文版：** [https://jackylawck.github.io/OrgDemo-CouncilCOI/](https://jackylawck.github.io/OrgDemo-CouncilCOI/)  
> 🇬🇧 **English Version:** [https://jackylawck.github.io/OrgDemo-CouncilCOI/?lang=en](https://jackylawck.github.io/OrgDemo-CouncilCOI/?lang=en)  
> *Simulates verified identity gating, graceful recusal folder isolation, four-role segregation of duties (SoD), and browser-side SHA-256 tamper-evident chain verification.*

---

## 1. Purpose & Target Sector｜專案背景與目標場景

Professional bodies, learned societies, trade associations, and charitable boards in Hong Kong routinely manage high-stakes committee decisions—such as qualification accreditation, disciplinary hearings, and vendor tender evaluations—with volunteer Council Members and lean secretariat teams.

`OrgDemo-CouncilCOI` is a **zero-license, auditable reference implementation** built natively on **Google Workspace** (Sheets, Forms, Drive, Gmail, and Apps Script). It demonstrates how organizations without commercial board-portal budgets can enforce pre-meeting COI gating, default-deny folder isolation, and tamper-evident audit logging using existing cloud tooling.

香港的**專業學會、商會及非牟利機構**在處理專業資格認證、紀律操守聆訊及採購標書評審時，均面臨嚴格的防貪與管治問責要求；然而理事及專責委員會成員多屬義務服務的業界人士，秘書處亦往往人手精簡且缺乏商業董事會門戶（Board Portal）預算。本專案建基於 **Google Workspace** 原生工具，示範如何以零額外授權費落實事前申報閘門、預設不公開資料夾隔離及防篡改偵測審計存證。

> **Important Scope Clarification｜重要定位與非認證聲明：**  
> This repository is an open-source **reference implementation and control-mapped prototype**, not a certified commercial software product. ISO standards certify organizational management systems and operating processes—not standalone scripts. See [`COMPLIANCE.md`](COMPLIANCE.md) and [`SECURITY.md`](SECURITY.md) for formal control boundaries and disclaimers.  
> 本儲存庫屬開源**參考實作（Reference Implementation）及控制項對齊原型（Control-Mapped Prototype）**，並非商業軟件或已獲官方認證之合規產品。ISO 標準的認證對象為機構管理體系與營運流程，而非單一開源程式碼。

---

## 2. Deterministic Five-Stage Governance Architecture｜五階段確定性管治架構

The system intentionally avoids probabilistic AI/ML models, relying strictly on deterministic rules, verified Google account identity checks, and mandatory human-in-the-loop oversight.

本架構刻意不引入機率型人工智能（AI/ML）模型，全程採用確定性布林閘門、精確關鍵字比對、Google 實名白名單核驗，並配合必須由主席執行的「人工覆核（Human-in-the-Loop）」機制：

```text
[Stage 1: Pre-Meeting Dispatch｜會前派發] Secretariat Native Menu (Zero-Code)
      │  Creates per-agenda Drive folders initialized as PRIVATE / NONE（建立預設不公開機密資料夾）
      │  Dispatches personalized pre-filled Demo-Form-COI-01 links via safeNotify_()（容錯派發預填連結）
      ▼
[Stage 2: Identity & COI Gate｜實名與申報閘門] Google Forms (VERIFIED) ──▶ onCOIFormSubmit
      │  ├─ Verified email != whitelist ────▶ IDENTITY_FAIL（維持零權限＋即時警報主席）
      │  ├─ Declared conflict / sensitive ──▶ CONFLICT_LOCKED（遞歸鎖定不公開＋體面避席確認信）
      │  ├─ Standing COI keyword overlap ───▶ PENDING_CHAIR_OVERRIDE（暫緩開權待主席裁決）
      │  └─ All baseline gates passed ──────▶ GRANTED（開通限時唯讀＋二次權限核實）
      ▼
[Stage 3: Continuous Controls｜持續控制巡檢] Time-Driven Triggers
      │  ├─ Every 6 hours（每 6 小時）：detectAndFixAclDrift() 自動清理未授權共享與權限漂移
      │  └─ Every 1 hour （每 1 小時）：revokeExpiredMeetingAccess() 到期自動撤銷全體理事權限
      ▼
[Stage 4: Atomic Commit｜原子寫入落盤] LockService + SpreadsheetApp.flush() ──▶ SHA-256 Audit_Log
      ▼
[Stage 5: Out-of-Band Anchoring｜獨立外部錨定] Post-Meeting Audit PDF (SHA-256) + Daily 23:00 HKT Hash Anchor

```

---

## 3. Hardened Technical Controls (`v3.1.1`)｜經邊界硬化之核心技術控制

| Control ID | Mechanism｜控制機制 | Reference Implementation (`scripts/Code_v3_1_Hardened.gs`)｜參考腳本實作方式 |
| --- | --- | --- |
| **P0-1** | **Fail-Closed Identity Verification** |  |



實名驗證失效關閉 | `checkFormVerifiedEmailMode_()` enforces `EmailCollectionType.VERIFIED`. Forwarded pre-filled links submitted by non-whitelisted accounts are rejected as `IDENTITY_MISMATCH`.



強制檢核表單處於實名驗證模式；若預填連結遭轉發並由非白名單帳號提交，即攔截並通報主席。 |
| **P0-2** | **Commit-Then-Notify Ordering**



先提交、後非阻塞通知 | Drive ACL updates, `COI_State_Index`, and `Audit_Log` entries commit prior to executing non-blocking `safeNotify_()`. Email delivery failures log `NOTIFY_FAILED` without halting core controls.



權限變更、狀態索引與雜湊鏈永久落盤後才發信；單一電郵異常絕不中斷或回滾主流程。 |
| **P0-3** | **Schema Mismatch Guard**



資料表結構防錯位檢核 | `assertSchemasValid_()` validates worksheet headers against `EXPECTED_SCHEMAS` before writes, writing strictly by header name to prevent column-shift corruption.



每次寫入前核對欄位標題並全面按欄位名稱寫入，防止跨版本欄位移動導致錯位。 |
| **P0-4** | **Recursive Isolation & Drive API Hardening**



遞歸權限隔離與進階加固 | Conflict recusal recursively resets folders and child files to `PRIVATE`. When Drive Advanced Service is enabled, `enforceDriveApiHardening_()` strips unauthorized `group`/`domain`/`anyone` shares and restricts copying/downloading.



衝突避席路徑遞歸鎖定資料夾及子檔案為不公開；啟用 Drive API 後同步清理群組／網域共享並限制複製下載。 |
| **P0-5** | **Concurrency Flush Before Unlock**



釋放鎖前強制緩衝落盤 | `withScriptLock_()` invokes `SpreadsheetApp.flush()` in its `finally` block prior to releasing `LockService`, preventing `PREV_HASH_BROKEN` hash-chain forks during rapid consecutive submissions.



於釋放腳本鎖前強制同步落盤，杜絕連續快速提交造成審計雜湊鏈分叉。 |

---

## 4. Control Alignment & Regulatory Scope｜控制項對齊與法規適用邊界

This prototype is **control-mapped** to relevant governance, privacy, and information security frameworks while explicitly documenting out-of-scope AI regulations:

* **Directly Relevant Frameworks (Control-Mapped｜控制項對齊):**
* **Hong Kong Prevention of Bribery Ordinance (Cap. 201) & ICAC Checklists**（香港《防止賄賂條例》第 201 章及廉政公署專業團體／NGO 防貪指引）
* **Hong Kong Personal Data (Privacy) Ordinance (PDPO, Cap. 486 — DPP1–DPP4)**（香港《個人資料（私隱）條例》：以二元合規標記取代雲端儲存刑事／紀律詳情、限制備註上限 200 字並提供線下閉門渠道）
* **Control Principles Aligned With:** Selected Annex A controls of **ISO/IEC 27001:2022** (access control, drift remediation, tamper-evident logging), **ISO/IEC 27701:2019** (purpose limitation & automated revocation), and **ISO 37000:2021** (council accountability)


* **Formally Scoped-Out AI Regulations (Zero-AI by Design｜源頭零 AI 豁免):**
* **EU AI Act (Regulation (EU) 2024/1689)**, **ISO/IEC 42001:2023**, and **CAC Generative AI Regulations**（國家網信辦生成式 AI 相關規定）do not apply because the codebase contains zero machine learning, probabilistic scoring, or generative AI components.



Detailed mappings and shared-responsibility boundaries are documented in [`COMPLIANCE.md`](COMPLIANCE.md) and [`docs/drive-acl-permissions-matrix.md`](https://www.google.com/search?q=docs/drive-acl-permissions-matrix.md).

---

## 5. Known Platform Limitations & Residual Risks｜已知平台限制與殘餘風險

* **Tamper-Evident, Not Tamper-Proof（屬「防篡改偵測」而非「絕對防篡改」）：** The SHA-256 hash chain detects manual edits or row deletions in `Audit_Log`, especially when paired with daily out-of-band email anchoring to an independent Honorary Treasurer or external auditor. It cannot physically prevent a malicious tenant administrator from modifying sheets, only expose the tampering.
* **No Legal-Grade Viewing Telemetry（不構成法律級「已閱／下載」存取證明）：** Standard Drive APIs do not provide court-admissible proof of whether an authorized viewer opened, printed, or photographed a file; technical isolation must be paired with signed Council Codes of Conduct.
* **Organizational Tenancy Required for Live Use（正式運作須部署於機構租戶）：** Live deployment must occur within an organization-owned **Google Workspace for Nonprofits / Business** tenant—never a personal `@gmail.com` or academic account.

---

## 6. Repository Structure｜儲存庫目錄結構

```text
OrgDemo-CouncilCOI/
├── README.md                                  # Bilingual project overview & deployment guide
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

## 7. Quick Sandbox Deployment (5 Minutes)｜快速沙盒部署步驟

1. Create a blank Google Sheet named `Council_COI_Governance` inside a sandbox **Google Workspace** account（於測試用 Google Workspace 帳號建立空白試算表）.
2. Open **Extensions → Apps Script**（擴充功能 → Apps Script）, paste [`scripts/Code_v3_1_Hardened.gs`](https://www.google.com/search?q=scripts/Code_v3_1_Hardened.gs), and save.
3. *(Recommended)* Under **Services `+**` in Apps Script, enable **Google Drive API** to activate group/domain ACL inspection and copy/download restrictions.
4. Reload the spreadsheet and execute the native menu **`🏛️ 理事會管治系統 (v3.1)`** in sequence:
* `0. 設定系統與獨立角色電郵 (Properties)`
* `1. 冪等初始化與 Schema 檢核 (Setup)`
* `2. 寫入脫敏虛擬測試資料 (Mock Data)`
* `9. 執行環境邊界 5 分鐘冒煙測試`


5. Review the mandatory pre-deployment checklist in [`docs/drive-acl-permissions-matrix.md`](https://www.google.com/search?q=docs/drive-acl-permissions-matrix.md) before any organizational adoption.

---

## 8. Proof of Work & Portfolio Context｜沙盒實測實證與系列定位

* **Verified Sandbox Execution（沙盒實測存證）：** End-to-end testing—covering 4 environment boundary probes, positive clearance (`M001`), negative spoofing interception (`IDENTITY_MISMATCH`), CJK audit PDF archival, and post-flush hash-chain verification—is documented in [`evidence/smoke-test-report-sanitized.txt`](https://www.google.com/search?q=evidence/smoke-test-report-sanitized.txt) and [`evidence/sample-audit-chain.csv`](https://www.google.com/search?q=evidence/sample-audit-chain.csv).
