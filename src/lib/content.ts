// Uygulama içi içerikler: rehberler, günün ipucu ve 30 günlük program.
// Metinler genel bilgilendirme amaçlıdır; tıbbi tavsiye değildir.

export type GuideSection = { heading: string; body?: string; bullets?: string[] };
export type Guide = {
  id: string;
  title: string;
  category: 'Cilt' | 'Saç' | 'Yüz' | 'Yaşam' | 'Stil' | 'Zihin';
  minutes: number;
  free: boolean;
  intro: string;
  sections: GuideSection[];
};

export const GUIDES: Guide[] = [
  {
    id: 'skincare-basics',
    title: 'Temel cilt bakımı: 3 adım',
    category: 'Cilt',
    minutes: 4,
    free: true,
    intro: 'İyi bir cilt için pahalı ürünlere değil, her gün tekrarlanan basit bir rutine ihtiyacın var.',
    sections: [
      { heading: 'Sabah', bullets: ['Nazik bir temizleyici ya da yalnızca ılık su', 'Cilt tipine uygun nemlendirici', 'SPF 30 veya üstü güneş kremi'] },
      {
        heading: 'Akşam',
        bullets: [
          'Temizle; gün içinde güneş kremi veya makyaj kullandıysan iki aşamalı temizlik yap',
          'Gerekirse tek bir aktif içerik (ör. niasinamid ya da salisilik asit)',
          'Nemlendirici',
        ],
      },
      {
        heading: 'Cilt tipine göre',
        bullets: [
          'Yağlı: jel veya hafif losyon dokular, niasinamid',
          'Kuru: seramid, gliserin, hyaluronik asit içeren zengin kremler',
          'Karma: T bölgesine hafif, yanaklara daha besleyici ürün',
          'Hassas: parfümsüz, içerik listesi kısa ürünler',
        ],
      },
      {
        heading: 'Yeni ürün eklerken',
        bullets: [
          'Önce çene altında 2-3 gün yama testi yap',
          'Aynı anda yalnızca bir yeni ürün ekle',
          'Sonucu görmek için 4-8 hafta düzenli kullan',
        ],
      },
    ],
  },
  {
    id: 'sunscreen',
    title: 'Güneş kremi neden en önemli adım',
    category: 'Cilt',
    minutes: 3,
    free: true,
    intro: 'Güneş ışınları kırışıklık, leke ve erken yaşlanmanın en büyük dış nedenidir. Güneş kremi en etkili yaşlanma karşıtı üründür.',
    sections: [
      {
        heading: 'Nasıl kullanılır',
        bullets: [
          'SPF 30 veya üstü, geniş spektrumlu (UVA + UVB) bir ürün seç',
          'Yüz ve boyun için yaklaşık iki parmak uzunluğunda krem sür',
          'Dışarıdaysan 2 saatte bir, terleme veya yüzmeden sonra hemen yenile',
        ],
      },
      {
        heading: 'Yaygın yanlışlar',
        bullets: [
          '"Hava bulutluyken gerek yok": UVA ışınları bulutlardan ve camdan geçer',
          '"Esmer ten korunmaya ihtiyaç duymaz": her ten rengi güneşten zarar görür',
          '"Makyajımda SPF var": genelde yeterli miktarda sürülmez, ayrı ürün daha güvenli',
        ],
      },
    ],
  },
  {
    id: 'acne',
    title: 'Akne ve siyah noktalarla başa çıkmak',
    category: 'Cilt',
    minutes: 5,
    free: false,
    intro: 'Akne çok yaygındır ve çoğu zaman doğru bir rutinle belirgin şekilde azalır. Sabır en önemli içeriktir.',
    sections: [
      {
        heading: 'Temel alışkanlıklar',
        bullets: [
          'Günde iki kez nazik temizleme; sert fırçalama ve ovma yapma',
          'Sivilceleri sıkma: iz ve leke riskini artırır',
          'Yastık kılıfını haftada 1-2 kez değiştir, telefon ekranını sil',
        ],
      },
      {
        heading: 'İşe yarayan etken maddeler',
        bullets: [
          'Salisilik asit (%0,5-2): gözenek içini temizler, siyah noktalara iyi gelir',
          'Benzoil peroksit (%2,5-5): iltihaplı sivilcelerde etkilidir; havlu ve yastık kılıfını ağartabilir',
          'Niasinamid: kızarıklığı ve yağlanmayı dengeler',
          'Retinoidler: en güçlü seçeneklerden biridir; haftada 2-3 akşamla başla',
        ],
      },
      { heading: 'Dikkat', body: 'Bu içerikleri aynı anda kullanma. Tahriş, yanma veya aşırı kuruluk olursa sıklığı azalt.' },
      {
        heading: 'Dermatoloğa ne zaman gitmeli',
        bullets: ['Derin, ağrılı, kist şeklinde sivilceler', 'İz bırakan akne', '2-3 ay düzenli bakıma rağmen düzelme olmaması'],
      },
    ],
  },
  {
    id: 'face-shape-hair',
    title: 'Yüz şekline göre saç modeli',
    category: 'Saç',
    minutes: 4,
    free: true,
    intro: 'Doğru saç modeli yüz oranlarını dengeler ve en güçlü özelliklerini öne çıkarır. Yüz şeklini Sonuçlar ekranında görebilirsin.',
    sections: [
      {
        heading: 'Yüz şekline göre',
        bullets: [
          'Oval: çoğu model uyar; alnı tamamen kapatmayan modeller dengeyi korur',
          'Kare: yanlar kısa, üstte doku ve hacim; yumuşak katlar keskin hatları dengeler',
          'Yuvarlak: üstte yükseklik, yanlar kısa; dikey çizgiler yüzü uzun gösterir',
          'Kalp: alında hacmi azalt, çene hizasında doku ekle',
          'Uzun: üstte aşırı yükseklikten kaçın, yanlarda biraz hacim ya da perçem dene',
          'Elmas: alnı ve çeneyi dengeleyen yan hacim, yumuşak perçem',
        ],
      },
      {
        heading: 'Berbere veya kuaföre giderken',
        bullets: [
          'Beğendiğin modelin 2-3 fotoğrafını götür',
          'Saç tipini (düz, dalgalı, kıvırcık) ve şekillendirmeye ayırabileceğin süreyi söyle',
          'Bir sonraki kesim için 4-6 hafta sonrasına randevu al',
        ],
      },
    ],
  },
  {
    id: 'beard-brows',
    title: 'Sakal ve kaş bakımı',
    category: 'Yüz',
    minutes: 4,
    free: false,
    intro: 'Kaşlar ve sakal yüzün çerçevesidir. Küçük düzenlemeler bile yüz hatlarını belirgin gösterir.',
    sections: [
      {
        heading: 'Sakal',
        bullets: [
          'Boyun çizgisini Adem elmasının yaklaşık iki parmak üstünden al',
          'Yanak çizgisinde doğal hattı takip et; çok aşağı inme',
          'Seyrek sakal kısa tutulduğunda daha dolgun görünür',
          'Sakal yağı veya balmı kaşıntı ve kuruluğu azaltır',
        ],
      },
      {
        heading: 'Kaş',
        bullets: [
          'Fazla alma: yalnızca iki kaş arasını ve belirgin dağınık tüyleri temizle',
          'Kaşı yukarı tara, taşan uçları küçük makasla kısalt',
          'Şeffaf kaş jeli kaşları gün boyu düzenli tutar',
          'Seyrek bölgeleri kalem veya pudrayla, kıl hareketleri çizerek doldur',
        ],
      },
    ],
  },
  {
    id: 'posture',
    title: 'Duruş ve boyun: yüz hatlarına etkisi',
    category: 'Yaşam',
    minutes: 4,
    free: false,
    intro: 'Telefona eğilerek geçen saatler başın öne kaymasına neden olur. Bu duruş çene altını ve boyun hattını daha belirsiz gösterebilir.',
    sections: [
      {
        heading: 'Günde 2 set',
        bullets: [
          'Çene geri çekme: başını düz bir şekilde geriye kaydır, 5 saniye tut, 10 tekrar',
          'Duvar meleği: sırtın duvara yaslıyken kollarını yukarı-aşağı kaydır, 10 tekrar',
          'Göğüs esnetme: kapı kasasına kollarını yaslayıp öne eğil, 30 saniye',
        ],
      },
      { heading: 'Gün içinde', bullets: ['Ekranı göz hizasına kaldır', '30 dakikada bir kalkıp omuzlarını geriye çevir'] },
      {
        heading: 'Gerçekçi beklenti',
        body: 'Bu egzersizler kemik yapısını değiştirmez; duruşunu ve görünümünü iyileştirir. Boyun veya sırt ağrın varsa bir fizyoterapiste danış.',
      },
    ],
  },
  {
    id: 'sleep',
    title: 'Uyku: en ucuz güzellik bakımı',
    category: 'Yaşam',
    minutes: 3,
    free: true,
    intro: 'Yetersiz uyku göz altında şişlik ve morluk, daha soluk görünen bir cilt demektir.',
    sections: [
      {
        heading: 'Daha iyi uyku için',
        bullets: [
          'Hedef 7-9 saat; her gün aynı saatte yat ve kalk',
          'Yatmadan 1 saat önce ekran ışığını azalt',
          'Oda serin, karanlık ve sessiz olsun',
          'Kafeini öğleden sonra kes',
        ],
      },
      { heading: 'Cilt için küçük bir ipucu', body: 'Sırtüstü yatmak ve yastık kılıfını sık değiştirmek yüzdeki baskıyı ve sürtünmeyi azaltır.' },
    ],
  },
  {
    id: 'water-nutrition',
    title: 'Su ve beslenme: genel ilkeler',
    category: 'Yaşam',
    minutes: 4,
    free: false,
    intro: 'Cildin ve saçın, yediklerini ve içtiklerini yansıtır. Mükemmel değil, istikrarlı ol.',
    sections: [
      { heading: 'Su', body: 'Çoğu yetişkin için günde 6-10 bardak iyi bir başlangıçtır. İdrarın açık renkliyse büyük ihtimalle yeterli içiyorsun.' },
      {
        heading: 'Tabağında',
        bullets: [
          'Her öğünde sebze veya meyve',
          'Yeterli protein (yumurta, baklagil, balık, tavuk, yoğurt)',
          'Omega-3 kaynakları: yağlı balık, ceviz, keten tohumu',
          'İşlenmiş şeker ve aşırı alkolü azalt',
        ],
      },
      {
        heading: 'Dikkat',
        body: 'Aşırı diyetler ve hızlı kilo değişimi cilt ve saçı olumsuz etkiler. Özel bir sağlık durumun varsa bir diyetisyene danış.',
      },
    ],
  },
  {
    id: 'photos',
    title: 'Fotoğrafta en iyi halin',
    category: 'Stil',
    minutes: 3,
    free: true,
    intro: 'Aynı yüz, ışık ve açıya göre çok farklı görünebilir. Bu ipuçları hem sosyal medyada hem Glowr taramalarında işe yarar.',
    sections: [
      {
        heading: 'Işık',
        bullets: ['Pencereye dön; gün ışığı yüzüne önden gelsin', 'Tepeden gelen sert ışık göz altını koyu gösterir'],
      },
      {
        heading: 'Açı ve mesafe',
        bullets: [
          'Kamera göz hizasında ya da biraz üstünde olsun',
          'Çeneni hafifçe öne ve aşağı uzat: boyun hattı netleşir',
          'Çok yakından çekilen ön kamera burnu büyük gösterir; 1-1,5 m uzaktan 2x yakınlaştırma daha doğaldır',
        ],
      },
      {
        heading: 'Glowr taramaları için',
        body: 'Her hafta aynı ışıkta, aynı mesafeden ve nötr ifadeyle çek. Böylece ilerleme karşılaştırması gerçek değişimi gösterir.',
      },
    ],
  },
  {
    id: 'under-eye',
    title: 'Göz altı morlukları ve şişlik',
    category: 'Cilt',
    minutes: 3,
    free: false,
    intro: 'Göz altı cildi incedir; uyku, alerji ve genetik burada hemen kendini gösterir.',
    sections: [
      {
        heading: 'Yapabileceklerin',
        bullets: [
          'Düzenli uyku ve akşamları daha az tuz',
          'Sabah 1-2 dakika soğuk kompres',
          'Kafeinli göz kremi şişliği geçici olarak azaltabilir',
          'Güneş kremini göz çevresine de sür',
          'Alerjin varsa tedavi ettir; gözleri ovuşturma',
        ],
      },
      { heading: 'Makyajla', body: 'Şeftali veya turuncu tonlu bir düzeltici morluğu nötrler, üzerine ten rengi kapatıcı sürülür.' },
      { heading: 'Doktora başvur', body: 'Ani başlayan, tek taraflı ya da ağrılı şişlikte bir hekime görün.' },
    ],
  },
  {
    id: 'style',
    title: 'Stil temelleri',
    category: 'Stil',
    minutes: 4,
    free: false,
    intro: 'Doğru oturan, sade kıyafetler pahalı ama bol kıyafetlerden her zaman daha iyi görünür.',
    sections: [
      {
        heading: 'Beden',
        bullets: [
          'Omuz dikişi omzunun bittiği yerde olsun',
          'Pantolon paçası ayakkabının üstünde en fazla hafifçe kırılsın',
          'Tişört ve gömlekler vücuda otursun ama sıkmasın',
        ],
      },
      {
        heading: 'Sana yakışan renkler',
        bullets: [
          'Bilek damarların yeşilimsi görünüyorsa sıcak tonlar: krem, toprak, haki, hardal',
          'Mavi-mor görünüyorsa soğuk tonlar: lacivert, gri, beyaz, bordo',
          'Yüzüne yakın giydiğin renk cildini daha canlı ya da daha soluk gösterir',
        ],
      },
      {
        heading: 'Temel gardırop',
        bullets: ['Beyaz ve siyah tişört', 'Lacivert veya gri sweatshirt', 'Koyu kot ve bej pantolon', 'Beyaz sneaker', 'Bir ceket'],
      },
    ],
  },
  {
    id: 'confidence',
    title: 'Özgüven ve görünüş',
    category: 'Zihin',
    minutes: 3,
    free: true,
    intro: 'Glowr puanları bir başlangıç noktasıdır; senin değerini belirlemez.',
    sections: [
      {
        heading: 'Sağlıklı bir bakış',
        bullets: [
          'Kontrol edebildiklerine odaklan: bakım, stil, uyku, duruş',
          'Kendini başkalarıyla değil, geçen ayki halinle kıyasla',
          'Filtreli ve rötuşlu fotoğraflar gerçekçi bir ölçü değildir',
        ],
      },
      {
        heading: 'Destek almak',
        body: 'Görünüşün yüzünden yoğun sıkıntı yaşıyor, insanlardan kaçıyor ya da sürekli aynaya bakıyorsan bir uzmanla konuşmak gerçekten iyi gelir.',
      },
    ],
  },
];

