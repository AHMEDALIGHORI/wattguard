Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.Rate = 0
$synth.Volume = 100

# Pick the best available English voice (prefer Zira or David)
$voices = $synth.GetInstalledVoices() | ForEach-Object { $_.VoiceInfo.Name }
$preferred = $voices | Where-Object { $_ -match "Zira|Aria|Guy|David" } | Select-Object -First 1
if ($preferred) { $synth.SelectVoice($preferred) }
Write-Host "Using voice: $preferred"

$chapters = @(
  @{ file = "c1.wav"; text = "Across Pakistan, crossing two hundred electricity units by even one single unit doubles your monthly bill and removes protected tariff status for six consecutive months, costing families over twenty thousand rupees extra." },
  @{ file = "c2.wav"; text = "Meet WattGuard, an all-Pakistan electricity slab and AI energy planner supporting LESCO, K-Electric, IESCO, MEPCO, FESCO, and GEPCO. Its live 3D energy rotor and slab cliff meter show your exact bill risk in seconds." },
  @{ file = "c3.wav"; text = "Track your six-month protected streak, monitor your thirty-day burn rate, add custom appliances, split bills across roommates, and click Auto-Fit to see exact daily cutbacks before bill day." },
  @{ file = "c4.wav"; text = "WattGuard integrates practical AI powered by Cloudflare Workers AI with automatic Gemini failover: scan meter photos, get three tailored cutback steps, audit paper bills for overbilling, or speak hands-free in Urdu and English." },
  @{ file = "c5.wav"; text = "Switch to Solar and Peak Time-of-Use tools to estimate rooftop solar payback, hidden UPS battery losses, and carbon prevented, or toggle full Urdu right-to-left mode on desktop and mobile with zero overflow." },
  @{ file = "c6.wav"; text = "Built with React Three Fiber, Clerk authentication, Supabase Postgres cloud sync, and Cloudflare Workers. Try WattGuard live right now at wattguard dot wattguard dash pk dot workers dot dev." }
)

$dir = "D:\wattguard\videos\audio"
New-Item -ItemType Directory -Force -Path $dir | Out-Null

foreach ($c in $chapters) {
  $path = Join-Path $dir $c.file
  $synth.SetOutputToWaveFile($path)
  $synth.Speak($c.text)
}
$synth.SetOutputToNull()
$synth.Dispose()

# Concatenate all 6 WAV chapters with tiny 0.4s pauses and print exact chapter durations
$ffmpeg = "C:\Users\user\.gemini\antigravity\brain\5f9cd6ae-05b0-480f-9deb-0224ea8939c8\scratch\node_modules\ffmpeg-static\ffmpeg.exe"
$listFile = Join-Path $dir "concat.txt"
$lines = @()
foreach ($c in $chapters) {
  $p = (Join-Path $dir $c.file) -replace "\\", "/"
  $lines += "file '$p'"
  # Probe duration via ffmpeg
  $info = & $ffmpeg -i (Join-Path $dir $c.file) 2>&1 | Select-String "Duration:"
  Write-Host "$($c.file): $info"
}
Set-Content -Path $listFile -Value $lines

$combined = Join-Path $dir "narration.wav"
& $ffmpeg -y -f concat -safe 0 -i $listFile -c copy $combined 2>&1 | Out-Null
$totalInfo = & $ffmpeg -i $combined 2>&1 | Select-String "Duration:"
Write-Host "TOTAL: $totalInfo"
