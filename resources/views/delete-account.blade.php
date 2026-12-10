{{-- The account deletion page Google Play links to from the store listing. It has to name the
     app, say how to ask for deletion, and what is deleted or kept and for how long; keep it in
     step with Users::erase() and the privacy notice. --}}
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Delete your account | {{ config('seo.name') }}</title>
    <meta name="description" content="How to delete your {{ config('seo.name') }} account and the data kept with it.">
    <link rel="icon" href="/favicon.ico" sizes="48x48">
    <link rel="icon" type="image/svg+xml" href="/icon.svg">
    <style>
        body { margin: 0; font-family: Lexend, system-ui, sans-serif; line-height: 1.6; color: #1e293b; }
        main { max-width: 44rem; margin: 0 auto; padding: 2rem 1.25rem; }
        a { color: #1d5fd1; }
        h1 { font-size: 1.7rem; line-height: 1.25; }
        h2 { font-size: 1.15rem; margin-top: 1.75rem; }
        li { margin: .35rem 0; }
        section + section { border-top: 1px solid #e2e8f0; margin-top: 2.5rem; padding-top: 1rem; }
    </style>
</head>
<body>
<main>
    <section lang="en">
        <h1>Delete your {{ config('seo.name') }} account</h1>
        <p>This applies to the {{ config('seo.name') }} Android app and the {{ config('seo.name') }} website; they use the same account. <a href="#tr">Türkçe</a></p>
        <h2>In the app</h2>
        <ol>
            <li>Open the pairing screen (the devices button at the top right) and sign in.</li>
            <li>In the <strong>Account</strong> section choose <strong>Delete account</strong> and confirm.</li>
        </ol>
        <h2>On the website</h2>
        <ol>
            <li>Sign in at <a href="/board">{{ config('seo.url') }}/board</a>.</li>
            <li>Open your profile page, choose <strong>Delete account</strong> and confirm.</li>
        </ol>
        <h2>If you cannot sign in</h2>
        <p>Write to <a href="mailto:{{ config('seo.contact_email') }}">{{ config('seo.contact_email') }}</a> from the address of the account, or use the <a href="/#contact">contact form</a>, and ask us to delete it.</p>
        <h2>What is deleted</h2>
        <p>Deleted at once: your name, e-mail address and password, sessions, synced settings and lists, classes and students, attendance, Aquarium and Badges records, licences and orders, usage records tied to the account, and the pairing kept for the account. Files uploaded through that pairing are removed within one day.</p>
        <h2>What is kept</h2>
        <ul>
            <li>Messages you sent through the contact form, until an administrator deletes them.</li>
            <li>Invoice records the law requires us to keep, for as long as it requires.</li>
            <li>Details of a device that was in another person's pairing, until that pairing is deleted; unused pairings are deleted after 90 days.</li>
            <li>Boards and notes stored on your own devices: delete them by clearing the site data or removing the app.</li>
        </ul>
        <p><a href="/privacy">Privacy notice</a></p>
    </section>

    <section lang="tr" id="tr">
        <h1>{{ config('seo.name') }} hesabınızı silme</h1>
        <p>{{ config('seo.name') }} Android uygulaması ve web sitesi aynı hesabı kullanır.</p>
        <h2>Uygulamada</h2>
        <ol>
            <li>Eşleştirme ekranını açın (sağ üstteki cihazlar düğmesi) ve giriş yapın.</li>
            <li><strong>Hesap</strong> bölümünde <strong>Hesabı sil</strong> düğmesine dokunup onaylayın.</li>
        </ol>
        <h2>Web sitesinde</h2>
        <ol>
            <li><a href="/board">{{ config('seo.url') }}/board</a> adresinde giriş yapın.</li>
            <li>Profil sayfasını açın, <strong>Hesabı sil</strong> düğmesine basıp onaylayın.</li>
        </ol>
        <h2>Giriş yapamıyorsanız</h2>
        <p>Hesabın e-posta adresinden <a href="mailto:{{ config('seo.contact_email') }}">{{ config('seo.contact_email') }}</a> adresine yazın ya da <a href="/#contact">iletişim formunu</a> kullanıp silinmesini isteyin.</p>
        <h2>Silinenler</h2>
        <p>Hemen silinir: adınız, e-posta adresiniz ve şifreniz, oturumlar, eşitlenen ayar ve listeler, sınıflar ve öğrenciler, yoklama, Akvaryum ve Rozetler kayıtları, lisans ve siparişler, hesaba bağlı kullanım kayıtları ve hesaba ait eşleşme. Bu eşleşmeden yüklenen dosyalar bir gün içinde kaldırılır.</p>
        <h2>Saklananlar</h2>
        <ul>
            <li>İletişim formundan gönderdiğiniz mesajlar, bir yönetici silene kadar.</li>
            <li>Yasaların saklamamızı istediği fatura kayıtları, yasanın istediği süre boyunca.</li>
            <li>Başka birinin eşleşmesine katılmış cihazın bilgileri, o eşleşme silinene kadar; kullanılmayan eşleşmeler 90 gün sonra silinir.</li>
            <li>Kendi cihazlarınızdaki tahtalar ve notlar: site verilerini temizleyerek ya da uygulamayı kaldırarak silebilirsiniz.</li>
        </ul>
        <p><a href="/privacy">Gizlilik bildirimi</a></p>
    </section>
    <footer style="margin-top: 3rem; text-align: center; font-size: .85rem; opacity: .65;">&copy; 2026 Nokta Parantez</footer>
</main>
</body>
</html>
