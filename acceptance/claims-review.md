# Claim review for task 17.3

Date: 2026-11-30. Branch `site-revamp` at a454a36. Page text is taken from `dist/` after `npm run build`, trimmed to 200 characters.

**How to answer.** In each table, write `ok`, `no`, or a correction in the Answer column. Or reply in chat per page, for example "home: all ok except home-service-threads". `no` or no answer means the claim comes off the page; `ok` means the agent writes today's date into `claims/registry.yaml` as the confirmed date.

Flag values: `inferred` (the agent read it into the old pages, nobody stated it), `draft` (portfolio wording not yet confirmed), `old page` (carried over from the pages on main, not stated in README.md or CLAUDE.md), `verbatim` (copied word for word from the live privacy policy). Flagged rows come first in each page. Blank means README.md, CLAUDE.md or CONTENT-GUIDE.md states it.

## Totals

| Page | Claims | inferred | draft | old page | verbatim | Flagged (inferred + draft + old page) |
|---|---|---|---|---|---|---|
| index | 12 | 3 | 2 | 2 | 0 | 7 |
| consulting | 12 | 1 | 0 | 9 | 0 | 10 |
| portfolio | 13 | 0 | 11 | 2 | 0 | 13 |
| about | 13 | 0 | 0 | 7 | 0 | 7 |
| facts | 19 | 0 | 0 | 7 | 0 | 7 |
| changelog | 13 | 0 | 0 | 5 | 0 | 5 |
| privacy | 18 | 0 | 0 | 0 | 18 | 0 |
| **all** | 100 | 4 | 13 | 32 | 18 | 49 |

## index (home)

| Claim | Page text | Source_Record | Flag | Answer |
|---|---|---|---|---|
| home-service-lead-gen | Iklan berbayar untuk lead (Paid Lead Generation) Untuk siapa Bisnes yang dapat pelanggan melalui booking, panggilan atau WhatsApp, dan kedai online yang mahu jualan daripada iklan. Apa saya buat Saya… | home-service-scope.yaml: CLAUDE.md; old home services section; portfolio.yaml; old booking page | **inferred**: account access inferred; "Meta atau Google" and the weekly stop/keep/test decision from old home page only (portfolio shows Meta only) |  |
| home-service-threads | Pengurusan akaun Threads (Threads Account Management) Untuk siapa Founder dan pemilik bisnes yang mahu membina audience di Threads dengan suara mereka sendiri. Apa saya buat Saya cari sudut content, … | home-service-scope.yaml: CLAUDE.md; old home services section; portfolio.yaml; old booking page | **inferred**: account access and the fact review before posting are inferred |  |
| home-session-scope | Sesi ini semakan, bukan kerja servis itu sendiri. Ia tidak termasuk menjalankan kempen, menulis post Threads atau audit penuh. Kalau isu anda perlukan lebih daripada 30 minit, kita atur sesi lain. | review-session.yaml: README.md booking notes; CLAUDE.md; old booking, home, privacy, facts pages | **inferred**: "no campaigns, Threads posts or full audit" read from the old booking page, not stated there |  |
| home-walid-case | Kes laman web klinik: Poliklinik Walid Prototaip, belum live Saya bina prototaip laman web 4 halaman dalam Bahasa Melayu untuk kumpulan klinik ini, bermula dari paparan telefon. Laman itu belum live. | poliklinik-walid-case.yaml: three files of the private clinic website project (README, QA report, UI/UX research of 2026-09-27) | **draft**: names the clinic on Akmal's "yes" of 2026-12-01; who agreed and when are not stated | |
| home-selected-work | Contoh kerja iklan Meta yang saya jalankan, tanpa nama pelanggan Contoh ini datang daripada senarai di halaman Portfolio. Nama pelanggan dan angka tidak dipaparkan, kerana belum ada kebenaran bertuli… | home-selected-work.yaml: content/portfolio.yaml entries 2, 3, 6 (draft) | **draft**: summarises draft portfolio entries 2, 3, 6 |  |
| home-service-audit | Audit dan konsultasi pertumbuhan (Growth Audit & Consultation) Untuk siapa Bisnes yang sudah berbelanja untuk marketing tetapi belum pasti bahagian mana yang patut dibaiki dulu. Apa saya buat Saya be… | home-service-scope.yaml: CLAUDE.md; old home services section; portfolio.yaml; old booking page | **old page**: what the audit covers (incl. competitor patterns) from old home page only |  |
| home-fit-check | Sesuai kalau Funnel anda sudah berjalan, walaupun masih kecil. Anda mahu bercakap terus dengan orang yang akan buat kerja itu. Anda mahu tahu sebab di sebalik setiap keputusan, bukan laporan sahaja. … | review-session.yaml: README.md booking notes; CLAUDE.md; old booking, home, privacy, facts pages | **old page**: old booking and home pages |  |
| home-positioning | Saya urus iklan berbayar, akaun Threads dan audit funnel untuk SME di Malaysia. | home-business-and-services.yaml: CLAUDE.md; old home page (audience) |  |  |
| home-solo-operator | Saya Akmal. Saya jalankan Kuisytihar Digital Hub (KDH) seorang diri. Orang yang anda jumpa dalam sesi ialah orang yang buat kerja itu. | home-business-and-services.yaml: CLAUDE.md; old home page (audience) |  |  |
| home-first-step | Langkah pertama ialah sesi semakan funnel selama 30 minit di Google Meet. Tekan butang Tempah sesi 30 minit, dan kalendar tempahan saya terus dibuka. | review-session.yaml: README.md booking notes; CLAUDE.md; old booking, home, privacy, facts pages |  |  |
| home-session-steps | Anda pilih satu slot kosong di kalendar tempahan Google saya. Sebaik sahaja tempahan dibuat, Google Calendar menjana pautan Google Meet untuk slot itu. Kita bercakap selama 30 minit di Google Meet. A… | review-session.yaml: README.md booking notes; CLAUDE.md; old booking, home, privacy, facts pages |  |  |
| home-session-format | Tempoh 30 minit Tempat Google Meet Hari Isnin hingga Jumaat Waktu 9 pagi hingga 5 petang, waktu Malaysia (Asia/Kuala_Lumpur) | review-session.yaml: README.md booking notes; CLAUDE.md; old booking, home, privacy, facts pages |  |  |

