param([string[]]$Urls,[string]$Kw)
# Measure SERP rows that koray-comp could not read: r.jina.ai text render first, then a direct Chrome-UA HTML fetch (same Koray heuristic).
[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
$ua='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'
function Score($w,$h2,$q,$hed,$fl,$lists,$kwc){ $s=10; if($h2){ $s+=[math]::Round(25*$q/$h2) }; if($w -gt 0){ $s+=[math]::Max(0,15-[math]::Round(1000*$hed/$w*1.5)); $s+=[math]::Max(0,10-[math]::Round(1000*$fl/$w*2)) }; if($lists -gt 3){ $s+=5 }; if($h2 -ge 6){ $s+=5 }; if($w -ge 1500){ $s+=5 }; if($kwc -ge 3){ $s+=5 }; $s }
$hedRx='(?i)\b(should|might|could|would|may|several|various|likely|generally|perhaps|usually|typically|approximately|numerous|occasionally|often|many|probably)\b'
$flRx='(?i)\b(stunning|breathtaking|magical|unforgettable|amazing|incredible|perfect|iconic|hidden gem|must-see)\b'
foreach($u in $Urls){
 $done=$false
 try{ $m=(Invoke-WebRequest "https://r.jina.ai/$u" -UseBasicParsing -TimeoutSec 90 -UserAgent 'Mozilla/5.0').Content
  if($m -notmatch 'Warning: (Target URL returned error|This page maybe requiring CAPTCHA)'){
   $lines=$m -split "`n"; $h2=@($lines|?{ $_ -match '^##\s+' }|%{ ($_ -replace '^#+\s*','').Trim() })
   $body=($lines|?{ $_ -notmatch '^\s*(\[|!\[|\*\s*\[|#|Title:|URL Source:|Markdown Content:|Warning:)' -and $_.Trim().Length -gt 60 }) -join ' '
   $w=([regex]::Matches($body,"[\p{L}\p{N}][\p{L}\p{N}'-]*")).Count
   if($w -gt 50){ $q=@($h2|?{ $_ -match '\?\s*$' }).Count; $s=Score $w $h2.Count $q ([regex]::Matches($body,$hedRx)).Count ([regex]::Matches($body,$flRx)).Count @($lines|?{ $_ -match '^\s*[-*]\s+\w' }).Count ([regex]::Matches($body,[regex]::Escape($Kw),'IgnoreCase')).Count; "$u | koray=$s words=$w h2=$($h2.Count)"; $done=$true } } } catch {}
 if($done){ continue }
 try{ $h=(Invoke-WebRequest $u -UseBasicParsing -TimeoutSec 40 -UserAgent $ua -Headers @{'Accept-Language'='en-US,en;q=0.9'}).Content
  $h2=@([regex]::Matches($h,'(?is)<h2[^>]*>(.*?)</h2>')|%{ ([regex]::Replace($_.Groups[1].Value,'<[^>]+>','')).Trim() })
  $b=[regex]::Replace($h,'(?is)<(script|style|noscript|svg|header|footer|nav)[^>]*>.*?</\1>',' '); $t=[Net.WebUtility]::HtmlDecode([regex]::Replace($b,'<[^>]+>',' '))
  $w=([regex]::Matches($t,"[\p{L}\p{N}][\p{L}\p{N}'-]*")).Count
  if($w -lt 50){ "$u | ERR js-page words=$w"; continue }
  $q=@($h2|?{ $_ -match '\?\s*$' }).Count; $s=Score $w $h2.Count $q ([regex]::Matches($t,$hedRx)).Count ([regex]::Matches($t,$flRx)).Count ([regex]::Matches($b,'(?i)<li')).Count ([regex]::Matches($t,[regex]::Escape($Kw),'IgnoreCase')).Count
  "$u | koray=$s words=$w h2=$($h2.Count)" } catch { "$u | ERR $($_.Exception.Message)" }
}
