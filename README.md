# FITCORE

Nutrição, treinos, água, sono e evolução corporal num só lugar.

## Baixar

- **Android:** baixe o arquivo `FITCORE.apk` na página de [Releases](../../releases/latest) e toque nele no celular para instalar. Se o Android pedir, permita instalar apps desta fonte.
- **iPhone:** abra o endereço do site no **Safari**, toque em **Compartilhar** e depois em **Adicionar à Tela de Início**.

## Como funciona este repositório

- `www/`: o app (HTML, ícones, política de privacidade).
- `android-res/`: ícones e tela de abertura do Android.
- `.github/workflows/gerar-apk.yml`: a cada atualização, gera o APK nos servidores do GitHub, assina e publica em Releases.
- `.github/workflows/publicar-site.yml`: publica a pasta `www/` no GitHub Pages, que é o endereço usado no iPhone e no navegador.

A assinatura do APK usa o segredo `KEYSTORE_B64` do repositório (o arquivo da chave em base64). Guarde uma cópia da chave fora do GitHub.
