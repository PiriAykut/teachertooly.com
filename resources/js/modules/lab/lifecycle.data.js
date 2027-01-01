// The stages of each living thing: [Turkish, English] for the name, what happens, how long, and food.
export const lives = {
  butterfly: {
    change: "complete",
    stages: [
      ["egg", ["Yumurta", "Egg"], ["Dişi kelebek yumurtalarını bir yaprağa bırakır.", "The female lays her eggs on a leaf."], ["3–5 Gün", "3–5 Days"], ["Yumurtadaki Besin", "Food In The Egg"]],
      ["larva", ["Tırtıl (Larva)", "Caterpillar (Larva)"], ["Tırtıl durmadan yaprak yer, büyür ve birkaç kez deri değiştirir.", "The caterpillar eats leaves all day, grows and sheds its skin several times."], ["Yaklaşık 2 Hafta", "About 2 Weeks"], ["Yaprak", "Leaves"]],
      ["pupa", ["Krizalit (Pupa)", "Chrysalis (Pupa)"], ["Tırtıl bir dala asılır ve kabuğunun içinde tümüyle değişir.", "It hangs from a twig and changes completely inside its case."], ["1–2 Hafta", "1–2 Weeks"], ["Beslenmez", "Does Not Eat"]],
      ["adult", ["Kelebek", "Butterfly"], ["Kelebek çiçeklerden bal özü emer, eşleşir ve yumurta bırakır.", "The butterfly drinks nectar, mates and lays eggs."], ["2–6 Hafta", "2–6 Weeks"], ["Bal Özü", "Nectar"]],
    ],
  },
  frog: {
    change: "amphibian",
    stages: [
      ["spawn", ["Yumurta", "Frogspawn"], ["Kurbağa, jöle kaplı yüzlerce yumurtasını suya bırakır.", "The frog lays hundreds of jelly-covered eggs in water."], ["1–3 Hafta", "1–3 Weeks"], ["Yumurtadaki Besin", "Food In The Egg"]],
      ["tadpole", ["İribaş", "Tadpole"], ["İribaş suda yaşar, solungaçlarıyla solur ve kuyruğuyla yüzer.", "The tadpole lives in water, breathes with gills and swims with its tail."], ["5–9 Hafta", "5–9 Weeks"], ["Su Yosunu", "Algae"]],
      ["legs", ["Bacaklı İribaş", "Tadpole With Legs"], ["Önce arka, sonra ön bacaklar çıkar. Akciğerler gelişir.", "First the back legs grow, then the front legs. Lungs develop."], ["3–5 Hafta", "3–5 Weeks"], ["Yosun, Küçük Canlılar", "Algae, Tiny Animals"]],
      ["froglet", ["Genç Kurbağa", "Froglet"], ["Kuyruk giderek kısalır ve kaybolur. Artık karaya çıkabilir.", "The tail gets shorter and disappears. It can now go on land."], ["2–3 Yıl", "2–3 Years"], ["Küçük Böcekler", "Small Insects"]],
      ["adult", ["Ergin Kurbağa", "Adult Frog"], ["Akciğerleri ve nemli derisiyle solur, üremek için suya döner.", "It breathes with lungs and moist skin and goes back to water to breed."], ["Birkaç Yıl", "Several Years"], ["Böcek, Solucan", "Insects, Worms"]],
    ],
  },
  chicken: {
    change: "none",
    stages: [
      ["egg", ["Yumurta", "Egg"], ["Tavuk, döllenmiş yumurtanın üzerine oturup onu sıcak tutar.", "The hen sits on the fertilised egg and keeps it warm."], ["1. Gün", "Day 1"], ["Yumurta Sarısı", "Egg Yolk"]],
      ["embryo", ["Embriyo", "Embryo"], ["Civciv yumurtanın içinde büyür, besinini yumurta sarısından alır.", "The chick grows inside the egg and feeds on the yolk."], ["21 Gün", "21 Days"], ["Yumurta Sarısı", "Egg Yolk"]],
      ["chick", ["Civciv", "Chick"], ["Civciv kabuğu gagasıyla kırıp çıkar. Vücudu yumuşak tüylerle kaplıdır.", "The chick breaks the shell with its beak. It is covered in soft down."], ["İlk 6 Hafta", "First 6 Weeks"], ["Yem, Tohum", "Feed, Seeds"]],
      ["young", ["Genç Tavuk (Piliç)", "Young Hen (Pullet)"], ["Asıl tüyleri çıkar, ibiği belirginleşir.", "The real feathers grow and the comb begins to show."], ["6–20 Hafta", "6–20 Weeks"], ["Yem, Tohum, Böcek", "Feed, Seeds, Insects"]],
      ["adult", ["Tavuk", "Hen"], ["Yaklaşık beş aylık olunca yumurtlamaya başlar. Döllenmiş yumurtadan yeni civciv çıkar.", "At about five months she begins to lay. A fertilised egg gives a new chick."], ["5–8 Yıl", "5–8 Years"], ["Yem, Tohum, Böcek", "Feed, Seeds, Insects"]],
    ],
  },
  bean: {
    change: "none",
    stages: [
      ["seed", ["Tohum", "Seed"], ["Tohumun içinde küçük bir bitki ve onun besini vardır. Su çekince şişer.", "A seed holds a tiny plant and its food. It swells when it takes in water."], ["1–3 Gün", "1–3 Days"], ["Çenekteki Besin", "Food In The Seed"]],
      ["sprout", ["Çimlenme", "Germination"], ["Önce kök aşağı iner, sonra gövde yukarı, ışığa doğru uzar.", "First the root grows down, then the stem grows up to the light."], ["5–10 Gün", "5–10 Days"], ["Çenekteki Besin", "Food In The Seed"]],
      ["seedling", ["Fide", "Seedling"], ["İlk gerçek yapraklar açılır. Bitki artık fotosentezle besinini kendisi yapar.", "The first true leaves open. The plant now makes its own food by photosynthesis."], ["3–4 Hafta", "3–4 Weeks"], ["Fotosentez", "Photosynthesis"]],
      ["flower", ["Çiçekli Bitki", "Flowering Plant"], ["Bitki çiçek açar. Çiçekler tozlaşınca meyve oluşmaya başlar.", "The plant flowers. After pollination the fruits begin to form."], ["6–8. Hafta", "Weeks 6–8"], ["Fotosentez", "Photosynthesis"]],
      ["pod", ["Meyveli Bitki", "Plant With Pods"], ["Bakla denen meyvelerin içinde yeni tohumlar olgunlaşır. Onlar da toprağa düşünce çimlenir.", "New seeds ripen in the fruits, the pods. They sprout when they fall on soil."], ["8–12. Hafta", "Weeks 8–12"], ["Fotosentez", "Photosynthesis"]],
    ],
  },
};
