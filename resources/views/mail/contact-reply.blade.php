<!doctype html>
<html dir="{{ $rtl ? 'rtl' : 'ltr' }}">
<body style="margin:0;padding:32px 16px;background:#f1f5fd;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" align="center" width="100%" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:24px;padding:32px;">
    <tr><td style="font-size:18px;font-weight:700;color:#1d5fd1;padding-bottom:16px;">TeacherTooly</td></tr>
    <tr><td style="font-size:16px;line-height:1.6;padding-bottom:28px;word-break:break-word;">{!! nl2br(e($body)) !!}</td></tr>
    <tr><td style="font-size:13px;line-height:1.5;color:#64748b;border-top:1px solid #e2e8f0;padding-top:16px;word-break:break-word;"><strong>{{ $contact->subject }}</strong><br>{!! nl2br(e($contact->message)) !!}</td></tr>
  </table>
</body>
</html>
