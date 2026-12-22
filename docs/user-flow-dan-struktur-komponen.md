# Dokumentasi User Flow dan Struktur Komponen

**Tugas Besar Pengembangan UI Lanjut — Team Portfolio Website**
- **Nama Tim:** 4 Abadi (Dio, Fahmi, Triztan, Seto)
- **Framework & Stack:** Vue 3 (`<script setup>` Composition API), Vue Router 4, Vite 6, Vitest 5
- **Cakupan Dokumen:**
  1. **Arsitektur & Struktur Komponen** (pemisahan direktori, hierarki *Parent–Child*, pola komposisi, dan katalog *reusable components* beserta kontrak `Props`, `Emits`, dan `Slots`).
  2. **Site Map, Pola Navigasi, & User Flow** (peta rute URL, arah navigasi *Forward / Lateral / Reverse*, pemisahan *Route vs State*, serta *flowchart* alur tugas pengguna dan percabangan sistem).
  3. **Manajemen State Terpusat** (*Single Source of Truth* menggunakan Vue *Composable Singleton*).

---

## 1. Struktur Aplikasi & Arsitektur Komponen (*Component Architecture*)

### 1.1 Struktur Direktori & Pemisahan Tanggung Jawab (*Separation of Concerns*)

Kode aplikasi diorganisasikan berdasarkan peran teknis agar tampilan (*presentational UI*), layar destinasi, pengelolaan *state*, dan komunikasi API tidak bercampur di dalam satu berkas monolitik:

```text
tubes-portfolio/
├── api/
│   └── characters.js               # Serverless function Vercel (/api/characters)
├── server/
│   └── handleCharacters.js         # Handler backend: proxy GET mockapi & autentikasi password PUT/POST
├── scripts/
│   └── seed-mockapi.mjs            # Skrip sinkronisasi & verifikasi data ke mockapi.io
├── src/
│   ├── main.js                     # Pintu masuk aplikasi (createApp + registrasi Vue Router)
│   ├── App.vue                     # Root shell: latar global, audio, transisi, status API, RouterView, footer
│   ├── assets/
│   │   ├── main.css                # Reset global, tata letak dasar, tombol audio pojok kanan atas
│   │   └── p5.css                  # Design tokens & class utilitas Persona 5 (.p5-panel, .p5-btn, .p5-tag)
│   ├── router/
│   │   └── index.js                # Konfigurasi rute SPA & penyimpanan/pemulihan posisi scroll
│   ├── services/
│   │   ├── charactersApi.js        # Lapisan HTTP fetch (/api/characters), normalisasi data, & ApiError
│   │   └── apiScenarios.js         # Mode simulasi kondisi API (?api=slow|error|offline|timeout|empty)
│   ├── composables/                # Single Source of Truth (Module-Level Reactive Stores)
│   │   ├── useCharacters.js        # State utama data tim, status API, & fallback data offline
│   │   ├── useProjectShowcase.js   # State pencarian, filter anggota/kategori, & derived counts
│   │   ├── useFeaturedProjects.js  # State slide aktif carousel proyek unggulan di halaman utama
│   │   ├── useCharacterSelection.js# State kartu karakter yang sedang dibalik (flipped) di layar pilih
│   │   ├── useEditMode.js          # State sesi autentikasi edit portofolio (CRUD)
│   │   ├── useDialog.js            # Pengunci scroll, focus trap, tombol Esc, & pengembalian fokus modal
│   │   ├── useRevealGrid.js        # Logika hover, fokus keyboard, & two-tap reveal pada grid tim
│   │   ├── useBgmPlayer.js         # Pemutar musik latar lintas halaman & normalisasi kenyaringan (LUFS)
│   │   ├── useSfx.js               # Pemicu efek suara sintetis Web Audio & penyimpanan preferensi mute
│   │   └── useSpring.js            # Simulator pegas fisika untuk efek tilt 3D & parallax
│   ├── components/
│   │   ├── ui/                     # Komponen UI universal (stateless & reusable lintas halaman)
│   │   │   ├── P5Button.vue
│   │   │   ├── P5Modal.vue
│   │   │   ├── P5Dialogue.vue
│   │   │   └── P5Footer.vue
│   │   ├── welcome/                # Sub-komponen khusus layar utama (Welcome)
│   │   │   ├── ShardsGrid.vue
│   │   │   ├── ColumnsGrid.vue
│   │   │   ├── CallingCard.vue
│   │   │   └── WallSlab.vue
│   │   ├── edit/                   # Sub-komponen fitur pengelolaan portofolio (Live CRUD)
│   │   │   ├── PortfolioEditor.vue
│   │   │   ├── EditorDialog.vue
│   │   │   └── EditActions.vue
│   │   ├── WelcomeScreen.vue       # Layar destinasi: Home / Landing Page (/)
│   │   ├── ProjectShowcase.vue     # Layar destinasi: All Projects Showcase (/projects)
│   │   ├── CharacterSelect.vue     # Layar destinasi: Pemilihan Anggota Tim (/select)
│   │   ├── CharacterPortfolio.vue  # Layar destinasi: Portofolio Anggota (/members/:id)
│   │   ├── DetailPage.vue          # Layar destinasi: Detail Pengalaman/Proyek/Sertifikat
│   │   ├── FeaturedProjects.vue    # Carousel proyek pilihan pada halaman utama
│   │   ├── ScreenshotFrame.vue     # Bingkai visual browser (web) / ponsel (mobile) untuk screenshot
│   │   ├── ProjectCard.vue         # Kartu ringkasan proyek (dipakai di Showcase & Portfolio)
│   │   ├── CharacterCard.vue       # Kartu 3D flip & parallax anggota tim
│   │   ├── CharacterAvatar.vue     # Potret/avatar anggota dengan fallback inisial & emblem
│   │   ├── CertificatePreview.vue  # Pratinjau visual sertifikat anggota
│   │   ├── TopNavbar.vue           # Bilah navigasi section aktif pada halaman portofolio
│   │   ├── ApiStatusScreen.vue     # Tampilan loading, error, & empty state saat memuat API
│   │   ├── DataSourceBadge.vue     # Lencana penanda mode "Offline data" + tombol coba ulang API
│   │   ├── P5Background.vue        # Latar kanvas kota & panel diagonal dinamis di seluruh layar
│   │   ├── BgmPlayer.vue           # Kontrol pemutar BGM melayang di pojok kanan atas
│   │   ├── SfxToggle.vue           # Tombol on/off efek suara interaksi
│   │   ├── IntroVideoOverlay.vue   # Cutscene pembuka manga/video saat masuk dari rute "/"
│   │   ├── ComicPageTransition.vue # Animasi transisi halaman bergaya komik
│   │   └── ElementalTransition.vue # Animasi transisi elemen khas tiap anggota tim
│   ├── data/                       # Konfigurasi identitas tim, proyek unggulan, & data seed/fallback
│   └── utils/                      # Fungsi murni (ransom lettering, geometri dinding shard, validasi form)
└── tests/                          # 13 berkas unit test Vitest & Vue Test Utils
```

