<!doctype html>
<html>
<body style="margin:0;padding:32px 16px;background:#f1f5fd;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" align="center" width="100%" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:24px;padding:32px;">
    <tr><td style="font-size:18px;font-weight:700;color:#b91c1c;padding-bottom:16px;">TeacherTooly: sunucu sorunu</td></tr>
    <tr><td style="font-size:15px;line-height:1.5;padding-bottom:16px;">Sunucuda bir sorun oluştu. Site çalışmaya devam ediyor; öğretmenlerin değişiklikleri cihazlarında bekliyor ve sunucu düzelince eşitlenecek.</td></tr>
    <tr><td style="font-size:14px;line-height:1.6;padding-bottom:16px;word-break:break-word;">
      <strong>Yer:</strong> {{ $where }}<br>
      <strong>Tür:</strong> {{ $kind }}<br>
      <strong>Zaman:</strong> {{ $at }}<br>
      <strong>Ayrıntı:</strong> {{ $text }}
    </td></tr>
    <tr><td style="font-size:13px;line-height:1.5;color:#64748b;">Tam kayıt sunucunun <code>storage/logs</code> klasöründe. Aynı sorun için bu e-posta en fazla yarım saatte bir gelir.</td></tr>
  </table>
</body>
</html>
