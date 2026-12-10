import { Helmet } from "react-helmet-async";
import { PiShieldCheckDuotone } from "react-icons/pi";
import { useI18n } from "../i18n";
import { CONTACT_EMAIL } from "../contact";

// The privacy notice, in Turkish and English. It describes what the code does: change it
// together with what is collected (track.js, sync.js, pair.js, index.html, the API).

const notice = {
  tr: {
    title: "Gizlilik bildirimi", updated: "Son güncelleme: 10 Aralık 2026",
    lead: "Bu sayfa TeacherTooly'un hangi bilgileri topladığını, nerede tuttuğunu ve ne kadar sakladığını anlatır.",
    sections: [
      ["Cihazınızda kalanlar", [
        "Tahtalar, çizimler, notlar, resimler ve ayarlar tarayıcınızda saklanır. Aşağıda anlatılan eşitleme ve eşleştirme dışında sunucumuza gönderilmez.",
        "Kamera, mikrofon, ses kaydı, PDF ve yerel medya araçlarının içeriği sunucumuza yüklenmez.",
        "Bu bilgileri tarayıcınızın site verilerini temizleyerek silebilirsiniz.",
      ]],
      ["Kullanım kayıtları (hesap olmadan da)", [
        "Ziyaretleri ve hangi aracın ne zaman, ne kadar süre açıldığını kaydederiz. Araçlara yazdıklarınız bu kayıtlara girmez.",
        "Kayıtta IP adresi, yaklaşık konum (ülke, bölge, şehir), saat dilimi, dil, cihaz türü, tarayıcı, işletim sistemi, ekran boyutu, geldiğiniz sitenin adı ve rastgele üretilen ziyaretçi ve oturum numaraları bulunur. Giriş yaptıysanız hesabınızla ilişkilendirilir.",
        "Konumu bulmak için IP adresiniz bu amaçla başka bir hizmete gönderilmez.",
        "Amaç, araçların nasıl kullanıldığını anlamak ve hizmeti yürütmektir. Site yöneticileri bu kayıtları görebilir.",
        "Kayıtlar en çok 365 gün saklanır.",
      ]],
      ["Hesap", [
        "Hesap açarsanız e-posta adresiniz, adınız (yazdıysanız), şifrenizin geri çevrilemez özeti, diliniz, plan ve lisans bilgileriniz, IP adresiniz, ülke ve şehriniz ile son görülme zamanınız saklanır. Her oturumun cihazı, tarayıcı bilgisi, IP adresi ve son kullanım zamanı da tutulur; profil sayfasında görür ve kapatabilirsiniz.",
        "Giriş yaptığınızda dil, tema ve araç çubuğu ayarları, yoklama, ders programı, ders akışı ve oyun listeleri hesabınızla eşitlenir. Kaydettiğiniz sınıflar, bitirdiğiniz yoklamalar, Akvaryum'da sınıf bazında verilen yemler, Rozetler'de verilen rozetler ve ders planlarınız (şifreli olarak) da hesabınızda tutulur. Ders planına koyduğunuz resim, PDF, sunum ve belge dosyaları da hesabınıza yüklenir. Bunlar öğrenci adları içerebilir.",
        "Giriş yaptığınızda araçlarda kullandığınız video, müzik, web sayfası ve QR kod bağlantıları ile açtığınız dosyaların adları, profilinizdeki analiz ekranında görebilmeniz için hesabınıza kaydedilir. Dosyaların kendisi bu kayıt için sunucuya gönderilmez. Bu geçmişi analiz ekranından silebilirsiniz.",
        "Profil sayfasından bilgilerinizi düzeltebilir veya hesabınızı silebilirsiniz. Hesap silinince hesaba bağlı kayıtlar da silinir.",
        "Şifre sıfırlama gibi işlemler için ve Pro süreniz bitmeden önce ve bittiğinde e-posta adresinize ileti gönderilir.",
        "Yeni bir hesap açıldığında sitenin yöneticilerine adınız, e-posta adresiniz, diliniz, IP adresiniz ve kayıt zamanı e-postayla bildirilir.",
      ]],
      ["Satın alma ve fatura bilgileri", [
        "Paket sipariş ederseniz adınız, fatura adresiniz, yazdıysanız firma adı ve vergi bilgileriniz, seçtiğiniz paket ve ödeme yöntemi, tutar, IP adresiniz ve sipariş zamanı saklanır. Sitenin yöneticileri bunları görür ve siparişi e-postayla öğrenir. Kart bilgisi bizde alınmaz ve saklanmaz.",
        "Kurumsal pakette yazdığınız e-posta adresleri saklanır ve her birine davet e-postası gönderilir. Bu adresleri eklemeye yetkiniz olmalıdır.",
        "Hesabınızı silerseniz siparişleriniz de silinir. Yasaların saklamamızı istediği fatura kayıtları ayrıca tutulabilir.",
      ]],
      ["Kurumsal paket: okulun erişimi", [
        "Bir okulun kurumsal paketinde yeriniz varsa, paketi satın alan kişi bir API anahtarı oluşturup adınıza, e-posta adresinize, sınıflarınıza, öğrenci adlarınıza ve numaralarına, yoklama kayıtlarınıza ve verdiğiniz rozet ile Akvaryum yemlerine erişebilir; bunları okulun kendi yazılımına aktarabilir.",
        "Aynı anahtarla sınıf adlarınız ve öğrenci listeleriniz değiştirilebilir ya da size yeni sınıf eklenebilir.",
        "Tahtalarınız, ders planlarınız ve araç geçmişiniz bu erişime dahil değildir.",
        "Paket listesinden çıkarıldığınızda veya paketin süresi dolduğunda erişim sona erer. Daha önce okulun yazılımına aktarılan bilgiler için okulunuza başvurun.",
      ]],
      ["İletişim formu", [
        "İletişim formundan yazarsanız adınız, e-posta adresiniz, konu, mesajınız, diliniz, IP adresiniz ve verdiğimiz yanıtlar saklanır. Sitenin yöneticileri bunları görebilir ve mesajınızı e-postayla alır. Bir yönetici silene kadar saklanır. Giriş yapmışken yazdığınız mesaj hesabınıza bağlanır: mesajı ve yanıtları tahtadan izleyebilirsiniz, yöneticiler de hesap bilgilerinizi mesajla birlikte görür.",
      ]],
      ["Cihaz eşleştirme", [
        "Eşleştirme sayfasını açarsanız (cihaza bir kod verilir), bir koda bağlanırsanız ya da hesabınıza giriş yaparsanız çalışır: aynı hesapla giriş yapılan cihazlar kendiliğinden eşleşir.",
        "Eşleştirilen tahta (çizimler, yazılar, notlar, resimler dahil) ve araçların içerikleri (listeler, yoklama, ders programı, oyunlar, zamanlayıcı, anket gibi; öğrenci adları dahil olabilir) sunucuya gönderilir ve şifreli saklanır. Cihazınıza verdiğiniz ad, tarayıcı bilgisi (user agent), IP adresi, giriş yaptıysanız hesabınız ve son bağlantı zamanı da tutulur. Eşleştiğiniz cihaz; adınızı, e-posta adresinizi, cihazınızın adını, tarayıcı ve işletim sistemi bilgisini ve IP adresinizi görür.",
        "Kodu bilen herkes eşleşmeye katılabilir ve paylaşılanları görebilir. Kodu yalnızca güvendiğiniz kişilerle paylaşın.",
        "Eşleştirilen tahtada bitirilen yoklama, Akvaryum yemleri ve verilen rozetler, tahtada kimse giriş yapmamış olsa da tahtayı bağlayan öğretmenin hesabına kaydedilir; tahta, eşleşme sürdükçe o sınıfın bu kayıtlarını okuyabilir. Aynı şekilde tahta o öğretmenin ders planlarını açabilir, değiştirebilir ve silebilir.",
        "Kod sahibi eşleştirmeyi bitirince sunucudaki kopya silinir. 90 gün kullanılmayan eşleşmeler de silinir. Cihazlardaki kopyalar kendi tarayıcılarında kalır.",
      ]],
      ["Mobil uygulama", [
        "TeacherTooly Android uygulaması kamerayı yalnızca eşleştirme karekodunu okumak için kullanır; görüntü kaydedilmez ve gönderilmez.",
        "Uygulamaya eklediğiniz ya da paylaştığınız yazı, bağlantı, resim ve PDF'ler eşleşene kadar telefonda kalır. Eşleşince yukarıda anlatılan cihaz eşleştirme kurallarıyla sunucuya gönderilir; PDF dosyaları eşleşme silinince silinir.",
        "Giriş yaparsanız oturum anahtarı, adınız ve e-posta adresiniz uygulamanın telefondaki özel alanında tutulur. Google ile girerseniz Google bize adınızı ve e-posta adresinizi bildirir.",
        "Uygulamada reklam ve kullanım takibi yoktur.",
        "Hesabınızı uygulamada eşleştirme ekranındaki Hesap bölümünden, sitede profil sayfasından silebilirsiniz; uygulamayı kullanamıyorsanız iletişim formundan silinmesini isteyebilirsiniz. Ayrıntılar: teachertooly.com/delete-account",
      ]],
      ["Üçüncü taraf hizmetler", [
        "Site Google AdSense, Google Fonts, Google Tag Manager ve monstistics.com adresinden betik veya dosya yükler. Bu sağlayıcılar IP adresinizi ve tarayıcı bilgilerinizi alır; çerez veya benzeri teknolojiler kullanabilirler.",
        "Hava durumunu kullanırsanız aradığınız yer adı ya da yaklaşık konumunuz Open-Meteo'ya gönderilir.",
        "Video, müzik veya web sayfası eklerseniz içerik YouTube, Spotify ya da ilgili siteden yüklenir ve onların gizlilik kuralları geçerli olur.",
      ]],
      ["Öğrenci bilgileri", [
        "Öğrencilere ait bilgi girerken okulunuzun kurallarına uyun ve gerekenden fazlasını yazmayın; mümkünse yalnızca ad kullanın.",
      ]],
      ["Haklarınız ve iletişim", [
        "Yürürlükteki yasalara göre (örneğin KVKK ve GDPR) verilerinize erişme, düzeltilmesini veya silinmesini isteme ve işlemeye itiraz etme hakkınız olabilir. Talepleriniz için bize yazın:",
      ]],
    ],
  },
  en: {
    title: "Privacy notice", updated: "Last updated: 10 December 2026",
    lead: "This page explains what TeacherTooly collects, where it is kept and for how long.",
    sections: [
      ["What stays on your device", [
        "Boards, drawings, notes, pictures and settings are stored in your browser. They are not sent to our server, except through the syncing and pairing described below.",
        "What you use in the camera, microphone, sound recording, PDF and local media tools is not uploaded to our server.",
        "You can delete this by clearing the site's data in your browser.",
      ]],
      ["Usage records (also without an account)", [
        "We record visits, and which tool was opened, when and for how long. What you type into tools is not part of these records.",
        "A record holds the IP address, approximate location (country, region, city), time zone, language, device type, browser, operating system, screen size, the name of the site you came from, and randomly generated visitor and session numbers. If you are signed in, it is linked to your account.",
        "Your IP address is not sent to another service to find the location.",
        "The purpose is to understand how the tools are used and to run the service. The site's administrators can see these records.",
        "Records are kept for at most 365 days.",
      ]],
      ["Account", [
        "If you make an account we store your e-mail address, your name (if given), a one-way hash of your password, your language, plan and licence details, your IP address, country and city, and when you were last seen. Each session's device, browser details, IP address and last use are kept too; your profile page lists them and lets you end them.",
        "While you are signed in, language, theme and toolbar settings, attendance, timetable, lesson flow and game lists are synced with your account. Classes you save, the attendances you finish, each class's Aquarium food and Badges and your lesson plans (stored encrypted), together with the pictures, PDFs, presentations and documents a plan uses, are kept with it too. These may contain student names.",
        "While you are signed in, the links of videos, music, web pages and QR codes you use in the tools, and the names of files you open, are saved to your account so you can see them on your analytics page. The files themselves are not sent to the server for this. You can delete this history on that page.",
        "You can correct your details or delete your account on the profile page. Deleting the account also deletes the records tied to it.",
        "We send e-mail to your address for things such as resetting your password, and before and when your Pro ends.",
        "When an account is made, the site's administrators are told your name, e-mail address, language, IP address and the time by e-mail.",
      ]],
      ["Purchases and billing details", [
        "If you order a package we store your name, billing address, company name and tax details if you give them, the package and payment method you chose, the amount, your IP address and the time. The site's administrators see them and are told about the order by e-mail. Card details are not taken or stored by us.",
        "For a school package the e-mail addresses you enter are stored and each receives an invitation. You must be allowed to add them.",
        "Deleting your account also deletes your orders. Invoice records the law requires us to keep may be held separately.",
      ]],
      ["School package: your school's access", [
        "If you hold a place in a school's package, the person who bought it can create an API key and access your name, e-mail address, classes, student names and numbers, attendance records, and the badges and Aquarium food you gave, and copy them into the school's own software.",
        "With the same key your class names and student lists can be changed, or new classes added for you.",
        "Your boards, lesson plans and tool history are not part of this access.",
        "The access ends when you are taken off the package's list or the package ends. For information already copied into the school's software, ask your school.",
      ]],
      ["Contact form", [
        "If you write to us with the contact form we store your name, e-mail address, subject, message, language and IP address, and our answers. The site's administrators can see them and receive your message by e-mail. They are kept until an administrator deletes them. A message written while signed in is tied to your account: you can follow it and its answers on the board, and the administrators see your account details with it.",
      ]],
      ["Device pairing", [
        "It runs if you open the pairing page (which makes a code for the device), join with a code, or sign in: devices signed in to the same account pair by themselves.",
        "The paired board (including drawings, text, notes and pictures) and what is in the tools (such as lists, attendance, timetable, games, timer and poll, which may include student names) are sent to the server and stored encrypted. The name you give your device, its browser details (user agent), its IP address, your account if you are signed in and when it last connected are kept too. The device you pair with sees your name, e-mail address, device name, browser and system, and IP address.",
        "Anyone who knows the code can join and see what is shared. Share it only with people you trust.",
        "An attendance finished, or Aquarium food or badges given, on a paired board is saved to the account of the teacher who connected it, even if nobody is signed in on the board, and the board can read that class's records while paired. In the same way the board can open, change and delete that teacher's lesson plans.",
        "When the code's owner ends the pairing, the server's copy is deleted. Pairings unused for 90 days are deleted too. Copies on the devices stay in their browsers.",
      ]],
      ["Mobile app", [
        "The TeacherTooly Android app uses the camera only to read the pairing QR code; no picture is stored or sent.",
        "Texts, links, pictures and PDFs you add or share to the app stay on the phone until it is paired. Then they are sent to the server under the device pairing rules above; PDF files are deleted when the pairing is deleted.",
        "If you sign in, the session key, your name and your e-mail address are kept in the app's private storage on the phone. If you sign in with Google, Google tells us your name and e-mail address.",
        "The app has no ads and no usage tracking.",
        "You can delete your account in the app (the Account section of the pairing screen) or on the profile page of the site; if you cannot use the app, ask us to delete it through the contact form. Details: teachertooly.com/delete-account",
      ]],
      ["Third-party services", [
        "The site loads scripts or files from Google AdSense, Google Fonts, Google Tag Manager and monstistics.com. These providers receive your IP address and browser details, and may use cookies or similar technologies.",
        "If you use the weather, the place name you search or your approximate position is sent to Open-Meteo.",
        "If you add a video, music or a web page, it is loaded from YouTube, Spotify or that site, and their privacy rules apply.",
      ]],
      ["Student information", [
        "Follow your school's rules when entering information about students, and enter no more than needed; use first names only where you can.",
      ]],
      ["Your rights and contact", [
        "Depending on the law that applies (for example KVKK or GDPR), you may have the right to access your data, have it corrected or deleted, and object to its use. Write to us:",
      ]],
    ],
  },
};

export default function Privacy() {
  const { lang } = useI18n();
  const text = notice[lang] ?? notice.en;

  return (
    <article className="mx-auto max-w-3xl" lang={notice[lang] ? lang : "en"} dir="ltr">
      <Helmet>
        <title>{`${text.title} | TeacherTooly`}</title>
      </Helmet>
      <header className="adm-head">
        <PiShieldCheckDuotone aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h1>{text.title}</h1>
          <p>{text.updated}</p>
        </div>
      </header>
      <p className="leading-relaxed text-slate-700">{text.lead}</p>
      {text.sections.map(([heading, items]) => (
        <section key={heading} className="mt-8">
          <h2 className="text-lg font-semibold text-slate-950">{heading}</h2>
          <ul className="mt-2 list-disc space-y-2 ps-5 leading-relaxed text-slate-700">
            {items.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </section>
      ))}
      <p className="mt-3"><a className="font-semibold text-brand-700 underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></p>
    </article>
  );
}
