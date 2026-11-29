$ffmpeg = "C:\Users\user\.gemini\antigravity\brain\5f9cd6ae-05b0-480f-9deb-0224ea8939c8\scratch\node_modules\ffmpeg-static\ffmpeg.exe"
$shots = "C:\Users\user\.gemini\antigravity\brain\1050d9dd-927d-47fc-9179-081072444494\browser_sandbox\screenshots"
$out = "D:\wattguard\videos\wattguard-walkthrough.mp4"

$s1 = "$shots\step_66_shot_1_desktop-hero-3d-shield.png"
$s2 = "$shots\step_68_shot_1_desktop-protected-shield.png"
$s3 = "$shots\step_84_shot_1_tab2-auditor-voice-lower.png"
$s4 = "$shots\step_84_shot_2_tab3-solar-tou-report-top.png"
$s5 = "$shots\step_71_shot_1_desktop-urdu-rtl.png"
$s6 = "$shots\step_74_shot_1_mobile-375-hero-3d.png"

$filter = "[0:v]scale=1820:980:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x070b0e,setsar=1,fps=30,settb=1/30,format=yuv420p[v0];[1:v]scale=1820:980:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x070b0e,setsar=1,fps=30,settb=1/30,format=yuv420p[v1];[2:v]scale=1820:980:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x070b0e,setsar=1,fps=30,settb=1/30,format=yuv420p[v2];[3:v]scale=1820:980:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x070b0e,setsar=1,fps=30,settb=1/30,format=yuv420p[v3];[4:v]scale=1820:980:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x070b0e,setsar=1,fps=30,settb=1/30,format=yuv420p[v4];[5:v]scale=1820:980:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x070b0e,setsar=1,fps=30,settb=1/30,format=yuv420p[v5];[v0][v1]xfade=transition=fade:duration=0.5:offset=4.5[x1];[x1][v2]xfade=transition=fade:duration=0.5:offset=9.0[x2];[x2][v3]xfade=transition=fade:duration=0.5:offset=13.5[x3];[x3][v4]xfade=transition=fade:duration=0.5:offset=18.0[x4];[x4][v5]xfade=transition=fade:duration=0.5:offset=22.5[vout]"

& $ffmpeg -y -v error -loop 1 -t 5 -i $s1 -loop 1 -t 5 -i $s2 -loop 1 -t 5 -i $s3 -loop 1 -t 5 -i $s4 -loop 1 -t 5 -i $s5 -loop 1 -t 5 -i $s6 -filter_complex $filter -map "[vout]" -c:v libx264 -pix_fmt yuv420p -preset medium -crf 18 -movflags +faststart $out

if (Test-Path $out) {
  Get-Item $out | Select-Object FullName, @{Name="SizeMB";Expression={[math]::Round($_.Length/1MB,2)}}
}
