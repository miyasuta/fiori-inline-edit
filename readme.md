# Fiori Elements インライン編集（Inline Edit）検証プロジェクト

SAP Fiori elements (OData V4) の **List Report インライン編集**機能を、最小限の CAP プロジェクトで検証するためのサンドボックスです。

---

## 1. 目的

List Report 上でセルを直接編集する「インライン編集」を有効化し、以下を確認する。

- **① 保存時に正常メッセージが表示されるか**
- **② セル編集時に検索ヘルプ（バリューヘルプ）が使えるか**

---

## 2. 環境 / バージョン

| 項目 | バージョン |
|---|---|
| `@sap/cds` | 9.9.1 |
| `@sap/cds-dk` | 9.8.2 |
| ランタイム | Node.js（CAP）+ SQLite（in-memory） |
| SAPUI5 | 1.136.7 |
| フロアプラン | List Report（Object Page なし、FCL 不使用） |

> インライン編集は **SAPUI5 1.136 以降**かつ**ドラフト有効なサービス**が前提。

---

## 3. データモデル

[db/schema.cds](db/schema.cds)

```cds
entity Users : cuid {
  name      : String;
  adminFlag : Boolean;
  division  : Association to Divisions;   // 検索ヘルプ（②）の対象
}
entity Divisions : cuid {
  name : String;
}
```

[srv/service.cds](srv/service.cds) — `Users` をドラフト有効化して公開。`Divisions` を値ヘルプ用に公開。

```cds
service AdminService {
  @odata.draft.enabled
  entity Users     as projection on my.Users;
  entity Divisions as projection on my.Divisions;
}
annotate my.Divisions with @cds.odata.valuelist;   // 関連先の値ヘルプを自動生成
```

---

## 4. インライン編集を成立させている主要設定

| ポイント | 設定箇所 | 内容 |
|---|---|---|
| ドラフト有効化 | [srv/service.cds](srv/service.cds) | `@odata.draft.enabled` |
| **ドラフトのバイパス** | [package.json](package.json) `cds.fiori.direct_crud: true` | インライン編集は active を直接 PATCH するため必須 |
| 編集対象フィールドの限定 | [manifest.json](app/users/webapp/manifest.json) | `inlineEdit.enabledFields: ["adminFlag", "division_ID"]` |
| division の検索ヘルプ | [srv/service.cds](srv/service.cds) | `@cds.odata.valuelist`（Divisions） |
| division を固定値ドロップダウン化 | [app/annotations.cds](app/annotations.cds) | `@Common.ValueListWithFixedValues: true` |
| 列の表示・名称 | [app/annotations.cds](app/annotations.cds) | `@UI.LineItem` / `@UI.HeaderInfo` / division の `Text` + `TextArrangement: #TextOnly` |
| FCL 不使用 | （生成時に指定） | インライン編集は FCL 非対応 |
| Object Page 遷移の削除 | [manifest.json](app/users/webapp/manifest.json) | ルート/ターゲット/`navigation` を削除 |

---

## 5. 実行方法

```bash
# 依存関係（初回のみ）
npm install                 # ルート
cd app/users && npm install # UI5 アプリ
cd ../..

# 起動（バックエンド + UI を同一オリジンで配信）
npx cds watch
```

- アプリ: <http://localhost:4004/users/webapp/index.html>
- 認証は `mocked`、データは CSV シード（[db/data/](db/data/)）から in-memory SQLite に投入。

---

## 6. 検証結果

| # | 検証内容 | 結果 |
|---|---|---|
| ① | 保存時に正常メッセージが出る | ✅ 確認済み。トースト **"Your changes have been saved."** が表示される |
| ② | セル編集時に検索ヘルプが使える | ✅ 確認済み。division で値ヘルプ（当初 F4 ダイアログ → 後に固定値ドロップダウン）が動作。ただし**選択直後の表示名は古いまま（保存後に更新）** → §8 |
| 追加 | active が直接更新される（ドラフト非経由） | ✅ プロトコルテストで確認（[test/inline-edit.test.js](test/inline-edit.test.js)、3 件パス） |

