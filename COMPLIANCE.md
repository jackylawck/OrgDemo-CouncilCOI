# Regulatory Applicability, Compliance Mapping & AI Scope-Out Statement
# 全球及香港法規適用性評估、合規對照與 AI 監管豁免聲明

> **Repository / 儲存庫：** `OrgDemo-CouncilCOI`  
> **Architecture Version / 架構版本：** `v3.1.1 (Production-Hardened Reference Architecture)`  
> **Author / 架構設計：** 羅子淇 (Jacky Law)  
> **Governance Posture / 管治設計原則：** Zero-AI Deterministic Governance-as-Code（零 AI 確定性管治即代碼）

---

## 1. Executive Statement: Why "Zero-AI by Design" Matters
## 一、 核心聲明：為何採用「源頭零 AI 設計」

In high-accountability governance workflows such as Council and Committee Conflict of Interest (COI) adjudication, introducing probabilistic AI/ML models creates unnecessary risks of hallucination, opacity, and automated-decision liability.

`OrgDemo-CouncilCOI` intentionally adopts a **100% deterministic, rule-based architecture** (boolean gates, exact keyword overlap matching, verified Google identity comparison, and SHA-256 cryptographic hash chaining) paired with mandatory **Human-in-the-Loop (Chair Override)**. Accordingly, global AI-specific regulations are **formally scoped out by design**, while information security, privacy minimization, and anti-bribery governance controls are rigorously enforced.

在理事會及專責委員會利益衝突（COI）審批等高問責場景中，引入機率型人工智能（AI/ML）模型反而會衍生幻覺、黑箱決策與額外合規風險。本架構刻意採用 **100% 確定性規則引擎**（布林閘門、精確關鍵字比對、Google 實名白名單核驗與 SHA-256 雜湊鏈）並結合**主席人工覆核（Human-in-the-Loop）**。因此，本系統在架構設計層面即**合法排除於各類 AI 專項法規之外**，並將合規重心精準聚焦於資訊安全、個人資料最小化及防貪管治控制。

---

## 2. Global & Local Regulatory Applicability Matrix
## 二、 全球及本地法規與國際標準適用性矩陣

| Regulation / Standard<br>法規或國際標準 | Applicability<br>適用狀態 | Rationale & Architectural Alignment<br>判定依據與架構對齊說明 |
| :--- | :--- | :--- |
| **Hong Kong Prevention of Bribery Ordinance (Cap. 201) & ICAC Best Practice Checklist**<br>香港《防止賄賂條例》（第 201 章）及廉政公署專業團體／NGO 防貪指引 | **Directly Applicable**<br>✅ 直接適用 | Core design target. Enforces pre-meeting COI declaration, default-deny Drive folder isolation, graceful recusal (`CONFLICT_LOCKED`), Maker-Checker segregation of duties, and tamper-evident post-meeting audit PDFs.<br>本專案核心對齊目標。落實會前強制申報、預設零權限隔離、體面避席、職責分離及會後防篡改審計存證。 |
| **Hong Kong Personal Data (Privacy) Ordinance (PDPO, Cap. 486)**<br>香港《個人資料（私隱）條例》（第 486 章） | **Directly Applicable**<br>✅ 直接適用 | Implements Data Protection Principles (DPP1–DPP4) via binary integrity flags (zero criminal/disciplinary narratives stored in cloud), 200-char text cap, offline sensitive channel, term partitioning (`Term_Year`), and strict ACL revocation.<br>貫徹保障資料第 1 至第 4 原則：以二元合規標記取代敏感案情（雲端零儲存刑事／紀律細節）、200 字輸入上限、線下閉門通道、按任期隔離及到期自動撤權。 |
| **ISO/IEC 27001:2022**<br>資訊安全管理系統 (ISMS) | **Aligned (Controls Reference)**<br>✅ 控制原則對齊 | Technical controls map to Annex A access control, privilege management, configuration drift remediation (`detectAndFixAclDrift`), and tamper-evident logging (`Audit_Log`). *Note: Reference architecture only; not a certified product.*<br>技術控制對齊附錄 A 存取控制、權限生命週期、權限漂移修復及審計日誌要求。*註：僅屬控制架構對齊，不構成官方 ISO 認證聲明。* |
| **ISO/IEC 27701:2019**<br>私隱資訊管理系統 (PIMS) | **Aligned (Controls Reference)**<br>✅ 控制原則對齊 | Aligns with Privacy-by-Design and Privacy-by-Default: PII minimization, purpose-bound access windows (`Access_Expiry_Time`), and automated post-meeting privilege revocation.<br>對齊「預設私隱」設計原則：最小化收集個人資料、限時檢視權限及會後自動回收。 |
| **ISO 37000:2021 & ISO 37001**<br>機構管治指引 & 反賄賂管理系統 | **Aligned (Controls Reference)**<br>✅ 控制原則對齊 | Operationalizes board accountability, conflict management, separation between operational secretariat and independent oversight (Honorary Treasurer / External Auditor hash anchoring).<br>將管治層問責、利益衝突迴避與獨立監督（義務司庫／外部核數師雜湊錨定）轉化為可執行代碼。 |
| **EU / UK GDPR**<br>歐盟／英國《通用數據保障條例》 | **Conditionally Applicable**<br>⚠️ 有條件適用 | **Not triggered** for Hong Kong domestic societies with exclusively HK-resident members. **Triggered (Art. 3(2))** only if the deploying body processes personal data of EU/UK-resident overseas Council Members or external assessors. Existing PDPO minimization and Workspace Data Processing Addendum (DPA) support baseline readiness.<br>僅限香港本地成員的學會**不會觸發**；若學會涉及居於歐盟／英國的海外理事或外部評審員，則可能具域外適用性。本架構的資料最小化及 Google Workspace DPA 可支援基礎合規準備。 |
| **Mainland China PIPL**<br>中國內地《個人信息保護法》 | **Conditionally Applicable**<br>⚠️ 有條件適用 | **Not triggered** for HK-only deployments. **Triggered** only if Mainland-resident individuals' personal information is collected and transferred cross-border. Deployers must evaluate cross-border transfer obligations independently (note: Google Workspace is generally restricted in Mainland China).<br>僅限香港運作時**不會觸發**；若涉及收集及跨境傳輸中國內地居民個人信息，部署機構須另行評估合規與網絡可達性（註：Google 服務於內地通常受限）。 |
| **EU AI Act (Regulation (EU) 2024/1689)**<br>歐盟《人工智能法案》 | **Not Applicable (Scoped Out)**<br>⛔ 明確不適用 | Contains **zero AI systems** as defined under Article 3(1) (no machine learning, inference, statistical profiling, or autonomous decision-making). Pure deterministic `If/Else` logic with human Chair override.<br>系統完全不含第 3(1) 條界定之人工智能系統（無機器學習、無推論、無自動化評分），純屬確定性邏輯與人工覆核。 |
| **ISO/IEC 42001:2023**<br>人工智能管理系統 (AIMS) | **Not Applicable (Scoped Out)**<br>⛔ 明確不適用 | No AI model lifecycle, training datasets, bias evaluation, or model drift monitoring exists in this codebase.<br>程式碼中不存在任何 AI 模型訓練、推論或漂移監控生命週期。 |
| **CAC Generative AI & Algorithm Regulations**<br>國家網信辦《生成式人工智能服務管理暫行辦法》及《算法推薦管理規定》 | **Not Applicable (Scoped Out)**<br>⛔ 明確不適用 | Zero generative AI or algorithmic recommendation capability; private internal organizational tool not providing public-facing information services within Mainland China.<br>無生成式 AI 或演算法推薦功能，亦非面向中國內地公眾提供之互聯網資訊服務。 |