| Lapisan | Peran Utama |
|---|---|
| `src/App.vue` | Kerangka induk (*root shell*) yang menjaga elemen lintas halaman tetap hidup (latar `P5Background`, `BgmPlayer`, `SfxToggle`, overlay transisi), menyinkronkan variabel warna tema karakter aktif, menangani status pemuatan API melalui `ApiStatusScreen`, serta menyalurkan `props` dan `events` ke layar aktif di dalam `<RouterView />`. |
| `src/router/` | Menerjemahkan struktur *Site Map* ke alamat URL browser serta mencatat dan memulihkan posisi gulir (*scroll restoration*) saat pengguna menekan tombol *Back/Forward*. |
| `src/services/` & `server/` | Memisahkan komunikasi HTTP dan validasi keamanan server dari komponen antarmuka. Browser hanya memanggil `/api/characters` sehingga URL asli `mockapi.io` dan `EDIT_PASSWORD` tidak terekspos ke klien. |
| `src/composables/` | Menyimpan *state* aplikasi pada tingkat modul (*Composable Singleton*) sebagai *Single Source of Truth* agar perubahan data (misalnya hasil edit CRUD atau filter pencarian) langsung tercermin secara reaktif di seluruh layar. |
| `src/components/ui/` | Komponen antarmuka dasar yang bebas dari logika bisnis (*loose coupling*), dikendalikan sepenuhnya lewat `Props`, `Emits`, dan `Slots`. |

---

### 1.2 Hierarki Komponen (*Parent–Child Component Tree*)

Diagram berikut menggambarkan perakitan komponen secara bertingkat dari `main.js` dan `App.vue` hingga ke komponen layar destinasi serta komponen anak yang digunakan kembali (*reused*):

