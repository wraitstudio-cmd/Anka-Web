$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

try {
    [Console]::OutputEncoding = [Text.Encoding]::UTF8
    $OutputEncoding = [Text.Encoding]::UTF8
} catch { }

try {
    $tp = [Net.SecurityProtocolType]::Tls12
    [Net.ServicePointManager]::SecurityProtocol = $tp
} catch { }

$base = 'https://raw.githubusercontent.com/'
$surumUrl = $base + 'wraitstudio-cmd/Anka-Web/' +
    'refs/heads/main/latest.yml'
$ua = 'AnkaWeb-Kurulum/2.0'

function Baslik { param([string]$m)
    Write-Host ""
    Write-Host "  $m" -ForegroundColor Cyan
    Write-Host ""
}

function BaytYaz { param([double]$b)
    if ($b -ge 1GB) { return "{0:N2} GB" -f ($b / 1GB) }
    if ($b -ge 1MB) { return "{0:N2} MB" -f ($b / 1MB) }
    if ($b -ge 1KB) { return "{0:N1} KB" -f ($b / 1KB) }
    return "{0:N0} B" -f $b
}

function SureYaz { param([double]$s)
    if ($s -lt 60) { return "{0:N0} sn" -f [Math]::Max(0, $s) }
    if ($s -lt 3600) {
        $d = [Math]::Floor($s / 60)
        $k = [Math]::Round($s % 60)
        return "{0:N0} dk {1:N0} sn" -f $d, $k
    }
    $sa = [Math]::Floor($s / 3600)
    $dk = [Math]::Floor(($s % 3600) / 60)
    return "{0:N0} sa {1:N0} dk" -f $sa, $dk
}

function SurumAl {
    $r = Invoke-WebRequest -Uri $surumUrl -UseBasicParsing `
        -TimeoutSec 20 -Headers @{ 'User-Agent' = $ua }
    $c = [string]$r.Content
    $surum = $null
    $adresler = @{}
    foreach ($satir in ($c -split "`r?`n")) {
        $t = $satir.Trim()
        if ($t -match '^version\s*:\s*(.+)$') {
            $surum = $Matches[1].Trim().Trim('"').Trim("'")
        } elseif ($t -match '^url_([a-zA-Z0-9_]+)\s*:\s*(.+)$') {
            $k = $Matches[1].Trim().ToLower()
            $v = $Matches[2].Trim().Trim('"').Trim("'")
            $adresler[$k] = $v
        }
    }
    if (-not $surum -or $adresler.Count -eq 0) {
        throw "latest.yml beklenen bicimde degil."
    }
    return [pscustomobject]@{
        Surum    = $surum
        Adresler = $adresler
    }
}

function KurulumSec { param($bilgi)
    $u = $bilgi.Adresler
    if ($u.ContainsKey('exe') -and $u['exe']) {
        return [pscustomobject]@{
            Adres = $u['exe']; Tur = 'exe'
        }
    }
    if ($u.ContainsKey('msi') -and $u['msi']) {
        return [pscustomobject]@{
            Adres = $u['msi']; Tur = 'msi'
        }
    }
    throw "Windows icin uygun kurulum dosyasi yok."
}

function Indir { param([string]$adres, [string]$hedef)
    $istek = [Net.HttpWebRequest]::Create($adres)
    $istek.Method = 'GET'
    $istek.UserAgent = $ua
    $istek.AllowAutoRedirect = $true
    $istek.Timeout = 30000
    $istek.ReadWriteTimeout = 60000
    try {
        $gz = [Net.DecompressionMethods]::GZip
        $df = [Net.DecompressionMethods]::Deflate
        $istek.AutomaticDecompression = $gz -bor $df
    } catch { }

    $yanit = $null; $akis = $null; $dosya = $null
    try {
        $yanit = $istek.GetResponse()
        $toplam = $yanit.ContentLength
        $akis = $yanit.GetResponseStream()
        $dosya = [IO.File]::Create($hedef)
        $tampon = [byte[]]::new(4194304)

        $okunan = [long]0
        $kron = [Diagnostics.Stopwatch]::StartNew()
        $sonRapor = [long]0
        $sonBayt = [long]0
        $sonTik = [Diagnostics.Stopwatch]::StartNew()

        while (($n = $akis.Read($tampon, 0, $tampon.Length)) -gt 0) {
            $dosya.Write($tampon, 0, $n)
            $okunan += $n
            $ms = $kron.ElapsedMilliseconds
            if ($ms - $sonRapor -lt 500) { continue }
            $sonRapor = $ms
            $tikSn = $sonTik.Elapsed.TotalSeconds
            if ($tikSn -le 0.05) { continue }
            $anlik = ($okunan - $sonBayt) / $tikSn
            $sonTik.Restart()
            $sonBayt = $okunan
            $ort = 0
            if ($kron.Elapsed.TotalSeconds -gt 0) {
                $ort = $okunan / $kron.Elapsed.TotalSeconds
            }
            $hiz = (BaytYaz $anlik) + '/sn'
            if ($toplam -gt 0) {
                $yuzde = [Math]::Min(100,
                    [int](($okunan / $toplam) * 100))
                $kalan = [Math]::Max(0, $toplam - $okunan)
                $kalanSn = 0
                if ($ort -gt 1) { $kalanSn = $kalan / $ort }
                $durum = '{0} / {1} | {2} | Kalan: {3}' -f `
                    (BaytYaz $okunan), (BaytYaz $toplam), `
                    $hiz, (SureYaz $kalanSn)
                Write-Progress -Activity 'Anka Web indiriliyor' `
                    -Status $durum -PercentComplete $yuzde
            } else {
                $durum = '{0} | {1}' -f (BaytYaz $okunan), $hiz
                Write-Progress -Activity 'Anka Web indiriliyor' `
                    -Status $durum
            }
        }
    } finally {
        try { if ($dosya) { $dosya.Close() } } catch { }
        try { if ($akis) { $akis.Close() } } catch { }
        try { if ($yanit) { $yanit.Close() } } catch { }
        try {
            Write-Progress -Activity 'Anka Web indiriliyor' -Completed
        } catch { }
    }
}

function Kur { param([string]$yol, [string]$tur)
    if ($tur -eq 'exe') {
        $p = Start-Process -FilePath $yol `
            -ArgumentList '/S' -Wait -PassThru
        return $p.ExitCode
    }
    if ($tur -eq 'msi') {
        $a = "/i `"$yol`" /quiet /norestart"
        $p = Start-Process -FilePath 'msiexec.exe' `
            -ArgumentList $a -Wait -PassThru
        return $p.ExitCode
    }
    return 1
}

