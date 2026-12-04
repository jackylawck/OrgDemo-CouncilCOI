# Security Policy & Architectural Disclaimer (`OrgDemo-CouncilCOI`)

## 1. Reference Architecture & Legal Disclaimer（架構示範與免責聲明）
* **Non-Production Reference Blueprint:** `OrgDemo-CouncilCOI` is an open-source Governance-as-Code reference architecture developed by **羅子淇 (Jacky Law)** for Hong Kong professional bodies, chambers of commerce, and NGOs.
* **No Institutional Affiliation:** The `OrgDemo` prefix explicitly denotes a generic organizational governance reference model. It is not affiliated with, endorsed by, or operated on behalf of the Hong Kong SAR Government or any statutory regulator.
* **Deploying Organization Responsibility:** Any professional body or organization that forks or deploys this codebase assumes full responsibility for configuring role emails, obtaining organizational Google Workspace administrative approvals, and ensuring compliance with its own constitution and local data protection laws (including Hong Kong PDPO, Cap. 486).

## 2. Dual-Environment Compliance Isolation（雙環境合規隔離規範）
| Environment | Account Type | Permitted Scope |
| :--- | :--- | :--- |
| **Open-Source Development & Hosting** | Personal / Sanitized Sandbox Account | Prototype engineering, sanitized synthetic datasets (`@orgdemo.org` / `@example.org`), and public GitHub Pages hosting. Zero real member or organizational data permitted. |
| **Live Organizational Deployment** | **Google Workspace for Nonprofits / Business** | Mandatory for real governance operations to ensure corporate data sovereignty, organizational admin ownership, and enterprise audit logging. |

## 3. Core Security Controls & Fail-Closed Guarantees（核心安全控制機制）
1. **Verified Identity Enforcement (`P0-1`):** Google Forms intake requires `EmailCollectionType.VERIFIED`. Any submission where the authenticated Google account email differs from the registered `Google_Drive_Email` whitelist is rejected (`IDENTITY_FAIL`) with zero Drive permissions granted.
2. **Default-Deny Drive Folder Isolation (`P0-4`):** Agenda folders initialize in `PRIVATE` sharing mode. Conflict declarations (`POTENTIAL` / `ACTUAL` / `OFFLINE_SENSITIVE`) recursively reset folder/file sharing to `PRIVATE` and strip viewer/editor privileges.
3. **Commit-Then-Notify Atomicity (`P0-2` & `P0-5`):** Script lock (`LockService`) enforces `SpreadsheetApp.flush()` prior to lock release, committing ACL state and SHA-256 hash-chained audit rows before executing non-blocking `safeNotify_()` email alerts.
4. **Tamper-Evident Audit Chain:** Every governance state transition is appended to a protected `Audit_Log` sheet formatted as plain text (`@`) and cryptographically chained (`Row_Hash = SHA256(Prev_Hash | Payload)`), backed by daily out-of-band hash anchoring to an independent Honorary Treasurer or external auditor.

## 4. Known Platform Residual Risks（已知平台殘餘風險）
* **No Legal-Grade Viewing/Download Telemetry:** Standard Google accounts do not expose enterprise Drive Audit Logs; the system proves *when* ACLs were granted, *that* no ACL drift occurred, and *when* access was revoked, but cannot prove whether an authorized viewer opened or photographed a document.
* **Human Governance Prerequisite:** Technical isolation controls must be paired with signed Council Codes of Conduct and formal conflict-of-interest standing orders.

## 5. Reporting a Vulnerability（安全漏洞通報）
If you discover a security flaw in the Apps Script ACL enforcement or hash-chain verification logic, please report it privately via GitHub Security Advisories or contact the maintainer directly before opening a public issue.