export const TIPS = [
  'Güneş kremi bulutlu havada da gerekli: UVA ışınları bulutlardan geçer.',
  'Yastık kılıfını haftada iki kez değiştirmek sivilceleri azaltabilir.',
  'Yüzünü ılık suyla yıka; sıcak su cildi kurutur.',
  'Yeni bir ürünün etkisini görmek için 4-8 hafta düzenli kullan.',
  'Telefonu göz hizasına kaldırmak boyun duruşunu düzeltir.',
  'Nemlendiriciyi yüzün hafif nemliyken sür, nemi daha iyi tutar.',
  'Kafeini öğleden sonra kesmek uyku kaliteni artırır.',
  'Dudaklarına da SPF\'li balm sür; dudaklar da güneşten etkilenir.',
  'Saç kesimini 4-6 haftada bir yenilemek modelin formunu korur.',
  'Kaşlarını yukarı tara: daha dolgun ve bakımlı görünür.',
  'Sabah soğuk suyla yüz yıkamak şişliği azaltabilir.',
  'Her öğüne bir avuç sebze eklemek cildine iyi gelir.',
  'Sivilceleri sıkma; iz ve leke riskini artırır.',
  'Gözlüğün varsa yüz şekline uygun çerçeve büyük fark yaratır.',
  'Haftalık fotoğrafları aynı ışıkta çek; ilerlemeyi doğru görürsün.',
  'Duşu kısa ve ılık tutmak cilt bariyerini korur.',
  'Tırnak ve el bakımı genel bakımlı görünümün sessiz kahramanıdır.',
  'Diş ipi ve dil temizliği gülüşünü ve nefesini iyileştirir.',
  'Uyumadan önce ekran ışığını kısmak daha derin uyku sağlar.',
  'Bir bardak suyla güne başla.',
  'Kıyafetlerin oturuşu markasından daha önemlidir.',
  'Dik dur: omuzlar geride, çene paralel. Daha uzun ve özgüvenli görünürsün.',
  'Göz altı için 1-2 dakikalık soğuk kompres sabah şişliğine iyi gelir.',
  'Sakalın varsa haftada bir hattını düzelt.',
  'Saç tipine uygun şekillendirici kullan: düz saça kil, dalgalıya krem.',
  'Gülümsemek, en kolay "glow-up" hareketidir.',
  'Ürünleri inceden kalına doğru sür: serum, sonra krem.',
  'Retinol kullanıyorsan güneş kremini asla atlama.',
  'Spor sonrası yüzünü hemen yıka; ter gözenekleri tıkayabilir.',
  'Kendini dünkü halinle kıyasla, başkalarıyla değil.',
];

