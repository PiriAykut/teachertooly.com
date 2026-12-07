<!doctype html>
<html>
<body style="margin:0;padding:32px 16px;background:#f1f5fd;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" align="center" width="100%" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:24px;padding:32px;">
    <tr><td style="font-size:18px;font-weight:700;color:#1d5fd1;padding-bottom:16px;">TeacherTooly</td></tr>
    <tr><td style="font-size:16px;font-weight:700;padding-bottom:12px;">{{ $title }}</td></tr>
    @foreach ($rows as $label => $value)
    <tr><td style="font-size:15px;line-height:1.5;padding-bottom:4px;word-break:break-word;"><span style="color:#64748b;">{{ $label }}:</span> {{ $value }}</td></tr>
    @endforeach
    <tr><td align="center" style="padding-top:20px;"><a href="{{ $link }}" style="display:inline-block;background:#1d5fd1;color:#ffffff;font-size:16px;font-weight:700;text-decoration:none;border-radius:14px;padding:14px 26px;">{{ $button }}</a></td></tr>
  </table>
</body>
</html>