## consulting

| Claim | Page text | Source_Record | Flag | Answer |
|---|---|---|---|---|
| consulting-scope | Kerja servis itu sendiri. Dalam sesi ini, saya tidak menjalankan kempen, menulis post Threads atau membuat audit penuh. Isu yang tidak muat dalam 30 minit. Untuk isu begitu, kita tetapkan sesi kedua … | review-session.yaml: README.md booking notes; CLAUDE.md; old booking, home, privacy, facts pages | **inferred**: same scope limit as home-session-scope, inferred |  |
| consulting-intro | Saya Akmal. Dalam sesi ini, saya semak funnel yang sedang anda jalankan: offer, iklan, landing page dan cara lead disusuli. | review-session.yaml: README.md booking notes; CLAUDE.md; old booking, home, privacy, facts pages | **old page**: session content from old booking page |  |
| consulting-session-format | Tempoh 30 minit Hari Isnin hingga Jumaat Waktu 09:00 hingga 17:00, zon waktu Asia/Kuala_Lumpur Tempat Google Meet, dengan pautan yang dijana semasa anda menempah Bahasa Bahasa Melayu dan bahasa Ingge… | review-session.yaml: README.md booking notes; CLAUDE.md; old booking, home, privacy, facts pages | **old page**: languages from old booking page; rest from README |  |
| consulting-prepare | Nama bisnes anda, dan produk atau servis yang anda jual. Pautan landing page atau borang yang sedang dipakai. Offer utama anda, dan tindakan yang anda minta lead buat. Perkara yang sudah anda cuba, d… | review-session.yaml: README.md booking notes; CLAUDE.md; old booking, home, privacy, facts pages | **old page**: old booking page |  |
| consulting-prepare-fallback | Belum ada semua perkara ini? Tempah juga. Kita bermula dengan bahan yang ada, dan saya tunjuk angka mana yang patut anda mula ukur. | review-session.yaml: README.md booking notes; CLAUDE.md; old booking, home, privacy, facts pages | **old page**: old booking page |  |
| consulting-agenda | Anda mulakan dengan konteks: produk anda, pelanggan yang anda sasarkan, dan kempen yang sedang aktif. Kemudian saya kesan titik tempat lead anda hilang. Saya periksa mesej iklan, landing page, follow… | review-session.yaml: README.md booking notes; CLAUDE.md; old booking, home, privacy, facts pages | **old page**: old booking page |  |
| consulting-deliverable | Sebelum sesi tamat, anda ada senarai tiga perkara untuk dibaiki, mengikut urutan. Bagi setiap perkara, kita putuskan sama ada anda buat sendiri atau serahkan kepada saya. | review-session.yaml: README.md booking notes; CLAUDE.md; old booking, home, privacy, facts pages | **old page**: "three things to fix" from old booking page |  |
| consulting-booking-steps | Buka kalendar tempahan bertajuk Semak funnel · 30 minit. Halaman itu terbuka kepada umum, jadi anda tidak perlu log masuk. Pilih slot kosong, kemudian isi nama, emel dan ruang keterangan. Letak pauta… | review-session.yaml: README.md booking notes; CLAUDE.md; old booking, home, privacy, facts pages | **old page**: steps from old booking page; title and public page from README |  |
| consulting-no-slot | Tiada slot yang sesuai dengan waktu anda? Emel saya waktu yang anda boleh, dan saya buka slot lain. | review-session.yaml: README.md booking notes; CLAUDE.md; old booking, home, privacy, facts pages | **old page**: old booking page |  |
| consulting-booking-privacy | Google memproses butiran yang anda isi dalam borang tempahan. | review-session.yaml: README.md booking notes; CLAUDE.md; old booking, home, privacy, facts pages | **old page**: old privacy policy |  |
| consulting-heading | Sesi semakan funnel 30 minit di Google Meet, terus dengan saya | review-session.yaml: README.md booking notes; CLAUDE.md; old booking, home, privacy, facts pages |  |  |
| consulting-first-step | Tekan Tempah sesi 30 minit di bahagian atas halaman ini. Kalendar tempahan Google saya terbuka, dan anda pilih slot yang masih kosong. | review-session.yaml: README.md booking notes; CLAUDE.md; old booking, home, privacy, facts pages |  |  |

