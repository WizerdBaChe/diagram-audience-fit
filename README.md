<div align="center">

# diagram-audience-fit

### 同事看得懂，AI 也能讀。

把流程或系統交給 AI 畫，拿到同事看的圖、你自己查的圖，和 AI 讀的資料。免費開源。

**繁體中文** · [English](README.en.md)

[![release](https://img.shields.io/github/v/release/WizerdBaChe/diagram-audience-fit?style=flat-square)](https://github.com/WizerdBaChe/diagram-audience-fit/releases/latest)
[![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-1f2328?style=flat-square)](#安裝)
[![code: MIT](https://img.shields.io/badge/code-MIT-22863a?style=flat-square)](LICENSE)
[![docs: CC BY 4.0](https://img.shields.io/badge/docs-CC_BY_4.0-22863a?style=flat-square)](LICENSE-DOCS)

<img src="docs/assets/three-readers.zh-TW.png" alt="同一個流程畫給三種讀者。第一格給同事：公告寫好了、你看一眼日期、大家看到公告，中間那步用藍底標出來。第二格給自己查：活動行事曆、公告草稿、公告頁、發布紀錄四個框和三條線，人確認後發布的那條線標了必看，寫著不看的話日期錯了就公開。第三格給 AI：同一份資料寫成樹狀，每條線寫明誰做和出處。" width="960">

<sub>示範用的虛構例子。② 是程式照一份文字資料畫的，③ 節錄那份資料；① 是排版過的示意，實際會拿到一張簡化的流程圖。出圖腳本在 <a href="docs/assets/three_readers.py"><code>docs/assets/three_readers.py</code></a>。</sub>

[安裝](#安裝) · [看範例](#一眼看懂) · [運作流程](#運作流程) · [限制](#限制摘要) · [開發者文件](docs/DEVELOPER.md) · [給 agent 的入口](AGENTS.md)

</div>

## 安裝

在 Claude Code 裡貼這一行（終端機版要 2.1.275 以後，VS Code 版要 2.1.353 以後）：

```text
/plugin install diagram-audience-fit --marketplace WizerdBaChe/diagram-audience-fit
```

裝好之後，直接跟它說：

> 幫我把這個專案的流程畫成圖給我自己查，再重畫一張給沒碰過程式的同事看。

畫圖需要 [Node](https://nodejs.org/) 24，檢查同事版需要 Python 3.12；不用 `npm install`。這樣裝的是目前發布的最新版。用別的 agent、想固定版本，或想先驗過再裝，見[其他裝法](#其他裝法)。

## 它解決什麼

請 AI 畫圖，畫面很漂亮，裡面的線卻可能是猜的。就算畫得精確，也常常只有作者自己看得懂。

| 給誰 | 你會拿到 | 為什麼可以放心 |
|---|---|---|
| **沒參與製作的同事** | 重畫過的圖，只留他要做、要知道的事 | 做法要求數字、限制和問題照實寫，不能改輕；和原圖一起交 |
| **你自己** | 完整的圖，要親自看的地方標上「必看」，並寫明不看會出什麼錯 | 每條線都要寫出處，追不到的標 `[assumed]`，資料答不了的列進缺口報告 |
| **AI** | 畫圖用的文字資料，寫著有哪些東西、誰連到誰、誰做的、出處 | 你查的那張圖，就是程式照這份資料畫的 |

這些有些由程式擋，有些要靠人看，分界寫在[限制](#限制摘要)。往下是實際畫過的例子，第一張就是重畫給沒參與的人看的。

## 一眼看懂

<table>
<tr>
<td width="50%" valign="top">

**重畫給沒參與的人看**<br>
<sub>不在原圖旁邊加註解，而是重畫成少量可讀節點；已知缺陷、待裁決事項用編號對回原圖</sub>

<a href="docs/assets/owner-view.png"><img src="docs/assets/owner-view.png" alt="擁有者視圖全頁：上方是系統全貌圖，下方是一個任務的生命週期與編號註記" width="100%"></a>

</td>
<td width="50%" valign="top">

**同一份稽核的五張視圖**<br>
<sub>系統情境、進程與通道、匯入分層、狀態機、branch 疊層；右上角是頁內幾何自檢</sub>

<img src="docs/assets/audit-tabs.gif" alt="依序切換稽核頁的五個分頁，每張圖右上角是頁內幾何自檢的結果標示" width="100%">

<sub>這是拿來當對照的歷史頁，幾處箭頭和線擠在一起；現在的排線已改進（驗收 A14）。</sub>

</td>
</tr>
<tr>
<td colspan="2" valign="top">

**誰在推、哪裡要看**（v1.7.0）<br>
<sub>線頭的記號是誰讓它走：時間、AI、人、程式。「必看」寫出沒人看會怎樣；眼睛表示有人會看這個畫面</sub>

<img src="docs/assets/marks.png" alt="每週活動公告的示範圖：時間到就把活動行事曆送進公告草稿，AI 照以前的公告改寫，人確認後才發布到公告頁；這條線標了必看一號，寫著不看的話日期錯了就直接公開。公告頁有眼睛記號，發布紀錄沒有。" width="100%">

</td>
</tr>
<tr>
<td width="50%" valign="top">

**流程圖記號**<br>
<sub>起訖、判斷菱形、退回線、旁註；判斷拉出的線一定接在菱形頂點</sub>

<img src="docs/assets/flowchart.png" alt="畫圖交付流程的流程圖：列來源、寫文字模型、判斷來源撐不撐得住、渲染自檢，未通過時用紅色虛線退回" width="100%">

</td>
<td width="50%" valign="top">

**跳線（line hop）**<br>
<sub>兩條線只是經過，就畫小半圓跳過去；真的相接才畫實心點。預設不再出現「看起來像相接」的 +（舊圖可固定舊畫法，仍畫成 + 的地方會發警告）</sub>

<img src="docs/assets/line-hop.png" alt="水平實線在與紅色虛線交叉的地方畫成一個小半圓，表示兩線沒有相接" width="100%">

</td>
</tr>
<tr>
<td colspan="2" valign="top">

**這個 repo 自己畫自己**<br>
<sub>左邊給作者驗，右邊給讀者看：同一份模型，20 條線各追到檔案與行號（v1.0.0 的檔案結構）</sub>

<a href="docs/self-portrait/"><img src="docs/assets/hero.zh-TW.png" alt="這個 repo 用自己的方法畫自己。左邊是工程版：做法、程式、範例三欄，20 條線各追到檔案與行號；右邊是讀者版：同一份模型重畫成 8 個節點。中間箭頭寫著「重畫，不加註」。" width="100%"></a>

</td>
</tr>
</table>

<sub>範例是作者環境裡一個媒體下載工具的實際稽核頁，所以圖內文字是中文；看的是做法，不是內容。原始頁面在 [`reference-impl/view-pages/diagram-authoring/`](reference-impl/view-pages/diagram-authoring/)，下載後用瀏覽器直接打開。</sub>

## 其他裝法

不是用 Claude Code，或想先看過、驗過再裝：

1. 到 [Releases](https://github.com/WizerdBaChe/diagram-audience-fit/releases/latest) 下載 zip，或 `git clone` 後切到版本標籤（建議固定版本，不要直接用 `main`）。
2. 把整個資料夾交給你的 agent（Claude Code、Codex、Cursor 等能讀檔、跑指令的都可以），貼這段：

```text
請先讀 AGENTS.md，照它的閱讀順序讀完 docs/BUILD-SPEC.md 和 docs/EVIDENCE.md；reference-impl/ 是實際在用的原檔，當範例看，不要整份照貼。
在 repo 根目錄執行 python -X utf8 verify/run_controls.py reference-impl <一個還不存在的新資料夾>（它會複製一份來改、跑完刪掉，所以絕不能指向現有資料夾），把輸出和 verify/controls_run.txt 對照後貼給我；sha256 和各項數值要一樣、每項結尾要是 ok（route stats 的毫秒數每次不同，不用比）。
接著讀規格第 8 節，列出在我的環境裡哪些路徑、工具要換成什麼，給我確認後再動手。
之後照規格第 2 節幫我畫第一張稽核圖：先列來源（第 0 步）、先寫文字模型、先開缺口報告，最後才產圖；缺口表要另找一個沒參與畫圖的 subagent 審過。
```

3. 需要 Node 24、Python 3.12、`git`（只在這些版本實跑過；程式庫不必 `npm install`，檢查工具只用 Python 標準庫）。

## 運作流程

<img src="docs/assets/pipeline.zh-TW.png" alt="運作流程圖：上排是畫圖（diagram-authoring），來源、文字模型、結構檢查、渲染、工程稽核頁；下排是對讀者調校（audience-fit），audience-fit、afgate 檢查、擁有者視圖。藍色主路徑標 1 到 7 號；兩個檢查不通過時用紅色虛線退回；工程稽核頁另有一條灰線交給另一個乾淨脈絡審缺口表。" width="100%">

1. **來源 → 文字模型**：先把程式、設定、設計文件寫成節點表、邊表、狀態表。
2. **文字模型 → 結構檢查**：用 schema 與斷言檢查模型；不通過就退回文字模型。
3. **結構檢查 → 渲染**：通過後才出圖，排線、跳線，頁面自帶幾何自檢。
4. **渲染 → 工程稽核頁**：產出稽核頁與缺口報告；缺口表另交給另一個乾淨脈絡審。
5. **工程稽核頁 → audience-fit**：同一份發現重畫給讀者。
6. **audience-fit → afgate 檢查**：檢查數字、範圍、用語；不通過就退回重畫。
7. **afgate 檢查 → 擁有者視圖**：通過後與原版成對交付。

<sub>圖由 <a href="docs/assets/pipeline.build.mjs"><code>docs/assets/pipeline.build.mjs</code></a> 產生，模型檢查與頁內文字檢查各附正反兩面對照。</sub>

<details><summary>文字版（mermaid）</summary>

```mermaid
flowchart LR
  S["來源<br/>程式・設定・設計文件"] --> M["文字模型<br/>節點表・邊表・狀態表"]
  M --> G{"結構檢查<br/>schema・斷言"}
  G -- 不通過 --> M
  G -- 通過 --> R["渲染<br/>路由・跳線・頁內自檢"]
  R --> P["工程稽核頁<br/>＋缺口報告"]
  P --> V["另一個乾淨脈絡<br/>審缺口表"]
  P --> A["audience-fit<br/>重畫給讀者"]
  A --> K{"afgate 檢查<br/>數字・範圍・用語"}
  K -- 不通過 --> A
  K -- 通過 --> O["擁有者視圖<br/>與原版成對交付"]
```

</details>

四條原則貫穿全部內容：**沒有模型的圖只是截圖**（建置腳本隨圖交付）· **結構與幾何機器驗、外觀人驗** · **檢查只對能判定的事下判決** · **讀者版只換讀者，不換發現**。

各元件、程式庫模組、目錄結構與設計取捨，見 [開發者文件](docs/DEVELOPER.md)。

## 這一版

**v1.8.1（2027-01-02）**：設計原則多了三條，例如「整體畫風和個別部件分開決定」「畫人之前先想好他是誰、為什麼是這個姿勢」。畫圖工具沒有變。

**v1.8.0（2027-01-01）**：一行就能裝。以前只裝 skill 會少了畫圖用的工具，現在整包一起裝好；萬一工具沒跟到，skill 要求 AI 先停下來告訴你，不要自己隨便畫一張。這一頁也重寫了。之前的版本見 [CHANGELOG](CHANGELOG.md)。

## 文件導覽

| 你想… | 讀這份 | 語言 |
|---|---|---|
| 快速知道它做什麼 | 本頁 | 中文 / [English](README.en.md) |
| 了解結構、流程、設計取捨、限制、人工驗收 | [`docs/DEVELOPER.md`](docs/DEVELOPER.md) | 中文 |
| 讓 agent 開始建置 | [`AGENTS.md`](AGENTS.md) → [`docs/BUILD-SPEC.md`](docs/BUILD-SPEC.md) | 英文 |
| 看哪些是實測、哪些沒宣稱 | [`docs/EVIDENCE.md`](docs/EVIDENCE.md) | 英文 |
| 機器讀的索引（llms.txt 格式） | [`llms.txt`](llms.txt) | 英文 |

## 限制（摘要）

只在 Windows 11 + Node 24.22 + Python 3.12 實跑過，外掛安裝只在 Claude Code 2.1.358 試過。圖上標記的字（人、程、必看、不看）目前只有中文。這一版的頁內幾何自檢跑過主圖和標記範例圖，三張範例頁沒有重跑，也沒有跑 `viewer-check.mjs`；範例頁的外觀沒有重新人工確認。完整清單見 [開發者文件 · 範圍與限制](docs/DEVELOPER.md#範圍與限制)。

上面列的方法規則不全由程式擋。程式擋的是「有填來源」「幾何」與讀者版的「發明數字」（只篩 3 位以上有效數字），「位元組可重現」由驗收控制 A1 檢查；「來源真的佐證這條線」「候選不唯一就不畫線」「工具沒裝到就停下來」「缺口表由別人重審」「讀者版沒有改輕」「成對交付」都要靠流程與人審。每條規則由哪個檔哪一行執行，見 [EVIDENCE · 規則執行表 (Enforcement map)](docs/EVIDENCE.md#enforcement-map--which-rules-a-program-enforces-which-only-the-workflow-asks-for)。

## 作者

**巴哲 BaChe**（NathanBaChe）— 把自己日常用的 AI 工作系統整理成可分享的包。

[![Website](https://img.shields.io/badge/網站-wizerdbache.com-1f2328?style=for-the-badge)](https://wizerdbache.com/)
[![YouTube](https://img.shields.io/badge/YouTube-@wizerdbache-c4302b?style=for-the-badge&logo=youtube&logoColor=white)](https://www.youtube.com/@wizerdbache)
[![Threads](https://img.shields.io/badge/Threads-%40wizerd.bache-1f2328?style=for-the-badge&logo=threads&logoColor=white)](https://www.threads.com/@wizerd.bache)
[![GitHub](https://img.shields.io/badge/GitHub-WizerdBaChe-1f2328?style=for-the-badge&logo=github&logoColor=white)](https://github.com/WizerdBaChe)

## 授權

- 程式碼（`.mjs`、`.py`，以及產出頁裡嵌入的程式）：MIT，見 [`LICENSE`](LICENSE)。
- 文件與其他內容（skill、規則、規格、紀錄、頁面文字與圖）：CC BY 4.0，見 [`LICENSE-DOCS`](LICENSE-DOCS)；轉用時請標示出處。
- 借用的外部材料（archify、sepia、diagram-design、anatomy 為 MIT；graphify 只借兩個概念）：見 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。
