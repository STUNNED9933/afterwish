# Paints every line of prompts.txt with Z-Image Turbo, through the Comfy Desktop that is open on this PC, and saves the pictures in the "pictures" folder beside this file.
# Nothing is sent anywhere: it only talks to 127.0.0.1. A picture that is already there is skipped, so it can be stopped and started again.
param([int]$Each = 2, [int]$Port = 0)
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path; $out = Join-Path $here 'pictures'; New-Item -ItemType Directory -Force $out | Out-Null
$ports = if ($Port) { @($Port) } else { @(8188, 8000) + (8001..8010) + (8189..8199) }
$url = $null
foreach ($p in $ports) { try { $null = Invoke-RestMethod "http://127.0.0.1:$p/system_stats" -TimeoutSec 2; $url = "http://127.0.0.1:$p"; break } catch {} }
if (-not $url) { Write-Host 'Comfy Desktop is not open. Open it, start ComfyUI, wait until you see its canvas, then run this again.' -ForegroundColor Yellow; exit 1 }
Write-Host "Found ComfyUI at $url"
function Pick($node, $field, $want) { $i = Invoke-RestMethod "$url/object_info/$node"; $l = $i.$node.input.required.$field; $all = @($l[0]); if ($all.Count -eq 1 -and $all[0] -eq 'COMBO') { $all = @($l[1].options) }; return ($all | Where-Object { $_ -match $want } | Select-Object -First 1) }
$unet = Pick 'UNETLoader' 'unet_name' 'z.?image.?turbo'; $clip = Pick 'CLIPLoader' 'clip_name' 'qwen_3_4b'; $vae = Pick 'VAELoader' 'vae_name' '(^|[\\/])ae\.safetensors'
if (-not $unet -or -not $clip -or -not $vae) { Write-Host 'The Z-Image Turbo model is not downloaded yet. In ComfyUI: Templates, search "Z-Image Turbo", open it, and press Download on what it says is missing.' -ForegroundColor Yellow; exit 1 }
$style = 'Close-up fantasy oil painting, full bleed to every edge, thick bold brush strokes, one subject seen very close filling the whole canvas on a strong diagonal, frozen in the middle of the action, crisp glowing rim light around its silhouette, very high contrast, saturated light against a dark simple smoky background, dramatic, painterly, simple shapes. '
$lines = @(Get-Content (Join-Path $here 'prompts.txt') -Encoding UTF8 | Where-Object { $_ -match '\|' }); $total = $lines.Count * $Each; $n = 0; $t0 = Get-Date; $made = 0
foreach ($line in $lines) {
  $name, $say = $line.Split('|', 2); $name = $name.Trim()
  for ($k = 1; $k -le $Each; $k++) {
    $n++; $file = Join-Path $out "$name-$k.png"
    if (Test-Path $file) { continue }
    $g = @{
      '1' = @{ class_type = 'UNETLoader'; inputs = @{ unet_name = $unet; weight_dtype = 'fp8_e4m3fn' } }
      '2' = @{ class_type = 'CLIPLoader'; inputs = @{ clip_name = $clip; type = 'lumina2'; device = 'default' } }
      '3' = @{ class_type = 'VAELoader'; inputs = @{ vae_name = $vae } }
      '4' = @{ class_type = 'ModelSamplingAuraFlow'; inputs = @{ model = @('1', 0); shift = 3 } }
      '5' = @{ class_type = 'CLIPTextEncode'; inputs = @{ clip = @('2', 0); text = $style + $say.Trim() } }
      '6' = @{ class_type = 'ConditioningZeroOut'; inputs = @{ conditioning = @('5', 0) } }
      '7' = @{ class_type = 'EmptySD3LatentImage'; inputs = @{ width = 1024; height = 1024; batch_size = 1 } }
      '8' = @{ class_type = 'KSampler'; inputs = @{ model = @('4', 0); positive = @('5', 0); negative = @('6', 0); latent_image = @('7', 0); seed = (1000 * $k + $n); steps = 8; cfg = 1; sampler_name = 'res_multistep'; scheduler = 'simple'; denoise = 1 } }
      '9' = @{ class_type = 'VAEDecode'; inputs = @{ samples = @('8', 0); vae = @('3', 0) } }
      '10' = @{ class_type = 'SaveImage'; inputs = @{ images = @('9', 0); filename_prefix = "afterwish/$name" } }
    }
    $body = [Text.Encoding]::UTF8.GetBytes((@{ prompt = $g } | ConvertTo-Json -Depth 8 -Compress))
    try { $r = Invoke-RestMethod "$url/prompt" -Method Post -Body $body -ContentType 'application/json' } catch { Write-Host "ComfyUI refused $name : $($_.ErrorDetails.Message)" -ForegroundColor Red; exit 1 }
    $id = $r.prompt_id; $im = $null; $bad = $null
    for ($w = 0; $w -lt 1200 -and -not $im -and -not $bad; $w++) {
      Start-Sleep -Milliseconds 500
      $h = Invoke-RestMethod "$url/history/$id"; $e = $h.$id
      if ($e) { if ($e.status.status_str -eq 'error') { $bad = $true } elseif ($e.outputs.'10') { $im = $e.outputs.'10'.images[0] } }
    }
    if (-not $im) { Write-Host "  $name-$k did not come out; going on." -ForegroundColor Red; continue }
    Invoke-WebRequest "$url/view?filename=$([uri]::EscapeDataString($im.filename))&subfolder=$([uri]::EscapeDataString($im.subfolder))&type=$($im.type)" -OutFile $file -UseBasicParsing
    $made++; $per = ((Get-Date) - $t0).TotalSeconds / $made
    Write-Host ("{0}/{1}  {2}-{3}   about {4:n0} min left" -f $n, $total, $name, $k, ($per * ($total - $n) / 60))
  }
}
Write-Host "Done. The pictures are in $out" -ForegroundColor Green