## portfolio

| Claim | Page text | Source_Record | Flag | Answer |
|---|---|---|---|---|
| portfolio-entry-1 | Poliklinik Walid: Laman web kumpulan klinik Prototaip, belum live Konteks Kumpulan klinik ini mahu laman web baharu yang mudah dibaca di telefon. Laman itu masih prototaip dan belum live. Kerja saya Saya bina prototaip 4 halaman dalam Bahasa Melayu, bermula dari… | poliklinik-walid-case.yaml: three files of the private clinic website project (README, QA report, UI/UX research of 2026-09-27); Permission_Record acceptance/permission-records/poliklinik-walid.yaml | **draft**: draft: true in content/portfolio.yaml (order 1); Akmal said "yes" to being named on 2026-12-01 but not who agreed or when; no reviews, ratings, branch count, medical claim, credential, result or registration number | |
| portfolio-entry-2 | Kedai online buku dan produk gaya hidup Islam Konteks Kedai ini menjual buku dan produk gaya hidup Islam secara online. Jualan naik turun ikut musim, terutama bulan Ramadan. Kerja saya Saya bina funn… | portfolio-entries.yaml: content/portfolio.yaml and content/diagrams/ (from old portfolio page); private ad account records | **draft**: draft: true in content/portfolio.yaml (order 2) |  |
| portfolio-entry-3 | Latihan HR dan e-book untuk perniagaan kecil Konteks Syarikat ini menjual latihan HR dan e-book kepada pemilik perniagaan kecil. Setiap judul e-book baru perlukan pelancaran sendiri. Kerja saya Saya … | portfolio-entries.yaml: content/portfolio.yaml and content/diagrams/ (from old portfolio page); private ad account records | **draft**: draft: true in content/portfolio.yaml (order 3) |  |
| portfolio-entry-4 | Kedai online suplemen kesihatan Konteks Kedai ini menjual beberapa suplemen kesihatan secara online. Setiap produk ada tawaran harga sendiri. Kerja saya Saya jalankan kempen jualan yang menukar kreat… | portfolio-entries.yaml: content/portfolio.yaml and content/diagrams/ (from old portfolio page); private ad account records | **draft**: draft: true in content/portfolio.yaml (order 4) |  |
| portfolio-entry-5 | Persidangan pemasaran, jualan tiket dan lead Konteks Penganjur ini menjual tiket persidangan pemasaran dan mengumpul lead, untuk audiens Malaysia dan luar negara. Kerja saya Dalam satu pecutan 90 har… | portfolio-entries.yaml: content/portfolio.yaml and content/diagrams/ (from old portfolio page); private ad account records | **draft**: draft: true in content/portfolio.yaml (order 5) |  |
| portfolio-entry-6 | Jenama peribadi pengamal perubatan Konteks Seorang pengamal perubatan membina jenama peribadi dan mengumpul lead melalui WhatsApp. Laman webnya tiada checkout terus. Kerja saya Saya jalankan kempen e… | portfolio-entries.yaml: content/portfolio.yaml and content/diagrams/ (from old portfolio page); private ad account records | **draft**: draft: true in content/portfolio.yaml (order 6) |  |
| portfolio-entry-7 | Kedai online serum kecantikan Konteks Kedai ini menjual serum kecantikan secara online dan mahu menguji kempen Advantage+ Shopping. Kerja saya Saya sediakan kempen Advantage+ Shopping dan uji iklan d… | portfolio-entries.yaml: content/portfolio.yaml and content/diagrams/ (from old portfolio page); private ad account records | **draft**: draft: true in content/portfolio.yaml (order 7) |  |
| portfolio-entry-8 | Jenama suplemen kesihatan Konteks Bahagian pemasaran jenama ini mahu menghidupkan semula akaun iklan yang lama tidak aktif. Kerja saya Saya jalankan kempen ujian conversion laman web dengan bajet kec… | portfolio-entries.yaml: content/portfolio.yaml and content/diagrams/ (from old portfolio page); private ad account records | **draft**: draft: true in content/portfolio.yaml (order 8) |  |
| portfolio-entry-9 | Kafe dan ruang acara tempatan Konteks Perniagaan makanan dan ruang acara tempatan ini mahu lebih ramai orang tahu tentang bufet Ramadan dan tempahan ruang. Kerja saya Saya jalankan kempen engagement … | portfolio-entries.yaml: content/portfolio.yaml and content/diagrams/ (from old portfolio page); private ad account records | **draft**: draft: true in content/portfolio.yaml (order 9) |  |
| portfolio-entry-10 | Kedai online kecil milik jenama peribadi Konteks Pemilik jenama peribadi ini mahu menguji jualan produk secara online sebelum melabur lebih. Kerja saya Saya jalankan kempen jualan perintis yang singk… | portfolio-entries.yaml: content/portfolio.yaml and content/diagrams/ (from old portfolio page); private ad account records | **draft**: draft: true in content/portfolio.yaml (order 10) |  |
| portfolio-heading | Kerja iklan Meta yang saya jalankan untuk bisnes sebenar | portfolio-entries.yaml: content/portfolio.yaml and content/diagrams/ (from old portfolio page); private ad account records | **old page**: old portfolio page |  |
| portfolio-order | Kes laman web klinik ditunjukkan dahulu. Selebihnya disusun ikut jumlah belanja iklan yang saya urus bagi setiap pelanggan, yang terbesar dahulu. | portfolio-entries.yaml: content/portfolio.yaml and content/diagrams/ (from old portfolio page); private ad account records | **old page**: order by ad spend, from old portfolio page; the clinic-first sentence is new (2026-12-01) |  |
| portfolio-intro | Setiap contoh di bawah ialah kerja yang saya jalankan untuk seorang pelanggan. Contoh pertama menamakan kliniknya, dan laman web itu belum live. Bagi contoh lain, nama pelanggan, akaun iklan dan angka keputusan tidak dipaparkan, kerana belum ada keben… | portfolio-entries.yaml: content/portfolio.yaml and content/diagrams/ (from old portfolio page); private ad account records | **draft**: reworded 2026-12-01 so it no longer says no client is named |  |