```mermaid
flowchart TD
  Main["main.js"] --> App["App.vue (Root Shell)"]

  subgraph GlobalShell["Elemen Global Persisten (App.vue)"]
    Bg["P5Background"]
    Nav["TopNavbar (aktif saat rute portfolio)"]
    Audio["BgmPlayer & SfxToggle"]
    Badge["DataSourceBadge"]
    Trans["IntroVideoOverlay / ComicPageTransition / ElementalTransition"]
    Footer["P5Footer"]
  end

  App --> GlobalShell
  App --> Gate{"dataStatus === 'ready'?"}
  Gate -- "loading / error / empty" --> ApiScreen["ApiStatusScreen"]
  Gate -- "ready" --> RV["RouterView (Dynamic Screen)"]

  RV --> S1["WelcomeScreen (/)"]
  RV --> S2["ProjectShowcase (/projects)"]
  RV --> S3["CharacterSelect (/select)"]
  RV --> S4["CharacterPortfolio (/members/:id)"]
  RV --> S5["DetailPage (/members/:id/:section/:index)"]

  S1 --> GridDyn["Dynamic Component: ShardsGrid / ColumnsGrid"]
  GridDyn --> CardCall["CallingCard & WallSlab"]
  GridDyn --> Avatar1["CharacterAvatar"]
  S1 --> Feat["FeaturedProjects"]
  Feat --> Frame["ScreenshotFrame"]

  S2 --> PCard1["ProjectCard (dengan prop owner)"]

  S3 --> CCard["CharacterCard (3D Flip & Tilt)"]
  CCard --> Avatar2["CharacterAvatar"]

  S4 --> Avatar3["CharacterAvatar"]
  S4 --> PCard2["ProjectCard (tanpa prop owner)"]
  S4 --> Cert1["CertificatePreview"]
  S4 --> EAct["EditActions (saat Edit Mode aktif)"]
  S4 --> PEdit["PortfolioEditor"]
  PEdit --> P5Diag["P5Dialogue (Prompt Password)"]
  PEdit --> EDialog["EditorDialog (Form Tambah/Ubah)"]
  EDialog --> Modal1["P5Modal"]
  PEdit --> Modal2["P5Modal (Konfirmasi Hapus)"]
  S4 --> Modal3["P5Modal (Konfirmasi Form Kontak)"]

  S5 --> Frame2["ScreenshotFrame (untuk proyek bergambar)"]
  S5 --> Cert2["CertificatePreview (mode expanded)"]
```

#### Prinsip Komposisi Vue 3 yang Diterapkan
1. **Alur Data Searah (*One-Way Data Flow*)**: Komponen induk menyuplai data ke bawah melalui `defineProps`, sedangkan komponen anak tidak memutasi data induk maupun memanggil router secara sepihak, melainkan memancarkan sinyal kejadian melalui `defineEmits` (contoh: `ProjectCard` memancarkan `open` dan `openOwner`; `P5Footer` memancarkan `navigate` dan `top`).
2. **Distribusi Konten dengan *Slots* & *Named/Scoped Slots***: `P5Button` dan `P5Dialogue` menyediakan `<slot />` default, sedangkan `P5Modal` menggabungkan `<slot />` utama untuk isi dialog dengan *named & scoped slot* `<slot name="footer" :close="close" />` agar setiap pemanggil bebas menentukan susunan tombol aksi di kaki modal.
3. **Pergantian Komponen Dinamis (*Dynamic Component*)**:
   - `WelcomeScreen.vue` memakai `<component :is="GridComponent" :characters="characters" />` untuk mengganti tata letak dinding pecahan (`ShardsGrid`) atau kolom diagonal (`ColumnsGrid` melalui `?layout=columns`) secara *on-the-fly*.
   - `App.vue` merender komponen rute aktif melalui `<RouterView v-slot="{ Component }"><component :is="Component" v-bind="viewProps" v-on="viewEvents" /></RouterView>`.
   - `P5Button.vue` memakai `<component :is="isLink ? 'a' : 'button'">` sehingga satu komponen tombol otomatis merender elemen semantik `<a>` ketika diberi `href` atau `<button>` untuk aksi klik.
4. **Enkapsulasi & Konsistensi Visual**: Setiap komponen menggunakan `<style scoped>` yang dipadukan dengan token desain global di `src/assets/p5.css` (`--red`, `--ink`, `--paper`, `.p5-panel`, `.p5-tag`). Saat membuka profil anggota, `App.vue` memperbarui *CSS Custom Properties* sesuai tema warna karakter tersebut sehingga seluruh komponen anak otomatis menyesuaikan aksen warnanya.

---

### 1.3 Katalog *Reusable Components* & Kontrak Antarmuka

#### A. Komponen UI Universal (`src/components/ui/`)

| Komponen | Props Utama | Custom Events (`Emits`) | Slots | Digunakan Kembali Pada |
|---|---|---|---|---|
| **`P5Button.vue`** | `variant` (`'paper' \| 'ink'`), `size` (`'sm' \| 'md'`), `href`, `external`, `type`, `disabled`, `loading`, `block` | Atribut & listener (`@click`) diteruskan ke elemen akar (`<button>` / `<a>`) | `default` (label/ikon tombol) | 20+ titik aksi di seluruh layar: `WelcomeScreen`, `FeaturedProjects`, `ProjectShowcase`, `ProjectCard`, `CharacterSelect`, `CharacterPortfolio`, `DetailPage`, `ApiStatusScreen`, `P5Modal`, `P5Footer`, `EditActions`, `EditorDialog`, `PortfolioEditor`. |
| **`P5Modal.vue`** | `modelValue` (`v-model`), `title`, `description`, `persistent`, `hideClose`, `size` (`'default' \| 'wide'`), `role` (`'dialog' \| 'alertdialog'`) | `update:modelValue`, `close`, `opened` | `default` (badan modal), `#footer="{ close }"` (aksi bawah) | Konfirmasi pengiriman pesan kontak (`CharacterPortfolio`), formulir tambah/ubah item portofolio (`EditorDialog` dengan mode `wide` + `persistent`), serta konfirmasi penghapusan data (`PortfolioEditor` dengan `role="alertdialog"`). |
| **`P5Dialogue.vue`** | `modelValue` (`v-model`), `speaker`, `mark`, `portrait`, `line`, `busy`, `error`, `nextLabel`, `nextForm`, `cancelLabel` | `update:modelValue`, `close`, `next` | `default` (input/pilihan jawaban di bawah teks dialog) | Dialog interaktif bergaya kotak percakapan karakter Persona 5 saat anggota tim menanyakan password mode edit (`PortfolioEditor`), lengkap dengan animasi ketik huruf dan respons guncangan saat password salah. |
| **`P5Footer.vue`** | `teamName`, `tagline`, `links` (`[{ key, label }]`), `year` | `navigate(key)`, `top` | — | Dipasang satu kali di `App.vue` dan tampil otomatis pada `WelcomeScreen`, `ProjectShowcase`, `CharacterPortfolio`, dan `DetailPage` dengan menyembunyikan tombol halaman yang sedang dibuka. |

