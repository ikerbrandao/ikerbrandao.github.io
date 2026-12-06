# Reki.Bio — WebBio 2.0

Bio pessoal do **Reki!** (Discord `reki_em` · Steam `Rek1!`), em HTML, CSS e JavaScript puro (sem build).
Visual baseado no perfil do Discord (banner, avatar redondo com status de lua, "Waiting for the sea"
e coleção de jogos) por cima do fundo animado do perfil Steam (jardim japonês ao luar).

No ar em **https://ikerbrandao.github.io** (GitHub Pages, branch `main`, pasta raiz).

Base: [Nohxx.Bio](https://github.com/BoxxCodes/Nohxx.Bio), da **BoxCodes**, por Felipe Schmitz. Leia a [Licença](LICENSE.md).

## Estrutura

```
index.html          perfil (tela de revelação, cartão estilo Discord, jogos, links, player)
configs.html        My Specs (hardware, periféricos, configs do CS2)

css/theme.css       tema base da BoxCodes
css/reki.css        camada do Reki! (cores da noite, banner, avatar, jogos, equalizador)
assets/banner.jpg   o banner do perfil do Discord do Reki!

scripts/yt-audio.js player oficial do YouTube com cara de <audio> (começa em 4:56, faz loop)
scripts/index.js    status Steam, revelação, player, horas da Steam, botão de copiar o Discord
scripts/live.js     carrega data/specs.json

data/specs.json        specs          (gerado por tools/specs.bat)
data/steam-hours.json  horas na Steam (gerado por tools/specs.bat)
data/steam.json        status Steam   (gerado por tools/sync-steam.mjs)
```

## Música

**Time — Pink Floyd** (The Dark Side of the Moon, 1973), tocada pelo player oficial do YouTube
(`Qr0-7Ds79zo`), começando em **4:56** e voltando para 4:56 no fim. Para trocar, mude
`data-video` e `data-start` (em segundos) no `<div id="yt-player">` do `index.html`.

Os navegadores não deixam tocar som antes da pessoa interagir com a página: o site tenta tocar
na hora e, se for bloqueado, começa no primeiro clique (o "CLICK TO REVEAL" já conta).
A música continua tocando ao abrir My Specs (a página abre numa camada por cima do perfil).

## Specs e horas da Steam

No Windows, dentro da pasta do projeto, rode no CMD:

```
tools\specs.bat
```

- Lê CPU, GPU + VRAM, placa-mãe, RAM, discos, Windows, monitor e áudio; e, na pasta da Steam,
  as configs do CS2 e a soma das horas jogadas (`localconfig.vdf`).
- Tudo também vai para a área de transferência.

Teclado e headset o Windows não sabe o modelo: edite o `"—"` em `data/specs.json`.

## Status da Steam

`node tools/sync-steam.mjs` atualiza `data/steam.json` (online, ausente, ocupado, jogando, offline).
No GitHub, a Action `.github/workflows/steam-sync.yml` faz isso sozinha a cada 5 minutos.

## Abrindo o site no seu PC

Dê dois cliques em **`abrir-site.bat`** (na pasta do projeto) ou, no CMD, dentro da pasta:

```
abrir-site.bat
```

Ele liga um servidor local (só para este computador) e abre `http://localhost:8080/` no navegador.
Deixe a janela preta aberta enquanto usa o site; para parar, feche a janela.
Abrir o `index.html` direto com dois cliques não funciona direito: o navegador bloqueia os
scripts e o player do YouTube em arquivos locais (`file://`).

## Créditos

- Base do site: **BoxCodes**, por Felipe Schmitz ([Nohxx.Bio](https://github.com/BoxxCodes/Nohxx.Bio)).
- Animações ASCII: [ascii-magic-art](https://www.ascii-magic.com/ascii) (MIT).
- Ícones animados: [lucide-animated](https://lucide-animated.com/) (MIT).
- Fundo: item de perfil da Steam usado no perfil do Reki!.
- Música: *Time*, Pink Floyd — © Pink Floyd Music Ltd. / Pink Floyd Records. Capa usada só para identificação.