## about

| Claim | Page text | Source_Record | Flag | Answer |
|---|---|---|---|---|
| about-owner | My name is Muhammad Akmal Haziq bin Azhar, and Kuisytihar Digital Hub (KDH) is my business. | business-registration-details.yaml: old about and facts pages; taken to be the SSM certificate | **old page**: owner name |  |
| about-solo | KDH has no staff. I plan the strategy, run the campaigns, write the copy and prepare the reports myself. When you email KDH or book a review session, you deal with me, with no account manager in betw… | about-page.yaml: CLAUDE.md, README.md, CONTENT-GUIDE.md; old about and facts pages (main b2ec0dd) | **old page**: work list and "no account manager" from old about page |  |
| about-business-type | KDH is a sole proprietorship registered with the Companies Commission of Malaysia (SSM). | business-registration-details.yaml: old about and facts pages; taken to be the SSM certificate | **old page**: sole proprietorship |  |
| about-state | The business is registered in Kedah, Malaysia. | business-registration-details.yaml: old about and facts pages; taken to be the SSM certificate | **old page**: Kedah |  |
| about-business-start | Business operations started on 30 December 2023. | business-start.yaml: old about and facts pages; taken to be the SSM certificate | **old page**: 30 December 2023 |  |
| about-registered | SSM registered the business on 2 January 2024. | business-registration-date.yaml: old about and facts pages; taken to be the SSM certificate | **old page**: 2 January 2024 |  |
| about-corrections | If a fact on this site is wrong, email me. I will correct it and add a dated entry to the changelog. | about-page.yaml: CLAUDE.md, README.md, CONTENT-GUIDE.md; old about and facts pages (main b2ec0dd) | **old page**: corrections promise from old about page |  |
| about-heading | I run Kuisytihar Digital Hub on my own | about-page.yaml: CLAUDE.md, README.md, CONTENT-GUIDE.md; old about and facts pages (main b2ec0dd) |  |  |
| about-ssm-certificate | 202403000557 (JM0997416-U) | ssm-certificate.yaml: README.md, CLAUDE.md: SSM certificate |  |  |
| about-services | I work with owners of small and medium enterprises (SMEs) in Malaysia. KDH offers three services: Paid lead generation Threads account management Growth audit and consultation | about-page.yaml: CLAUDE.md, README.md, CONTENT-GUIDE.md; old about and facts pages (main b2ec0dd) |  |  |
| about-claim-policy | Each statement of fact on this site has a source record, and I check each one before it goes live. If I cannot point to a source for a statement, it stays off the site. | about-page.yaml: CLAUDE.md, README.md, CONTENT-GUIDE.md; old about and facts pages (main b2ec0dd) |  |  |
| about-not-claimed | This site does not publish any of the following: Client results or performance figures, such as lead counts, sales, conversion rates or return on ad spend. Testimonials, client quotes or client logos… | about-page.yaml: CLAUDE.md, README.md, CONTENT-GUIDE.md; old about and facts pages (main b2ec0dd) |  |  |
| about-portfolio-anonymized | The portfolio describes real work I did for clients, without their names. No client has given written permission to be named yet. | about-page.yaml: CLAUDE.md, README.md, CONTENT-GUIDE.md; old about and facts pages (main b2ec0dd) |  |  |

