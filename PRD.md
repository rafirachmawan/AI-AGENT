Product Requirements Document (PRD)

Nama Produk: SimuOffice 3D — Local Autonomous AI Office

Versi: 1.0 (Local MVP)

Target Deployment: Lokal (Laptop/Desktop User via localhost)

1. Ringkasan Eksekutif & Visi Produk

SimuOffice 3D adalah simulasi kantor interaktif berbasis 3D yang berjalan secara lokal, di mana empat agen AI otonom bekerja sama menyelesaikan tugas nyata maupun simulasi proyek perangkat lunak. Setiap agen memiliki persona, memori, ruang kerja fisik di lingkungan 3D, serta kemampuan berkomunikasi dan mengambil keputusan secara mandiri menggunakan LLM (lokal maupun API).

Pengguna berperan sebagai Director/Observer yang dapat memberikan instruksi proyek tingkat tinggi, memantau pergerakan serta diskusi tim secara visual dalam ruang kantor 3D isometrik, dan menginspeksi isi pikiran (thought process, memori, serta task log) tiap karyawan kapan saja.

2. Tujuan & Sasaran MVP (Scope Lokal)

Zero-Cloud Dependency (Opsional Hybrid): Berjalan penuh di mesin lokal pengguna (mendukung Ollama / LM Studio untuk LLM lokal, serta opsi OpenAI/Anthropic/Gemini API jika pengguna menginginkan penalaran lebih cepat).

Visualisasi Hidup & Informatif: Perubahan status otak agen langsung terefleksi menjadi aksi fisik di kantor 3D (berjalan ke ruang rapat, mengetik di meja kerja, berdiskusi, atau menuju area kopi saat idle).

Kolaborasi 4 Peran Terstruktur: Alur delegasi kerja berjalan realistis dari Rafi Rachmawan (Manager) menuju PM, lalu dieksekusi oleh Frontend dan Backend.

Transparansi Otak Agen: Pengguna dapat mengklik karakter mana pun untuk melihat persona, active goal, memori terbaru, dan riwayat tool calls.

3. Profil 4 Peran Inti (Agent Personas)

3.1. Rafi Rachmawan — Engineering / Office Manager

Zona Kerja: Ruang Kerja Manager (Meja Eksekutif + Papan Strategi).

Tanggung Jawab Utama:

Menerima instruksi utama (high-level brief) dari pengguna melalui Command Bar.

Menentukan visi, prioritas bisnis, dan standar kualitas.

Mendelegasikan pembuatan breakdown proyek kepada PM.

Melakukan final review dan menyetujui (approve) atau meminta revisi hasil kerja tim.

Gaya Komunikasi: Tegas, strategis, berorientasi hasil, suportif, dan fokus pada gambaran besar (big picture).

Tools Khusus: delegate_to_pm(), call_standup_meeting(), review_deliverable(), approve_project().

3.2. Nadya — Project Manager (PM)

Zona Kerja: Meja Koordinasi & Papan Kanban Kantor.

Tanggung Jawab Utama:

Menerjemahkan arahan dari Rafi Rachmawan menjadi tiket tugas teknis yang terukur (User Stories, API contract, dan checklist UI).

Membagi tugas secara paralel atau berurutan ke Frontend dan Backend.

Memantau progres, mengatasi blocker antar-developer, dan melaporkan status ke Rafi.

Gaya Komunikasi: Terstruktur, komunikatif, detail pada timeline dan dependensi, proaktif mengecek progres.

Tools Khusus: create_task_ticket(), assign_task(agent_id, task_id), update_kanban(), report_to_manager().

3.3. Dimas — Frontend Developer

Zona Kerja: Workstation Dual-Monitor (Area Development Kiri).

Tanggung Jawab Utama:

Membangun antarmuka pengguna (UI/UX), komponen interaktif, dan integrasi API dari sisi klien.

Berkoordinasi dengan Backend terkait format JSON/endpoint API dan dengan PM terkait alur layar.

Menghasilkan artefak kode frontend (HTML/React/CSS/TS) yang tersimpan di workspace lokal.

Gaya Komunikasi: Visual-minded, peduli detail tampilan dan responsivitas, sering berdiskusi soal struktur data dari API.

Tools Khusus: write_frontend_code(), request_api_spec(), test_ui_component(), submit_task_for_review().

3.4. Arga — Backend Developer

Zona Kerja: Workstation Server-Rack Corner (Area Development Kanan).

Tanggung Jawab Utama:

Merancang arsitektur database, logika bisnis server, autentikasi, dan REST/WebSocket API.