#### B. Komponen Domain & Fitur Reusable (`src/components/`)

| Komponen | Props Utama | Custom Events (`Emits`) | Digunakan Kembali Pada |
|---|---|---|---|
| **`ProjectCard.vue`** | `project` (objek data proyek), `owner` (objek anggota pemilik, opsional) | `open`, `openOwner(ownerId)` | Dipakai di **`ProjectShowcase.vue`** (dengan `owner` sehingga memunculkan lencana nama pemilik proyek yang dapat diklik) dan di **`CharacterPortfolio.vue`** (tanpa `owner` untuk daftar proyek pribadi anggota). |
| **`ScreenshotFrame.vue`** | `title`, `platform` (`'web' \| 'mobile'`), `screenshots` (`string[]`), `openLabel` | `open` | Menampilkan screenshot proyek di dalam bingkai browser (`1024:797`) atau ponsel (`9:19.6`) pada **`FeaturedProjects.vue`** (sebagai pemicu menuju halaman detail) sekaligus digunakan kembali pada **`DetailPage.vue`** (sebagai galeri interaktif untuk semua proyek yang memiliki gambar). |
| **`CharacterCard.vue`** | `character`, `selected`, `dimmed` | `select` (flip kartu), `open` (buka portofolio) | Dirender berulang (`v-for`) untuk keempat anggota tim di **`CharacterSelect.vue`** dengan efek kemiringan pegas 3D, *glare*, dan animasi *flip* 540°. |
| **`CharacterAvatar.vue`** | `character`, `alt`, `mode` | — | Digunakan kembali pada grid halaman utama (`ShardsGrid` / `ColumnsGrid`), kartu pemilihan karakter (`CharacterCard`), dan *hero* profil anggota (`CharacterPortfolio`) dengan *fallback* emblem/inisial bila foto gagal dimuat. |
| **`CertificatePreview.vue`** | `certificate`, `expanded` | — | Menampilkan kartu pratinjau sertifikat ukuran ringkas di **`CharacterPortfolio.vue`** dan ukuran penuh (`expanded`) di **`DetailPage.vue`**. |
| **`TopNavbar.vue`** | `activeSection`, `hasProjects`, `hasCertificates` | `navigate(sectionId)` | Bilah navigasi mengambang pada **`CharacterPortfolio.vue`** yang otomatis menyesuaikan daftar menu (menyembunyikan tab *Projects* atau *Certificates* apabila anggota belum memiliki data pada bagian tersebut). |
| **`EditActions.vue`** | `label` (konteks item untuk *screen reader*) | `edit`, `remove` | Sepasang tombol `✎ Edit` dan `✕ Delete` yang disisipkan ulang pada setiap kartu *Experience*, *Education*, *Projects*, dan *Skill Groups* di **`CharacterPortfolio.vue`** saat *Edit Mode* aktif. |
| **`EditorDialog.vue`** | `modelValue`, `title`, `fields`, `item`, `saving`, `error` | `update:modelValue`, `save(value)` | Pembangkit formulir modal dinamis berbasis skema (`src/utils/editForms.js`) yang melayani penambahan maupun penyuntingan untuk 5 jenis section berbeda (*Experience, Education, Projects, Skills, Contact*) tanpa menduplikasi komponen form. |

---

## 2. Site Map, Pola Navigasi, & Dokumentasi User Flow

### 2.1 Site Map & Konfigurasi Rute (`src/router/index.js`)

Seluruh destinasi halaman dikelola di sisi klien (*Single Page Application*) menggunakan **Vue Router** dengan mode HTML5 History (`createWebHistory`), dilengkapi *SPA fallback* pada `vercel.json` agar tautan langsung (*deep link*) seperti `/members/triztan` tetap berjalan saat halaman dimuat ulang.

```mermaid
flowchart LR
  Home["Home / Welcome\n(/)"]
  Showcase["Project Showcase\n(/projects)"]
  Select["Character Select\n(/select)"]
  Portfolio["Member Portfolio\n(/members/:id)"]
  Detail["Detail Page\n(/members/:id/:section/:index)"]

  Home -- "See all projects" --> Showcase
  Home -- "Klik Featured Project\n(?from=welcome)" --> Detail
  Home -- "ENTER / Klik Dinding Tim" --> Select
  Showcase -- "View Details\n(?from=projects)" --> Detail
  Showcase -- "Klik Chip Pemilik" --> Portfolio
  Select -- "VIEW PORTFOLIO" --> Portfolio
  Portfolio -- "View Details\n(experience / projects / certificates)" --> Detail
```