## facts

| Claim | Page text | Source_Record | Flag | Answer |
|---|---|---|---|---|
| facts-business-type | Sole proprietorship, registered with the Companies Commission of Malaysia (SSM) | business-registration-details.yaml: old about and facts pages; taken to be the SSM certificate | **old page**: sole proprietorship |  |
| facts-business-nature | Advertising services | business-nature.yaml: old facts page (main b2ec0dd); taken to be the SSM certificate | **old page**: nature of business |  |
| facts-state | Kedah, Malaysia | business-registration-details.yaml: old about and facts pages; taken to be the SSM certificate | **old page**: Kedah |  |
| facts-owner | Muhammad Akmal Haziq bin Azhar | business-registration-details.yaml: old about and facts pages; taken to be the SSM certificate | **old page**: owner name |  |
| facts-business-start | 30 December 2023 | business-start.yaml: old about and facts pages; taken to be the SSM certificate | **old page**: 30 December 2023 |  |
| facts-registered | 2 January 2024 | business-registration-date.yaml: old about and facts pages; taken to be the SSM certificate | **old page**: 2 January 2024 |  |
| facts-how-to-verify | You can check the SSM certificate number against the business registration records of the Companies Commission of Malaysia, and the domain registration date against the public domain records for kuis… | facts-page.yaml: old facts page; README.md, package.json, CLAUDE.md, approved-origins.json | **old page**: old facts page |  |
| facts-business-name | Kuisytihar Digital Hub (KDH) | business-registration-details.yaml: old about and facts pages; taken to be the SSM certificate |  |  |
| facts-ssm-certificate | 202403000557 (JM0997416-U) | ssm-certificate.yaml: README.md, CLAUDE.md: SSM certificate |  |  |
| facts-solo | None. The owner does all the work himself. | about-page.yaml: CLAUDE.md, README.md, CONTENT-GUIDE.md; old about and facts pages (main b2ec0dd) |  |  |
| facts-ssm-renewal-receipt | 25 September 2025 | ssm-renewal-receipt.yaml: README.md, CLAUDE.md: SSM renewal receipt |  |  |
| facts-domain-registered | 16 March 2025 | domain-registration.yaml: README.md, CLAUDE.md: domain registrar record |  |  |
| facts-wordpress-installed | 5 August 2026 | wordpress-install.yaml: README.md, CLAUDE.md (no primary record named) |  |  |
| facts-static-build | 16 September 2026 | static-build.yaml: README.md, CLAUDE.md (no primary record named) |  |  |
| facts-site-stack | Hand-written HTML and CSS, bundled with Vite. No page builder, no tracking scripts and no third-party embeds. | facts-page.yaml: old facts page; README.md, package.json, CLAUDE.md, approved-origins.json |  |  |
| facts-services | Paid lead generation; Threads account management; growth audit and consultation | about-page.yaml: CLAUDE.md, README.md, CONTENT-GUIDE.md; old about and facts pages (main b2ec0dd) |  |  |
| facts-review-session | Held on Google Meet. The review session page explains it in Bahasa Melayu. | review-session.yaml: README.md booking notes; CLAUDE.md; old booking, home, privacy, facts pages |  |  |
| facts-no-results | None. The site publishes no client lead counts, sales, conversion rates or return on ad spend. | about-page.yaml: CLAUDE.md, README.md, CONTENT-GUIDE.md; old about and facts pages (main b2ec0dd) |  |  |
| facts-no-certifications | None. The site claims no certifications, awards or partner status. | about-page.yaml: CLAUDE.md, README.md, CONTENT-GUIDE.md; old about and facts pages (main b2ec0dd) |  |  |

## changelog