Menyediakan dokumentasi endpoint untuk dikonsumsi oleh Frontend.

Menghasilkan artefak kode backend (Node.js/Python/SQL schema) di workspace lokal.

Gaya Komunikasi: Logis, fokus pada performa, keamanan, struktur data, dan keandalan sistem.

Tools Khusus: design_db_schema(), write_backend_code(), publish_api_contract(), submit_task_for_review().

4. Fitur Utama & Spesifikasi Fungsional

4.1. Lingkungan Kantor 3D (3D Office Environment)

Tampilan Kamera: Kamera isometrik/perspektif 3D dengan kontrol orbit (putar), zoom, pan, dan fitur Follow Agent (kamera mengikuti karakter terpilih).

Zonasi Ruangan:

Manager Office (Ruang Rafi): Meja kayu besar, rak buku, sofa tamu untuk diskusi 1-on-1.

Meeting Zone (Ruang Rapat Kaca): Meja bundar untuk standup dan sprint planning bersama.

Dev Bullpen (Area Kerja Tim): 3 meja kerja (PM, Frontend, Backend) lengkap dengan monitor yang menyala saat karakter mengetik.

Lounge / Pantry: Mesin kopi dan sofa untuk status idle atau istirahat sejenak saat menunggu dependensi tugas.

Kanban Wall: Papan visual di dinding kantor yang menampilkan jumlah tiket To Do, In Progress, dan Done secara langsung di dunia 3D.

4.2. Arsitektur Otak Agen (Autonomous Cognitive Loop)

Setiap agen berjalan dengan siklus Perceive → Remember → Plan → Act:

Perceive (Persepsi): Membaca pesan masuk, perubahan status papan Kanban, posisi rekan kerja di ruangan, dan tugas yang ditugaskan kepadanya.

Remember (Memori):

Short-Term Memory: Konteks percakapan aktif & tugas yang sedang dikerjakan.

Long-Term Memory (SQLite): Ringkasan keputusan rapat, spesifikasi teknis yang sudah disepakati, dan riwayat penyelesaian tugas.

Plan (Penalaran LLM): Memutuskan langkah logis berikutnya dalam format JSON terstruktur (Function/Tool Calling).

Act (Eksekusi Fisik & Digital):

Aksi Fisik 3D: walk_to(zone), sit_at(desk), start_typing(), talk_to(target_agent, message), drink_coffee().

Aksi Kerja Nyata: Membuat file kode/dokumen di folder proyek lokal (./workspace/project_output/) dan memperbarui status tiket.

4.3. Sistem Komunikasi & Interaksi Antar-Agen

Speech Bubble 3D: Saat agen berbicara atau berpikir, muncul gelembung teks ringkas di atas kepala karakter di dunia 3D.

Spatial Proximity Trigger: Untuk berdiskusi langsung (misalnya Frontend menanyakan format API ke Backend), karakter akan berjalan mendekati meja lawan bicara atau mengajak ke Meeting Zone sebelum memulai percakapan.

Activity & Chat Feed (Sidebar): Panel log kronologis real-time yang mencatat seluruh percakapan, perpindahan ruangan, dan pembuatan file oleh para agen.

4.4. Kontrol Pengguna (Director Mode)

Command Bar (Top/Bottom Input): Input teks bagi pengguna untuk memberi tugas baru ke Rafi Rachmawan (contoh: "Buatkan MVP aplikasi pencatat keuangan pribadi lengkap dengan desain UI dan struktur API-nya").

Agent Inspector Drawer: Panel samping saat pengguna mengklik Rafi, Nadya (PM), Dimas (Frontend), atau Arga (Backend), menampilkan:

Status saat ini (Thinking, Walking, Coding, Discussing, Idle).

Current Goal & Active Ticket.

Isi Memori & System Prompt (bisa diedit langsung oleh pengguna).

File artefak yang sudah dihasilkan agen tersebut.

Simulation Speed & Pause: Kontrol Pause / Play / 1x / 2x untuk mengatur tempo pemanggilan LLM agar hemat kuota/komputasi lokal.

5. Alur Pengguna & Skenario Simulasi (End-to-End Flow)

Inisialisasi: Pengguna menjalankan aplikasi secara lokal (npm run dev). Kantor 3D terbuka; Rafi berada di ruangannya, sementara PM, Frontend, dan Backend berada di meja masing-masing.

Pemberian Misi: Pengguna mengetik perintah di Command Bar: "Bangun halaman landing page waitlist produk SaaS beserta endpoint pendaftaran emailnya."

