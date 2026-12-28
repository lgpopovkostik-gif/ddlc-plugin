# DDLC Offline — сайт для GitHub Pages (v1.10.1)

Облегчённая копия сайта без плагина (150 МБ не влезает в репозиторий GitHub — файл лежит в Release).
Кнопки «Скачать» ведут на файл из GitHub Release.

## Автоматически (2 минуты): publish.bat

1. Установи Git и GitHub CLI (один раз), в PowerShell:
       winget install Git.Git GitHub.cli
   закрой и снова открой терминал.
2. Запусти **publish.bat** (можно с именем репозитория: publish.bat my-repo).
3. Войдёт в GitHub через браузер (код с экрана), затем сам:
   - создаст публичный репозиторий;
   - зальёт index.html и assets;
   - создаст Release v1.10.1 и прикрепит плагин из ..\site\download\;
   - подставит ссылки на релиз в index.html;
   - включит GitHub Pages и напечатает адрес сайта.
4. Через 1–2 минуты открой напечатанный адрес: https://ЛОГИН.github.io/РЕПО/

## Вручную

Замени в index.html https://github.com/USER/REPO/releases/download/v1.10.1 на ссылку своего релиза
(PowerShell: см. _ЗАМЕНИТЕ_ССЫЛКУ.txt), загрузи index.html и assets в репозиторий,
включи Settings -> Pages -> Deploy from a branch -> main / (root).
Плагин DDLC_Offline_AyuGram_v1_10_1.plugin и .sha256 прикрепи к Release с тегом v1.10.1.