| Claim | Page text | Source_Record | Flag | Answer |
|---|---|---|---|---|
| changelog-static-build | 16 September 2026 Static site built Replaced the placeholder WordPress install with a hand-written static site. | static-build.yaml: README.md, CLAUDE.md (no primary record named) | **old page**: "replaced the WordPress install" from old changelog only |  |
| changelog-wordpress-installed | 5 August 2026 WordPress installed on the domain A default WordPress install was set up on kuisytihar.com. It held only the sample content and was never published as the real site. | wordpress-install.yaml: README.md, CLAUDE.md (no primary record named) | **old page**: "sample content, never published" from old changelog only |  |
| changelog-domain-registered | 16 March 2025 Domain registered The domain kuisytihar.com was registered. The website has no history before this date. | domain-registration.yaml: README.md, CLAUDE.md: domain registrar record | **old page**: "no history before this date" from old changelog only |  |
| changelog-ssm-registered | 2 January 2024 Business registered with SSM Kuisytihar Digital Hub was registered with SSM under registration number 202403000557 (JM0997416-U). | business-registration-date.yaml: old about and facts pages; taken to be the SSM certificate | **old page**: 2 January 2024 |  |
| changelog-business-start | 30 December 2023 Business operations started Kuisytihar Digital Hub started trading. This is the earliest date in this record. | business-start.yaml: old about and facts pages; taken to be the SSM certificate | **old page**: 30 December 2023 |  |
| changelog-portfolio-page | 27 October 2026 Portfolio page added Added the portfolio page with examples of advertising work for clients. It was linked from the header and footer of every page and listed in the sitemap. | changelog-2026-10-27.yaml: commit b2ec0dd on main; old changelog entry |  |  |
| changelog-book-short-link | 18 October 2026 Booking short link added Added the short link kuisytihar.com/book, which opens the booking schedule for the review session. Search engines are asked not to index it. | changelog-2026-10-18.yaml: commits f406e2a, 2c65b0b, 5b007b8, 2be9f1b on main; old changelog entries |  |  |
| changelog-review-session-page | 18 October 2026 Review session page added Added the review session page, which explains the agenda of the session, what to prepare, who it suits and common questions. The booking buttons across the s… | changelog-2026-10-18.yaml: commits f406e2a, 2c65b0b, 5b007b8, 2be9f1b on main; old changelog entries |  |  |
| changelog-online-booking | 18 October 2026 Online booking added Added an online booking schedule for the review session. The booking buttons on every page were pointed at it, and email stayed available as another way to get in… | changelog-2026-10-18.yaml: commits f406e2a, 2c65b0b, 5b007b8, 2be9f1b on main; old changelog entries |  |  |
| changelog-business-email | 16 October 2026 Business email, share image and two photographs Contact links on every page were changed from a personal email address to the business email address. Every page gained a share image f… | changelog-2026-10-16.yaml: commits 233b4d1, 7e703a3, 738d151, 39fe74b on main; old changelog entry |  |  |
| changelog-privacy-policy | 13 October 2026 Privacy policy published Published the privacy policy for the Meta apps built by this business. It states what data the apps collect, how the data is used and shared, how long it is k… | changelog-2026-10-13.yaml: commit 170c5fa on main; old changelog entry |  |  |
| changelog-verification-pages | 8 October 2026 Verification pages published Published this changelog, the company facts page and the about page in English, so that anyone can check what the business is and when it started. | changelog-2026-10-08.yaml: commit 1ef9d99 on main; old changelog entry |  |  |
| changelog-ssm-renewal | 25 September 2025 Business registration renewed The business registration with the Companies Commission of Malaysia (SSM) was renewed. The renewal receipt carries this date. | ssm-renewal-receipt.yaml: README.md, CLAUDE.md: SSM renewal receipt |  |  |

## privacy

