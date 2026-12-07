// The words of the payment page and of "my orders" on the profile, kept beside them so the
// board does not carry them.

const en = {
  title: "Payment", pro: "Pro", corp: "School package", users: "{n} users", monthly: "Monthly", yearly: "Yearly", total: "Total", perUser: "per user per year",
  payWith: "Pay with", or: "or", card: "Credit card", transfer: "Bank transfer (EFT)", cardLater: "Card details will be entered on the payment provider's secure page.",
  billing: "Billing address", name: "Full name", country: "Country or region", line1: "Address line 1", line2: "Address line 2", postal: "Postal code", district: "District", city: "City / province", choose: "Choose",
  taxAdd: "Add a tax ID number", company: "Company or school name", taxOffice: "Tax office", taxNumber: "Tax ID number", subscribe: "Subscribe",
  needAccount: "To buy, sign in or create an account first.", closed: "Buying is closed at the moment. Please write to us.",
  received: "Your order was received", orderNo: "Order number", notOpen: "Online payment with this method is not open yet. Your order was recorded and nothing was charged.",
  transferLead: "Send the amount to this account and write the order number in the description. We approve the order when the money arrives.", noBank: "We will send the bank details to your e-mail address.",
  bank: "Bank", holder: "Account holder", iban: "IBAN", note: "Note", toProfile: "Go to my profile",
  badBilling: "Please fill in the required fields.", badMethod: "This payment method is closed now. Choose another one.", tooMany: "You already have several orders waiting.",
  orders: "My orders", pending: "Waiting for approval", approved: "Active", ended: "Ended", rejected: "Not approved", cancelled: "Cancelled", validUntil: "Valid until {date}", withdraw: "Cancel order",
  members: "School users", membersLead: "Write your teachers' e-mail addresses; each gets an e-mail saying what to do. A removed or changed address goes back to Free. Add your own too if you will use Pro.",
  member: "E-mail {n}", save: "Save list", saved: "The list was saved", active: "Active", waiting: "Waiting for sign-up", badEmail: "{email} is not a valid e-mail address.",
  swift: "SWIFT / BIC", transferNext: "Press the button below to place the order, then send the total to this account with your order number in the description.", daysLeft: "{n} days left", renew: "Renew",
};

const tr = {
  title: "Ödeme", pro: "Pro", corp: "Kurumsal paket", users: "{n} kullanıcı", monthly: "Aylık", yearly: "Yıllık", total: "Toplam", perUser: "kullanıcı başı, yıllık",
  payWith: "Şununla öde", or: "veya", card: "Kredi kartı", transfer: "Havale / EFT", cardLater: "Kart bilgileri ödeme kuruluşunun güvenli sayfasında girilecek.",
  billing: "Fatura adresi", name: "Ad ve soyadı", country: "Ülke veya bölge", line1: "Adres satırı 1", line2: "Adres satırı 2", postal: "Posta kodu", district: "İlçe", city: "İl", choose: "Seçin",
  taxAdd: "Vergi kimlik numarası ekle", company: "Firma veya okul adı", taxOffice: "Vergi dairesi", taxNumber: "Vergi kimlik numarası", subscribe: "Abone ol",
  needAccount: "Satın almak için önce giriş yapın veya hesap açın.", closed: "Satın alma şu an kapalı. Lütfen bize yazın.",
  received: "Siparişiniz alındı", orderNo: "Sipariş numarası", notOpen: "Bu yöntemle çevrimiçi ödeme henüz açık değil. Siparişiniz kaydedildi, sizden ücret çekilmedi.",
  transferLead: "Tutarı bu hesaba gönderin ve açıklamaya sipariş numarasını yazın. Ödeme ulaşınca siparişi onaylayacağız.", noBank: "Banka bilgilerini e-posta adresinize göndereceğiz.",
  bank: "Banka", holder: "Hesap adı", iban: "IBAN", note: "Not", toProfile: "Profilime git",
  badBilling: "Lütfen gerekli alanları doldurun.", badMethod: "Bu ödeme yöntemi şu an kapalı. Başka bir yöntem seçin.", tooMany: "Onay bekleyen birkaç siparişiniz zaten var.",
  orders: "Siparişlerim", pending: "Onay bekliyor", approved: "Aktif", ended: "Süresi doldu", rejected: "Onaylanmadı", cancelled: "İptal edildi", validUntil: "{date} tarihine kadar geçerli", withdraw: "Siparişi İptal et",
  members: "Kurum kullanıcıları", membersLead: "Öğretmenlerin e-posta adreslerini yazın; her birine ne yapacağını anlatan bir e-posta gider. Sildiğiniz veya değiştirdiğiniz adres ücretsiz pakete döner. Pro'yu siz de kullanacaksanız kendi adresinizi de ekleyin.",
  member: "{n}. e-posta", save: "Listeyi kaydet", saved: "Liste kaydedildi", active: "Aktif", waiting: "Kayıt bekleniyor", badEmail: "{email} geçerli bir e-posta adresi değil.",
  swift: "SWIFT / BIC", transferNext: "Aşağıdaki düğmeyle siparişi verin, sonra tutarı açıklamaya sipariş numarasını yazarak bu hesaba gönderin.", daysLeft: "{n} gün kaldı", renew: "Süreyi uzat",
};

