# 👑 Sorteio dos Imperadores

Sorteador da comunidade do canal [imperador-gamer](https://www.youtube.com/@imperador-gamer007).

Site estático: funciona só com HTML, CSS e JavaScript, sem servidor, sem chave de API e sem precisar
mudar nada no YouTube.

A lista de participantes é só do streamer: tudo fica salvo no navegador de quem está usando.
Quem abrir o link do site vê um sorteador vazio e não tem acesso à lista nem ao histórico.

Para trocar a foto do canal, substitua `assets/avatar.jpg` (imagem quadrada, de preferência 512×512).

## Como usar

No topo, escolha **o que vai sortear**: **Nomes** ou **Números**.

### Sorteio de nomes

1. **Participantes**: cole a lista, um nome por linha.
   - Se copiar direto os comentários do vídeo ou o chat da live, clique em **Extrair @**:
     a lista fica só com os nomes de usuário (`@fulano`), sem repetidos.
2. **Prêmio**: escreva o prêmio e escolha a plataforma.
3. **Modo**:
   - **Roleta**: a roda gira e trava no vencedor.
   - **Battle Royale**: os nomes vão sendo eliminados até sobrar um.
4. Escolha quantos **ganhadores** e clique em **Iniciar sorteio**.
5. No palco, aperte **Sortear** (ou a tecla **Espaço**).
   Depois dos ganhadores, o botão passa a sortear **suplentes**.
6. Na tela do vencedor:
   - **Baixar card**: imagem 1080×1080 pronta para postar na aba Comunidade.
   - **Copiar resultado**: texto pronto para colar no chat ou na descrição.

### Sorteio de números

1. Escolha a faixa (**De** / **Até**) ou use um atalho: 1–10, 1–50, 1–100, 1–500, 1–1000.
   Vai de 0 até 999.999.
2. Escreva o prêmio, escolha quantos números sortear e clique em **Iniciar sorteio**.
3. Os rolos do caça-níquel giram e travam um dígito por vez.
   Na mesma rodada, um número que já saiu **não se repete**.

### Atalhos
| Tecla | Ação |
|---|---|
| Espaço | Sortear / próximo |
| F | Tela cheia |
| Esc | Fechar janela |

### Opções
- **Uma chance por pessoa**: nomes repetidos contam uma vez só (ignora `@`, maiúsculas e acentos).
- **Quem já ganhou fica de fora**: usa o histórico salvo neste navegador.

O histórico (ícone de relógio) e a última lista ficam salvos no navegador (`localStorage`).

### É justo?
O sorteio usa `crypto.getRandomValues`, o gerador criptográfico do navegador, sem viés.
O vencedor é escolhido antes da animação começar: a roleta e o Battle Royale só mostram o resultado.

## Publicar no GitHub Pages

1. Crie um repositório no GitHub (ex.: `imperador-sorteio`) e envie estes arquivos.
2. Em **Settings → Pages**, em *Source* escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`.
3. Em alguns minutos o site fica em `https://SEU-USUARIO.github.io/imperador-sorteio/`.

### Ao publicar uma atualização
Aumente o número de versão (`?v=2`, `?v=3`…) nos links de CSS e JS do `index.html`.
Assim o navegador de quem já abriu o site baixa os arquivos novos, em vez de usar a cópia antiga do cache.

## Rodar no computador

Abra o `index.html` direto no navegador, ou sirva a pasta:

```powershell
python -m http.server 8080
```

e acesse http://localhost:8080.

## Estrutura

```
index.html        página única
css/style.css     visual gamer (HUD de arena)
js/utils.js       aleatoriedade, leitura da lista, armazenamento
js/audio.js       efeitos sonoros (Web Audio, sem arquivos)
js/confetti.js    confete
js/wheel.js       Roleta
js/royale.js      Battle Royale
js/slot.js        caça-níquel do sorteio de números
js/card.js        card PNG do vencedor
js/app.js         fluxo do app
assets/avatar.jpg foto do canal (topo, roleta, card e ícone da aba)
```