| Claim | Page text | Source_Record | Flag | Answer |
|---|---|---|---|---|
| privacy-scope | This policy covers the Meta apps and integrations built and operated by Kuisytihar Digital Hub (SSM registration 202403000557, JM0997416-U), a sole proprietorship in Kedah, Malaysia. It applies to ap… | privacy-page.yaml: privacy.html on main at b2ec0dd (live policy, updated 13 Oct 2026) | **verbatim**: copied word for word from the live privacy policy |  |
| privacy-coverage | Two groups of people interact with our Meta apps: Account holders: the business or individual who authorises our app to act on their Instagram or Threads account. The app is currently used to manage … | privacy-page.yaml: privacy.html on main at b2ec0dd (live policy, updated 13 Oct 2026) | **verbatim**: copied word for word from the live privacy policy |  |
| privacy-collect | We collect only what the Meta APIs deliver to us and what is needed to operate the integration: Account credentials and identifiers: the Instagram or Threads account ID, username, and the access toke… | privacy-page.yaml: privacy.html on main at b2ec0dd (live policy, updated 13 Oct 2026) | **verbatim**: copied word for word from the live privacy policy |  |
| privacy-use | To authenticate an account holder and connect their Instagram or Threads account. To receive comments and mentions through Meta's webhooks and decide whether a reply is appropriate. To send a reply t… | privacy-page.yaml: privacy.html on main at b2ec0dd (live policy, updated 13 Oct 2026) | **verbatim**: copied word for word from the live privacy policy |  |
| privacy-automated | Replies drafted by our system are reviewed and approved by a person before they are published, unless the account holder has explicitly enabled automatic sending for their own account. Decisions are … | privacy-page.yaml: privacy.html on main at b2ec0dd (live policy, updated 13 Oct 2026) | **verbatim**: copied word for word from the live privacy policy |  |
| privacy-sharing | Data is shared only with the service providers required to run the integration: Meta Platforms, Inc.: the Instagram and Threads APIs are the source of the data and the destination of any reply we sen… | privacy-page.yaml: privacy.html on main at b2ec0dd (live policy, updated 13 Oct 2026) | **verbatim**: copied word for word from the live privacy policy |  |
| privacy-retention | Access tokens: kept while the account holder keeps the integration connected, and deleted when they disconnect it. Comment and reply records: kept for up to 12 months so an account holder can review … | privacy-page.yaml: privacy.html on main at b2ec0dd (live policy, updated 13 Oct 2026) | **verbatim**: copied word for word from the live privacy policy |  |
| privacy-disconnect | Disconnect from Meta. Open your Instagram or Threads settings, find the apps connected to your account, and remove our app. Meta revokes the access token immediately. You can also use Facebook's apps… | privacy-page.yaml: privacy.html on main at b2ec0dd (live policy, updated 13 Oct 2026) | **verbatim**: copied word for word from the live privacy policy |  |
| privacy-deletion-timing | We will confirm within 7 days and complete the deletion within 30 days. | privacy-page.yaml: privacy.html on main at b2ec0dd (live policy, updated 13 Oct 2026) | **verbatim**: copied word for word from the live privacy policy |  |
| privacy-deletion-scope | When we delete data we remove the stored access token, the comment and reply records, and any webhook payloads tied to that account. Deletion is permanent. We will tell you if any specific item canno… | privacy-page.yaml: privacy.html on main at b2ec0dd (live policy, updated 13 Oct 2026) | **verbatim**: copied word for word from the live privacy policy |  |
| privacy-security | Access tokens are encrypted at rest. Access to the production systems is limited to the operator of Kuisytihar Digital Hub. Traffic to and from Meta is over HTTPS. Webhook payloads are verified with … | privacy-page.yaml: privacy.html on main at b2ec0dd (live policy, updated 13 Oct 2026) | **verbatim**: copied word for word from the live privacy policy |  |
| privacy-children | Our apps are business tools. They are not directed at children, and we do not knowingly collect data from anyone under 13, or under the minimum age required by the platform in their country. | privacy-page.yaml: privacy.html on main at b2ec0dd (live policy, updated 13 Oct 2026) | **verbatim**: copied word for word from the live privacy policy |  |
| privacy-booking | The booking buttons on this website open a Google Calendar appointment schedule operated by Kuisytihar Digital Hub. The form asks for your first name, last name, email address and anything you choose… | privacy-page.yaml: privacy.html on main at b2ec0dd (live policy, updated 13 Oct 2026) | **verbatim**: copied word for word from the live privacy policy |  |
| privacy-changes | When this policy changes, the new version is published at this URL with a new date, and a dated entry is added to the changelog. Continuing to use an app after a change means you accept the updated p… | privacy-page.yaml: privacy.html on main at b2ec0dd (live policy, updated 13 Oct 2026) | **verbatim**: copied word for word from the live privacy policy |  |
| privacy-contact-business | Kuisytihar Digital Hub | privacy-page.yaml: privacy.html on main at b2ec0dd (live policy, updated 13 Oct 2026) | **verbatim**: copied word for word from the live privacy policy |  |
| privacy-contact-ssm | 202403000557 (JM0997416-U) | privacy-page.yaml: privacy.html on main at b2ec0dd (live policy, updated 13 Oct 2026) | **verbatim**: copied word for word from the live privacy policy |  |
| privacy-contact-location | Kedah, Malaysia | privacy-page.yaml: privacy.html on main at b2ec0dd (live policy, updated 13 Oct 2026) | **verbatim**: copied word for word from the live privacy policy |  |
| privacy-meta-scope | This policy covers the Meta apps operated by Kuisytihar Digital Hub. It does not cover how Meta itself handles data, which is governed by Meta's own privacy policies. | privacy-page.yaml: privacy.html on main at b2ec0dd (live policy, updated 13 Oct 2026) | **verbatim**: copied word for word from the live privacy policy |  |

## Numbers outside a claim

The claims audit reports 8 numbers outside a `data-claim` element. All 8 are the same "30" in the shared header button "Tempah sesi 30 minit", one per page (index, portfolio, consulting, about, facts, changelog, privacy, 404). Listed once:

| Number | Where | Answer |
|---|---|---|
| "30" | header button "Tempah sesi 30 minit", every page | |

No other number outside a claim.

## Reused sentences

The copy audit reports no legacy-sentence match. The header button label below is a sentence from the old pages: its hash is in `audits/config/legacy-sentence-hashes.txt` (line 36). The audit misses it because the header wordmark and the button sit in one text block, so it reads "KUISYTIHAR Tempah sesi 30 minit". The same words also open two claims (home-first-step, consulting-first-step), inside longer sentences that do not match.

| Sentence | Pages | SHA-256 | Written approval |
|---|---|---|---|
| Tempah sesi 30 minit | 8 built pages (index, consulting, portfolio, about, facts, changelog, privacy, 404), plus the frozen start-here page | `153c89570651d5f5b5a20041d35c332aaa53c739a6ab8a47a3e45d2e55e7543f` | |

Approve in writing to keep it, for example "I approve the button label Tempah sesi 30 minit". Otherwise it is reworded.

## Draft portfolio entries

All 9 entries in `content/portfolio.yaml` have `draft: true` and `hasPermissionRecord: false`. Answer per entry in the portfolio table above (portfolio-entry-1 to portfolio-entry-9); the full text is here.