const es = {
  title: "Pago", pro: "Pro", corp: "Paquete escolar", users: "{n} usuarios", monthly: "Mensual", yearly: "Anual", total: "Total", perUser: "por usuario al año",
  payWith: "Pagar con", or: "o", card: "Tarjeta de crédito", transfer: "Transferencia bancaria", cardLater: "Los datos de la tarjeta se introducirán en la página segura del proveedor de pago.",
  billing: "Dirección de facturación", name: "Nombre y apellidos", country: "País o región", line1: "Dirección, línea 1", line2: "Dirección, línea 2", postal: "Código postal", district: "Distrito", city: "Ciudad / provincia", choose: "Elegir",
  taxAdd: "Añadir número de identificación fiscal", company: "Nombre de la empresa o escuela", taxOffice: "Oficina fiscal", taxNumber: "Número de identificación fiscal", subscribe: "Suscribirse",
  needAccount: "Para comprar, inicia sesión o crea una cuenta.", closed: "La compra está cerrada por ahora. Escríbenos.",
  received: "Hemos recibido tu pedido", orderNo: "Número de pedido", notOpen: "El pago en línea con este método aún no está disponible. El pedido se ha registrado y no se ha cobrado nada.",
  transferLead: "Envía el importe a esta cuenta e indica el número de pedido en el concepto. Aprobaremos el pedido cuando llegue el dinero.", noBank: "Te enviaremos los datos bancarios por correo.",
  bank: "Banco", holder: "Titular", iban: "IBAN", note: "Nota", toProfile: "Ir a mi perfil",
  badBilling: "Rellena los campos obligatorios.", badMethod: "Este método de pago está cerrado. Elige otro.", tooMany: "Ya tienes varios pedidos pendientes.",
  orders: "Mis pedidos", pending: "Pendiente de aprobación", approved: "Activo", ended: "Caducado", rejected: "No aprobado", cancelled: "Cancelado", validUntil: "Válido hasta el {date}", withdraw: "Cancelar pedido",
  members: "Usuarios de la escuela", membersLead: "Escribe los correos de tus profesores; cada uno recibe un correo con las instrucciones. Una dirección eliminada o cambiada vuelve al plan gratuito. Añade también la tuya si vas a usar Pro.",
  member: "Correo {n}", save: "Guardar lista", saved: "Lista guardada", active: "Activo", waiting: "Pendiente de registro", badEmail: "{email} no es un correo válido.",
  swift: "SWIFT / BIC", transferNext: "Haz el pedido con el botón de abajo y envía el importe a esta cuenta indicando el número de pedido.", daysLeft: "Quedan {n} días", renew: "Renovar",
};

const de = {
  title: "Zahlung", pro: "Pro", corp: "Schulpaket", users: "{n} Nutzer", monthly: "Monatlich", yearly: "Jährlich", total: "Gesamt", perUser: "pro Nutzer und Jahr",
  payWith: "Bezahlen mit", or: "oder", card: "Kreditkarte", transfer: "Banküberweisung", cardLater: "Die Kartendaten werden auf der sicheren Seite des Zahlungsanbieters eingegeben.",
  billing: "Rechnungsadresse", name: "Vor- und Nachname", country: "Land oder Region", line1: "Adresszeile 1", line2: "Adresszeile 2", postal: "Postleitzahl", district: "Bezirk", city: "Stadt / Provinz", choose: "Auswählen",
  taxAdd: "Steuernummer hinzufügen", company: "Firma oder Schule", taxOffice: "Finanzamt", taxNumber: "Steuernummer", subscribe: "Abonnieren",
  needAccount: "Zum Kaufen bitte anmelden oder ein Konto erstellen.", closed: "Der Kauf ist derzeit geschlossen. Bitte schreiben Sie uns.",
  received: "Ihre Bestellung ist eingegangen", orderNo: "Bestellnummer", notOpen: "Die Online-Zahlung mit dieser Methode ist noch nicht möglich. Die Bestellung wurde gespeichert, es wurde nichts abgebucht.",
  transferLead: "Überweisen Sie den Betrag auf dieses Konto und geben Sie die Bestellnummer als Verwendungszweck an. Nach Zahlungseingang geben wir die Bestellung frei.", noBank: "Die Bankdaten senden wir an Ihre E-Mail-Adresse.",
  bank: "Bank", holder: "Kontoinhaber", iban: "IBAN", note: "Hinweis", toProfile: "Zu meinem Profil",
  badBilling: "Bitte füllen Sie die Pflichtfelder aus.", badMethod: "Diese Zahlungsart ist derzeit geschlossen. Wählen Sie eine andere.", tooMany: "Sie haben bereits mehrere offene Bestellungen.",
  orders: "Meine Bestellungen", pending: "Wartet auf Freigabe", approved: "Aktiv", ended: "Abgelaufen", rejected: "Nicht freigegeben", cancelled: "Storniert", validUntil: "Gültig bis {date}", withdraw: "Bestellung stornieren",
  members: "Nutzer der Schule", membersLead: "Tragen Sie die E-Mail-Adressen Ihrer Lehrkräfte ein; jede erhält eine Anleitung per E-Mail. Entfernte oder geänderte Adressen fallen auf Free zurück. Tragen Sie auch Ihre eigene ein, wenn Sie Pro nutzen.",
  member: "E-Mail {n}", save: "Liste speichern", saved: "Liste gespeichert", active: "Aktiv", waiting: "Wartet auf Registrierung", badEmail: "{email} ist keine gültige E-Mail-Adresse.",
  swift: "SWIFT / BIC", transferNext: "Bestellen Sie mit der Schaltfläche unten und überweisen Sie dann den Betrag mit der Bestellnummer auf dieses Konto.", daysLeft: "Noch {n} Tage", renew: "Verlängern",
};