### プロトコルテスト

```bash
npx mocha test/inline-edit.test.js --exit
```

- `IsActiveEntity=true` への直接 PATCH が 200 で成功（＝`direct_crud` バイパスの動作確認、①の裏付け）
- division の値ヘルプ元（Divisions）が取得できる（②の裏付け）

---

## 7. 分かったこと（知見）

- **インライン編集 = active を直接 PATCH**。ドラフトは作られない。CAP では `cds.fiori.direct_crud: true` が必須（無いと active への PATCH が拒否される）。
- **編集対象は `inlineEdit.enabledFields` で限定**できる。指定外のフィールド（例: `name`）はホバーしても編集インジケータが出ない。
- **Boolean はチェックボックスで描画され、検索ヘルプを持たない**。そのため②の検証には、検索ヘルプを持つ `division`（Association）を編集対象にする必要があった。
- **関連先テキストのステール問題（未解決）**:
  - division を編集して別レコードを選んでも、**選択直後の表示テキストは古いまま**で、保存後に新しい名前へ更新される。
  - 原因: 列の表示テキストが `division/name`（ナビゲーション経由）にバインドされ、かつインライン編集は保存までサーバへ反映しないため。選択時点では外部キー `division_ID` がクライアント側で保留されているだけで、`#TextOnly` 表示の元になる `division/name` は再取得しても古い値が返る。
  - 試して**いずれも解消しなかった**方法:
    - `@Common.SideEffects`（`division_ID` 変更時に `division/name` を再取得）→ 効果なし（上記の理由で再取得しても古い値）。
    - `@Common.ValueListWithFixedValues: true`（固定値ドロップダウン化）→ ドロップダウンにはなるが、表示テキストは依然として古いまま。
  - → 現状の構成（Association + ナビゲーション経由テキスト）では、保存前に表示名を即時更新する手段は見つかっていない。詳細は §8。
- **標準テキストの上書き可否は allowlist で決まる**。`enhanceI18n` + カスタム `.properties` で上書きできるのは公式の「上書き可能キー一覧」にあるキーのみ。

---

## 8. できなかったこと / 制約

- **adminFlag（Boolean）をドロップダウンにできない**
  - Fiori elements の Boolean 描画は **チェックボックス（既定）／ラジオボタン**のみ（公式仕様）。ドロップダウンにするにはデータ型をコード型（文字列＋固定値）へ変更する必要がある。
  - ラジオボタン化（`formatOptions.useRadioButtonsForBoolean: true`）も試したが、**ResponsiveTable のインライン編集セルでは適用されなかった**ため見送り（設定は除去済み）。
- **インライン編集の保存トースト "Your changes have been saved." を変更できない**
  - キーは `C_INLINE_EDIT_SAVED`（`sap.fe.core`）。
  - このキーは公式の**上書き可能 allowlist に含まれない**ため、サポートされた `enhanceI18n` では変更不可（実機でも未反映を確認）。設定は除去済み。
  - 参考: Object Page 等の `C_TRANSACTION_HELPER_OBJECT_SAVED`「Object saved」は allowlist 内のため変更可能。
- **division 選択直後の表示名を即時更新できない**
  - 表示テキストがナビゲーション (`division/name`) 由来で、インライン編集は保存までサーバへ反映しないため、選択時点では古い名前のまま（保存で更新）。
  - `@Common.SideEffects`／固定値ドロップダウン (`ValueListWithFixedValues`) のいずれでも解消しなかった（§7 参照）。

---

## 9. 補足

- 本アプリはアノテーション駆動のため、生成物は JavaScript（`Component.js` はスタブのみ）。カスタムコントローラ拡張を加える段階で TypeScript 化が意味を持つ。
- インライン編集の非対応条件（FCL、コラボレーティブドラフト、ALP、複数エンティティセットの複数ビュー、ストリーム/マルチ入力フィールド）に該当しないよう構成している。