| Order | Category | Entry text | Ad accounts |
|---|---|---|---|
| 1 | Kedai online buku dan produk gaya hidup Islam | Kedai ini menjual buku dan produk gaya hidup Islam secara online. Jualan naik turun ikut musim, terutama bulan Ramadan. Saya bina funnel iklan Meta dari peringkat kenal, menimbang hingga membeli, berserta retargeting. Saya jalankan kempen jualan dengan bidaan kos terendah dan Advantage+ Shopping, serta kempen khas Ramadan. Setiap kempen dinamakan ikut format tetap, iaitu tarikh, produk dan strategi. Jadi setiap ujian boleh dikesan semula berbulan kemudian. Kreatif yang menang saya besarkan bajetnya secara berperingkat. | 2 |
| 2 | Latihan HR dan e-book untuk perniagaan kecil | Syarikat ini menjual latihan HR dan e-book kepada pemilik perniagaan kecil. Setiap judul e-book baru perlukan pelancaran sendiri. Saya jalankan funnel produk maklumat. E-book berharga rendah di depan, kemudian webinar dan khidmat konsultasi. Format pelancaran yang sama saya ulang untuk setiap judul baru. Dalam setiap pelancaran, saya uji bajet di peringkat ad set (ABO) lawan bajet di peringkat kempen (CBO). Objektif bertukar antara jualan dan engagement ikut saiz audiens remarketing. | 6 |
| 3 | Kedai online suplemen kesihatan | Kedai ini menjual beberapa suplemen kesihatan secara online. Setiap produk ada tawaran harga sendiri. Saya jalankan kempen jualan yang menukar kreatif ikut produk dan tawaran. Saya juga bekerjasama dengan pereka kreatif luar untuk variasi ujian. Kod produk dan tawaran ada dalam nama setiap kempen. Jadi saya boleh asingkan sama ada tawaran atau kreatif yang membawa jualan. | 1 |
| 4 | Persidangan pemasaran, jualan tiket dan lead | Penganjur ini menjual tiket persidangan pemasaran dan mengumpul lead, untuk audiens Malaysia dan luar negara. Dalam satu pecutan 90 hari, saya jalankan kempen jualan tiket dan kempen lead pada akaun iklan yang sama. Dua sudut iklan berjalan serentak, satu untuk audiens antarabangsa dan satu untuk audiens Malaysia. Objektif bertukar antara conversion dan engagement ikut sejauh mana audiens sudah kenal acara itu. Kreatif jualan yang menang mendapat bajet lebih. | 1 |
| 5 | Jenama peribadi pengamal perubatan | Seorang pengamal perubatan membina jenama peribadi dan mengumpul lead melalui WhatsApp. Laman webnya tiada checkout terus. Saya jalankan kempen engagement yang membawa orang ke senarai WhatsApp, dengan bajet diurus di peringkat kempen. Kreatif yang sama berjalan di Facebook dan Instagram. Tiada jualan terus, jadi ukuran utama ialah lead dan mesej yang masuk. Bajet saya naikkan berperingkat pada sudut engagement yang menang. | 3 |
| 6 | Kedai online serum kecantikan | Kedai ini menjual serum kecantikan secara online dan mahu menguji kempen Advantage+ Shopping. Saya sediakan kempen Advantage+ Shopping dan uji iklan daripada post sedia ada. Objektifnya jualan, dengan ulangan ikut produk. Saya pilih aliran Advantage+ Shopping untuk ujian ini, bukan bidaan manual sahaja. Setiap ulangan kempen fokus pada satu produk. | 2 |
| 7 | Jenama suplemen kesihatan | Bahagian pemasaran jenama ini mahu menghidupkan semula akaun iklan yang lama tidak aktif. Saya jalankan kempen ujian conversion laman web dengan bajet kecil untuk akaun itu. Saya ikut kitaran uji, baca, hentikan atau besarkan, pada bajet kecil, sebelum pelanggan menambah bajet. | 3 |
| 8 | Kafe dan ruang acara tempatan | Perniagaan makanan dan ruang acara tempatan ini mahu lebih ramai orang tahu tentang bufet Ramadan dan tempahan ruang. Saya jalankan kempen engagement dan awareness tempatan dengan bajet kecil. Matlamatnya orang tahu dan datang membuat tempahan, bukan jualan online. Jadi saya pilih objektif engagement. | 3 |
| 9 | Kedai online kecil milik jenama peribadi | Pemilik jenama peribadi ini mahu menguji jualan produk secara online sebelum melabur lebih. Saya jalankan kempen jualan perintis yang singkat dengan bajet kecil. Kempen perintis menguji sama ada produk ini boleh dijual melalui iklan Meta sebelum bajet dinaikkan. | 1 |

Open points:

- Entry 2: the old portfolio page lists 6 ad account IDs for this client but says "3 accounts" in a sentence. The file uses 6. Which is right?
- The per-entry counts sum to 22. The old page also stated totals of 25 and 44, which match neither the lists nor each other. The page shows no count now (`showAdAccountCount: false`).
- Show an ad-account count on the page? Default: no. If yes, give the total and the record it comes from.