---

## 3. Technical Control-to-Standard Mapping (Codebase Evidence)
## 三、 程式碼技術控制與合規條文對照表

| Control Domain<br>控制領域 | Codebase Implementation (`Code_v3_1_Hardened.gs`)<br>程式碼實際落實機制 | Mapped Standards<br>對應法規／標準 |
| :--- | :--- | :--- |
| **Strong Identity Verification**<br>實名身份核驗 | `checkFormVerifiedEmailMode_()` enforces `EmailCollectionType.VERIFIED` (Fail-Closed). Submitter email must strictly match `Council_Members.Google_Drive_Email`; mismatches log `IDENTITY_FAIL` and alert Chair. | ISO 27001 (A.5.17, A.8.5)<br>PDPO DPP4 |
| **Data Minimization & Sensitive Exclusion**<br>資料最小化與敏感排除 | `Annual_Governance_Baseline` stores only binary flags (`Code_of_Conduct_Signed`, `Integrity_Check_Passed`); Form remarks capped at 200 chars; `[CAT_OFFLINE_SENSITIVE]` routes confidential disclosures offline to Chair. | HK PDPO DPP1 & DPP2<br>ISO 27701 |
| **Default-Deny & Recursive Isolation**<br>預設拒絕與遞歸隔離 | Agenda folders initialize as `PRIVATE / NONE`. Conflict declaration invokes `revokeUserAccessRecursivelyStrict_()` to lock folders/files `PRIVATE` and strip user/group/domain/anyone permissions (via Drive API). | HK Cap. 201 / ICAC<br>ISO 27001 (A.5.15, A.8.3) |
| **Anti-Drift & Time-Bound Revocation**<br>防權限漂移與到期撤權 | Automated 6-hour `detectAndFixAclDrift()` remediates unauthorized manual sharing; 1-hour `revokeExpiredMeetingAccess()` revokes access upon `Access_Expiry_Time`. | ISO 27001 (A.5.18)<br>ISO 27701 (Retention) |
| **Tamper-Evident Auditability & SoD**<br>防篡改審計與職責分離 | `withScriptLock_()` executes `SpreadsheetApp.flush()` before releasing locks; `writeChainedAuditLog_()` chains SHA-256 hashes in owner-protected plain-text `Audit_Log`; `sendDailyHashAnchor()` emails daily head hash out-of-band to independent Honorary Treasurer/Auditor. | ISO 27001 (A.5.3, A.8.15)<br>ISO 37000 / ICAC |

---

## 4. Legal Disclaimer & Non-Certification Notice
## 四、 法律免責與非認證聲明

1. **Reference Architecture Only（僅供參考架構示範）：** `OrgDemo-CouncilCOI` is provided strictly as an open-source technical reference blueprint ("AS IS") for educational and architectural demonstration purposes.
2. **Not Legal Advice（不構成法律意見）：** Nothing in this repository constitutes legal, regulatory, or professional compliance advice. Deploying organizations must consult qualified legal counsel regarding Hong Kong Cap. 201, Cap. 486 (PDPO), GDPR, or sector-specific statutory requirements.
3. **No Formal Certification Claim（不代表官方認證）：** References to ISO/IEC 27001, ISO/IEC 27701, ISO 37000, or ICAC checklists indicate architectural design alignment only. Deployment of this script does **not** automatically confer ISO certification or statutory compliance.
4. **No Government or Regulatory Endorsement（無官方背書聲明）：** This project is an independent open-source initiative and is not affiliated with, endorsed by, or operated on behalf of the Hong Kong SAR Government, ICAC, PCPD, or any statutory body.
