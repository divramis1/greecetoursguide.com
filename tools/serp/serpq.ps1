param([string]$Q,[string]$Tag)
$ErrorActionPreference='Stop'
[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
$sp=Split-Path -Parent $MyInvocation.MyCommand.Path
. (Join-Path $sp 'sp2.ps1')
"QUERY: $Q"
$urls=New-Object Collections.Generic.List[string]
foreach($pg in 1,2){
  $got=0
  foreach($try in 1,2,3){
    try{
      $h=Invoke-StartpageSearch -Query $Q -Region 'gr' -MaxAttempts 6 -Page $pg
      foreach($mm in [regex]::Matches($h,'<a[^>]*class="[^"]*result-link[^"]*"[^>]*href="([^"]+)"')){
        $u=[Net.WebUtility]::HtmlDecode($mm.Groups[1].Value)
        if($u -match '^https?://' -and -not ($urls -contains $u)){ $urls.Add($u); $got++ }
      }
    }catch{ "  page $pg try $try ERR $($_.Exception.Message)" }
    if($got -gt 0){ break }
    Start-Sleep -Seconds 20
  }
  "PAGE $pg -> $got"
  [IO.File]::WriteAllLines((Join-Path $sp "serp_$Tag.txt"),[string[]]@($urls | Select-Object -First 12),[Text.UTF8Encoding]::new($false))
  if($urls.Count -ge 10){ break }
}
[IO.File]::WriteAllLines((Join-Path $sp "serp_$Tag.txt"),[string[]]@($urls | Select-Object -First 12),[Text.UTF8Encoding]::new($false))
"FOUND $($urls.Count)"
$urls | Select-Object -First 12
