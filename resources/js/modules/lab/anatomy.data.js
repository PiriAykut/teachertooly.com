// Body systems and their parts: [Turkish name, English name, Turkish text, English text].
export const systems = {
  skeleton: {
    skull: ["Kafatası", "Skull", "Beyni ve duyu organlarını korur.", "Protects the brain and the sense organs."],
    collarbone: ["Köprücük Kemiği", "Collarbone", "Kolu gövdeye bağlar.", "Joins the arm to the trunk."],
    scapula: ["Kürek Kemiği", "Shoulder Blade (Scapula)", "Sırtın üstünde, yassı ve üçgen biçimlidir; kol kemiği ona oturur.", "A flat triangular bone at the top of the back; the arm joins it."],
    ribs: ["Kaburgalar", "Ribs", "12 çifttir; kalbi ve akciğerleri korur.", "Twelve pairs; they protect the heart and lungs."],
    spine: ["Omurga", "Spine", "Gövdeyi dik tutar, omuriliği korur.", "Keeps the body upright and protects the spinal cord."],
    humerus: ["Pazı Kemiği", "Upper Arm Bone (Humerus)", "Omuzdan dirseğe uzanan uzun kemik.", "The long bone from shoulder to elbow."],
    forearm: ["Ön Kol Ve Dirsek Kemikleri", "Forearm Bones (Radius And Ulna)", "Dirsekten bileğe uzanan iki kemik; elin dönmesini sağlar.", "Two bones from elbow to wrist; they let the hand turn."],
    hand: ["El Kemikleri", "Hand Bones", "Bir elde 27 kemik vardır; ince hareketleri sağlar.", "There are 27 bones in a hand, for fine movements."],
    pelvis: ["Leğen Kemiği", "Pelvis", "Gövdenin ağırlığını bacaklara aktarır.", "Passes the weight of the trunk on to the legs."],
    femur: ["Uyluk Kemiği", "Thigh Bone (Femur)", "Vücudun en uzun ve en güçlü kemiği.", "The longest and strongest bone of the body."],
    kneecap: ["Diz Kapağı", "Kneecap", "Diz eklemini önden korur.", "Protects the knee joint at the front."],
    shin: ["Kaval Ve Baldır Kemikleri", "Lower Leg Bones (Tibia And Fibula)", "Dizden ayak bileğine uzanır; kaval kemiği ağırlığı taşır.", "From knee to ankle; the tibia carries the weight."],
    foot: ["Ayak Kemikleri", "Foot Bones", "Bir ayakta 26 kemik vardır; yürürken dengeyi sağlar.", "There are 26 bones in a foot; they keep us balanced."],
  },
  muscles: {
    face: ["Yüz Kasları", "Face Muscles", "Gülme, göz kırpma gibi mimikleri yapar.", "Make expressions such as smiling and winking."],
    neckM: ["Boyun Kasları", "Neck Muscles", "Başı çevirir ve eğer.", "Turn and tilt the head."],
    deltoid: ["Omuz Kası (Deltoit)", "Shoulder Muscle (Deltoid)", "Kolu yana ve yukarı kaldırır.", "Lifts the arm to the side and up."],
    chest: ["Göğüs Kası", "Chest Muscle (Pectoral)", "Kolu öne ve gövdeye doğru çeker.", "Pulls the arm forward and towards the body."],
    biceps: ["Üst Kol Kasları (Biseps Ve Triseps)", "Upper Arm Muscles (Biceps And Triceps)", "Öndeki biseps kolu dirsekten büker, arkadaki triseps açar.", "The biceps at the front bends the elbow; the triceps behind straightens it."],
    forearmM: ["Ön Kol Kasları", "Forearm Muscles", "Bileği ve parmakları hareket ettirir.", "Move the wrist and the fingers."],
    handM: ["El Kasları", "Hand Muscles", "Parmakların ince hareketlerini yapar.", "Make the fine movements of the fingers."],
    abs: ["Düz Karın Kası", "Straight Abdominal Muscle", "Gövdeyi öne büker, iç organları destekler.", "Bend the trunk forward and support the organs."],
    side: ["Yan Karın Kasları", "Side Abdominal Muscles", "Gövdeyi yana büker ve döndürür.", "Bend the trunk sideways and turn it."],
    thigh: ["Ön Uyluk Kası (Kuadriseps)", "Thigh Muscle (Quadriceps)", "Bacağı dizden açar; koşma ve merdiven çıkmada çalışır.", "Straightens the knee; works when we run or climb stairs."],
    inner: ["İç Uyluk Kasları", "Inner Thigh Muscles", "Bacakları birbirine yaklaştırır.", "Pull the legs together."],
    shinM: ["Ön Baldır Kası", "Shin Muscle", "Ayağı yukarı doğru kaldırır.", "Lifts the foot upwards."],
    calf: ["Baldır Kasları", "Calf Muscles", "Topuğu kaldırır; yürürken ve zıplarken iter.", "Lift the heel; they push us off when we walk and jump."],
    hamstrings: ["Arka Uyluk Kasları", "Hamstrings", "Bacağı dizden büker.", "Bend the knee."],
    gluteal: ["Kalça Kasları", "Buttock Muscles (Gluteal)", "Ayağa kalkarken ve merdiven çıkarken uyluğu geriye iter.", "Push the thigh back when we stand up or climb stairs."],
    trapezius: ["Yamuk Kas (Trapez)", "Trapezius", "Omuzları kaldırır, kürek kemiğini çeker.", "Raises the shoulders and pulls the shoulder blades."],
    back: ["Sırt Kasları", "Back Muscles", "Gövdeyi dik tutar, kolu geriye çeker.", "Keep the trunk upright and pull the arm back."],
  },
  circulation: {
    heart: ["Kalp", "Heart", "Kanı bütün vücuda pompalar; dakikada yaklaşık 60–100 kez atar, çocuklarda daha hızlıdır.", "Pumps blood around the body; beats about 60–100 times a minute, faster in children."],
    aorta: ["Aort", "Aorta", "En büyük atardamar; temiz kanı kalpten vücuda taşır.", "The largest artery; carries oxygen-rich blood from the heart to the body."],
    cava: ["Ana Toplardamar", "Vena Cava", "Oksijeni azalmış kanı kalbe geri getirir.", "Brings blood with little oxygen back to the heart."],
    neck: ["Boyun Damarları", "Neck Vessels", "Beyne kan götürür ve geri getirir.", "Carry blood to the brain and back."],
    arms: ["Kol Damarları", "Arm Vessels", "Bilekteki atardamardan nabız ölçülür.", "The pulse is felt at the artery in the wrist."],
    legs: ["Bacak Damarları", "Leg Vessels", "Toplardamarlardaki kapakçıklar kanın geri akmasını önler.", "Valves in the veins keep the blood from flowing back."],
    trunk: ["Gövde Damarları", "Trunk Vessels", "İç organlara kan götürür ve onlardan geri getirir.", "Take blood to the organs and bring it back."],
    lungV: ["Akciğer Damarları", "Lung Vessels", "Kanı oksijen alması için akciğere götürür ve kalbe geri getirir.", "Take blood to the lungs for oxygen and back to the heart."],
  },
  breathing: {
    nose: ["Burun", "Nose", "Havayı ısıtır, nemlendirir ve süzer.", "Warms, moistens and filters the air."],
    pharynx: ["Yutak", "Pharynx (Throat)", "Hava ile besinin ortak geçtiği yer.", "The passage shared by air and food."],
    larynx: ["Gırtlak", "Larynx", "Ses telleri buradadır.", "Holds the vocal cords."],
    trachea: ["Soluk Borusu", "Windpipe (Trachea)", "Kıkırdak halkalar açık kalmasını sağlar.", "Rings of cartilage keep it open."],
    bronchi: ["Bronşlar", "Bronchi", "Soluk borusunu akciğerlere bağlayan dallar.", "The branches from the windpipe into the lungs."],
    lungs: ["Akciğerler", "Lungs", "Alveollerde oksijen kana, karbondioksit havaya geçer.", "In the alveoli oxygen passes into the blood and carbon dioxide out of it."],
    diaphragm: ["Diyafram", "Diaphragm", "Kasılıp düzleşince göğüs boşluğu genişler ve nefes alınır.", "When it contracts and flattens, the chest widens and we breathe in."],
  },
  digestion: {
    mouth: ["Ağız", "Mouth", "Çiğneme ve tükürükle sindirim başlar.", "Digestion starts with chewing and saliva."],
    gullet: ["Yemek Borusu", "Oesophagus", "Lokmayı kas hareketleriyle mideye iter.", "Pushes the food to the stomach with its muscles."],
    liver: ["Karaciğer", "Liver", "En büyük iç organ; safra üretir, besinleri depolar.", "The largest inner organ; makes bile and stores nutrients."],
    gallbladder: ["Safra Kesesi", "Gallbladder", "Karaciğerin ürettiği safrayı depolar; safra yağları küçük damlalara ayırır.", "Stores the bile made by the liver; bile breaks fats into small drops."],
    stomach: ["Mide", "Stomach", "Besini asit ve enzimlerle bulamaç hâline getirir.", "Turns food into a paste with acid and enzymes."],
    pancreas: ["Pankreas", "Pancreas", "Sindirim enzimleri ve insülin üretir.", "Makes digestive enzymes and insulin."],
    large: ["Kalın Bağırsak", "Large Intestine", "Su ve mineralleri geri emer.", "Takes water and minerals back in."],
    small: ["İnce Bağırsak", "Small Intestine", "Sindirim tamamlanır, besinler kana geçer. Yaklaşık 6 m uzunluktadır.", "Digestion is completed and nutrients pass into the blood. About 6 m long."],
  },
  nerves: {
    brain: ["Beyin", "Brain", "Düşünme, duyular ve istemli hareketler buradan yönetilir.", "Thinking, the senses and deliberate movement are run from here."],
    cerebellum: ["Beyincik", "Cerebellum", "Denge ve hareketlerin uyumunu sağlar; beynin arkasında, alttadır.", "Keeps balance and coordinates movement; lies low at the back of the brain."],
    stem: ["Beyin Sapı", "Brain Stem", "Soluk alma ve kalp atışı gibi istemsiz işleri düzenler.", "Runs what we do without thinking, such as breathing and heartbeat."],
    cord: ["Omurilik", "Spinal Cord", "Beyinle vücut arasında iletim yolu ve refleks merkezi.", "The pathway between brain and body, and the centre of reflexes."],
    armN: ["Kol Sinirleri", "Arm Nerves", "Dokunma duyusunu iletir, kol kaslarını uyarır.", "Carry the sense of touch and make the arm muscles work."],
    ribN: ["Gövde Sinirleri", "Trunk Nerves", "Göğüs ve karın kaslarına ve deriye dağılır.", "Spread to the muscles and skin of chest and belly."],
    legN: ["Bacak Sinirleri", "Leg Nerves", "Siyatik sinir vücudun en kalın siniridir.", "The sciatic nerve is the thickest nerve of the body."],
  },
  kidneys: {
    kidney: ["Böbrekler", "Kidneys", "Kanı süzer; fazla su ve atıklardan idrar oluşturur.", "Filter the blood and make urine from waste and spare water."],
    adrenal: ["Böbrek Üstü Bezleri", "Adrenal Glands", "Adrenalin hormonu salgılar.", "Release the hormone adrenaline."],
    vessels: ["Böbrek Damarları", "Kidney Vessels", "Kanı böbreklere getirir ve süzülen kanı götürür.", "Bring blood to the kidneys and take the filtered blood away."],
    ureter: ["İdrar Borusu", "Ureters", "İdrarı böbrekten idrar kesesine taşır.", "Carry urine from the kidneys to the bladder."],
    bladder: ["İdrar Kesesi", "Bladder", "İdrarı boşaltılana kadar depolar.", "Stores urine until it is passed."],
  },
};
// The systems whose organs are small: drawn larger, from the head to the hips.
export const near = ["breathing", "digestion", "kidneys"];
// The first view of each system: looked at, from how far, and how wide it is for its height (metres).
export const homes = {
  skeleton: { at: [0, 0.79, 0], far: 4, wide: 0.55 }, muscles: { at: [0, 0.79, 0], far: 4, wide: 0.55 }, circulation: { at: [0, 0.79, 0], far: 4, wide: 0.55 }, nerves: { at: [0, 0.79, 0], far: 4, wide: 0.55 },
  breathing: { at: [0, 1.37, 0], far: 1.6, wide: 0.9 }, digestion: { at: [0, 1.21, 0], far: 1.85, wide: 0.9 }, kidneys: { at: [0, 1, 0], far: 1.05, wide: 1 },
};
// The whole body can be reached by hand from every system.
for (const home of Object.values(homes)) home.box = [[-0.4, 0, -0.15], [0.4, 1.75, 0.15]];
// What lies on one side only: its name is not shown from the other (1: front, -1: back).
export const faces = { face: 1, chest: 1, abs: 1, thigh: 1, kneecap: 1, calf: -1, hamstrings: -1, gluteal: -1, trapezius: -1, back: -1, scapula: -1 };
// Where the line of a name ends, in the model (metres; y up, z to the front, +x is the person's left).
export const places = {
  skull: [0.03, 1.67, 0.06], collarbone: [-0.08, 1.415, 0.02], scapula: [0.13, 1.36, -0.07], ribs: [0.1, 1.24, 0.06], spine: [0, 1.06, 0], humerus: [0.19, 1.26, -0.03], forearm: [-0.24, 1.01, -0.005], hand: [0.28, 0.82, 0.05], pelvis: [-0.09, 0.98, 0], femur: [0.1, 0.68, 0], kneecap: [-0.08, 0.46, 0.015], shin: [0.08, 0.26, -0.015], foot: [-0.11, 0.045, 0.05],
  face: [0.03, 1.56, 0.07], neckM: [-0.035, 1.47, 0.02], deltoid: [-0.19, 1.37, -0.02], chest: [0.09, 1.32, 0.08], biceps: [0.18, 1.22, -0.01], forearmM: [-0.24, 1.07, 0], handM: [0.27, 0.84, 0.05], abs: [-0.03, 1.08, 0.1], side: [0.13, 1.08, 0.04], thigh: [0.1, 0.72, 0.045], inner: [-0.05, 0.72, 0.01], shinM: [-0.1, 0.3, 0], calf: [0.09, 0.34, -0.07], hamstrings: [-0.08, 0.6, -0.06], gluteal: [0.1, 0.9, -0.09], trapezius: [-0.06, 1.45, -0.06], back: [0.08, 1.15, -0.09],
  heart: [0.035, 1.3, 0.06], aorta: [0.012, 1.16, 0.005], cava: [-0.018, 1.13, 0.02], neck: [-0.03, 1.49, 0.01], arms: [0.21, 1.14, -0.01], legs: [-0.09, 0.62, 0], trunk: [-0.06, 1.04, 0.02], lungV: [0.06, 1.35, 0.01],
  nose: [0, 1.58, 0.115], pharynx: [-0.01, 1.52, 0.01], larynx: [0.015, 1.47, 0.03], trachea: [-0.006, 1.42, 0.01], bronchi: [0.03, 1.34, -0.015], lungs: [0.09, 1.31, 0.03], diaphragm: [-0.06, 1.22, 0.05],
  mouth: [0.02, 1.53, 0.07], gullet: [0.003, 1.36, -0.015], liver: [-0.06, 1.2, 0.07], gallbladder: [-0.04, 1.13, 0.06], stomach: [0.06, 1.18, 0.06], pancreas: [0.02, 1.13, 0.03], large: [0.09, 1, 0.04], small: [-0.01, 1, 0.07],
  brain: [0.04, 1.67, 0.03], cerebellum: [-0.03, 1.595, -0.07], stem: [0.01, 1.575, -0.02], cord: [0, 1.28, -0.053], armN: [-0.19, 1.15, -0.033], ribN: [0.12, 1.2, 0], legN: [0.08, 0.65, -0.03],
  kidney: [0.065, 1.11, -0.01], adrenal: [-0.045, 1.14, -0.01], vessels: [0.012, 1.08, 0.02], ureter: [-0.035, 1, 0], bladder: [0.01, 0.89, 0.04],
};
