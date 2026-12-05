/*
 * INVITATION CONFIGURATION
 * Edit this file to personalise the website without touching the layout or interactions.
 *
 * RSVP BACKEND
 * Paste the URL of any service that accepts a JSON POST request into `rsvp.endpoint`
 * (Google Apps Script web app, Formspree, Make, Supabase Edge Function, etc.).
 * Leave it empty to store replies in this browser only, without a backend.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.WEDDING_CONFIG = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  return {
  couple: {
    bride: "Alessandra",
    groom: "Davide",
    initials: { bride: "A", groom: "D" },
    hashtag: "#AmoreSottoIlSole",
    brideParents: "Putri dari Bapak Marco Rossi & Ibu Giulia Bianchi",
    groomParents: "Putra dari Bapak Luigi Conti & Ibu Sofia Romano",
    brideBirthplace: "Firenze, Italia",
    groomBirthplace: "Milano, Italia"
  },

  introduction: {
    message: "Tanpa mengurangi rasa hormat. Kami mengundang Bapak/Ibu/Saudara/i serta kerabat sekalian untuk menghadiri acara pernikahan kami.",
    photos: {
      bride: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=800&h=1000&q=80",
      brideAlt: "Potret calon mempelai wanita, Alessandra",
      groom: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&h=1000&q=80",
      groomAlt: "Potret calon mempelai pria, Davide"
    }
  },

  tagline: "Esok yang lebih indah, bersama",

  guest: {
    salutation: "Kepada Bapak/Ibu/Saudara/i",
    name: "Tamu Undangan",
    address: "Dengan hormat"
  },

  wedding: {
    isoDate: "2026-06-13T16:00:00+02:00",
    dateShort: "13 Juni 2026",
    dateDisplay: "13 · 06 · 2026",
    dateLong: "Sabtu, tiga belas Juni dua ribu dua puluh enam",
    venueName: "Villa del Balbianello",
    venueCity: "Danau Como, Italia",
    venueAddress: "Via Guido Monzino 1, 22016 Lenno CO, Italia",
    mapUrl: "https://www.google.com/maps/search/?api=1&query=Villa+del+Balbianello"
  },

  hero: {
    photo: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1800&q=80",
    photoAlt: "Danau tenang di bawah pegunungan, dibingkai cahaya senja yang lembut",
    scriptLeft: "Taman janji-janji",
    scriptRight: "Tertulis di bintang-bintang"
  },

  story: {
    eyebrow: "Kisah Kami",
    title: "Cinta yang tumbuh seperti taman",
    paragraphs: [
      "Kami pertama bertemu pada suatu sore musim semi yang tenang di Florence, dua orang asing yang berlama-lama dalam percakapan yang sama. Apa yang bermula dari kecintaan pada jalan-jalan tua, makan malam yang panjang, dan aroma bunga jeruk, perlahan tumbuh menjadi sesuatu yang tak mampu kami namai.",
      "Tujuh musim panas, tak terhitung perjalanan kereta, dan satu lamaran yang tak terlupakan di tepi Danau Como kemudian, kami siap memulai selamanya. Kami akan merasa terhormat jika Anda berada di sisi kami saat kami mengucapkan \u201cya, aku bersedia\u201d di bawah langit Italia."
    ],
    signature: "Alessandra & Davide",
    images: {
      main: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&h=1250&q=80",
      mainAlt: "Sepasang pengantin baru berbagi momen tenang di Italia",
      detail: "https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?auto=format&fit=crop&w=700&h=900&q=80",
      detailAlt: "Kanal romantis di Venesia yang diapit bangunan batu tua"
    },
    moments: [
      { year: "2019", title: "Pertemuan pertama", place: "Florence" },
      { year: "2025", title: "Lamaran", place: "Danau Como" },
      { year: "2026", title: "Selamanya dimulai", place: "Villa del Balbianello" }
    ]
  },

  info: [
    {
      icon: "rings",
      label: "Akad Nikah",
      value: "Sabtu, 13 Juni 2026",
      note: "Pukul 09.00 – 11.00"
    },
    {
      icon: "pin",
      label: "Lokasi Akad",
      value: "Villa del Balbianello",
      note: "Via Guido Monzino 1, Lenno · Danau Como",
      href: "https://www.google.com/maps/search/?api=1&query=Villa+del+Balbianello",
      linkLabel: "Buka peta"
    },
    {
      icon: "plate",
      label: "Resepsi",
      value: "Sabtu, 13 Juni 2026",
      note: "Pukul 18.00 – 22.00"
    },
    {
      icon: "pin",
      label: "Lokasi Resepsi",
      value: "Loggia Villa del Balbianello",
      note: "Via Guido Monzino 1, Lenno · Danau Como",
      href: "https://www.google.com/maps/search/?api=1&query=Villa+del+Balbianello+Lenno",
      linkLabel: "Buka peta"
    }
  ],

  timeline: [
    {
      icon: "arch",
      time: "16.00",
      title: "Upacara",
      place: "Teras Taman"
    },
    {
      icon: "cocktail",
      time: "17.00",
      title: "Sesi Koktail",
      place: "Kebun Lemon"
    },
    {
      icon: "plate",
      time: "19.00",
      title: "Makan Malam",
      place: "Loggia"
    },
    {
      icon: "music",
      time: "21.00",
      title: "Menari",
      place: "Di Bawah Bintang-Bintang"
    }
  ],

  prewedding: {
    eyebrow: "Album Prewedding",
    title: "Potongan cerita",
    titleAccent: "sebelum selamanya",
    description: "Enam bingkai dari perjalanan kami \u2014 dari jalanan Florence hingga taman yang menjadi saksi janji.",
    photos: [
      {
        src: "https://images.unsplash.com/photo-1633352988130-87c1545a4ab4?auto=format&fit=crop&w=1400&q=82",
        alt: "Pasangan pengantin berjalan di jalanan batu Florence",
        caption: "Florence, tempat cerita dimulai"
      },
      {
        src: "https://images.unsplash.com/photo-1680884150107-8c4ea734d115?auto=format&fit=crop&w=1400&q=82",
        alt: "Pasangan menari di ladang saat matahari terbenam",
        caption: "Menari di cahaya senja"
      },
      {
        src: "https://images.unsplash.com/photo-1484849505197-aa9178a84367?auto=format&fit=crop&w=1000&q=82",
        alt: "Pengantin pria dan wanita berpegangan tangan di bawah pohon",
        caption: "Janji di bawah pohon"
      },
      {
        src: "https://images.unsplash.com/photo-1683238114268-559564149444?auto=format&fit=crop&w=1000&q=82",
        alt: "Pasangan duduk berdekatan di bangku taman",
        caption: "Teduh yang kami bagi"
      },
      {
        src: "https://images.unsplash.com/photo-1696271026783-794d41d5598e?auto=format&fit=crop&w=1400&q=82",
        alt: "Pasangan di taman dengan bunga putih di sekelilingnya",
        caption: "Taman yang menyimpan janji"
      },
      {
        src: "https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=1400&q=82",
        alt: "Dua cincin pernikahan di atas kain linen",
        caption: "Dua cincin, satu cerita"
      }
    ]
  },

  gift: {
    eyebrow: "Wedding Gift",
    title: "Hadiah Pernikahan",
    message: "Restu dan doa Anda merupakan hadiah yang sangat berarti bagi kami. Namun, jika pemberian tersebut merupakan ungkapan kasih sayang Anda, Anda dapat memberikannya secara elektronik.",
    copyLabel: "Salin",
    copiedLabel: "Tersalin!",
    accounts: [
      {
        bank: "Bank Central Asia (BCA)",
        number: "1234567890",
        holder: "Alessandra Rossi"
      }
    ]
  },

  music: {
    enabled: true,
    src: "",
    title: "Lagu latar",
    volume: 0.6,
    autoplay: true
  },

  wishes: {
    eyebrow: "Ucapan & Doa",
    title: "Kolom RSVP",
    intro: "Doa dan ucapan hangat dari mereka yang turut merayakan hari bahagia kami.",
    empty: "Belum ada ucapan. Jadilah yang pertama mengirimkan doa melalui RSVP.",
    perPage: 10,
    attendanceOn: "Hadir",
    attendanceOff: "Doa dari jauh"
  },

  rsvp: {
    endpoint: "",
    method: "POST",
    storageKey: "ad-wedding-rsvp",
    successNote: "Balasan Anda telah kami terima dengan penuh cinta.",
    acceptedMessage: "Kami sangat bahagia Anda akan merayakan bersama kami. Tempat telah disiapkan untuk Anda di bawah langit Italia.",
    declinedMessage: "Kami akan sangat merindukan Anda, namun kami bersyukur atas cinta dan doa hangat Anda dari jauh."
  }
  };
});
