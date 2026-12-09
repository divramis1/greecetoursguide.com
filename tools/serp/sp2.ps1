# Startpage search behind the Anubis proof-of-work bot gate (v1.25.x).
#
# Anubis serves a challenge page instead of results. The client must find a nonce N
# such that SHA256(randomData + N) begins with `difficulty` zero hex nibbles, then
# GET /.within.website/x/cmd/anubis/api/pass-challenge to collect an auth cookie.
# Confirmed against static/js/worker/sha256-webcrypto.mjs: hash input is the plain
# concatenation randomData + nonce, and the check is on zero BYTES plus an optional
# high-nibble check when difficulty is odd.

$SP_UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'

function Resolve-AnubisChallenge {
  param([string]$RandomData,[int]$Difficulty)
  $nj=Join-Path (Split-Path -Parent $PSCommandPath) 'anubis.js'; if(-not (Test-Path $nj)){ $nj=Join-Path $sp 'anubis.js' }; $o=(& node $nj $RandomData $Difficulty) -split ' '; if($o.Count -eq 2){ return @{ nonce=[int64]$o[0]; hash=$o[1] } }
  $sha=[System.Security.Cryptography.SHA256]::Create()
  $enc=[Text.Encoding]::UTF8
  $zeroBytes=[math]::Floor($Difficulty/2)
  $oddNibble=($Difficulty % 2) -ne 0
  $n=0
  while($true){
    $h=$sha.ComputeHash($enc.GetBytes($RandomData+$n))
    $ok=$true
    for($i=0;$i -lt $zeroBytes;$i++){ if($h[$i] -ne 0){ $ok=$false; break } }
    if($ok -and $oddNibble -and (($h[$zeroBytes] -shr 4) -ne 0)){ $ok=$false }
    if($ok){ return @{ nonce=$n; hash=(($h|ForEach-Object{$_.ToString('x2')}) -join '') } }
    $n++
    if($n -gt 600000000){ throw 'anubis: nonce search exhausted' }
  }
}

function Invoke-StartpageSearch {
  param([Parameter(Mandatory=$true)][string]$Query,[string]$Region='gr',[int]$MaxAttempts=3,[int]$Page=1)
  $ProgressPreference='SilentlyContinue'
  $sess=New-Object Microsoft.PowerShell.Commands.WebRequestSession
  $sess.UserAgent=$SP_UA
  $hdr=@{'Accept-Language'='el-GR,el;q=0.9,en;q=0.8';'Referer'='https://www.startpage.com/';'Accept'='text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'}
  $body=@{query=$Query;cat='web';language='english';lui='english';t='device';sc='';region=$Region}
  if($Page -gt 1){ $body['page']=$Page }

  for($attempt=1;$attempt -le $MaxAttempts;$attempt++){
    $r=Invoke-WebRequest -Uri 'https://www.startpage.com/sp/search' -Method POST -Body $body -WebSession $sess -UseBasicParsing -Headers $hdr -TimeoutSec 60
    $c=$r.Content
    if($c -notmatch 'anubis_challenge'){ return $c }

    $raw=([regex]::Match($c,'(?is)id="anubis_challenge"[^>]*>(.*?)</script>')).Groups[1].Value
    if(-not $raw){ throw 'anubis: challenge block not found' }
    $ch=$raw|ConvertFrom-Json
    $prefix=''
    $pm=[regex]::Match($c,'(?is)id="anubis_base_prefix"[^>]*>(.*?)</script>')
    if($pm.Success){ try{ $prefix=($pm.Groups[1].Value|ConvertFrom-Json) }catch{ $prefix='' } }
    if($null -eq $prefix){ $prefix='' }

    $diff=[int]$ch.rules.difficulty
    $sw=[Diagnostics.Stopwatch]::StartNew()
    $sol=Resolve-AnubisChallenge -RandomData $ch.challenge.randomData -Difficulty $diff
    $sw.Stop()
    Write-Host ("anubis: difficulty {0} solved, nonce {1}, {2} ms" -f $diff,$sol.nonce,$sw.ElapsedMilliseconds)

    $redir=[uri]::EscapeDataString('https://www.startpage.com/sp/search')
    $pass="https://www.startpage.com$prefix/.within.website/x/cmd/anubis/api/pass-challenge?id=$($ch.challenge.id)&response=$($sol.hash)&nonce=$($sol.nonce)&redir=$redir&elapsedTime=$($sw.ElapsedMilliseconds)"
    try{
      Invoke-WebRequest -Uri $pass -WebSession $sess -UseBasicParsing -Headers $hdr -TimeoutSec 60 -MaximumRedirection 5 | Out-Null
    }catch{
      # a redirect to a POST-only endpoint can surface as an error; the cookie is what matters
    }
    try{ Invoke-WebRequest -Uri 'https://www.startpage.com/' -WebSession $sess -UseBasicParsing -Headers $hdr -TimeoutSec 60 | Out-Null }catch{}
    $ck=@($sess.Cookies.GetCookies('https://www.startpage.com')|ForEach-Object{$_.Name})
    Write-Host ("anubis: cookies now [{0}]" -f ($ck -join ', '))
    Start-Sleep -Seconds 5
  }
  throw "anubis: still gated after $MaxAttempts attempts"
}
