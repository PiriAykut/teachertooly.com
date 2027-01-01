// Sentences with their marks, and why the marks stand there. Quotation marks are “ and ”.
export const sentences = {
  tr: [
    ["Ali, Ayşe, Mert ve Ece parka gittiler.", "Virgül, sıralanan eş görevli kelimeleri ayırır; “ve”den önce konmaz. Biten cümlenin sonuna nokta gelir."],
    ["Yarın bizimle sinemaya gelir misin?", "Soru bildiren cümlenin sonuna soru işareti konur."],
    ["Atatürk 19 Mayıs 1919'da Samsun'a çıktı.", "Özel adlara ve sayılara gelen çekim ekleri kesme işaretiyle ayrılır."],
    ["Pazardan şunları aldık: elma, armut, üzüm.", "Açıklama veya örnek verilecekse önce iki nokta konur; örnekler virgülle ayrılır."],
    ["Annem “Erken yat.” dedi.", "Başkasının sözü olduğu gibi aktarılırken tırnak içine alınır. Aktarılan cümlenin noktası tırnağın içinde kalır."],
    ["Eyvah, otobüsü kaçırdık!", "Korku, sevinç, şaşkınlık bildiren cümleler ünlemle biter. Seslenme veya ünlem kelimesinden sonra virgül gelebilir."],
    ["At ölür, meydan kalır; yiğit ölür, şan kalır.", "İçinde virgül bulunan sıralı cümleleri birbirinden noktalı virgül ayırır."],
    ["Evet, ödevimi bitirdim.", "“Evet, hayır, peki” gibi kabul ve ret sözlerinden sonra virgül konur."],
    ["Türkiye'nin başkenti neresidir?", "Özel ada gelen çekim eki kesmeyle ayrılır; soru cümlesi soru işaretiyle biter."],
    ["Okuldan geldi, yemeğini yedi, ödevini yaptı.", "Art arda sıralanan kısa cümleler virgülle ayrılır."],
    ["Dr. Elif Hanım bugün gelecek mi?", "“Dr.” gibi kısaltmaların sonuna nokta konur."],
    ["Ah, bir bilseniz…", "Tamamlanmamış, arkası okura bırakılan cümlenin sonuna üç nokta konur."],
    ["Ne güzel bir gün!", "Beğenme ve sevinç bildiren cümlenin sonuna ünlem konur. Burada “ne” soru sormaz."],
    ["Sevgili arkadaşım, mektubunu dün aldım.", "Mektupta ve konuşmada hitap sözünden sonra virgül konur."],
  ],
  en: [
    ["Ali, Emma, Sam and Zoe went to the park.", "Commas separate the items in a list. A full stop ends a statement."],
    ["Will you come to the cinema with us?", "A question ends with a question mark."],
    ["That is Anna's book.", "An apostrophe and s show who something belongs to."],
    ["We don't have school today.", "An apostrophe stands where letters are left out: do not → don't."],
    ["We bought three things: apples, pears and grapes.", "A colon introduces a list; commas separate its items."],
    ["“Go to bed early,” said Mum.", "Quotation marks go round the exact words somebody says. The comma stays inside them."],
    ["Watch out, the ball is coming!", "A warning or a strong feeling ends with an exclamation mark."],
    ["Some like tea; others like coffee.", "A semicolon joins two sentences that belong closely together."],
    ["Yes, I finished my homework.", "A comma follows words such as yes, no and well at the start."],
    ["After the lesson, we played outside.", "A comma follows an opening phrase that says when or where."],
    ["Dr. Brown can't come on Monday.", "A full stop can follow a short form such as Dr. An apostrophe replaces missing letters."],
    ["What a beautiful day!", "An exclamation mark shows joy. This sentence does not ask anything."],
    ["If only you knew…", "An ellipsis shows that a sentence is left unfinished."],
  ],
};
// The same words with other marks: what they mean then. Each: [sentence, meaning].
export const twins = {
  tr: [
    [["Genç, adama baktı.", "Bakan kişi gençtir. Adamın yaşını bilmiyoruz."], ["Genç adama baktı.", "Bakılan adam gençtir. Kimin baktığı söylenmiyor."]],
    [["Hırsız, çocuğu kovaladı.", "Kovalayan kişi hırsızdır."], ["Hırsız çocuğu kovaladı.", "Kovalanan çocuk hırsızdır."]],
    [["Oku, baban gibi tembel olma.", "Baban tembel; sen oku, ona benzeme."], ["Oku baban gibi, tembel olma.", "Baban okumuş; sen de onun gibi oku, tembel olma."]],
    [["O, kitabı okudu.", "“O” bir kişidir: kitabı okuyan kişi."], ["O kitabı okudu.", "“O” kitabı gösterir: başka kitabı değil, o kitabı."]],
    [["Bugün okul yok.", "Haber veriyor, bildiriyor."], ["Bugün okul yok?", "Soruyor, emin olmak istiyor."], ["Bugün okul yok!", "Seviniyor veya şaşırıyor."]],
  ],
  en: [
    [["Let's eat, Grandma!", "Grandma is called to the table."], ["Let's eat Grandma!", "Grandma is the meal. Poor Grandma!"]],
    [["Slow, children crossing.", "Drive slowly: children are crossing."], ["Slow children crossing.", "The children who cross are slow."]],
    [["I like cooking, my family and my pets.", "Three things that I like."], ["I like cooking my family and my pets.", "I like to cook my family and my pets!"]],
    [["Anna said the teacher is clever.", "The teacher is clever. Anna says so."], ["“Anna,” said the teacher, “is clever.”", "Anna is clever. The teacher says so."]],
    [["You are ready.", "It tells us something."], ["You are ready?", "It asks, to be sure."], ["You are ready!", "It shows joy or surprise."]],
  ],
};