const fr = {
  title: "Paiement", pro: "Pro", corp: "Offre établissement", users: "{n} utilisateurs", monthly: "Mensuel", yearly: "Annuel", total: "Total", perUser: "par utilisateur et par an",
  payWith: "Payer avec", or: "ou", card: "Carte bancaire", transfer: "Virement bancaire", cardLater: "Les données de carte seront saisies sur la page sécurisée du prestataire de paiement.",
  billing: "Adresse de facturation", name: "Nom et prénom", country: "Pays ou région", line1: "Adresse, ligne 1", line2: "Adresse, ligne 2", postal: "Code postal", district: "Quartier / arrondissement", city: "Ville / département", choose: "Choisir",
  taxAdd: "Ajouter un numéro fiscal", company: "Entreprise ou établissement", taxOffice: "Centre des impôts", taxNumber: "Numéro fiscal", subscribe: "S'abonner",
  needAccount: "Pour acheter, connectez-vous ou créez un compte.", closed: "L'achat est fermé pour le moment. Écrivez-nous.",
  received: "Votre commande est enregistrée", orderNo: "Numéro de commande", notOpen: "Le paiement en ligne par ce moyen n'est pas encore ouvert. La commande est enregistrée et rien n'a été débité.",
  transferLead: "Virez le montant sur ce compte en indiquant le numéro de commande. Nous validons la commande à la réception.", noBank: "Nous vous enverrons les coordonnées bancaires par e-mail.",
  bank: "Banque", holder: "Titulaire", iban: "IBAN", note: "Remarque", toProfile: "Voir mon profil",
  badBilling: "Remplissez les champs obligatoires.", badMethod: "Ce moyen de paiement est fermé. Choisissez-en un autre.", tooMany: "Vous avez déjà plusieurs commandes en attente.",
  orders: "Mes commandes", pending: "En attente de validation", approved: "Active", ended: "Expirée", rejected: "Refusée", cancelled: "Annulée", validUntil: "Valable jusqu'au {date}", withdraw: "Annuler la commande",
  members: "Utilisateurs de l'établissement", membersLead: "Saisissez les adresses de vos enseignants ; chacun reçoit un e-mail d'explication. Une adresse retirée ou modifiée repasse en gratuit. Ajoutez la vôtre si vous utilisez Pro.",
  member: "E-mail {n}", save: "Enregistrer la liste", saved: "Liste enregistrée", active: "Actif", waiting: "En attente d'inscription", badEmail: "{email} n'est pas une adresse valide.",
  swift: "SWIFT / BIC", transferNext: "Passez la commande avec le bouton ci-dessous, puis virez le montant sur ce compte avec le numéro de commande.", daysLeft: "Encore {n} jours", renew: "Renouveler",
};

