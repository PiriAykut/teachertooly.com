<?php

namespace App\Mail;

use App\Models\auth\Users;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Support\Carbon;

// Pro, or a school's package, ends soon or has ended.
class LicenseMail extends Mailable
{
    // [subject before, subject after, Pro ends, Pro ended, package ends, package ended, renew button, profile button]
    private const TEXTS = [
        'en' => ['Your TeacherTooly Pro is ending soon', 'Your TeacherTooly Pro has ended', 'Your Pro licence ends on :date.', 'Your Pro licence ended on :date. Your account is now on the free plan.', 'Your school package ends on :date.', 'Your school package ended on :date. Its users are now on the free plan.', 'Renew', 'Open my profile'],
        'tr' => ['TeacherTooly Pro süreniz bitmek üzere', 'TeacherTooly Pro süreniz doldu', 'Pro lisansınız :date tarihinde sona eriyor.', 'Pro lisansınız :date tarihinde sona erdi. Hesabınız ücretsiz pakete geçti.', 'Kurumsal paketiniz :date tarihinde sona eriyor.', 'Kurumsal paketiniz :date tarihinde sona erdi. Kullanıcıları ücretsiz pakete geçti.', 'Yenile', 'Profilimi aç'],
        'es' => ['Tu TeacherTooly Pro termina pronto', 'Tu TeacherTooly Pro ha terminado', 'Tu licencia Pro termina el :date.', 'Tu licencia Pro terminó el :date. Tu cuenta está ahora en el plan gratuito.', 'Tu paquete escolar termina el :date.', 'Tu paquete escolar terminó el :date. Sus usuarios están ahora en el plan gratuito.', 'Renovar', 'Abrir mi perfil'],
        'de' => ['Ihr TeacherTooly Pro läuft bald ab', 'Ihr TeacherTooly Pro ist abgelaufen', 'Ihre Pro-Lizenz endet am :date.', 'Ihre Pro-Lizenz endete am :date. Ihr Konto nutzt jetzt den Free-Plan.', 'Ihr Schulpaket endet am :date.', 'Ihr Schulpaket endete am :date. Die Nutzer sind jetzt im Free-Plan.', 'Verlängern', 'Mein Profil öffnen'],
        'fr' => ['Votre TeacherTooly Pro expire bientôt', 'Votre TeacherTooly Pro a expiré', 'Votre licence Pro expire le :date.', 'Votre licence Pro a expiré le :date. Votre compte est passé à l\'offre gratuite.', 'Votre offre établissement expire le :date.', 'Votre offre établissement a expiré le :date. Ses utilisateurs sont passés à l\'offre gratuite.', 'Renouveler', 'Voir mon profil'],
        'pt' => ['Seu TeacherTooly Pro está acabando', 'Seu TeacherTooly Pro terminou', 'Sua licença Pro termina em :date.', 'Sua licença Pro terminou em :date. Sua conta está no plano grátis.', 'Seu pacote escolar termina em :date.', 'Seu pacote escolar terminou em :date. Os usuários estão no plano grátis.', 'Renovar', 'Abrir meu perfil'],
        'ru' => ['Срок TeacherTooly Pro скоро закончится', 'Срок TeacherTooly Pro закончился', 'Лицензия Pro действует до :date.', 'Лицензия Pro закончилась :date. Аккаунт переведён на бесплатный план.', 'Школьный пакет действует до :date.', 'Школьный пакет закончился :date. Его пользователи переведены на бесплатный план.', 'Продлить', 'Открыть профиль'],
        'ar' => ['اشتراك TeacherTooly Pro على وشك الانتهاء', 'انتهى اشتراك TeacherTooly Pro', 'تنتهي رخصة Pro في :date.', 'انتهت رخصة Pro في :date. حسابك الآن على الخطة المجانية.', 'تنتهي باقة المدرسة في :date.', 'انتهت باقة المدرسة في :date. مستخدموها الآن على الخطة المجانية.', 'تجديد', 'فتح ملفي'],
        'hi' => ['आपका TeacherTooly Pro जल्द ख़त्म होगा', 'आपका TeacherTooly Pro ख़त्म हो गया', 'आपका Pro लाइसेंस :date को ख़त्म होगा।', 'आपका Pro लाइसेंस :date को ख़त्म हुआ। खाता अब मुफ़्त प्लान पर है।', 'आपका स्कूल पैकेज :date को ख़त्म होगा।', 'आपका स्कूल पैकेज :date को ख़त्म हुआ। उसके उपयोगकर्ता अब मुफ़्त प्लान पर हैं।', 'नवीनीकरण करें', 'मेरी प्रोफ़ाइल खोलें'],
        'bn' => ['আপনার TeacherTooly Pro শীঘ্রই শেষ হবে', 'আপনার TeacherTooly Pro শেষ হয়েছে', 'আপনার Pro লাইসেন্স :date তারিখে শেষ হবে।', 'আপনার Pro লাইসেন্স :date তারিখে শেষ হয়েছে। অ্যাকাউন্ট এখন ফ্রি প্ল্যানে।', 'আপনার স্কুল প্যাকেজ :date তারিখে শেষ হবে।', 'আপনার স্কুল প্যাকেজ :date তারিখে শেষ হয়েছে। ব্যবহারকারীরা এখন ফ্রি প্ল্যানে।', 'নবায়ন করুন', 'আমার প্রোফাইল খুলুন'],
        'id' => ['TeacherTooly Pro Anda segera berakhir', 'TeacherTooly Pro Anda sudah berakhir', 'Lisensi Pro Anda berakhir pada :date.', 'Lisensi Pro Anda berakhir pada :date. Akun Anda kini memakai paket gratis.', 'Paket sekolah Anda berakhir pada :date.', 'Paket sekolah Anda berakhir pada :date. Penggunanya kini memakai paket gratis.', 'Perpanjang', 'Buka profil saya'],
        'ur' => ['آپ کا TeacherTooly Pro جلد ختم ہونے والا ہے', 'آپ کا TeacherTooly Pro ختم ہو گیا', 'آپ کا Pro لائسنس :date کو ختم ہوگا۔', 'آپ کا Pro لائسنس :date کو ختم ہوا۔ اکاؤنٹ اب مفت پلان پر ہے۔', 'آپ کا اسکول پیکج :date کو ختم ہوگا۔', 'آپ کا اسکول پیکج :date کو ختم ہوا۔ اس کے صارفین اب مفت پلان پر ہیں۔', 'تجدید کریں', 'میری پروفائل کھولیں'],
        'ja' => ['TeacherTooly Pro の期限が近づいています', 'TeacherTooly Pro の期限が切れました', 'Pro ライセンスは :date に終了します。', 'Pro ライセンスは :date に終了しました。アカウントは無料プランになりました。', '学校向けプランは :date に終了します。', '学校向けプランは :date に終了しました。利用者は無料プランになりました。', '更新する', 'プロフィールを開く'],
        'it' => ['Il tuo TeacherTooly Pro sta per scadere', 'Il tuo TeacherTooly Pro è scaduto', 'La tua licenza Pro scade il :date.', 'La tua licenza Pro è scaduta il :date. Il tuo account è ora nel piano gratuito.', 'Il pacchetto della tua scuola scade il :date.', 'Il pacchetto della tua scuola è scaduto il :date. I suoi utenti sono ora nel piano gratuito.', 'Rinnova', 'Apri il mio profilo'],
        'nl' => ['Je TeacherTooly Pro loopt bijna af', 'Je TeacherTooly Pro is afgelopen', 'Je Pro-licentie loopt af op :date.', 'Je Pro-licentie is afgelopen op :date. Je account staat nu op het gratis abonnement.', 'Je schoolpakket loopt af op :date.', 'Je schoolpakket is afgelopen op :date. De gebruikers staan nu op het gratis abonnement.', 'Verlengen', 'Mijn profiel openen'],
    ];

    // $link is a path on the site; a link to the payment page gets the "renew" button.
    public function __construct(public Users $user, public Carbon $end, public bool $ended, public bool $school, public string $link)
    {
    }

    private function texts(): array
    {
        return self::TEXTS[substr((string) $this->user->langcode, 0, 2)] ?? self::TEXTS['en'];
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->texts()[$this->ended ? 1 : 0]);
    }

    public function content(): Content
    {
        $texts = $this->texts();
        $date = $this->end->copy()->timezone($this->user->timezone ?: 'UTC')->format('d.m.Y');

        return new Content(view: 'mail.order', with: [
            'title' => $texts[$this->ended ? 1 : 0],
            'lines' => [str_replace(':date', $date, $texts[($this->school ? 4 : 2) + ($this->ended ? 1 : 0)])],
            'button' => $texts[str_starts_with($this->link, '/checkout') ? 6 : 7],
            'link' => rtrim(config('project.site_url'), '/') . $this->link,
            'rtl' => in_array(substr((string) $this->user->langcode, 0, 2), ['ar', 'ur'], true),
        ]);
    }
}
