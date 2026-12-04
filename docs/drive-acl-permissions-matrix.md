# Google Drive ACL Isolation Matrix & Shared Responsibility Model
# Google Drive 權限隔離矩陣與合規責任共擔模型

> **Repository / 儲存庫：** `OrgDemo-CouncilCOI`  
> **Target Environment / 適用環境：** Google Workspace for Nonprofits / Business (Production) & Sanitized Sandbox (Demo)

---

## 1. Maker-Checker RBAC & Google Workspace ACL Matrix
## 一、 四角色職責分離（SoD）與 Google Workspace 權限隔離矩陣

All confidential agenda repositories operate on a **Default-Deny (`PRIVATE`)** baseline. Permissions are strictly segregated across four governance roles to prevent unilateral privilege abuse or insider tampering.

所有機密議程資料夾均採用**預設零權限（`PRIVATE`）**基準，並透過四角色嚴格職責分離，防止單一角色越權查閱或竄改紀錄：

| Workspace Resource<br>受控資源 | Council / Committee Member<br>理事／委員會成員 | Secretariat Operator<br>學會秘書處 | President / Committee Chair<br>會長／委員會主席 | Hon. Treasurer / External Auditor<br>義務司庫／外部核數師 |
| :--- | :--- | :--- | :--- | :--- |
| **`[CONFIDENTIAL]` Agenda Folder**<br>機密議程資料夾 | **Default: None**<br>**Cleared:** Time-bound `Viewer` (Download/Copy Disabled)<br>**Conflict:** Recursively `Revoked` | `Editor` (Upload meeting papers only; cannot override drift monitor) | `Viewer` (Presiding oversight across all agendas) | **None** (Strict SoD: Zero access to confidential papers) |
| **`Council_COI_Governance` Sheet**<br>管治主試算表（白名單與狀態） | **None** | `Editor` (Operates via Zero-Code Menu; Schema protected) | `Viewer` / Human Override Approver | **None** |
| **`🔒 Audit_Log` Worksheet**<br>SHA-256 防篡改審計日誌 | **None** | `Read-Only` (Sheet Protection enabled; manual edits break hash chain) | `Read-Only` + Real-time security alert emails | **Out-of-Band Daily Hash Anchor** (23:00 HKT) |
| **`COI_Compliance_Audit_Archives`**<br>會後審計摘要 PDF 存檔夾 | **None** | System Owner Archive (`PRIVATE`) | Receives signed-off PDF & SHA-256 via Email | Receives independent CC copy of PDF & SHA-256 |
| **COI Declaration Form (`VERIFIED`)**<br>利益衝突申報表單 | Authenticated Respondent only (`VERIFIED` login mandatory) | Form Maintainer (Cannot disable `VERIFIED` without triggering Fail-Closed) | Receives Conflict & Spoofing Alerts | **None** |

---

## 2. Shared Responsibility Model (Author vs. Deploying Organization)
## 二、 合規責任共擔模型（架構作者 vs. 部署機構）

To maintain transparent legal boundaries, responsibilities are strictly divided between the open-source reference blueprint and the deploying professional body:

為釐清法律與資訊安全責任邊界，以下列明「開源參考架構作者」、「部署學會／機構」與「底層雲端供應商」之權責劃分：

| Responsibility Layer<br>責任層級 | Open-Source Author (`OrgDemo`)<br>開源架構作者 | Deploying Professional Body<br>實際部署之專業學會／機構 | Cloud Provider (Google)<br>雲端基礎設施供應商 |
| :--- | :---: | :---: | :---: |
| **Reference Logic, Schema & Hardening Code**<br>確定性閘門邏輯、防錯位檢核與雜湊鏈演算法 | **Primary** | Review & Customize | N/A |
| **Workspace Tenant Governance & DPA**<br>申請機構版 Google Workspace、簽署資料處理附錄 (DPA) | N/A | **Primary** | Infrastructure & SLA |
| **PDPO Personal Information Collection Statement (PICS)**<br>發佈《收集個人資料聲明》及訂立資料保留期限 | Sample Notice Only | **Primary (Legal Controller)** | N/A |
| **Role Email Configuration & True SoD**<br>配置獨立主席、秘書處與義務司庫電郵（禁止同一人兼任） | Guardrail Warning Only | **Primary** | N/A |
| **Human Override & Disciplinary Governance**<br>會長人工覆核裁決、線下閉門呈交處理與理事會章程執行 | Audit Logging Hook Only | **Primary** | N/A |
| **Residual Risk Controls (Screen Capture / Offline Leaks)**<br>針對「已授權理事截圖或翻拍文件」之行政與守則約束 | Disclosed in `SECURITY.md` | **Primary (Code of Conduct)** | N/A |

---

## 3. Mandatory Pre-Deployment Compliance Checklist for Organizations
## 三、 學會／機構正式部署前必檢合規清單

Before deploying `Code_v3_1_Hardened.gs` into any live organizational environment, the Secretariat and Legal/Governance Officer **must** verify the following:

任何專業學會或非牟利機構在正式環境啟用本系統前，須完成以下五項合規前置確認：

- [ ] **1. Enterprise / Nonprofit Tenancy:** Deploy strictly inside an organization-owned **Google Workspace for Nonprofits** or **Business/Enterprise** account (never on a personal `@gmail.com` or academic student account).
- [ ] **2. Verified Role Separation (SoD):** Ensure `EXTERNAL_ANCHOR_EMAIL` belongs to an independent Honorary Treasurer or External Auditor who does **not** hold edit access to the `Council_COI_Governance` spreadsheet.
- [ ] **3. Enable Drive Advanced Service:** In Apps Script editor (`Services +`), enable **Google Drive API** so `enforceDriveApiHardening_()` can strip unauthorized `group`/`domain`/`anyone` shares and enforce `copyRequiresWriterPermission: true`.
- [ ] **4. PDPO PICS & Retention Schedule:** Attach the organization's official **Personal Information Collection Statement (PICS)** to the Google Form description and establish an annual archive/purge policy aligned with statutory retention requirements.
- [ ] **5. Cross-Border Assessment (If Applicable):** If overseas Council Members residing in the EU/UK or Mainland China participate, confirm GDPR Art. 3(2) / PIPL applicability with legal counsel before onboarding their accounts.