const pt = {
  title: "Pagamento", pro: "Pro", corp: "Pacote escolar", users: "{n} usuários", monthly: "Mensal", yearly: "Anual", total: "Total", perUser: "por usuário ao ano",
  payWith: "Pagar com", or: "ou", card: "Cartão de crédito", transfer: "Transferência bancária", cardLater: "Os dados do cartão serão informados na página segura do provedor de pagamento.",
  billing: "Endereço de cobrança", name: "Nome completo", country: "País ou região", line1: "Endereço, linha 1", line2: "Endereço, linha 2", postal: "CEP / código postal", district: "Bairro", city: "Cidade / estado", choose: "Escolher",
  taxAdd: "Adicionar número fiscal", company: "Empresa ou escola", taxOffice: "Repartição fiscal", taxNumber: "Número fiscal", subscribe: "Assinar",
  needAccount: "Para comprar, entre ou crie uma conta.", closed: "A compra está fechada no momento. Escreva para nós.",
  received: "Recebemos seu pedido", orderNo: "Número do pedido", notOpen: "O pagamento online com este método ainda não está disponível. O pedido foi registrado e nada foi cobrado.",
  transferLead: "Envie o valor para esta conta e escreva o número do pedido na descrição. Aprovamos o pedido quando o dinheiro chegar.", noBank: "Enviaremos os dados bancários para o seu e-mail.",
  bank: "Banco", holder: "Titular", iban: "IBAN", note: "Observação", toProfile: "Ir para meu perfil",
  badBilling: "Preencha os campos obrigatórios.", badMethod: "Este método de pagamento está fechado. Escolha outro.", tooMany: "Você já tem vários pedidos pendentes.",
  orders: "Meus pedidos", pending: "Aguardando aprovação", approved: "Ativo", ended: "Expirado", rejected: "Não aprovado", cancelled: "Cancelado", validUntil: "Válido até {date}", withdraw: "Cancelar pedido",
  members: "Usuários da escola", membersLead: "Escreva os e-mails dos professores; cada um recebe uma mensagem com instruções. Um endereço removido ou trocado volta ao plano grátis. Adicione o seu se for usar o Pro.",
  member: "E-mail {n}", save: "Salvar lista", saved: "Lista salva", active: "Ativo", waiting: "Aguardando cadastro", badEmail: "{email} não é um e-mail válido.",
  swift: "SWIFT / BIC", transferNext: "Faça o pedido no botão abaixo e envie o valor a esta conta com o número do pedido na descrição.", daysLeft: "Faltam {n} dias", renew: "Renovar",
};

const ru = {
  title: "Оплата", pro: "Pro", corp: "Школьный пакет", users: "Пользователей: {n}", monthly: "Помесячно", yearly: "За год", total: "Итого", perUser: "за пользователя в год",
  payWith: "Оплатить через", or: "или", card: "Банковская карта", transfer: "Банковский перевод", cardLater: "Данные карты вводятся на защищённой странице платёжного провайдера.",
  billing: "Платёжный адрес", name: "Имя и фамилия", country: "Страна или регион", line1: "Адрес, строка 1", line2: "Адрес, строка 2", postal: "Почтовый индекс", district: "Район", city: "Город / область", choose: "Выбрать",
  taxAdd: "Добавить ИНН", company: "Организация или школа", taxOffice: "Налоговая инспекция", taxNumber: "ИНН", subscribe: "Оформить подписку",
  needAccount: "Чтобы купить, войдите или создайте аккаунт.", closed: "Покупка сейчас закрыта. Напишите нам.",
  received: "Заказ принят", orderNo: "Номер заказа", notOpen: "Онлайн-оплата этим способом пока недоступна. Заказ сохранён, деньги не списаны.",
  transferLead: "Переведите сумму на этот счёт и укажите номер заказа в назначении платежа. Мы подтвердим заказ после поступления денег.", noBank: "Реквизиты мы пришлём на вашу почту.",
  bank: "Банк", holder: "Получатель", iban: "IBAN", note: "Примечание", toProfile: "Перейти в профиль",
  badBilling: "Заполните обязательные поля.", badMethod: "Этот способ оплаты сейчас закрыт. Выберите другой.", tooMany: "У вас уже есть несколько заказов в ожидании.",
  orders: "Мои заказы", pending: "Ждёт подтверждения", approved: "Активен", ended: "Истёк", rejected: "Отклонён", cancelled: "Отменён", validUntil: "Действует до {date}", withdraw: "Отменить заказ",
  members: "Пользователи школы", membersLead: "Укажите адреса учителей: каждый получит письмо с инструкцией. Удалённый или изменённый адрес вернётся на бесплатный план. Добавьте и свой, если будете пользоваться Pro.",
  member: "E-mail {n}", save: "Сохранить список", saved: "Список сохранён", active: "Активен", waiting: "Ждёт регистрации", badEmail: "{email} — неверный адрес.",
  swift: "SWIFT / BIC", transferNext: "Оформите заказ кнопкой ниже и переведите сумму на этот счёт, указав номер заказа.", daysLeft: "Осталось дней: {n}", renew: "Продлить",
};

