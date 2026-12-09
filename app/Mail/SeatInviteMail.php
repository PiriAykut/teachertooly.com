<?php

namespace App\Mail;

use App\Models\Orders;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

// Told to a teacher a school added to its package: what to do to use Pro.
class SeatInviteMail extends Mailable
{
    // [subject, who added which address, what to do with an account, sign-in button,
    //  what to do without one, sign-up button, how long it lasts]
    private const TEXTS = [
        'en' => ['Your TeacherTooly Pro licence', ':who added :email to their TeacherTooly school package.', 'Pro is already active on your account. Sign in with this address and use it.', 'Sign in', 'To use it, create an account with this e-mail address: enter your name and choose a password. Pro starts as soon as you register.', 'Create account', 'The licence is valid until :date.'],
        'tr' => ['TeacherTooly Pro lisansınız', ':who, :email adresini TeacherTooly kurumsal paketine ekledi.', 'Pro hesabınızda şimdiden aktif. Bu e-posta adresiyle giriş yapıp kullanabilirsiniz.', 'Giriş yap', 'Kullanmak için bu e-posta adresiyle hesap açın: ad soyadınızı yazın ve bir şifre belirleyin. Kayıt olur olmaz Pro başlar.', 'Kayıt ol', 'Lisans :date tarihine kadar geçerlidir.'],
        'es' => ['Tu licencia TeacherTooly Pro', ':who ha añadido :email a su paquete escolar de TeacherTooly.', 'Pro ya está activo en tu cuenta. Inicia sesión con esta dirección y úsalo.', 'Iniciar sesión', 'Para usarlo, crea una cuenta con esta dirección: escribe tu nombre y elige una contraseña. Pro empieza en cuanto te registres.', 'Crear cuenta', 'La licencia es válida hasta el :date.'],
        'de' => ['Ihre TeacherTooly-Pro-Lizenz', ':who hat :email zum TeacherTooly-Schulpaket hinzugefügt.', 'Pro ist in Ihrem Konto bereits aktiv. Melden Sie sich mit dieser Adresse an.', 'Anmelden', 'Erstellen Sie dafür ein Konto mit dieser E-Mail-Adresse: Name eingeben und Passwort wählen. Pro beginnt mit der Registrierung.', 'Konto erstellen', 'Die Lizenz gilt bis zum :date.'],
        'fr' => ['Votre licence TeacherTooly Pro', ':who a ajouté :email à son offre établissement TeacherTooly.', 'Pro est déjà actif sur votre compte. Connectez-vous avec cette adresse.', 'Se connecter', "Pour l'utiliser, créez un compte avec cette adresse : saisissez votre nom et choisissez un mot de passe. Pro démarre dès l'inscription.", 'Créer un compte', "La licence est valable jusqu'au :date."],
        'pt' => ['Sua licença TeacherTooly Pro', ':who adicionou :email ao pacote escolar do TeacherTooly.', 'O Pro já está ativo na sua conta. Entre com este endereço e use.', 'Entrar', 'Para usar, crie uma conta com este e-mail: informe seu nome e escolha uma senha. O Pro começa assim que você se cadastrar.', 'Criar conta', 'A licença vale até :date.'],
        'ru' => ['Ваша лицензия TeacherTooly Pro', ':who добавил(а) :email в школьный пакет TeacherTooly.', 'Pro уже включён в вашем аккаунте. Войдите с этим адресом и пользуйтесь.', 'Войти', 'Чтобы пользоваться, создайте аккаунт с этим адресом: укажите имя и придумайте пароль. Pro включится сразу после регистрации.', 'Создать аккаунт', 'Лицензия действует до :date.'],
        'ar' => ['رخصة TeacherTooly Pro الخاصة بك', 'أضاف :who العنوان :email إلى باقة المدرسة في TeacherTooly.', 'اشتراك Pro مفعّل في حسابك. سجّل الدخول بهذا العنوان واستخدمه.', 'تسجيل الدخول', 'لاستخدامه أنشئ حسابًا بهذا البريد: أدخل اسمك واختر كلمة مرور. يبدأ Pro فور التسجيل.', 'إنشاء حساب', 'الرخصة صالحة حتى :date.'],
        'hi' => ['आपका TeacherTooly Pro लाइसेंस', ':who ने :email को अपने TeacherTooly स्कूल पैकेज में जोड़ा है।', 'आपके खाते में Pro चालू है। इसी पते से साइन इन करें।', 'साइन इन करें', 'इस्तेमाल के लिए इसी ई-मेल से खाता बनाएँ: अपना नाम लिखें और पासवर्ड चुनें। पंजीकरण होते ही Pro शुरू हो जाएगा।', 'खाता बनाएँ', 'लाइसेंस :date तक मान्य है।'],
        'bn' => ['আপনার TeacherTooly Pro লাইসেন্স', ':who তাদের TeacherTooly স্কুল প্যাকেজে :email যোগ করেছেন।', 'আপনার অ্যাকাউন্টে Pro চালু আছে। এই ঠিকানা দিয়ে সাইন ইন করুন।', 'সাইন ইন', 'ব্যবহার করতে এই ই-মেইল দিয়ে অ্যাকাউন্ট খুলুন: নাম লিখুন ও পাসওয়ার্ড দিন। নিবন্ধন করলেই Pro শুরু হবে।', 'অ্যাকাউন্ট খুলুন', 'লাইসেন্সটি :date পর্যন্ত বৈধ।'],
        'id' => ['Lisensi TeacherTooly Pro Anda', ':who menambahkan :email ke paket sekolah TeacherTooly mereka.', 'Pro sudah aktif di akun Anda. Masuk dengan alamat ini dan gunakan.', 'Masuk', 'Untuk memakainya, buat akun dengan e-mail ini: isi nama dan pilih kata sandi. Pro aktif begitu Anda mendaftar.', 'Buat akun', 'Lisensi berlaku sampai :date.'],
        'ur' => ['آپ کا TeacherTooly Pro لائسنس', ':who نے :email کو اپنے TeacherTooly اسکول پیکج میں شامل کیا ہے۔', 'آپ کے اکاؤنٹ میں Pro فعال ہے۔ اسی پتے سے سائن ان کریں۔', 'سائن ان', 'استعمال کے لیے اسی ای میل سے اکاؤنٹ بنائیں: اپنا نام لکھیں اور پاس ورڈ چنیں۔ رجسٹر ہوتے ہی Pro شروع ہو جائے گا۔', 'اکاؤنٹ بنائیں', 'لائسنس :date تک کارآمد ہے۔'],
        'ja' => ['TeacherTooly Pro ライセンスのお知らせ', ':who さんが :email を TeacherTooly の学校向けプランに追加しました。', 'お使いのアカウントで Pro が有効になりました。このアドレスでログインしてご利用ください。', 'ログイン', 'ご利用には、このメールアドレスでアカウントを作成してください（お名前とパスワードを入力）。登録するとすぐに Pro が始まります。', 'アカウントを作成', 'ライセンスの有効期限は :date です。'],
        'it' => ['La tua licenza TeacherTooly Pro', ':who ha aggiunto :email al pacchetto scuola di TeacherTooly.', 'Pro è già attivo sul tuo account. Accedi con questo indirizzo e usalo.', 'Accedi', 'Per usarlo, crea un account con questo indirizzo e-mail: inserisci il tuo nome e scegli una password. Pro inizia appena ti registri.', 'Crea account', 'La licenza è valida fino al :date.'],
        'nl' => ['Je TeacherTooly Pro-licentie', ':who heeft :email toegevoegd aan het schoolpakket van TeacherTooly.', 'Pro is al actief op je account. Log in met dit adres en gebruik het.', 'Inloggen', 'Maak een account met dit e-mailadres om het te gebruiken: vul je naam in en kies een wachtwoord. Pro begint zodra je je registreert.', 'Account aanmaken', 'De licentie is geldig tot :date.'],
    ];

    public function __construct(public Orders $order, public string $email, public bool $registered, public string $language = 'en')
    {
    }

    private function texts(): array
    {
        return self::TEXTS[substr($this->language, 0, 2)] ?? self::TEXTS['en'];
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->texts()[0]);
    }

    public function content(): Content
    {
        [$subject, $added, $active, $signIn, $create, $signUp, $until] = $this->texts();
        $who = $this->order->billing['company'] ?? ($this->order->user?->name ?: $this->order->user?->email);
        $site = rtrim(config('project.site_url'), '/');

        return new Content(view: 'mail.order', with: [
            'title' => $subject,
            'lines' => array_values(array_filter([
                strtr($added, [':who' => $who, ':email' => $this->email]),
                $this->registered ? $active : $create,
                $this->order->end_date ? strtr($until, [':date' => $this->order->end_date->format('d.m.Y')]) : null,
            ])),
            'button' => $this->registered ? $signIn : $signUp,
            'link' => $site . ($this->registered ? '/login' : '/register?email=' . rawurlencode($this->email)),
            'rtl' => in_array(substr($this->language, 0, 2), ['ar', 'ur'], true),
        ]);
    }
}