| Path URL | Nama Rute | Komponen Destinasi | Parameter & Query Pendukung | Perilaku & Penanganan Rute Tidak Valid |
|---|---|---|---|---|
| `/` | `welcome` | `WelcomeScreen.vue` | `?layout=columns` (opsional tata letak kolom), `?api=...` (simulasi kondisi API) | Menampilkan *cutscene* pembuka (hanya saat masuk awal di `/`), identitas & ringkasan tim, dinding interaktif 4 anggota, serta carousel *Featured Projects*. |
| `/projects` | `projects` | `ProjectShowcase.vue` | — | Menampilkan seluruh proyek tim dengan pencarian teks, filter *dropdown* anggota, dan filter kategori (`All`, `Web`, `Mobile`, `UI/UX`, `Backend`). |
| `/select` | `select` | `CharacterSelect.vue` | — | Menampilkan 4 kartu anggota tim (Dio, Fahmi, Triztan, Seto) dengan interaksi *flip* 3D sebelum masuk ke portofolio masing-masing. |
| `/members/:id` | `portfolio` | `CharacterPortfolio.vue` | `:id` (`dio`, `fahmi`, `triztan`, `seto`); `?section=projects` (lompat ke section tertentu) | Menampilkan portofolio lengkap anggota (*About, Experience, Education, Projects, Skills, Certificates, Contact*) + fitur *Live CRUD*. Bila `:id` tidak terdaftar, sistem otomatis melakukan `router.replace('/select')`. |
| `/members/:id/:section/:index` | `detail` | `DetailPage.vue` | `:section` (`experience \| projects \| certificates`), `:index` (`0, 1, ...`); `?from=welcome \| projects` | Menampilkan halaman rincian penuh beserta navigasi *Previous/Next* antar-item setipe. Bila `:index` di luar batas data anggota, sistem otomatis mengarahkan ke `/members/:id`. |
| `/:pathMatch(.*)*` | — | Redirect ke `/` | — | *Graceful fallback*: seluruh alamat URL yang tidak dikenali dikembalikan dengan aman ke halaman utama tanpa memunculkan layar kosong. |

---

### 2.2 Pola Pergerakan Navigasi & Indikator Orientasi Pengguna

Mengacu pada kerangka arsitektur navigasi (*Forward, Lateral, Reverse Navigation* serta *Current-Location Indicator*):

| Pola Navigasi | Penjelasan | Implementasi pada Website Portofolio Tim |
|---|---|---|
| **Forward Navigation** | Bergerak masuk lebih dalam ke hierarki informasi untuk menyelesaikan tugas. | • `Welcome (/)` → `All Projects (/projects)` → `Project Detail (/members/:id/projects/:index)`<br>• `Welcome (/)` → klik bingkai *Featured Project* → langsung ke `Project Detail`<br>• `Welcome (/)` → `Character Select (/select)` → `Member Portfolio (/members/:id)` → `Detail Page` |
| **Lateral Navigation** | Berpindah antar-destinasi atau konten yang setingkat (*sibling*). | • Tab pemilih karakter cepat (*Quick Character Switcher*) di atas `CharacterPortfolio` untuk berpindah langsung antar `/members/dio`, `/members/fahmi`, `/members/triztan`, dan `/members/seto`.<br>• Tombol `TopNavbar` untuk melompat antar-section di dalam satu portofolio.<br>• Tombol `← Previous` dan `Next →` di bagian bawah `DetailPage` (menggunakan `router.replace` agar riwayat tombol *Back* tidak menumpuk).<br>• Tautan pintas pada `P5Footer` (`Home`, `All projects`, `The team`). |
| **Reverse Navigation** | Kembali ke tingkat sebelumnya atau memutar balik riwayat penjelajahan. | • Tombol `Back` kontekstual di `DetailPage`: menggunakan `router.back()` bila datang dari navigasi internal (sekaligus mengembalikan posisi *scroll* semula), atau membaca query `?from=welcome` / `?from=projects` / section asal bila dibuka dari tautan langsung.<br>• Tombol `Back to welcome` di `/select` & `/projects`, tombol `Characters` di `/members/:id`, serta dukungan tombol `Escape` keyboard. |