Fase Perencanaan (Rafi → PM):

Rafi memproses instruksi, lalu memanggil PM ke ruangannya (talk_to("pm", ...)).

PM berjalan ke ruang Rafi, berdiskusi, lalu kembali ke papan Kanban dan membuat 2 tiket: TASK-01 (API Waitlist - Backend) dan TASK-02 (Landing Page UI - Frontend).

Fase Eksekusi & Kolaborasi (Backend ↔ Frontend):

Arga (Backend) mulai mengetik di mejanya dan menghasilkan file api_waitlist.js serta api_contract.json.

Dimas (Frontend) berjalan ke meja Arga untuk sinkronisasi kontrak API, lalu kembali ke mejanya membuat index.html dan app.js.

Fase Review & Selesai (PM → Rafi):

Kedua developer melapor ke PM. PM memverifikasi kelengkapan file, lalu mengajak tim berkumpul di Meeting Zone untuk laporan akhir ke Rafi Rachmawan.

Rafi melakukan review akhir dan menyatakan proyek selesai. Seluruh file hasil kerja siap dibuka pengguna di folder lokal.

6. Arsitektur Teknis (Local-First Stack)

Komponen

Teknologi yang Direkomendasikan

Alasan Pemilihan untuk Lokal

3D Engine & UI

React + Vite + Three.js (@react-three/fiber & @react-three/drei) + Tailwind CSS

Ringan di browser, mendukung model 3D low-poly/stylized, pathfinding grid sederhana, dan UI overlay modern.

Backend Orchestrator

Node.js + TypeScript + Express/Fastify

Satu ekosistem bahasa dengan frontend, mudah mengelola event loop dan file system lokal.

Real-Time Sync

WebSocket (ws / Socket.io)

Mengirim perubahan koordinat karakter, animasi, dan speech bubble dari server ke kanvas 3D tanpa jeda.

Database & Memori

SQLite (better-sqlite3)

Tanpa instalasi server database terpisah; menyimpan riwayat chat, tiket Kanban, dan memori agen dalam satu file .db.

LLM Provider Engine

Adapter Modular (Ollama untuk lokal penuh + OpenAI / Gemini API)

Fleksibel; pengguna bisa memakai model lokal (seperti Qwen 2.5 Coder / Llama 3) atau API eksternal.

7. Non-Functional Requirements (Batasan & Kualitas Sistem)

Rate-Limit & Token Guard: Tick loop agen dibatasi berbasis event (event-driven) dan cooldown (misalnya jeda 3–5 detik antar aksi LLM) agar CPU/GPU lokal tidak overload dan mencegah infinite loop percakapan antar-agen.

Deterministic Navigation: Pergerakan karakter di ruang 3D menggunakan A Pathfinding\* di atas grid lantai kantor sehingga karakter tidak menembus meja atau dinding.

Graceful Fallback: Jika LLM menghasilkan format JSON yang kurang valid, parser melakukan auto-retry maksimal 2 kali atau mengarahkan agen ke status idle dengan pesan log yang jelas.

8. Roadmap Pengembangan bertahap (Milestones)

Milestone 1 — Ruang Kantor 3D & Pergerakan Dasar:

Membuat layout kantor 3D (4 zona ruangan), 4 karakter avatar berbeda warna/atribut, kamera isometrik, dan sistem jalan (pathfinding) antar titik.

Milestone 2 — Brain Server & Integrasi LLM:

Membangun backend Node.js + SQLite + WebSocket, mendefinisikan system prompt serta tool calling untuk Rafi, PM, Frontend, dan Backend.

Milestone 3 — Kolaborasi & Output File Nyata:

Menghubungkan aksi agen dengan papan Kanban 3D, speech bubble, dan penulisan file kode nyata ke folder lokal.

Milestone 4 — Polish & Inspector UI:

Menambahkan Agent Inspector Drawer, kontrol kecepatan simulasi, indikator status di atas karakter, dan efek visual monitor menyala saat coding.

PRD ini sudah mencakup profil **Rafi Rachmawan (Manager)** beserta **PM**, **Frontend**, dan **Backend**, lengkap dengan mekanisme ruang 3D, _cognitive loop_ tiap agen, serta arsitektur lokal berbasis Node.js, SQLite, dan React Three Fiber.

Apakah langkah berikutnya kita langsung lanjut membuat struktur folder proyek beserta kode kerangka awal (_starter boilerplate_) untuk _brain server_ dan _scene_ 3D-nya?
