# 表情差分パレット

TRPG用の立ち絵・表情差分・シナリオ使用履歴管理アプリです。
最新版（一括削除・表示件数対応版）をそのまま同梱しています。
HTML・CSS・JavaScriptのみで動作するため、インストールやビルドは不要です。

## ファイル構成

- `index.html` — アプリ本体（CSS・JavaScriptを含む）
- `.nojekyll` — GitHub Pagesで静的ファイルをそのまま公開するための設定
- `README.md` — 本書

## GitHub Pagesでの公開

1. ZIPを解凍してください。
2. [GitHub](https://github.com/new)でリポジトリを作成します。例：`expression-palette`。GitHub Freeを利用する場合はPublicを選びます。
3. リポジトリのファイル一覧で「Add file」→「Upload files」を開き、解凍した3つのファイルをリポジトリ直下にアップロードし、コミットします。ZIP自体はアップロード不要です。
   - 空のリポジトリの場合は初期画面の「uploading an existing file」を利用できます。
   - `.nojekyll` が見つからない場合は「Create new file」から同名の空ファイルを作成してください。
4. 「Settings」→「Pages」を開き、Build and deploymentを下記のとおり指定します。
   - Source: Deploy from a branch
   - Branch: main（別のブランチを使用している場合はそのブランチ）
   - Folder: / (root)
5. Saveを押します。
6. デプロイ完了後、Pagesの設定画面から公開URLを確認してください。

公開URLの例：`https://ユーザー名.github.io/expression-palette/`

[GitHub公式：GitHub Pagesサイトの発行ソースの構成](https://docs.github.com/ja/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## データの引き継ぎ

既存のHTML版で「設定」→「バックアップを書き出す」を実行し、
公開後のアプリで「設定」→「バックアップから復元」を実行してください。
復元は現在の登録データを置き換えるため、公開版にすでにデータがある場合は先に別途バックアップを取ってください。

## データ保存・注意点

- キャラクター、衣装、画像、差分分類、使用履歴は端末のブラウザ内に保存されます。
- 端末・ブラウザが変わると保存データは引き継がれません。自動同期はありません。
- ブラウザのサイトデータを削除すると登録内容が失われる可能性があります。定期的にバックアップしてください。
- 立ち絵、表情差分、いあきゃらのリンク、バックアップファイルなど個人の登録データをGitHubリポジトリにアップロードしないでください。
- GitHub Pagesで公開するアプリ本体には閲覧制限がありません。
- ココフォリアへの直接ドラッグ＆ドロップと画像タイトルの反映は、ブラウザやココフォリア側の挙動に依存します。直接転送できない場合は画像保存・名前コピーを利用してください。

## 更新方法

最新版の `index.html` に差し替えてコミットしてください。
公開先URLを維持することで、同一ブラウザの既存データを利用できますが、
更新前に念のためバックアップしてください。

本パッケージは公開用ファイルをまとめたものです。GitHubへのデプロイはまだ行っていません。
