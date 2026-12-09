param([string[]]$Kw,[switch]$SkipPull,[string]$Source='google top 10 via Startpage')
# One-call SERP stage for greecetoursguide.com: parallel Startpage (google.gr) pulls + Koray, re-measure failed rows, multipliers, serp/<slug>.md and serp/_reply.md (frozen reply format). Reads only.
$sp=Split-Path -Parent $MyInvocation.MyCommand.Path; $root=Split-Path -Parent (Split-Path -Parent $sp); $u8=New-Object Text.UTF8Encoding $false
$D=[string][char]0x2014; $DOT=[string][char]0x00B7
$jobs=@{}; foreach($k in $Kw){ $tag=($k.ToLower() -replace ' ','-'); $jobs[$k]=Start-Job { param($s,$q,$t,$kk,$sk) if(-not $sk){ & "$s\serpq.ps1" -Q $q -Tag $t *> "$s\pull_$t.log" }; & "$s\koray-comp.ps1" -Tag $t -Kw $kk } -ArgumentList $sp,$k.ToLower(),$tag,$k,$SkipPull.IsPresent }
Wait-Job @($jobs.Values) -Timeout 1500 | Out-Null
$reply=New-Object Text.StringBuilder
foreach($k in $Kw){ $tag=($k.ToLower() -replace ' ','-')
 $rows=@(Receive-Job $jobs[$k] | ?{ $_ -match '^\d+\|' } | %{ $_ -replace '\|-\|-\|-\|-\|','|' })
 $parsed=@(); foreach($r in $rows){ $p=$r -split '\|'; $i=[int]$p[0]; $url=$p[-1]
  if($p[1] -eq 'OTA'){ $note=if($url -match 'facebook\.|instagram\.|tiktok\.'){'social'}elseif($url -match 'youtube\.'){'video'}else{'OTA'}; $parsed+=[pscustomobject]@{i=$i;k=$D;w="$D ($note)";wn=0;url=$url}; continue }
  if($p[1] -eq 'FAIL' -or [int]$p[2] -eq 0){
   $m=& "$sp\measure-row.ps1" -Urls $url -Kw $k.ToLower() 2>$null | select -First 1; $kk=[regex]::Match([string]$m,'koray=(\d+)').Groups[1].Value; $ww=[regex]::Match([string]$m,'words=(\d+)').Groups[1].Value
   if($kk -and $ww -and [int]$ww -gt 0){ $parsed+=[pscustomobject]@{i=$i;k=$kk;w=('{0:N0}' -f [int]$ww);wn=[int]$ww;url=$url} } else { $parsed+=[pscustomobject]@{i=$i;k=$D;w="$D (blocked)";wn=0;url=$url} }; continue }
  $parsed+=[pscustomobject]@{i=$i;k=$p[1];w=('{0:N0}' -f [int]$p[2]);wn=[int]$p[2];url=$url} }
 $parsed=@($parsed|sort i); $big=$parsed|sort wn -Descending|select -First 1; $bh=([uri]$big.url).Host -replace '^www\.',''; $best=($parsed|?{ $_.k -match '^\d+$' }|%{ [int]$_.k }|Measure-Object -Maximum).Maximum
 $mult=@(1.1,1.33,1.36,1.4,1.5,1.55|%{ "x$_ = {0:N0}" -f [math]::Round($big.wn*$_,[MidpointRounding]::AwayFromZero) }) -join " $DOT "
 $state='not built yet'; if(Test-Path "$root/src/content/pages/$tag.md"){ Push-Location $root; $n=& node --input-type=module -e "import fs from 'node:fs';import {measureHtml} from './tools/density-lib.mjs';console.log(measureHtml(fs.readFileSync('dist/$tag/index.html','utf8'),'tours').words)"; Pop-Location; $state="live, {0:N0} words" -f [int]$n }
 $md="# SERP $D $tag ($Source, kw ""$($k.ToLower())"") $D $state`n`n| # | Koray | Content length | URL |`n|---|---:|---:|---|`n"
 $tb="**$($k.ToLower())** $DOT [https://greecetoursguide.com/$tag/](https://greecetoursguide.com/$tag/) ($state)`n`n| # | Koray | Content length | URL |`n|---|---:|---:|---|`n"
 foreach($r in $parsed){ $dec=[uri]::UnescapeDataString($r.url); $lnk=$r.url -replace '\(','%28' -replace '\)','%29'; $md+="| $($r.i) | $($r.k) | $($r.w) | $dec |`n"; $tb+="| $($r.i) | $($r.k) | $($r.w) | [$dec]($lnk) |`n" }
 $md+="`n- Biggest: {0:N0} ($bh) $DOT $mult`n- Best competitor Koray: $best`n" -f $big.wn
 $tb+="`nTop content: {0:N0} words ($bh) $DOT best competitor Koray $best`n$mult`n`n" -f $big.wn
 [IO.File]::WriteAllText("$root\serp\$tag.md",$md,$u8); [void]$reply.Append($tb) }
[IO.File]::WriteAllText("$root\serp\_reply.md",$reply.ToString(),$u8); $reply.ToString()
