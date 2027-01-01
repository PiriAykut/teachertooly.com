// What a story can be made of: [Turkish, English] of each slot, in the same order.
export const slots = {
  hero: [
    ["Saati hep geri kalan bir postacı", "A postman whose watch is always slow"], ["Karanlıktan korkan bir baykuş", "An owl who is afraid of the dark"], ["Konuşan bir şemsiye", "An umbrella that can talk"], ["Haritası yarım bir denizci", "A sailor with half a map"],
    ["Görünmez olmayı öğrenen bir kız", "A girl who learns to be invisible"], ["Emekli bir süper kahraman", "A retired superhero"], ["Kaybolan sesleri toplayan bir çocuk", "A boy who collects lost sounds"], ["Uçmak isteyen bir penguen", "A penguin who wants to fly"],
    ["Yemek yapmayı seven bir robot", "A robot who loves to cook"], ["Gülmeyi unutan bir palyaço", "A clown who has forgotten how to laugh"], ["Küçücük bir dev", "A very small giant"], ["Ay’dan gelen bir misafir", "A visitor from the Moon"],
    ["Herkesin adını karıştıran bir öğretmen", "A teacher who mixes up every name"], ["Bir ikiz kardeş", "One of two twins"],
  ],
  place: [
    ["Geceleri açılan bir kütüphanede", "In a library that opens at night"], ["Bulutların üstündeki bir köyde", "In a village above the clouds"], ["Terk edilmiş bir lunaparkta", "In an empty funfair"], ["Denizin altındaki bir okulda", "In a school under the sea"],
    ["Hiç durmayan bir trende", "On a train that never stops"], ["Dünyanın en küçük adasında", "On the smallest island in the world"], ["Büyükannenin tavan arasında", "In Grandmother's attic"], ["Kar altındaki bir şehirde", "In a city under the snow"],
    ["Saatlerin durduğu bir kasabada", "In a town where the clocks have stopped"], ["Bir uzay istasyonunda", "On a space station"], ["Dev ağaçların ormanında", "In a forest of giant trees"], ["Gece yarısı bir müzede", "In a museum at midnight"],
  ],
  problem: [
    ["Her şeyin rengi birden kayboldu.", "All the colours suddenly disappeared."], ["Kilitli kapının ardından bir ses geldi.", "A voice came from behind the locked door."], ["Kimse kimseyi hatırlamıyordu.", "Nobody remembered anybody."], ["Yanlış adrese gizemli bir paket geldi.", "A mysterious parcel came to the wrong address."],
    ["Güneş o sabah doğmadı.", "The sun did not rise that morning."], ["En yakın arkadaşı ortadan kayboldu.", "The hero's best friend went missing."], ["Söylenen her yalan gerçek olmaya başladı.", "Every lie that was told began to come true."], ["Gölgesi ondan ayrılıp kaçtı.", "The hero's shadow broke free and ran away."],
    ["Nehir ters yöne akmaya başladı.", "The river began to flow backwards."], ["Herkes bir anda uykuya daldı.", "Everyone fell asleep at once."], ["Eski bir resimdeki biri göz kırptı.", "Somebody in an old painting winked."], ["Yarının gazetesi bugünden geldi.", "Tomorrow's newspaper arrived today."],
  ],
  thing: [
    ["Paslı bir anahtar", "A rusty key"], ["Hiç bitmeyen bir kalem", "A pencil that never runs out"], ["Yarısı yanmış bir mektup", "A half-burnt letter"], ["Tek bir kırmızı eldiven", "One red glove"],
    ["Geri giden bir saat", "A clock that runs backwards"], ["İçi dolu bir kavanoz ışık", "A jar full of light"], ["Eski bir müzik kutusu", "An old music box"], ["Hep kuzeyi göstermeyen bir pusula", "A compass that does not point north"],
    ["Üç tane sihirli fasulye", "Three magic beans"], ["Bir çift kanatlı ayakkabı", "A pair of winged shoes"], ["Konuşan bir ayna", "A mirror that talks"], ["Boş bir kuş kafesi", "An empty bird cage"],
  ],
  ending: [
    ["Beklenmedik bir dostlukla biter.", "It ends with an unexpected friendship."], ["Her şey baştaki yere döner.", "Everything returns to where it began."], ["Son cümlede bir sır açığa çıkar.", "A secret comes out in the last sentence."], ["Kahraman bir özür diler.", "The hero says sorry."],
    ["Yeni bir yolculuk başlar.", "A new journey begins."], ["Herkes birlikte güler.", "Everyone laughs together."], ["Bir şeyden vazgeçmek gerekir.", "Something has to be given up."], ["Aranan şey hep yanlarındaydı.", "What they looked for was with them all along."],
  ],
};
export const slotIds = Object.keys(slots);
export const readySlots = (lang) => Object.fromEntries(slotIds.map((id) => [id, slots[id].map((row) => row[lang === "tr" ? 0 : 1])]));
