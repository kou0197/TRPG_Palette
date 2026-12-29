#!/usr/bin/env python3
"""Check the confirmed CCFOLIA named drag-and-drop implementation.
No files are changed. Python 3.8+; standard library only.
Usage: python check_named_transfer.py [directory containing index.html and sw.js]
"""
import hashlib
import re
import sys
from pathlib import Path

# Baseline: user-confirmed working 2026-12-29 named-transfer test release.
RANGES = [('PWA名前付き転送の有効化設定', 'let namedDragAvailable=', 'let folderEditing=', 'a56e3b8044c1bb5391646909b38dab976f9538989957141de70574787a28fff7'), ('名前付きURL・画像フォールバック・Worker通信', 'function namedDragURL(e){', 'function releaseImage(key){', '2bfb8d347e7989ae0b98b9fbbf051dd616ee3ec15dd7e24e09ae6a447fff3178'), ('ネイティブドラッグ・転送完了処理', 'function clearTransferDrag(){', "document.addEventListener('dragover'", '4a4360af0e91045f41972dee25ac190c77d31c8be39ea7b6dcca163147dbf700')]
REQUIRED = [('PWA登録スクリプト', '<script src="./pwa.js" defer></script>'), ('画像DBとバージョン', "const DB_NAME='ExpressionPaletteFresh_2026', DB_VERSION=2"), ('ファイル名の生成', "function uploadName(e){return e.name+'.'+TYPES[e.mime]}"), ('設定欄', 'id="namedDragEnabled"'), ('転送状態表示', 'id="namedDragStatus"'), ('詳細画像のドラッグ元', 'id="detailImage" alt="" draggable="true"'), ('一覧のドラッグ元', "img.draggable=true;img.title=uploadName(e)+'：パレットの設定名で転送';img.ondragstart=event=>transferDrag(event,e.id);img.ondragend=finishTransferDrag;"), ('一覧の遅延読込接続', 'setDragPreview(img,e,entry);placeholder.hidden=true'), ('一覧のキャッシュ接続', 'setDragPreview(img,e,cache.get(e.id));placeholder.hidden=true'), ('一覧の読み込み失敗時フォールバック', 'if(fallbackDragPreview(img))return;'), ('詳細画像の読込接続', "if(detailId===key&&$('detailDialog').open)setDragPreview($('detailImage'),e,entry)"), ('詳細画像の読み込み失敗時フォールバック', "if(!fallbackDragPreview($('detailImage'))&&detailId)"), ('詳細画像のドラッグ処理', "$('detailImage').ondragstart=event=>transferDrag(event,detailId);$('detailImage').ondragend=finishTransferDrag;"), ('名前変更後の画像更新', "if(updated&&entry)setDragPreview($('detailImage'),updated,entry)")]
SW_HASH = '55091d5e0196c4db602fd00a15f9f5dcd14af231086004820d9a6197c8875a16'

def digest(value):
    return hashlib.sha256(value.encode("utf-8")).hexdigest()

def check(root):
    failures = []
    try:
        html = (root / "index.html").read_text(encoding="utf-8")
        worker = (root / "sw.js").read_text(encoding="utf-8")
    except (OSError, UnicodeError) as exc:
        return ["必要なファイルを読み込めません: " + str(exc)]
    for label, begin, end, expected in RANGES:
        if html.count(begin) != 1 or html.count(end) != 1:
            failures.append(label + "：開始・終了位置がなくなったか重複しています")
            continue
        start = html.index(begin)
        finish = html.find(end, start + len(begin))
        if finish < 0 or digest(html[start:finish]) != expected:
            failures.append(label + "：確認済みコードから変更されています")
    for label, snippet in REQUIRED:
        if snippet not in html:
            failures.append(label + "：必要な接続処理が見つかりません")
    normalized, count = re.subn(r"(?m)^const VERSION = '[^'\n]+';$", "const VERSION = '<release>'; ", worker)
    if count != 1 or digest(normalized) != SW_HASH:
        failures.append("sw.js：PWAバージョン番号以外の変更が検出されました")
    return failures

if __name__ == "__main__":
    root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent
    errors = check(root)
    if errors:
        print("FAIL: 名前付き直接転送の保護チェックに失敗しました。公開前に確認してください。")
        for item in errors:
            print(" - " + item)
        sys.exit(1)
    print("PASS: ユーザー確認済みの名前付き直接転送処理が維持されています。")
    print("公開前に実際の直接ドラッグ＆ドロップも確認してください。")
