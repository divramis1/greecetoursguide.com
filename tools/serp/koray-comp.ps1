param([string]$Tag,[string]$Kw)
# Heuristic Koray score for SERP competitors: question H2s, answer-first sections, hedges, fluff, lists, length.
[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
$sp=Split-Path -Parent $MyInvocation.MyCommand.Path
$urls=@([IO.File]::ReadAllLines("$sp\serp_$Tag.txt")|?{$_.Trim()})|Select-Object -First 10
$ua='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'
# OTA pages are measured like every other row (user 2026-12-05 "report also the ota"); only social and video rows are skipped.
$skip='facebook\.com|instagram\.com|tiktok\.com|youtube\.com'
$ota='getyourguide\.|tripadvisor\.|viator\.|booking\.com|expedia\.|klook\.'
$i=0
foreach($u in $urls){
  $i++
  if($u -match $skip){ "$i|OTA|-|-|-|-|$u"; continue }
  $md=$null; $html=$null; $isOta=$u -match $ota
  $kws=New-Object Microsoft.PowerShell.Commands.WebRequestSession; $kua=$ua; if($u -like 'https://mythailandtours.org/*' -and $false -and (Test-Path $env:MGT_GATE_JSON)){ $gj=[IO.File]::ReadAllText($env:MGT_GATE_JSON)|ConvertFrom-Json; $kua=$gj.ua; foreach($k in $gj.cookies){ $kws.Cookies.Add((New-Object System.Net.Cookie($k.name,$k.value,$k.path,$k.domain.TrimStart('.')))) } }
  if(-not $isOta){ try{ $html=(Invoke-WebRequest $u -UseBasicParsing -TimeoutSec 40 -UserAgent $kua -WebSession $kws).Content } catch {} }
  $useMd=$false
  if($isOta -or -not $html -or $html.Length -lt 3000){ try{ $md=(Invoke-WebRequest "https://r.jina.ai/$u" -UseBasicParsing -TimeoutSec 60 -UserAgent $ua).Content; $useMd=$true } catch {} }
  # an error or captcha page is not content: report the row as blocked instead of counting its words
  if($useMd -and $md -match 'Warning: (Target URL returned error|This page maybe requiring CAPTCHA)'){ $useMd=$false; $md=$null; $html=$null }
  if($useMd -and $md){
    $lines=$md -split "`n"; $h2=@($lines|?{ $_ -match '^##\s+' }|%{ ($_ -replace '^#+\s*','').Trim() })
    $body=($lines|?{ $_ -notmatch '^\s*(\[|!\[|\*\s*\[|#|Title:|URL Source:|Markdown Content:)' -and $_.Trim().Length -gt 60 }) -join ' '
    $firstParas=@(); $cur=$false; foreach($l in $lines){ if($l -match '^##\s+'){ $cur=$true; continue }; if($cur -and $l.Trim().Length -gt 40){ $firstParas+=$l; $cur=$false } }
    $lists=@($lines|?{ $_ -match '^\s*[-*]\s+\w' }).Count
  } elseif($html) {
    $b=$html -replace '(?s)<script.*?</script>',' ' -replace '(?s)<style.*?</style>',' ' -replace '(?s)<(nav|header|footer|aside)[^>]*>.*?</\1>',' '
    $h2=@([regex]::Matches($b,'(?s)<h2[^>]*>(.*?)</h2>')|%{ [Net.WebUtility]::HtmlDecode(($_.Groups[1].Value -replace '<[^>]+>','')).Trim() }|?{$_})
    $ps=@([regex]::Matches($b,'(?s)<p[^>]*>(.*?)</p>')|%{ [Net.WebUtility]::HtmlDecode(($_.Groups[1].Value -replace '<[^>]+>','')).Trim() }|?{ $_.Length -gt 60 })
    $body=$ps -join ' '
    $firstParas=@(); foreach($sec in [regex]::Split($b,'(?=<h2)')|Select-Object -Skip 1){ $p=([regex]::Match($sec,'(?s)<p[^>]*>(.*?)</p>')).Groups[1].Value -replace '<[^>]+>',''; if($p){ $firstParas+=$p } }
    $lists=([regex]::Matches($b,'<li')).Count
  } else { "$i|FAIL|-|-|-|-|$u"; continue }
  $w=([regex]::Matches($body,"[\p{L}\p{N}][\p{L}\p{N}'-]*")).Count
  # a half-rendered page gives a meaningless score: hand it to measure-row for a second read
  if($w -lt 50){ "$i|FAIL|-|-|-|-|$u"; continue }
  $q=@($h2|?{ $_ -match '\?\s*$' }).Count
  $af=@($firstParas|?{ $n=([regex]::Matches($_,"[\p{L}\p{N}]+")).Count; $n -ge 15 -and $n -le 70 }).Count
  $hed=([regex]::Matches($body,'(?i)\b(should|might|could|would|may|several|various|likely|generally|perhaps|usually|typically|approximately|numerous|occasionally|often|many|probably)\b')).Count
  $fluff=([regex]::Matches($body,'(?i)\b(stunning|breathtaking|magical|unforgettable|amazing|incredible|perfect|iconic|hidden gem|must-see)\b')).Count
  $kwc=([regex]::Matches($body,[regex]::Escape($Kw),'IgnoreCase')).Count
  $s=10
  if($h2.Count){ $s+=[math]::Round(25*$q/$h2.Count) ; $s+=[math]::Round(20*[math]::Min(1,$af/[math]::Max(1,$h2.Count))) }
  if($w -gt 0){ $hd=1000*$hed/$w; $s+=[math]::Max(0,15-[math]::Round($hd*1.5)); $fd=1000*$fluff/$w; $s+=[math]::Max(0,10-[math]::Round($fd*2)) }
  if($lists -gt 3){ $s+=5 }; if($h2.Count -ge 6){ $s+=5 }; if($w -ge 1500){ $s+=5 }; if($kwc -ge 3){ $s+=5 }
  $s=[math]::Min(100,$s)
  "$i|$s|$w|$($h2.Count)|$q|$af|$u"
  Start-Sleep -Milliseconds 300
}
