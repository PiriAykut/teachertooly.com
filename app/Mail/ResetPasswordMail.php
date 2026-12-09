<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

// The e-mail with the link for choosing a new password, in the teacher's language.
class ResetPasswordMail extends Mailable
{
    use Queueable, SerializesModels;

    // [subject, what the link is for, the button, how long it lasts, what to do if it wasn't you]
    private const TEXTS = [
        'en' => ['Choose a new password', 'Use the button below to choose a new password for TeacherTooly.', 'Choose a new password', 'The link works for :minutes minutes.', "If you didn't ask for it, you can ignore this e-mail; your password stays the same."],
        'tr' => ['Yeni şifre belirleyin', 'TeacherTooly için yeni bir şifre belirlemek üzere aşağıdaki düğmeyi kullanın.', 'Yeni şifre belirle', 'Bağlantı :minutes dakika boyunca geçerlidir.', 'Bunu siz istemediyseniz bu e-postayı yok sayabilirsiniz; şifreniz değişmez.'],
        'es' => ['Elige una nueva contraseña', 'Usa el botón de abajo para elegir una nueva contraseña de TeacherTooly.', 'Elegir nueva contraseña', 'El enlace es válido durante :minutes minutos.', 'Si no lo pediste, ignora este correo; tu contraseña no cambia.'],
        'de' => ['Neues Passwort wählen', 'Über die Schaltfläche unten wählen Sie ein neues Passwort für TeacherTooly.', 'Neues Passwort wählen', 'Der Link ist :minutes Minuten gültig.', 'Wenn Sie das nicht angefordert haben, ignorieren Sie diese E-Mail; Ihr Passwort bleibt gleich.'],
        'fr' => ['Choisissez un nouveau mot de passe', 'Utilisez le bouton ci-dessous pour choisir un nouveau mot de passe TeacherTooly.', 'Choisir un nouveau mot de passe', 'Le lien est valable :minutes minutes.', "Si vous ne l'avez pas demandé, ignorez cet e-mail ; votre mot de passe ne change pas."],
        'pt' => ['Escolha uma nova senha', 'Use o botão abaixo para escolher uma nova senha do TeacherTooly.', 'Escolher nova senha', 'O link vale por :minutes minutos.', 'Se você não pediu, ignore este e-mail; sua senha continua a mesma.'],
        'ru' => ['Задайте новый пароль', 'Нажмите кнопку ниже, чтобы задать новый пароль для TeacherTooly.', 'Задать новый пароль', 'Ссылка действует :minutes минут.', 'Если вы этого не запрашивали, проигнорируйте письмо; пароль не изменится.'],
        'ar' => ['اختر كلمة مرور جديدة', 'استخدم الزر أدناه لاختيار كلمة مرور جديدة لـ TeacherTooly.', 'اختر كلمة مرور جديدة', 'الرابط صالح لمدة :minutes دقيقة.', 'إذا لم تطلب ذلك فتجاهل هذه الرسالة؛ كلمة مرورك لن تتغير.'],
        'hi' => ['नया पासवर्ड चुनें', 'TeacherTooly का नया पासवर्ड चुनने के लिए नीचे दिया बटन दबाएँ।', 'नया पासवर्ड चुनें', 'यह लिंक :minutes मिनट तक चलेगा।', 'अगर आपने यह नहीं माँगा, तो इस ई-मेल को अनदेखा करें; आपका पासवर्ड नहीं बदलेगा।'],
        'bn' => ['নতুন পাসওয়ার্ড বেছে নিন', 'TeacherTooly-এর নতুন পাসওয়ার্ড বেছে নিতে নিচের বোতামটি ব্যবহার করুন।', 'নতুন পাসওয়ার্ড বেছে নিন', 'লিঙ্কটি :minutes মিনিট কার্যকর থাকবে।', 'আপনি এটি না চেয়ে থাকলে ই-মেইলটি উপেক্ষা করুন; আপনার পাসওয়ার্ড বদলাবে না।'],
        'id' => ['Pilih kata sandi baru', 'Gunakan tombol di bawah untuk memilih kata sandi baru TeacherTooly.', 'Pilih kata sandi baru', 'Tautan berlaku selama :minutes menit.', 'Jika Anda tidak memintanya, abaikan e-mail ini; kata sandi Anda tidak berubah.'],
        'ur' => ['نیا پاس ورڈ منتخب کریں', 'TeacherTooly کا نیا پاس ورڈ منتخب کرنے کے لیے نیچے دیا گیا بٹن استعمال کریں۔', 'نیا پاس ورڈ منتخب کریں', 'یہ لنک :minutes منٹ تک کارآمد ہے۔', 'اگر آپ نے یہ نہیں مانگا تو اس ای میل کو نظر انداز کریں؛ آپ کا پاس ورڈ نہیں بدلے گا۔'],
        'ja' => ['新しいパスワードを設定', '下のボタンから TeacherTooly の新しいパスワードを設定してください。', '新しいパスワードを設定', 'リンクは :minutes 分間有効です。', '心当たりがない場合は、このメールを無視してください。パスワードは変わりません。'],
        'it' => ['Scegli una nuova password', 'Usa il pulsante qui sotto per scegliere una nuova password per TeacherTooly.', 'Scegli una nuova password', 'Il link è valido per :minutes minuti.', 'Se non l\'hai richiesto, puoi ignorare questa e-mail; la tua password resta la stessa.'],
        'nl' => ['Kies een nieuw wachtwoord', 'Gebruik de knop hieronder om een nieuw wachtwoord voor TeacherTooly te kiezen.', 'Kies een nieuw wachtwoord', 'De link werkt :minutes minuten.', 'Heb je dit niet aangevraagd, dan kun je deze e-mail negeren; je wachtwoord blijft hetzelfde.'],
    ];

    public function __construct(public string $link, public string $language = 'en')
    {
    }

    private function texts(): array
    {
        $minutes = (string) config('auth.passwords.' . config('auth.defaults.passwords') . '.expire', 60);

        return array_map(fn (string $text) => str_replace(':minutes', $minutes, $text), self::TEXTS[$this->language] ?? self::TEXTS['en']);
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->texts()[0]);
    }

    public function content(): Content
    {
        [, $intro, $button, $lasts, $ignore] = $this->texts();

        return new Content(view: 'mail.reset-password', with: [
            'link' => $this->link,
            'intro' => $intro,
            'button' => $button,
            'lasts' => $lasts,
            'ignore' => $ignore,
            'rtl' => in_array($this->language, ['ar', 'ur'], true),
            'site' => config('project.site_url'),
        ]);
    }
}
