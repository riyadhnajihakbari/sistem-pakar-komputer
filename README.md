# Sistem Pakar Troubleshooting Komputer

<p align="center">
  <img src="public/icon.png" alt="Logo" width="120">
</p>

<p align="center">
  <strong>Aplikasi Desktop Sistem Pakar untuk Diagnosa Kerusakan Komputer</strong>
</p>

<p align="center">
  Menggunakan Forward Chaining & Certainty Factor untuk diagnosa yang akurat
</p>

---

## 📋 Daftar Isi

- [Tentang Aplikasi](#-tentang-aplikasi)
- [Fitur Utama](#-fitur-utama)
- [Teknologi](#-teknologi)
- [Persyaratan Sistem](#-persyaratan-sistem)
- [Instalasi](#-instalasi)
- [Menjalankan Aplikasi](#-menjalankan-aplikasi)
- [Struktur Project](#-struktur-project)
- [API Documentation](#-api-documentation)
- [Akun Default](#-akun-default)
- [Screenshots](#-screenshots)

---

## 🖥️ Tentang Aplikasi

**Sistem Pakar Troubleshooting Komputer** adalah aplikasi desktop yang menggunakan metode Forward Chaining dan Certainty Factor untuk membantu mendiagnosa kerusakan pada komputer/laptop.

Aplikasi ini dilengkapi dengan **Python Agent** yang dapat memonitor kondisi hardware secara real-time dan mendeteksi masalah secara otomatis.

### Metode yang Digunakan

1. **Forward Chaining** - Metode inferensi yang dimulai dari fakta (gejala) menuju kesimpulan (kerusakan)
2. **Certainty Factor** - Metode untuk menangani ketidakpastian dalam diagnosa
3. **Backward Chaining** - Untuk pencarian solusi berdasarkan kerusakan yang terdeteksi

---

## ✨ Fitur Utama

### Untuk User
- 🔍 **Konsultasi Manual** - Pilih gejala yang dialami untuk mendapatkan diagnosa
- 🖥️ **Scan Laptop Otomatis** - Deteksi kerusakan otomatis via Python Agent
- 📊 **Hasil Diagnosa** - Lihat hasil dengan tingkat kepastian (CF)
- 🔧 **Solusi Perbaikan** - Langkah-langkah perbaikan step-by-step
- ⚡ **Solusi Otomatis** - Eksekusi perbaikan otomatis untuk masalah tertentu
- 📝 **Riwayat Diagnosa** - Simpan dan lihat riwayat diagnosa
- 🎫 **Kirim ke Teknisi** - Kirim kasus kompleks ke teknisi

### Untuk Admin
- 📋 **Manajemen Gejala** - CRUD data gejala
- ⚠️ **Manajemen Kerusakan** - CRUD data kerusakan
- 📜 **Manajemen Rule** - Editor IF-THEN untuk rule forward chaining
- 🔧 **Manajemen Solusi** - CRUD solusi dengan langkah-langkah
- 👥 **Manajemen User** - Kelola user dan role
- ⚙️ **Konfigurasi Agent** - Atur threshold dan parameter monitoring
- 💾 **Backup & Restore** - Backup database

### Untuk Teknisi
- 📋 **Kasus Masuk** - Lihat dan kelola kasus dari user
- ✅ **Validasi Diagnosa** - Konfirmasi hasil diagnosa sistem
- 💡 **Saran Rule** - Ajukan rule atau gejala baru

---

## 🛠️ Teknologi

### Frontend
- **Electron.js** - Framework desktop cross-platform
- **React.js** - Library UI
- **TailwindCSS** - Styling
- **TypeScript** - Type-safe JavaScript
- **React Router** - Routing
- **Chart.js** - Visualisasi data

### Backend
- **Node.js + Express** - REST API Server
- **Prisma ORM** - Database ORM
- **SQLite** - Database lokal (atau MySQL untuk server)
- **JWT** - Authentication

### Agent
- **Python 3** - Bahasa pemrograman
- **psutil** - Monitor CPU, RAM, Storage
- **GPUtil** - Monitor GPU
- **pySMART** - Cek kesehatan HDD/SSD
- **PyInstaller** - Build executable

---

## 💻 Persyaratan Sistem

### Minimum Requirements
- **OS**: Windows 10, macOS 10.14+, atau Linux (Ubuntu 18.04+)
- **RAM**: 4GB
- **Storage**: 500MB
- **Node.js**: v18.0.0 atau lebih baru
- **Python**: 3.8 atau lebih baru (untuk Agent)

### Recommended
- **RAM**: 8GB+
- **SSD** untuk performa optimal

---

## 🚀 Instalasi

### 1. Clone Repository

```bash
git clone https://github.com/username/sistem-pakar-komputer.git
cd sistem-pakar-komputer
```

### 2. Install Dependencies Node.js

```bash
# Install dependencies
npm install

# Generate Prisma Client
npx prisma generate
```

### 3. Setup Database

```bash
# Buat file .env dari template
cp .env.example .env

# Jalankan migrasi database
npx prisma db push

# Seed data awal (gejala, kerusakan, rule, user default)
npx prisma db seed
```

### 4. Setup Python Agent (Opsional)

```bash
cd python-agent

# Buat virtual environment
python -m venv venv

# Aktifkan virtual environment
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 5. Build Executable Agent (Opsional)

```bash
cd python-agent

# Build menggunakan PyInstaller
pyinstaller --onefile --name "SystemAgent" agent.py
```

---

## ▶️ Menjalankan Aplikasi

### Development Mode

```bash
# Jalankan Electron + React (development)
npm run dev
```

### Production Build

```bash
# Build aplikasi
npm run build

# Build installer untuk Windows
npm run dist:win

# Build installer untuk macOS
npm run dist:mac

# Build installer untuk Linux
npm run dist:linux
```

### Menjalankan Python Agent

```bash
cd python-agent

# Aktifkan virtual environment dulu
# Windows: venv\Scripts\activate
# Linux/Mac: source venv/bin/activate

# Jalankan agent
python agent.py
```

---

## 📁 Struktur Project

```
sistem-pakar-komputer/
├── src/
│   ├── main/                    # Electron main process
│   │   ├── index.ts             # Entry point Electron
│   │   ├── preload.ts           # Preload script
│   │   └── server/              # Express backend
│   │       ├── index.ts         # Server entry
│   │       ├── routes/          # API routes
│   │       ├── middleware/      # Auth middleware
│   │       └── engines/         # Forward/Backward chaining
│   │
│   ├── renderer/                # React frontend
│   │   ├── components/          # UI components
│   │   ├── pages/               # Page components
│   │   ├── contexts/            # React contexts
│   │   ├── hooks/               # Custom hooks
│   │   ├── utils/               # Utilities
│   │   └── styles/              # CSS styles
│   │
│   └── shared/                  # Shared types & constants
│
├── prisma/
│   ├── schema.prisma            # Database schema
│   └── seed.ts                  # Database seeder
│
├── python-agent/
│   ├── agent.py                 # Main agent script
│   └── requirements.txt         # Python dependencies
│
├── public/                      # Static assets
├── docs/                        # Documentation
└── package.json
```

---

## 📚 API Documentation

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register user baru |
| POST | `/api/auth/login` | Login user |
| POST | `/api/auth/logout` | Logout user |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/change-password` | Ubah password |

### Gejala

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/gejala` | List semua gejala |
| GET | `/api/gejala/:id` | Detail gejala |
| POST | `/api/gejala` | Tambah gejala (Admin) |
| PUT | `/api/gejala/:id` | Update gejala (Admin) |
| DELETE | `/api/gejala/:id` | Hapus gejala (Admin) |

### Diagnosa

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/diagnosa/start` | Mulai diagnosa baru |
| GET | `/api/diagnosa/history` | Riwayat diagnosa user |
| GET | `/api/diagnosa/:id` | Detail diagnosa |
| POST | `/api/diagnosa/:id/feedback` | Kirim feedback |

### Agent

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/agent/snapshot` | Kirim data monitoring |
| GET | `/api/agent/health` | Status kesehatan sistem |
| POST | `/api/agent/scan` | Trigger scan on-demand |

---

## 👤 Akun Default

Setelah menjalankan seed database, tersedia akun default:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@sistempakar.com | password123 |
| Teknisi | teknisi@sistempakar.com | password123 |
| User | user@sistempakar.com | password123 |

⚠️ **Penting**: Ubah password default setelah instalasi!

---

## 📸 Screenshots

### Login Page
![Login](docs/screenshots/login.png)

### User Dashboard
![User Dashboard](docs/screenshots/user-dashboard.png)

### Konsultasi Gejala
![Konsultasi](docs/screenshots/konsultasi.png)

### Hasil Diagnosa
![Hasil](docs/screenshots/hasil-diagnosa.png)

### Admin Dashboard
![Admin](docs/screenshots/admin-dashboard.png)

---

## 🔧 Konfigurasi

### Environment Variables

```env
# Database
DATABASE_URL="file:./dev.db"

# JWT
JWT_SECRET="your-secret-key"
JWT_EXPIRES_IN="7d"

# Server
PORT=3001
NODE_ENV=development

# Email (Opsional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Agent
AGENT_API_PORT=3002
AGENT_SCAN_INTERVAL=60
```

---

## 📄 License

MIT License - Lihat file [LICENSE](LICENSE) untuk detail.

---

## 🤝 Contributing

Kontribusi sangat diterima! Silakan buat Pull Request atau Issue untuk perbaikan dan fitur baru.

---

## 📞 Support

Jika ada pertanyaan atau masalah, silakan buat Issue di repository ini.