export function tipOfDay(date = new Date()): string {
  const start = new Date(date.getFullYear(), 0, 0);
  const day = Math.floor((date.getTime() - start.getTime()) / 86400000);
  return TIPS[day % TIPS.length];
}

export const PROGRAM = [
  { week: 1, title: 'Temeller', focus: 'Sabah-akşam rutinini her gün aynı saatte yap; alışkanlık oluşsun.', guide: 'skincare-basics' },
  { week: 2, title: 'Uyku ve su', focus: '7+ saat uyku ve günde 8 bardak su hedefle; farkı göz altında göreceksin.', guide: 'sleep' },
  { week: 3, title: 'Duruş ve hatlar', focus: 'Duruş egzersizlerini ekle; saç ve sakal hattını düzenle.', guide: 'posture' },
  { week: 4, title: 'Stil', focus: 'Yüz şekline uygun saç modelini ve sana yakışan renkleri dene.', guide: 'style' },
] as const;

export const PROGRAM_DAYS = 30;

/** İlk taramadan bu yana geçen gün (1'den başlar). */
export function programDay(firstScanAt: string | undefined, now = new Date()): number {
  if (!firstScanAt) return 0;
  const a = new Date(firstScanAt);
  a.setHours(0, 0, 0, 0);
  const b = new Date(now);
  b.setHours(0, 0, 0, 0);
  return Math.floor((b.getTime() - a.getTime()) / 86400000) + 1;
}