const ar = {
  title: "الدفع", pro: "Pro", corp: "باقة المدرسة", users: "{n} مستخدم", monthly: "شهري", yearly: "سنوي", total: "الإجمالي", perUser: "لكل مستخدم سنويًا",
  payWith: "ادفع باستخدام", or: "أو", card: "بطاقة ائتمان", transfer: "حوالة مصرفية", cardLater: "ستُدخل بيانات البطاقة في الصفحة الآمنة لمزوّد الدفع.",
  billing: "عنوان الفاتورة", name: "الاسم الكامل", country: "البلد أو المنطقة", line1: "العنوان، السطر 1", line2: "العنوان، السطر 2", postal: "الرمز البريدي", district: "الحي", city: "المدينة / المحافظة", choose: "اختر",
  taxAdd: "إضافة الرقم الضريبي", company: "اسم الشركة أو المدرسة", taxOffice: "مكتب الضرائب", taxNumber: "الرقم الضريبي", subscribe: "اشترك",
  needAccount: "للشراء سجّل الدخول أو أنشئ حسابًا أولًا.", closed: "الشراء مغلق حاليًا. راسلنا من فضلك.",
  received: "استلمنا طلبك", orderNo: "رقم الطلب", notOpen: "الدفع الإلكتروني بهذه الطريقة غير متاح بعد. سُجّل طلبك ولم يُخصم أي مبلغ.",
  transferLead: "حوّل المبلغ إلى هذا الحساب واكتب رقم الطلب في البيان. نوافق على الطلب عند وصول المبلغ.", noBank: "سنرسل بيانات الحساب إلى بريدك.",
  bank: "المصرف", holder: "صاحب الحساب", iban: "IBAN", note: "ملاحظة", toProfile: "إلى ملفي الشخصي",
  badBilling: "املأ الحقول المطلوبة.", badMethod: "طريقة الدفع هذه مغلقة الآن. اختر غيرها.", tooMany: "لديك عدة طلبات قيد الانتظار.",
  orders: "طلباتي", pending: "بانتظار الموافقة", approved: "مفعّل", ended: "منتهٍ", rejected: "مرفوض", cancelled: "ملغى", validUntil: "صالح حتى {date}", withdraw: "إلغاء الطلب",
  members: "مستخدمو المدرسة", membersLead: "اكتب عناوين بريد المعلمين؛ تصل لكل منهم رسالة بالخطوات. العنوان المحذوف أو المغيَّر يعود إلى المجاني. أضف عنوانك أيضًا إن كنت ستستخدم Pro.",
  member: "البريد {n}", save: "حفظ القائمة", saved: "حُفظت القائمة", active: "مفعّل", waiting: "بانتظار التسجيل", badEmail: "{email} ليس بريدًا صالحًا.",
  swift: "SWIFT / BIC", transferNext: "أرسل الطلب بالزر أدناه ثم حوّل المبلغ إلى هذا الحساب مع كتابة رقم الطلب.", daysLeft: "بقي {n} يومًا", renew: "تجديد",
};

const hi = {
  title: "भुगतान", pro: "Pro", corp: "स्कूल पैकेज", users: "{n} उपयोगकर्ता", monthly: "मासिक", yearly: "वार्षिक", total: "कुल", perUser: "प्रति उपयोगकर्ता प्रति वर्ष",
  payWith: "इससे भुगतान करें", or: "या", card: "क्रेडिट कार्ड", transfer: "बैंक ट्रांसफ़र", cardLater: "कार्ड की जानकारी भुगतान प्रदाता के सुरक्षित पेज पर डाली जाएगी।",
  billing: "बिलिंग पता", name: "पूरा नाम", country: "देश या क्षेत्र", line1: "पता पंक्ति 1", line2: "पता पंक्ति 2", postal: "पिन कोड", district: "ज़िला", city: "शहर / राज्य", choose: "चुनें",
  taxAdd: "टैक्स पहचान संख्या जोड़ें", company: "कंपनी या स्कूल का नाम", taxOffice: "टैक्स कार्यालय", taxNumber: "टैक्स पहचान संख्या", subscribe: "सदस्यता लें",
  needAccount: "ख़रीदने के लिए पहले साइन इन करें या खाता बनाएँ।", closed: "अभी ख़रीद बंद है। कृपया हमें लिखें।",
  received: "आपका ऑर्डर मिल गया", orderNo: "ऑर्डर संख्या", notOpen: "इस तरीके से ऑनलाइन भुगतान अभी चालू नहीं है। ऑर्डर दर्ज हुआ है और कोई पैसा नहीं कटा।",
  transferLead: "रकम इस खाते में भेजें और विवरण में ऑर्डर संख्या लिखें। पैसा पहुँचने पर हम ऑर्डर स्वीकार करेंगे।", noBank: "बैंक विवरण आपके ई-मेल पर भेजेंगे।",
  bank: "बैंक", holder: "खाताधारक", iban: "IBAN", note: "टिप्पणी", toProfile: "मेरी प्रोफ़ाइल खोलें",
  badBilling: "ज़रूरी खाने भरें।", badMethod: "यह भुगतान तरीका अभी बंद है। दूसरा चुनें।", tooMany: "आपके कई ऑर्डर पहले से प्रतीक्षा में हैं।",
  orders: "मेरे ऑर्डर", pending: "स्वीकृति की प्रतीक्षा", approved: "चालू", ended: "समाप्त", rejected: "अस्वीकृत", cancelled: "रद्द", validUntil: "{date} तक मान्य", withdraw: "ऑर्डर रद्द करें",
  members: "स्कूल के उपयोगकर्ता", membersLead: "शिक्षकों के ई-मेल लिखें; हर एक को निर्देश वाला ई-मेल जाएगा। हटाया या बदला गया पता मुफ़्त पर लौट जाता है। Pro आप भी इस्तेमाल करेंगे तो अपना पता भी जोड़ें।",
  member: "ई-मेल {n}", save: "सूची सहेजें", saved: "सूची सहेज ली गई", active: "चालू", waiting: "पंजीकरण की प्रतीक्षा", badEmail: "{email} सही ई-मेल पता नहीं है।",
  swift: "SWIFT / BIC", transferNext: "नीचे के बटन से ऑर्डर दें, फिर विवरण में ऑर्डर संख्या लिखकर रकम इस खाते में भेजें।", daysLeft: "{n} दिन बाकी", renew: "नवीनीकरण करें",
};

