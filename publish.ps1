# ============================================================================
#  Публикация сайта DDLC Offline на GitHub Pages + плагин в GitHub Release
#  Запуск:  publish.bat            (репозиторий по умолчанию: ddlc-plugin)
#           publish.bat my-repo    (своё имя репозитория)
#  Требуется: Git и GitHub CLI (gh). Установка:
#      winget install Git.Git GitHub.cli
# ============================================================================
$ErrorActionPreference = "Continue"
$Repo = if ($args.Count -ge 1 -and $args[0]) { $args[0] } else { "ddlc-plugin" }
$Tag  = "v1.10.1"
$PluginName = "DDLC_Offline_AyuGram_v1_10_1.plugin"

function Stop-With([string]$msg) { throw $msg }

Push-Location $PSScriptRoot
try {
    if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
        Stop-With "Не найден GitHub CLI (gh). Установи: winget install GitHub.cli, потом закрой и снова открой PowerShell."
    }
    if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
        Stop-With "Не найден Git. Установи: winget install Git.Git, потом закрой и снова открой PowerShell."
    }

    # 1) вход в GitHub (один раз; откроется браузер)
    Write-Host "== Проверяю вход в GitHub ==" -ForegroundColor Cyan
    & gh auth status
    if ($LASTEXITCODE -ne 0) {
        Write-Host ""
        Write-Host "== Вход в GitHub ==" -ForegroundColor Cyan
        Write-Host "Откроется браузер. Войди под своим аккаунтом и введи код, который покажет GitHub."
        & gh auth login -h github.com -p https -w
        if ($LASTEXITCODE -ne 0) {
            Stop-With "Вход не выполнен. Запусти вручную: gh auth login  (GitHub.com -> HTTPS -> Yes -> Login with a web browser), потом снова publish.bat."
        }
    }
    & gh auth setup-git *> $null
    $User = (& gh api user --jq .login 2>$null | Out-String).Trim()
    if (-not $User -or $LASTEXITCODE -ne 0) { Stop-With "Не удалось узнать логин GitHub. Проверь вход командой: gh auth status" }
    Write-Host "== GitHub: $User  /  репозиторий: $Repo ==" -ForegroundColor Cyan

    # 2) публичный репозиторий (если его ещё нет)
    & gh repo view "$User/$Repo" *> $null
    if ($LASTEXITCODE -ne 0) {
        & gh repo create "$Repo" --public --description "Doki Doki Literature Club - offline plugin for AyuGram"
        if ($LASTEXITCODE -ne 0) { Stop-With "Не удалось создать репозиторий $Repo." }
    }

    # 3) заливаем файлы сайта (index.html + assets)
    if (-not (Test-Path ".git")) { & git init -b main | Out-Null }
    & git add -A
    & git -c user.name="$User" -c user.email="$User@users.noreply.github.com" commit -m "v1.10.1: site" *> $null
    & git remote remove origin *> $null
    & git remote add origin "https://github.com/$User/$Repo.git"
    & git branch -M main
    & git push -u origin main --force
    if ($LASTEXITCODE -ne 0) { Stop-With "Не удалось залить файлы на GitHub (git push)." }

    # 4) релиз с плагином и контрольной суммой
    $candidates = @(
        (Join-Path (Split-Path $PSScriptRoot -Parent) "site\download\$PluginName"),
        (Join-Path $PSScriptRoot "download\$PluginName"),
        (Join-Path (Split-Path $PSScriptRoot -Parent) "download\$PluginName")
    )
    $Plugin = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
    if (-not $Plugin) { Stop-With "Не найден файл плагина $PluginName (ожидался в ..\site\download\)." }
    $Sha = "$Plugin.sha256"
    $files = @($Plugin); if (Test-Path $Sha) { $files += $Sha }
    Write-Host "== Загружаю плагин в Release $Tag (150 МБ, подожди немного) ==" -ForegroundColor Cyan
    & gh release view $Tag -R "$User/$Repo" *> $null
    if ($LASTEXITCODE -ne 0) {
        & gh release create $Tag @files -R "$User/$Repo" -t $Tag -n "DDLC Offline AyuGram $Tag (149,96 MB)"
    } else {
        & gh release upload $Tag @files -R "$User/$Repo" --clobber
    }
    if ($LASTEXITCODE -ne 0) { Stop-With "Не удалось создать релиз с плагином." }

    # 5) подставляем ссылки на релиз в index.html и коммитим
    $placeholder = "https://github.com/USER/REPO/releases/download/$Tag"
    $real = "https://github.com/$User/$Repo/releases/download/$Tag"
    $htmlPath = Join-Path $PSScriptRoot "index.html"
    $html = [System.IO.File]::ReadAllText($htmlPath, [System.Text.Encoding]::UTF8)
    if ($html.Contains($placeholder)) {
        $html = $html.Replace($placeholder, $real)
        [System.IO.File]::WriteAllText($htmlPath, $html, (New-Object System.Text.UTF8Encoding($false)))
        & git add index.html
        & git -c user.name="$User" -c user.email="$User@users.noreply.github.com" commit -m "release download links" *> $null
        & git push
        if ($LASTEXITCODE -ne 0) { Stop-With "Не удалось залить обновлённый index.html (git push)." }
    }

    # 6) включаем GitHub Pages (ветка main, корень)
    & gh api -X POST "repos/$User/$Repo/pages" -f "source[branch]=main" -f "source[path]=/" *> $null
    if ($LASTEXITCODE -ne 0) {
        & gh api -X PUT "repos/$User/$Repo/pages" -f "source[branch]=main" -f "source[path]=/" *> $null
    }

    Write-Host ""
    Write-Host "ГОТОВО!" -ForegroundColor Green
    Write-Host "  Сайт:   https://$User.github.io/$Repo/   (Pages собирается 1-2 минуты)"
    Write-Host "  Плагин: $real/$PluginName"
    Write-Host ""
} catch {
    Write-Host ""
    Write-Host "ОШИБКА: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Можно выложить вручную по инструкции в README.md."
    exit 1
} finally {
    Pop-Location
}