**Penanda Posisi Aktif (*Current-Location Indicator*):**
1. **Highlight Section & Anggota Aktif**: `TopNavbar` memberi kelas `.is-active` dan `aria-current="true"` pada section yang sedang dibaca (dipantau saat menggulir layar); tab anggota aktif di portofolio ditandai secara visual dan warna tema halaman mengikuti warna identitas anggota tersebut.
2. **Konteks Footer & Detail**: `P5Footer` otomatis menyembunyikan tombol menuju layar yang sedang aktif; `DetailPage` menampilkan lencana jenis halaman (`Experience Detail` / `Project Detail` / `Certificate Detail`) serta label tombol kembali yang spesifik (*"Back to welcome"*, *"Back to all projects"*, atau *"Back to [Nama Anggota]"*).
3. **Judul Dokumen & Pemulihan Scroll**: `document.title` berubah mengikuti layar/anggota aktif, dan `src/router/index.js` menyimpan `window.scrollY` per `fullPath` agar navigasi *Back/Forward* mengembalikan pengguna tepat ke posisi baca terakhirnya.

---

### 2.3 Pemisahan Navigasi Rute vs Interaksi Berbasis State

Tidak setiap interaksi pengguna memerlukan perpindahan URL baru. Pemisahan berikut menjaga agar halaman penting dapat dibagikan lewat tautan (*shareable URL*), sementara interaksi mikro tetap instan di halaman yang sama:

| Jenis Aksi Pengguna | Mekanisme | Alasan Desain UX |
|---|---|---|
| Membuka katalog semua proyek, memilih portofolio anggota, membuka rincian proyek/pengalaman | **Perpindahan Rute URL** (`router.push` / `router.replace`) | Merupakan destinasi halaman mandiri yang perlu masuk ke riwayat browser (*Back/Forward*) dan dapat dibagikan sebagai tautan langsung. |
| Mengganti slide proyek unggulan atau mengganti gambar screenshot `1` / `2` di dalam bingkai HP | **Mutasi State Lokal / Composable** (`useFeaturedProjects`, `current` ref di `ScreenshotFrame`) | Pengguna sedang membandingkan cuplikan visual di halaman utama tanpa meninggalkan konteks *Welcome Screen*. |
| Mengetik kata kunci pencarian, memilih anggota, atau menekan filter kategori di `/projects` | **Reactive State & Computed** (`useProjectShowcase`) | Penyaringan daftar kartu berlangsung seketika (*real-time*) dengan animasi `<TransitionGroup>` tanpa reload halaman. |
| Membalik kartu karakter di `/select`, membuka panel musik BGM, dialog kontak, atau modal CRUD | **State Komponen / Modal (`v-model`)** | Merupakan aksi sementara (*transient overlay/preview*) di atas layar aktif yang dapat ditutup kembali dengan `Escape` atau tombol tutup. |

---

### 2.4 Flowchart User Flow & Percabangan Sistem

#### Alur A — Pemuatan Awal Data API & Mitigasi Gangguan Jaringan
Sebelum layar destinasi ditampilkan, `App.vue` memanggil `loadCharacters()` dari `useCharacters.js` yang mengambil data tim melalui endpoint `/api/characters` (terhubung ke `mockapi.io`) dan menangani seluruh kemungkinan respons jaringan:

```mermaid
flowchart TD
  Start(["Pengunjung Membuka Website"]) --> Fetch["useCharacters.load()\nGET /api/characters (batas waktu 10 dtk)"]
  Fetch --> Loading["Tampil ApiStatusScreen: Loading State\n('Loading the team')"]
  Loading --> CheckRes{"Respons Server?"}

  CheckRes -- "HTTP 200 & Data Valid" --> CheckLen{"Jumlah Anggota > 0?"}
  CheckLen -- "Ya (4 Anggota)" --> Ready["status = 'ready' (source = 'api')\nRender Layar Sesuai Rute URL"]
  CheckLen -- "Kosong ([])" --> Empty["status = 'empty'\nTampil Empty State ('No team members yet')"]

  CheckRes -- "Gagal / Timeout / 404 / 500 / JSON Rusak" --> Err["status = 'error'\nTampil Pesan Sesuai Kode Error\n(config / network / timeout / http / format)"]

  Empty --> Choice{"Pilihan Pengguna"}
  Err --> Choice
  Choice -- "Klik 'Try again'" --> Fetch
  Choice -- "Klik 'Use offline copy'" --> Offline["Muat Bundel Lokal src/data/characters.js\nstatus = 'ready' (source = 'offline')"]
  Offline --> OfflineBadge["Render Layar + Tampil DataSourceBadge\n('Offline data · Try API')"]
```

---

#### Alur B — Eksplorasi Proyek, Detail Proyek, hingga Kontak Anggota (Jalur Utama Pengunjung)
Alur ini memenuhi jalur utama eksplorasi portofolio oleh pengunjung atau calon kolaborator mulai dari halaman utama, pencarian/penyaringan proyek, pembacaan detail proyek, hingga menghubungi anggota tim:

```mermaid
flowchart TD
  Entry(["Masuk di Home (/)"]) --> Intro{"Cutscene Intro Aktif?"}
  Intro -- "Ya (Klik LEWATI / Esc / Selesai)" --> Home["WelcomeScreen\nIdentitas Tim '4 Abadi' + Cracked Wall 4 Anggota"]
  Intro -- "Tidak (Deep Link)" --> Home

  Home --> PathChoice{"Jalur Eksplorasi Proyek"}

  PathChoice -- "Scroll / Klik Tombol 'Projects'" --> Carousel["FeaturedProjects Carousel\nGeser Slide / Pilih Screenshot 1 & 2"]
  Carousel -- "Klik Gambar Proyek" --> DetailFromHome["DetailPage (/members/:id/projects/:index?from=welcome)"]
  Carousel -- "Klik 'See all projects'" --> Showcase["ProjectShowcase (/projects)"]

  PathChoice -- "Footer 'All projects'" --> Showcase

  Showcase --> Filter["Input Search / Pilih Dropdown Member /\nKlik Kategori (All, Web, Mobile, UI/UX, Backend)"]
  Filter --> HasMatch{"results.length > 0?"}
  HasMatch -- "Tidak (0 Cocok)" --> EmptyFilter["Tampil Friendly Empty State\n('No projects found')"]
  EmptyFilter -- "Klik 'Reset filters' / Ubah Kata Kunci" --> Filter

  HasMatch -- "Ya" --> Grid["Tampil Grid ProjectCard + Jumlah Hasil"]
  Grid -- "Klik 'View Details'" --> DetailFromProjects["DetailPage (/members/:id/projects/:index?from=projects)"]
  Grid -- "Klik Lencana Nama Pemilik (owner-chip)" --> Portfolio["CharacterPortfolio (/members/:id)"]

  DetailFromHome --> DetailRead["Baca Latar Belakang, Fitur, Teknologi,\n& Lompat Antar-Subbagian"]
  DetailFromProjects --> DetailRead

  DetailRead -- "Klik 'Previous / Next'" --> DetailRead
  DetailRead -- "Klik 'Back'" --> BackCheck{"Asal Halaman?"}
  BackCheck -- "from=welcome" --> Carousel
  BackCheck -- "from=projects" --> Showcase
  BackCheck -- "from=portfolio" --> Portfolio

  Portfolio --> ContactSec["Bagian Contact (#section-contact)"]
  ContactSec -- "Klik Email / GitHub / LinkedIn" --> ExtLink(["Membuka Aplikasi Email / Tab Baru Profil Profesional"])
  ContactSec -- "Isi Form Nama, Email, Pesan & Submit" --> FormValid{"Semua Kolom Wajib Terisi & Email Valid?"}
  FormValid -- "Belum" --> BrowserWarn["Validasi Form Meminta Kolom Dilengkapi\n(Isian Sebelumnya Tidak Hilang)"]
  BrowserWarn --> ContactSec
  FormValid -- "Valid" --> ModalConfirm(["Tampil P5Modal 'Message prepared'\n& Reset Formulir"])
```

---

#### Alur C — Pemilihan Karakter menuju Portofolio Individu
Selain melalui proyek, pengunjung dapat mengenali anggota tim satu per satu melalui layar pemilihan karakter bergaya Persona 5:

```mermaid
flowchart LR
  Home["WelcomeScreen (/)\nHover/Tap Lubang Dinding untuk Preview Anggota"] -- "Klik ENTER / Klik Anggota" --> Select["CharacterSelect (/select)\n4 Kartu Anggota (Dio, Fahmi, Triztan, Seto)"]
  Select -- "Klik Kartu / Tombol 1-4" --> Flip["Kartu Berputar 3D (Flip)\nTampil Foto, Peran, & Tema Warna"]
  Flip -- "Esc / Klik Kartu Lain" --> Select
  Flip -- "Klik 'VIEW PORTFOLIO'" --> Trans["Comic / Elemental Transition"]
  Trans --> Portfolio["CharacterPortfolio (/members/:id)\nAbout, Experience, Education, Projects, Skills, Contact"]
  Portfolio -- "Tab Anggota Lain di Atas" --> Portfolio
  Portfolio -- "Klik 'View Details' pada Item" --> Detail["DetailPage\n(/members/:id/:section/:index)"]
```

---

#### Alur D — Pengelolaan Konten Portofolio (*Live CRUD* dengan Proteksi Password)
Untuk memperbarui portofolio langsung pada halaman *live* tanpa halaman admin terpisah, setiap halaman anggota menyediakan pintu masuk mode edit yang dilindungi verifikasi password di sisi server (`POST` & `PUT /api/characters`) serta pencegahan kesalahan pengguna (*Error Prevention*):