try { Clear-Host } catch { }
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "       Anka Web Kurulum Sihirbazi        " -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Cyan

$hedef = $null
try {
    Baslik "Surum bilgisi aliniyor..."
    $bilgi = SurumAl
    Write-Host "[+] Surum: $($bilgi.Surum)" -ForegroundColor Green
    Write-Host "[+] Isletim sistemi: Windows" -ForegroundColor Green

    $kurulum = KurulumSec -bilgi $bilgi
    $uri = [Uri]$kurulum.Adres
    $dosyaAdi = [IO.Path]::GetFileName($uri.AbsolutePath)
    if (-not $dosyaAdi) {
        $dosyaAdi = "AnkaWeb-$($bilgi.Surum).$($kurulum.Tur)"
    }
    $hedef = Join-Path ([IO.Path]::GetTempPath()) $dosyaAdi

    Baslik "Indiriliyor: $dosyaAdi"
    Indir -adres $kurulum.Adres -hedef $hedef

    $boyut = [Math]::Round((Get-Item $hedef).Length / 1MB, 2)
    Write-Host "[+] Indirme tamamlandi: $boyut MB" `
        -ForegroundColor Green

    Baslik "Kuruluyor..."
    $cikis = Kur -yol $hedef -tur $kurulum.Tur

    if ($cikis -eq 0 -or $cikis -eq 3010) {
        Write-Host "[+] Kurulum basarili." -ForegroundColor Green
    } else {
        Write-Host "[!] Kurulum kodu: $cikis" -ForegroundColor Yellow
    }
} catch {
    $msg = $_.Exception.Message
    Write-Host "[-] Hata: $msg" -ForegroundColor Red
    if ($_.InvocationInfo) {
        $ln = $_.InvocationInfo.ScriptLineNumber
        Write-Host "    Satir: $ln" -ForegroundColor Red
    }
} finally {
    if ($hedef -and (Test-Path $hedef)) {
        try {
            Remove-Item $hedef -Force -ErrorAction SilentlyContinue
        } catch { }
    }
    Write-Host ""
    Write-Host "[i] Bitti. Enter'a basin..." -ForegroundColor Cyan
    try { Read-Host | Out-Null }
    catch {
        try { [Console]::ReadKey($true) | Out-Null } catch { }
    }
}