const bn = {
  title: "পেমেন্ট", pro: "Pro", corp: "স্কুল প্যাকেজ", users: "{n} জন ব্যবহারকারী", monthly: "মাসিক", yearly: "বার্ষিক", total: "মোট", perUser: "প্রতি ব্যবহারকারী প্রতি বছর",
  payWith: "যা দিয়ে দেবেন", or: "অথবা", card: "ক্রেডিট কার্ড", transfer: "ব্যাংক ট্রান্সফার", cardLater: "কার্ডের তথ্য পেমেন্ট প্রতিষ্ঠানের নিরাপদ পাতায় দিতে হবে।",
  billing: "বিলিং ঠিকানা", name: "পুরো নাম", country: "দেশ বা অঞ্চল", line1: "ঠিকানা লাইন ১", line2: "ঠিকানা লাইন ২", postal: "পোস্টাল কোড", district: "থানা / জেলা", city: "শহর / বিভাগ", choose: "বেছে নিন",
  taxAdd: "ট্যাক্স আইডি যোগ করুন", company: "প্রতিষ্ঠান বা স্কুলের নাম", taxOffice: "কর অফিস", taxNumber: "ট্যাক্স আইডি", subscribe: "সাবস্ক্রাইব করুন",
  needAccount: "কিনতে আগে সাইন ইন করুন বা অ্যাকাউন্ট খুলুন।", closed: "এখন কেনা বন্ধ আছে। আমাদের লিখুন।",
  received: "আপনার অর্ডার পেয়েছি", orderNo: "অর্ডার নম্বর", notOpen: "এই পদ্ধতিতে অনলাইন পেমেন্ট এখনো চালু হয়নি। অর্ডার নথিভুক্ত হয়েছে, কোনো টাকা কাটা হয়নি।",
  transferLead: "এই অ্যাকাউন্টে টাকা পাঠান এবং বিবরণে অর্ডার নম্বর লিখুন। টাকা পৌঁছালে অর্ডার অনুমোদন করব।", noBank: "ব্যাংকের তথ্য আপনার ই-মেইলে পাঠাব।",
  bank: "ব্যাংক", holder: "অ্যাকাউন্টধারী", iban: "IBAN", note: "টীকা", toProfile: "আমার প্রোফাইলে যান",
  badBilling: "প্রয়োজনীয় ঘরগুলো পূরণ করুন।", badMethod: "এই পেমেন্ট পদ্ধতি এখন বন্ধ। অন্যটি বেছে নিন।", tooMany: "আপনার কয়েকটি অর্ডার আগেই অপেক্ষায় আছে।",
  orders: "আমার অর্ডার", pending: "অনুমোদনের অপেক্ষায়", approved: "চালু", ended: "মেয়াদ শেষ", rejected: "অনুমোদিত হয়নি", cancelled: "বাতিল", validUntil: "{date} পর্যন্ত বৈধ", withdraw: "অর্ডার বাতিল করুন",
  members: "স্কুলের ব্যবহারকারী", membersLead: "শিক্ষকদের ই-মেইল লিখুন; প্রত্যেকে নির্দেশনার ই-মেইল পাবেন। মুছে বা বদলে ফেলা ঠিকানা ফ্রি প্ল্যানে ফিরে যায়। আপনিও Pro ব্যবহার করলে নিজের ঠিকানাও যোগ করুন।",
  member: "ই-মেইল {n}", save: "তালিকা সংরক্ষণ", saved: "তালিকা সংরক্ষিত", active: "চালু", waiting: "নিবন্ধনের অপেক্ষায়", badEmail: "{email} সঠিক ই-মেইল ঠিকানা নয়।",
  swift: "SWIFT / BIC", transferNext: "নিচের বোতামে অর্ডার দিন, তারপর বিবরণে অর্ডার নম্বর লিখে টাকা এই অ্যাকাউন্টে পাঠান।", daysLeft: "{n} দিন বাকি", renew: "নবায়ন করুন",
};

