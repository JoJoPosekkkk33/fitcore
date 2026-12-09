# FITCORE: como transformar em app

Esta pasta é o FITCORE pronto para virar aplicativo. Ela já tem:

- **index.html**: o app completo, igual ao site do Claude.
- **Login e sincronização próprios** (Supabase). Cada pessoa cria a própria conta, e os dados aparecem em qualquer celular ou computador em que ela entrar.
- **Funcionamento sem internet** (sw.js). Depois de aberto uma vez, o app funciona offline e sincroniza quando a internet voltar.
- **Ícones** (pasta icons) e **manifesto** (manifest.webmanifest), que dão nome, ícone e cor ao app.
- **Política de privacidade** (privacidade.html), exigida pela Play Store.

São 4 etapas. Nenhuma exige programar.

---

## Etapa 1: colocar o app na internet (Netlify, grátis)

1. Acesse **app.netlify.com/drop** e entre com a sua conta, a mesma do site da lanchonete.
2. Arraste **a pasta fitcore-app inteira** para a página.
3. Em segundos aparece um endereço do tipo `https://nome-aleatorio.netlify.app`.
4. Para trocar o nome: **Site configuration → Change site name**, por exemplo `fitcore-app`. O endereço vira `https://fitcore-app.netlify.app`.

Abra esse endereço no celular para testar. No Chrome do Android, o menu ⋮ mostra **"Instalar app"**. Isso já instala o FITCORE com ícone na tela inicial, mesmo antes do APK.

## Etapa 2: ligar o login ao seu endereço (Supabase)

No painel do Supabase (supabase.com/dashboard), abra o projeto **fitcore**:

1. **Authentication → URL Configuration**
   - **Site URL**: cole o seu endereço do Netlify (ex.: `https://fitcore-app.netlify.app`).
   - **Redirect URLs**: adicione o mesmo endereço.
2. **Authentication → Sign In / Providers → Email**: deixe **"Confirm email"** ligado. Assim, quem criar conta recebe um link para confirmar o email. Se quiser que a pessoa entre direto, sem confirmar, desligue essa opção.

Sem o passo 1, o link de confirmação enviado por email abre um endereço que não existe.

## Etapa 3: gerar o APK (PWABuilder, grátis)

1. Acesse **pwabuilder.com** e cole o seu endereço do Netlify.
2. Clique em **Package For Stores → Android → Generate Package**.
   - **Package ID**: algo como `app.netlify.fitcore`. Ele é a "identidade" do app e não pode mudar depois.
   - **App name**: FITCORE.
   - Deixe o resto como está.
3. Baixe o arquivo .zip. Dentro dele vêm:
   - um arquivo **.apk**, para instalar direto no celular;
   - um arquivo **.aab**, que é o formato enviado para a Play Store;
   - um arquivo de **chave de assinatura** (signing key) e um texto com as senhas dela.

> **Guarde a chave de assinatura e as senhas num lugar seguro** (Google Drive, por exemplo). Sem elas, você nunca mais consegue atualizar o app na Play Store.

4. O zip também traz um arquivo **assetlinks.json**. Para o app abrir sem a barra de endereço do navegador:
   - crie dentro da pasta fitcore-app uma pasta chamada `.well-known`;
   - coloque o assetlinks.json dentro dela;
   - publique de novo no Netlify, arrastando a pasta como na etapa 1.

### Instalar o APK no seu celular
Mande o .apk para o celular (WhatsApp, Drive ou cabo) e toque nele. O Android pede para **permitir instalar de fontes desconhecidas**: permita só para esse arquivo.

## Etapa 4: publicar na Play Store (opcional)

1. Crie uma conta em **play.google.com/console**. A taxa é única, de US$ 25.
2. **Criar app**: nome FITCORE, idioma português (Brasil), app gratuito.
3. Envie o arquivo **.aab** em **Produção → Criar nova versão**.
4. Preencha a ficha da loja:
   - descrição;
   - capturas de tela (tire prints do app no celular);
   - ícone: use `icons/icon-512.png`.
5. **Política de privacidade**: informe `https://SEU-ENDERECO/privacidade.html`.
   - **Antes**, abra o arquivo privacidade.html e troque **EMAIL DE CONTATO** pelo email em que você quer receber pedidos dos usuários.
6. Responda os questionários do Google (classificação de conteúdo, público-alvo, segurança dos dados):
   - O app coleta **email** (conta) e **dados de saúde e condicionamento físico** (peso, refeições, treinos, sono).
   - Os dados são **criptografados em trânsito**.
   - O usuário **pode pedir a exclusão** dos dados: o app tem "Excluir minha conta" e "Apagar todos os dados".
   - **Público-alvo: adultos (18+)**.
7. Contas novas de desenvolvedor pessoal precisam fazer um **teste fechado com pelo menos 12 pessoas por 14 dias** antes de liberar para todo mundo. O próprio Console mostra esse passo.

---

## Como atualizar o app depois

1. Peça para o Claude fazer a melhoria no site.
2. Peça para gerar de novo a pasta fitcore-app.
3. Abra o sw.js e aumente o número em `const CACHE = "fitcore-v1"` (v2, v3…). É isso que avisa os celulares de que há versão nova.
4. Arraste a pasta de novo no Netlify, no mesmo site.

O app instalado se atualiza sozinho na próxima vez que for aberto com internet. **Não é preciso gerar um APK novo**, porque o APK abre o endereço do Netlify. Um APK novo só é necessário para trocar o nome, o ícone ou o Package ID.

## Informações técnicas

- Projeto Supabase: **fitcore** (região São Paulo), `https://mhgezbsnwnvzwvdsptqk.supabase.co`.
- Tabela `fitcore_data`: uma linha por usuário e tipo de dado. A segurança por linha (RLS) garante que cada pessoa só lê e altera os próprios dados.
- Função `delete_my_account()`: exclui a conta de quem está logado e todos os seus dados.
- A chave que aparece no index.html é a **chave pública** do Supabase. Ela foi feita para ficar no app; quem protege os dados são as regras de segurança do banco.
- As fotos de progresso ficam só no aparelho e não vão para a nuvem.
