# Adivinha Aí!

Jogo de festa: celular na testa, a turma dá as dicas. Funciona sem internet depois da primeira abertura.

**Etapa atual: 2** (modos Clássico e Caos, 10 temas, placar e prêmios). Vence quem acerta mais palavras.

## Publicar no GitHub Pages (não precisa instalar nada)
1. No repositório, abra **Settings > Pages**.
2. Em **Source**, escolha **GitHub Actions**.
3. Abra a aba **Actions**, clique em **Publicar o jogo** e em **Run workflow**.
4. Quando ficar verde, o link do jogo aparece ali. Ele já tem HTTPS.

Depois disso, cada mudança no código atualiza o mesmo link. No celular, a versão nova
aparece na segunda vez que o jogo é aberto com internet.

## Instalar no celular
- **iPhone:** abra o link no Safari, toque em Compartilhar e em **Adicionar à Tela de Início**.
- **Android:** abra no Chrome, toque nos três pontinhos e em **Instalar app** ou **Adicionar à tela inicial**.

## Rodar no seu computador (opcional)
1. Instale o Node.js (versão LTS) em https://nodejs.org.
2. Abra o terminal na pasta do jogo e rode `npm install` (só na primeira vez).
3. Rode `npm run celular`.
4. Com o celular no mesmo Wi-Fi, abra o endereço `https://...` que aparece em **Network**.
5. O celular avisa que o site não é seguro, porque o certificado é caseiro. Avance mesmo assim:
   é o seu próprio computador.

O modo sem internet só funciona no link publicado, não neste modo de teste.

## Mudar coisas
- **Nome do jogo:** `src/config.ts`. O ícone é o arquivo `public/icone.svg` e os PNGs ao lado.
- **Palavras:** `src/dados/temas/`. Cada arquivo é um tema; um arquivo novo vira um tema novo.
- **Regras do Caos:** `src/dados/regras.json` (nome, cor e chance de cada uma sair).
- **Minha Turma:** os temas criados no jogo ficam só no aparelho de quem criou.
- **Testes:** `npm test`.