const id = {
  title: "Pembayaran", pro: "Pro", corp: "Paket sekolah", users: "{n} pengguna", monthly: "Bulanan", yearly: "Tahunan", total: "Total", perUser: "per pengguna per tahun",
  payWith: "Bayar dengan", or: "atau", card: "Kartu kredit", transfer: "Transfer bank", cardLater: "Data kartu akan diisi di halaman aman penyedia pembayaran.",
  billing: "Alamat penagihan", name: "Nama lengkap", country: "Negara atau wilayah", line1: "Alamat baris 1", line2: "Alamat baris 2", postal: "Kode pos", district: "Kecamatan", city: "Kota / provinsi", choose: "Pilih",
  taxAdd: "Tambahkan nomor pajak", company: "Nama perusahaan atau sekolah", taxOffice: "Kantor pajak", taxNumber: "Nomor pajak", subscribe: "Berlangganan",
  needAccount: "Untuk membeli, masuk atau buat akun dulu.", closed: "Pembelian sedang ditutup. Silakan hubungi kami.",
  received: "Pesanan Anda diterima", orderNo: "Nomor pesanan", notOpen: "Pembayaran online dengan metode ini belum dibuka. Pesanan dicatat dan tidak ada biaya yang ditarik.",
  transferLead: "Kirim jumlahnya ke rekening ini dan tulis nomor pesanan di keterangan. Pesanan disetujui setelah dana masuk.", noBank: "Data rekening akan kami kirim ke e-mail Anda.",
  bank: "Bank", holder: "Pemilik rekening", iban: "IBAN", note: "Catatan", toProfile: "Buka profil saya",
  badBilling: "Isi kolom yang wajib.", badMethod: "Metode pembayaran ini sedang ditutup. Pilih yang lain.", tooMany: "Anda sudah punya beberapa pesanan yang menunggu.",
  orders: "Pesanan saya", pending: "Menunggu persetujuan", approved: "Aktif", ended: "Berakhir", rejected: "Tidak disetujui", cancelled: "Dibatalkan", validUntil: "Berlaku sampai {date}", withdraw: "Batalkan pesanan",
  members: "Pengguna sekolah", membersLead: "Tulis e-mail para guru; masing-masing menerima e-mail berisi langkahnya. Alamat yang dihapus atau diganti kembali ke Gratis. Tambahkan juga alamat Anda jika akan memakai Pro.",
  member: "E-mail {n}", save: "Simpan daftar", saved: "Daftar disimpan", active: "Aktif", waiting: "Menunggu pendaftaran", badEmail: "{email} bukan alamat e-mail yang sah.",
  swift: "SWIFT / BIC", transferNext: "Buat pesanan dengan tombol di bawah, lalu kirim jumlahnya ke rekening ini dengan nomor pesanan.", daysLeft: "Sisa {n} hari", renew: "Perpanjang",
};