```mermaid
flowchart TD
  OpenPort(["Buka CharacterPortfolio (/members/:id)"]) --> CheckSrc{"Sumber Data = API?"}
  CheckSrc -- "Offline Copy" --> HideBtn["Tombol '?' Disembunyikan\n(Mode Edit Nonaktif)"]
  CheckSrc -- "Live API" --> ShowBtn["Tampil Tombol '?' di Pojok Kanan Bawah"]

  ShowBtn -- "Klik '?'" --> Prompt["Tampil P5Dialogue Karakter\n'What's the password?'"]
  Prompt -- "Submit Password" --> Verify["POST /api/characters\n(Header x-edit-password)"]
  Verify --> PassOk{"Password Benar?"}
  PassOk -- "Salah (HTTP 401)" --> Shake["Kotak Dialog Berguncang & Tampil Pesan Error\n(Tetap di Mode Baca)"]
  Shake --> Prompt

  PassOk -- "Benar (HTTP 200)" --> EditOn["Edit Mode Aktif (disimpan di sessionStorage)\nMuncul Tombol '+ Add', 'Edit', 'Delete', & 'Exit'"]

  EditOn -- "Klik '+ Add' atau 'Edit'" --> OpenForm["Tampil EditorDialog (P5Modal persistent)\nIsi Data Draft"]
  OpenForm -- "Klik 'Save'" --> Validate{"Field Wajib Terisi &\nLink Diawali http(s)?"}
  Validate -- "Tidak Valid" --> FormErr["Tampil Pesan Error Spesifik\n(Ketikan Pengguna Tetap Tersimpan)"]
  FormErr --> OpenForm
  Validate -- "Valid" --> PutSave["PUT /api/characters?slug=:id\nValidasi Skema & Password di Server -> Simpan ke mockapi.io"]

  EditOn -- "Klik 'Delete'" --> ConfirmDel["Tampil P5Modal (role='alertdialog')\n'Delete this? This cannot be undone.'"]
  ConfirmDel -- "Klik 'Cancel'" --> EditOn
  ConfirmDel -- "Klik 'Delete'" --> PutDel["PUT /api/characters?slug=:id\nHapus Item di mockapi.io"]

  PutSave --> Sync["replaceCharacter() Memperbarui State useCharacters\nUI Portofolio & Showcase Tersinkronisasi Seketika"]
  PutDel --> Sync
```

---

## 3. Ringkasan Manajemen State (*State Management Overview*)

Sebagai pendamping langsung dari *User Flow*, tabel berikut merangkum pembagian *state* reaktif yang mengendalikan perubahan antarmuka di seluruh aplikasi:

| Modul / Composable | State Utama (`ref` / `shallowRef`) | *Derived State* (`computed`) | Aksi / Mutasi & Efek Samping | Tampilan UI yang Dikendalikan |
|---|---|---|---|---|
| **`useCharacters.js`** | `characters`, `status` (`idle \| loading \| ready \| empty \| error`), `error`, `source` (`api \| offline`) | `byId` (peta pencarian anggota `O(1)`), `characterList` | `load()` (fetch `/api/characters` + `AbortController`), `useOfflineCopy()` (lazy import bundel lokal), `replaceCharacter()` | Menentukan apakah `ApiStatusScreen`, `DataSourceBadge`, atau layar rute utama yang dirender di `App.vue`, serta menyuplai data ke seluruh layar. |
| **`useProjectShowcase.js`** | `query` (teks pencarian), `group` (kategori aktif), `member` (filter anggota) | `projectEntries`, `results` (pencarian multi-kata *case-insensitive*), `groupCounts`, `isFiltered`, `total` | `reset()` (mengembalikan seluruh filter ke nilai awal) | Mengendalikan daftar kartu `ProjectCard`, lencana angka per kategori, penghitung *"Showing X of Y projects"*, tombol *Reset filters*, dan *Empty State* di `/projects`. |
| **`useFeaturedProjects.js`** | `active` (indeks slide aktif, bertahan lintas navigasi) | `slides` (gabungan `FEATURED_PROJECTS` dengan data proyek dari API), `total` | `go(index)` (berpindah slide dengan *wrap-around* di kedua ujung) | Mengendalikan slide aktif, indikator *dots*, dan pembaca layar (`aria-live`) pada carousel `FeaturedProjects.vue`. |
| **`useCharacterSelection.js`** | `selectedId` (ID kartu yang sedang terbuka di `/select`) | `selectedIndex`, `selectedCharacter` (di `CharacterSelect.vue`) | `toggle(id)`, `select(id)`, `clear()` | Mengendalikan kartu mana yang berputar 3D (*flipped*), peredupan 3 kartu lainnya (`dimmed`), tebasan latar merah, dan pratinjau warna tema. |
| **`useEditMode.js`** | `password` (disinkronkan dengan `sessionStorage`) | `available` (`source === 'api'`), `editing` | `unlock(pw)` (`POST /api/characters`), `lock()`, `save(id, changes)` (`PUT /api/characters` + sinkronisasi `replaceCharacter`) | Mengendalikan kemunculan tombol `?`, bar status *Edit mode*, serta seluruh tombol tambah/ubah/hapus pada `CharacterPortfolio.vue`. |
| **`useBgmPlayer.js` & `useSfx.js`** | `isPlaying`, `currentTrackId`, `volume`, `isMuted`, `sfxEnabled` (`localStorage`) | Kenyaringan terukur berbasis target `-24 LUFS`, status visual ikon musik | *Fade-in* audio otomatis setelah interaksi pertama pengguna, ganti lagu, simpan preferensi suara ke `localStorage` | Mengendalikan animasi dan panel `BgmPlayer.vue` serta tombol `SfxToggle.vue` di pojok kanan atas setiap halaman. |
