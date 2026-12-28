# MoQ無線

同じコードを入力した人どうしで話せる、プッシュトゥトーク式のトランシーバーアプリです。音声は [MoQ（Media over QUIC）](https://moq.dev/) でやり取りし、通信には [react-native-moq](https://github.com/software-mansion-labs/react-native-moq) を使っています。

「押して話す」ボタンを押している間だけ、自分の声が相手に届きます。ほかの人の声は常に受信していて、複数の人が同時に話してもそれぞれの声が聞こえます。

アプリ本体は [`mobile/`](mobile/) にあり、Expo SDK 58 と React Native で作っています。

## 準備

Node.js 22.13 以降と pnpm を用意して、依存パッケージをインストールします。

```bash
cd mobile
pnpm install
```

react-native-moq はネイティブモジュールなので、Expo Go やブラウザでは通話できません。iOS か Android のビルドを端末に入れてください。

`mobile/ios/` と `mobile/android/` はビルド時に生成されるフォルダです。ネイティブ側の設定は `mobile/app.json` と `mobile/plugins/` で変更します。

## iOS でビルドする

Xcode と CocoaPods が入った Mac が必要です。対応 OS は iOS 16.4 以降です。

`mobile/` で次のコマンドを実行すると、JavaScript を同梱した Release ビルドを作成して端末にインストールします。

```bash
COCOAPODS_PARALLEL_CODE_SIGN=false npx expo run:ios --configuration Release --device --no-bundler
```

`COCOAPODS_PARALLEL_CODE_SIGN=false` は、フレームワークの署名を 1 つずつ行うための指定です。実機に入れるには、Xcode で Apple Developer の署名を設定しておいてください。バンドル ID は `net.hacusk.expo-moq-transceiver` です。

## Android でビルドする

Android SDK と JDK が必要です。対応 OS は Android 11 以降です。

`mobile/` で次のコマンドを実行すると、JavaScript を同梱した Release ビルドを作成して、接続中の端末にインストールします。

```bash
npx expo run:android --variant release --device --no-bundler
```

パッケージ名は `net.hacusk.expo_moq_transceiver` です。Release ビルドはデバッグ用の鍵で署名されるので、ストアに配布する場合は別途署名を設定してください。

## 使い方

1. 話したい人それぞれの端末でアプリを開きます。
2. 全員が同じコードを入力します。「コードを作る」を押すと 4 文字のコードが入ります。
3. 相手に表示する名前を入力します。
4. リレーは初期値の `https://cdn.moq.dev/anon` のままにします。
5. 「このコードで入る」を押し、マイクの使用を許可します。
6. 「押して話す」ボタンを押している間、話すことができます。ボタンを離すと送信が止まります。

`cdn.moq.dev/anon` は誰でも使える公開リレーです。グループを分けているのはコードだけなので、同じコードを知っている人は誰でも参加できます。機密性の高い会話には使わないでください。

別の MoQ リレーを使う場合は、リレー欄にその URL を入力します。同じグループの全員が同じリレーを使う必要があります。