const ur = {
  title: "ادائیگی", pro: "Pro", corp: "اسکول پیکج", users: "{n} صارفین", monthly: "ماہانہ", yearly: "سالانہ", total: "کل", perUser: "فی صارف سالانہ",
  payWith: "اس سے ادا کریں", or: "یا", card: "کریڈٹ کارڈ", transfer: "بینک ٹرانسفر", cardLater: "کارڈ کی معلومات ادائیگی کمپنی کے محفوظ صفحے پر درج ہوں گی۔",
  billing: "بل کا پتہ", name: "پورا نام", country: "ملک یا خطہ", line1: "پتہ سطر 1", line2: "پتہ سطر 2", postal: "پوسٹل کوڈ", district: "ضلع / علاقہ", city: "شہر / صوبہ", choose: "منتخب کریں",
  taxAdd: "ٹیکس نمبر شامل کریں", company: "کمپنی یا اسکول کا نام", taxOffice: "ٹیکس دفتر", taxNumber: "ٹیکس نمبر", subscribe: "سبسکرائب کریں",
  needAccount: "خریدنے کے لیے پہلے سائن ان کریں یا اکاؤنٹ بنائیں۔", closed: "خریداری فی الحال بند ہے۔ ہمیں لکھیں۔",
  received: "آپ کا آرڈر مل گیا", orderNo: "آرڈر نمبر", notOpen: "اس طریقے سے آن لائن ادائیگی ابھی شروع نہیں ہوئی۔ آرڈر درج ہو گیا ہے اور کوئی رقم نہیں کٹی۔",
  transferLead: "رقم اس اکاؤنٹ میں بھیجیں اور تفصیل میں آرڈر نمبر لکھیں۔ رقم پہنچنے پر آرڈر منظور ہوگا۔", noBank: "بینک کی تفصیل آپ کو ای میل کریں گے۔",
  bank: "بینک", holder: "اکاؤنٹ ہولڈر", iban: "IBAN", note: "نوٹ", toProfile: "میری پروفائل کھولیں",
  badBilling: "ضروری خانے پُر کریں۔", badMethod: "ادائیگی کا یہ طریقہ اب بند ہے۔ دوسرا چنیں۔", tooMany: "آپ کے کئی آرڈر پہلے سے منتظر ہیں۔",
  orders: "میرے آرڈر", pending: "منظوری کا انتظار", approved: "فعال", ended: "ختم", rejected: "منظور نہیں ہوا", cancelled: "منسوخ", validUntil: "{date} تک کارآمد", withdraw: "آرڈر منسوخ کریں",
  members: "اسکول کے صارفین", membersLead: "اساتذہ کے ای میل لکھیں؛ ہر ایک کو ہدایات والی ای میل جائے گی۔ ہٹایا یا بدلا گیا پتہ مفت پلان پر لوٹ جاتا ہے۔ آپ بھی Pro استعمال کریں تو اپنا پتہ بھی شامل کریں۔",
  member: "ای میل {n}", save: "فہرست محفوظ کریں", saved: "فہرست محفوظ ہو گئی", active: "فعال", waiting: "رجسٹریشن کا انتظار", badEmail: "{email} درست ای میل پتہ نہیں۔",
  swift: "SWIFT / BIC", transferNext: "نیچے کے بٹن سے آرڈر دیں، پھر تفصیل میں آرڈر نمبر لکھ کر رقم اس اکاؤنٹ میں بھیجیں۔", daysLeft: "{n} دن باقی", renew: "تجدید کریں",
};

const ja = {
  title: "お支払い", pro: "Pro", corp: "学校向けプラン", users: "{n} 名", monthly: "月払い", yearly: "年払い", total: "合計", perUser: "1 名あたり年額",
  payWith: "次の方法で支払う", or: "または", card: "クレジットカード", transfer: "銀行振込", cardLater: "カード情報は決済事業者の安全なページで入力します。",
  billing: "請求先住所", name: "氏名", country: "国または地域", line1: "住所 1", line2: "住所 2", postal: "郵便番号", district: "市区町村", city: "都道府県", choose: "選択",
  taxAdd: "納税者番号を追加", company: "会社名または学校名", taxOffice: "税務署", taxNumber: "納税者番号", subscribe: "申し込む",
  needAccount: "購入するには、ログインするかアカウントを作成してください。", closed: "現在、購入は停止しています。お問い合わせください。",
  received: "ご注文を受け付けました", orderNo: "注文番号", notOpen: "この方法のオンライン決済はまだ利用できません。注文は記録されましたが、請求は発生していません。",
  transferLead: "この口座にお振り込みのうえ、摘要に注文番号をご記入ください。入金を確認して承認します。", noBank: "振込先はメールでお知らせします。",
  bank: "銀行", holder: "口座名義", iban: "IBAN", note: "備考", toProfile: "プロフィールへ",
  badBilling: "必須項目を入力してください。", badMethod: "この支払い方法は現在利用できません。別の方法を選んでください。", tooMany: "承認待ちの注文がすでに複数あります。",
  orders: "注文履歴", pending: "承認待ち", approved: "有効", ended: "期限切れ", rejected: "承認されませんでした", cancelled: "キャンセル済み", validUntil: "{date} まで有効", withdraw: "注文を取り消す",
  members: "学校の利用者", membersLead: "先生方のメールアドレスを入力してください。手順を記したメールが届きます。削除や変更をしたアドレスは無料プランに戻ります。ご自身も Pro を使う場合は追加してください。",
  member: "メール {n}", save: "リストを保存", saved: "保存しました", active: "有効", waiting: "登録待ち", badEmail: "{email} は正しいメールアドレスではありません。",
  swift: "SWIFT / BIC", transferNext: "下のボタンで注文してから、摘要に注文番号を記入してこの口座へお振り込みください。", daysLeft: "残り {n} 日", renew: "更新する",
};

const all = { en, tr, es, de, fr, pt, ru, ar, hi, bn, id, ur, ja };

// words("tr")("users", { n: 5 })
export const checkoutWords = (lang) => (key, values = {}) => {
  const text = all[lang]?.[key] ?? en[key] ?? key;
  return Object.entries(values).reduce((out, [name, value]) => out.replace(`{${name}}`, value), text);
};
