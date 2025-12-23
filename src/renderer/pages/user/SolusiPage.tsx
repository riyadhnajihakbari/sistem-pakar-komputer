import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Wrench,
  ChevronRight,
  ChevronDown,
  Clock,
  CheckCircle,
  ArrowLeft,
  Play,
  Search,
  AlertTriangle,
} from 'lucide-react';
import { Card, Badge, Alert, LoadingSpinner, EmptyState } from '../../components/common';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import api from '../../utils/api';
import toast from 'react-hot-toast';

interface LangkahSolusi {
  id: string;
  urutan: number;
  judul: string;
  deskripsi: string;
  gambarUrl?: string;
  isOtomatis: boolean;
}

interface Solusi {
  id: string;
  kode: string;
  nama: string;
  deskripsi?: string;
  jenis: string;
  tingkatKesulitan: string;
  estimasiWaktu?: number;
  langkahSolusis?: LangkahSolusi[];
}

// Built-in langkah-langkah berdasarkan kode solusi
const builtInLangkah: Record<string, LangkahSolusi[]> = {
  'S001': [
    {
      id: 's001-1',
      urutan: 1,
      judul: 'Matikan komputer dan cabut kabel power',
      deskripsi: 'Pastikan komputer dalam keadaan mati total dan tidak ada aliran listrik yang masuk. Tunggu sekitar 5-10 menit agar komponen mendingin sebelum membuka casing.',
      isOtomatis: false,
    },
    {
      id: 's001-2',
      urutan: 2,
      judul: 'Buka casing komputer',
      deskripsi: 'Lepas sekrup pada bagian samping casing (biasanya 2-4 sekrup). Geser panel samping untuk membukanya. Untuk laptop, buka panel bawah sesuai panduan merk laptop Anda.',
      isOtomatis: false,
    },
    {
      id: 's001-3',
      urutan: 3,
      judul: 'Bersihkan debu dengan compressed air',
      deskripsi: 'Gunakan compressed air atau blower untuk membersihkan debu dari:\n- Heatsink CPU\n- Fan CPU dan casing\n- Celah-celah motherboard\n- Power supply\n\nSemprotkan dari jarak sekitar 10-15 cm dengan sudut miring.',
      isOtomatis: false,
    },
    {
      id: 's001-4',
      urutan: 4,
      judul: 'Periksa dan ganti thermal paste (opsional)',
      deskripsi: 'Jika thermal paste sudah kering (>2 tahun):\n1. Lepas heatsink CPU dengan hati-hati\n2. Bersihkan thermal paste lama dengan isopropyl alcohol\n3. Oleskan thermal paste baru sebesar biji beras di tengah CPU\n4. Pasang kembali heatsink',
      isOtomatis: false,
    },
    {
      id: 's001-5',
      urutan: 5,
      judul: 'Pastikan semua fan berfungsi',
      deskripsi: 'Periksa apakah semua fan (CPU, casing, GPU) dapat berputar dengan lancar. Jika ada fan yang macet atau berisik, pertimbangkan untuk menggantinya.',
      isOtomatis: false,
    },
    {
      id: 's001-6',
      urutan: 6,
      judul: 'Pasang kembali casing dan test',
      deskripsi: 'Pasang kembali panel casing, nyalakan komputer dan monitor suhu menggunakan software seperti HWMonitor, Core Temp, atau SpeedFan. Suhu normal CPU idle: 30-50°C, Load: 60-80°C.',
      isOtomatis: false,
    },
  ],
  'S002': [
    {
      id: 's002-1',
      urutan: 1,
      judul: 'Buka Task Manager',
      deskripsi: 'Tekan Ctrl + Shift + Esc untuk membuka Task Manager secara langsung.\n\nAtau cara lain:\n- Klik kanan pada taskbar > Task Manager\n- Tekan Ctrl + Alt + Del > Task Manager',
      isOtomatis: false,
    },
    {
      id: 's002-2',
      urutan: 2,
      judul: 'Identifikasi aplikasi dengan penggunaan RAM tinggi',
      deskripsi: 'Pada tab "Processes":\n1. Klik header kolom "Memory" untuk mengurutkan dari tertinggi\n2. Perhatikan aplikasi yang menggunakan RAM >500MB\n3. Catat aplikasi yang tidak diperlukan saat ini',
      isOtomatis: false,
    },
    {
      id: 's002-3',
      urutan: 3,
      judul: 'Tutup aplikasi yang tidak diperlukan',
      deskripsi: 'Pilih aplikasi yang tidak sedang digunakan dan klik "End Task".\n\n⚠️ PERHATIAN: Jangan tutup proses dengan nama:\n- System\n- Windows Explorer\n- Runtime Broker\n- Service Host\n- Antivirus Anda',
      isOtomatis: false,
    },
    {
      id: 's002-4',
      urutan: 4,
      judul: 'Nonaktifkan program startup yang tidak perlu',
      deskripsi: 'Pada tab "Startup" di Task Manager:\n1. Lihat daftar program yang berjalan saat boot\n2. Klik kanan pada program yang tidak perlu\n3. Pilih "Disable"\n\nProgram yang aman dinonaktifkan: Spotify, Discord, Steam, Adobe Creative Cloud, dll.',
      isOtomatis: false,
    },
    {
      id: 's002-5',
      urutan: 5,
      judul: 'Atur Virtual Memory (opsional)',
      deskripsi: '1. Buka System Properties (Win + Pause/Break)\n2. Klik "Advanced system settings"\n3. Pada tab Advanced, klik "Settings" di bagian Performance\n4. Tab Advanced > Virtual Memory > Change\n5. Set Initial size: 1.5x RAM, Maximum: 3x RAM',
      isOtomatis: false,
    },
    {
      id: 's002-6',
      urutan: 6,
      judul: 'Restart komputer',
      deskripsi: 'Restart komputer untuk membersihkan RAM dan menerapkan perubahan. Setelah restart, cek penggunaan RAM di Task Manager - seharusnya lebih rendah.',
      isOtomatis: false,
    },
  ],
  'S003': [
    {
      id: 's003-1',
      urutan: 1,
      judul: 'Jalankan Disk Cleanup',
      deskripsi: 'Cara membuka Disk Cleanup:\n1. Tekan Win + R\n2. Ketik "cleanmgr" dan Enter\n3. Pilih drive C: dan klik OK\n4. Tunggu proses scanning selesai',
      isOtomatis: true,
    },
    {
      id: 's003-2',
      urutan: 2,
      judul: 'Pilih file yang akan dihapus',
      deskripsi: 'Centang kategori berikut untuk dihapus:\n✅ Temporary Internet Files\n✅ Temporary files\n✅ Recycle Bin\n✅ Thumbnails\n✅ Delivery Optimization Files\n\nKlik "Clean up system files" untuk opsi tambahan seperti Windows Update Cleanup.',
      isOtomatis: false,
    },
    {
      id: 's003-3',
      urutan: 3,
      judul: 'Hapus file di folder Downloads',
      deskripsi: 'Buka folder Downloads (Win + E, lalu klik Downloads):\n1. Sortir berdasarkan tanggal untuk melihat file lama\n2. Hapus installer (.exe, .msi) yang sudah tidak diperlukan\n3. Hapus file duplikat\n4. Pindahkan file penting ke folder lain atau external drive',
      isOtomatis: false,
    },
    {
      id: 's003-4',
      urutan: 4,
      judul: 'Uninstall aplikasi yang tidak terpakai',
      deskripsi: '1. Buka Settings (Win + I)\n2. Pilih "Apps" > "Installed apps"\n3. Sortir berdasarkan "Size" untuk melihat aplikasi terbesar\n4. Uninstall aplikasi yang tidak lagi digunakan\n\nAplikasi yang sering memakan banyak space: Game, Adobe Suite, Visual Studio',
      isOtomatis: false,
    },
    {
      id: 's003-5',
      urutan: 5,
      judul: 'Kosongkan Recycle Bin',
      deskripsi: 'Klik kanan pada icon Recycle Bin di desktop dan pilih "Empty Recycle Bin".\n\n💡 Tips: Recycle Bin bisa menggunakan hingga 10% dari kapasitas drive!',
      isOtomatis: true,
    },
    {
      id: 's003-6',
      urutan: 6,
      judul: 'Gunakan Storage Sense (Windows 10/11)',
      deskripsi: '1. Buka Settings > System > Storage\n2. Aktifkan "Storage Sense"\n3. Klik "Configure Storage Sense"\n4. Atur untuk menghapus file temporary otomatis\n5. Klik "Clean now" untuk pembersihan langsung',
      isOtomatis: true,
    },
  ],
  'S004': [
    {
      id: 's004-1',
      urutan: 1,
      judul: 'Restart modem dan router',
      deskripsi: 'Langkah pertama yang paling sederhana:\n1. Cabut kabel power modem/router\n2. Tunggu 30 detik\n3. Colokkan kembali\n4. Tunggu hingga semua lampu indikator menyala normal (2-3 menit)',
      isOtomatis: false,
    },
    {
      id: 's004-2',
      urutan: 2,
      judul: 'Reset Winsock',
      deskripsi: 'Buka Command Prompt sebagai Administrator:\n1. Tekan Win, ketik "cmd"\n2. Klik kanan > Run as administrator\n3. Ketik perintah:\n\nnetsh winsock reset\n\n4. Tekan Enter dan tunggu hingga selesai',
      isOtomatis: true,
    },
    {
      id: 's004-3',
      urutan: 3,
      judul: 'Flush DNS Cache',
      deskripsi: 'Masih di Command Prompt Administrator, jalankan:\n\nipconfig /flushdns\n\nIni akan menghapus cache DNS yang mungkin corrupt atau outdated.',
      isOtomatis: true,
    },
    {
      id: 's004-4',
      urutan: 4,
      judul: 'Release dan Renew IP Address',
      deskripsi: 'Jalankan perintah berikut secara berurutan:\n\nipconfig /release\nipconfig /renew\n\nTunggu beberapa detik hingga mendapat IP address baru dari router.',
      isOtomatis: true,
    },
    {
      id: 's004-5',
      urutan: 5,
      judul: 'Reset TCP/IP Stack',
      deskripsi: 'Untuk reset lebih menyeluruh, jalankan:\n\nnetsh int ip reset\n\nPerintah ini akan mereset konfigurasi TCP/IP ke default.',
      isOtomatis: true,
    },
    {
      id: 's004-6',
      urutan: 6,
      judul: 'Update atau reinstall network driver',
      deskripsi: '1. Buka Device Manager (Win + X > Device Manager)\n2. Expand "Network adapters"\n3. Klik kanan pada adapter WiFi/Ethernet\n4. Pilih "Update driver" > "Search automatically"\n5. Jika tidak berhasil, pilih "Uninstall device" lalu restart',
      isOtomatis: false,
    },
    {
      id: 's004-7',
      urutan: 7,
      judul: 'Restart komputer',
      deskripsi: 'Restart komputer untuk menerapkan semua perubahan. Setelah restart, test koneksi dengan membuka browser dan akses beberapa website.',
      isOtomatis: false,
    },
  ],
  'S005': [
    {
      id: 's005-1',
      urutan: 1,
      judul: 'Identifikasi penyebab Blue Screen',
      deskripsi: 'Catat kode error yang muncul saat BSOD, contoh:\n- CRITICAL_PROCESS_DIED\n- SYSTEM_SERVICE_EXCEPTION\n- IRQL_NOT_LESS_OR_EQUAL\n- PAGE_FAULT_IN_NONPAGED_AREA\n\nKode ini membantu menentukan penyebab masalah.',
      isOtomatis: false,
    },
    {
      id: 's005-2',
      urutan: 2,
      judul: 'Boot ke Safe Mode',
      deskripsi: '1. Restart komputer\n2. Tekan F8 berulang kali saat booting (atau Shift + Restart dari Windows)\n3. Pilih "Troubleshoot" > "Advanced options" > "Startup Settings"\n4. Pilih "Safe Mode with Networking"',
      isOtomatis: false,
    },
    {
      id: 's005-3',
      urutan: 3,
      judul: 'Update semua driver',
      deskripsi: 'Di Safe Mode:\n1. Buka Device Manager\n2. Cari device dengan tanda seru kuning\n3. Update driver satu per satu\n4. Prioritaskan: Graphics, Chipset, Network driver',
      isOtomatis: false,
    },
    {
      id: 's005-4',
      urutan: 4,
      judul: 'Jalankan System File Checker',
      deskripsi: 'Buka Command Prompt sebagai Administrator dan jalankan:\n\nsfc /scannow\n\nTunggu hingga proses selesai (bisa 15-30 menit). Perintah ini akan memperbaiki file sistem yang corrupt.',
      isOtomatis: true,
    },
    {
      id: 's005-5',
      urutan: 5,
      judul: 'Periksa RAM dengan Memory Diagnostic',
      deskripsi: '1. Tekan Win + R\n2. Ketik "mdsched.exe" dan Enter\n3. Pilih "Restart now and check for problems"\n4. Komputer akan restart dan melakukan tes RAM\n5. Hasil akan muncul setelah login',
      isOtomatis: true,
    },
    {
      id: 's005-6',
      urutan: 6,
      judul: 'Periksa hard drive dengan CHKDSK',
      deskripsi: 'Di Command Prompt Administrator:\n\nchkdsk C: /f /r\n\nKetik "Y" jika diminta schedule untuk restart. Proses ini akan memeriksa dan memperbaiki error pada hard drive.',
      isOtomatis: true,
    },
  ],
  // Default langkah untuk solusi yang tidak memiliki langkah spesifik
  'DEFAULT': [
    {
      id: 'def-1',
      urutan: 1,
      judul: 'Identifikasi masalah',
      deskripsi: 'Perhatikan gejala yang muncul dan catat kapan masalah terjadi. Apakah setelah install software baru? Setelah update Windows? Atau terjadi secara tiba-tiba?',
      isOtomatis: false,
    },
    {
      id: 'def-2',
      urutan: 2,
      judul: 'Restart komputer',
      deskripsi: 'Langkah sederhana namun sering efektif. Restart akan menutup semua proses dan membersihkan memory. Banyak masalah ringan teratasi dengan restart.',
      isOtomatis: false,
    },
    {
      id: 'def-3',
      urutan: 3,
      judul: 'Periksa Windows Update',
      deskripsi: 'Buka Settings > Windows Update dan install semua update yang tersedia. Update sering berisi perbaikan bug dan security patch.',
      isOtomatis: false,
    },
    {
      id: 'def-4',
      urutan: 4,
      judul: 'Scan dengan antivirus',
      deskripsi: 'Jalankan full scan dengan Windows Defender atau antivirus yang terinstall. Malware bisa menyebabkan berbagai masalah pada sistem.',
      isOtomatis: true,
    },
    {
      id: 'def-5',
      urutan: 5,
      judul: 'Hubungi teknisi jika masalah berlanjut',
      deskripsi: 'Jika langkah-langkah di atas tidak berhasil, pertimbangkan untuk menghubungi teknisi profesional atau gunakan fitur "Kirim ke Teknisi" pada aplikasi ini.',
      isOtomatis: false,
    },
  ],
};

// Sample solusis untuk fallback
const sampleSolusis: Solusi[] = [
  {
    id: '1',
    kode: 'S001',
    nama: 'Perbaiki Overheating CPU',
    deskripsi: 'Langkah-langkah mengatasi CPU yang overheat',
    jenis: 'MANUAL',
    tingkatKesulitan: 'SEDANG',
    estimasiWaktu: 30,
  },
  {
    id: '2',
    kode: 'S002',
    nama: 'Optimalkan Penggunaan RAM',
    deskripsi: 'Cara mengoptimalkan dan mengatasi masalah RAM',
    jenis: 'SOFTWARE',
    tingkatKesulitan: 'MUDAH',
    estimasiWaktu: 15,
  },
  {
    id: '3',
    kode: 'S003',
    nama: 'Bersihkan Storage',
    deskripsi: 'Membersihkan file tidak terpakai untuk mengosongkan storage',
    jenis: 'SOFTWARE',
    tingkatKesulitan: 'MUDAH',
    estimasiWaktu: 20,
  },
  {
    id: '4',
    kode: 'S004',
    nama: 'Perbaiki Koneksi Jaringan',
    deskripsi: 'Reset dan perbaiki masalah koneksi internet',
    jenis: 'SOFTWARE',
    tingkatKesulitan: 'SEDANG',
    estimasiWaktu: 15,
  },
  {
    id: '5',
    kode: 'S005',
    nama: 'Atasi Blue Screen (BSOD)',
    deskripsi: 'Diagnosa dan perbaiki penyebab blue screen',
    jenis: 'SOFTWARE',
    tingkatKesulitan: 'SULIT',
    estimasiWaktu: 45,
  },
];

const SolusiPage: React.FC = () => {
  const { kerusakanId } = useParams<{ kerusakanId: string }>();
  const navigate = useNavigate();
  const [solusis, setSolusis] = useState<Solusi[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSolusi, setExpandedSolusi] = useState<string | null>(null);
  const [completedSteps, setCompletedSteps] = useState<Record<string, number[]>>({});
  const [kerusakanNama, setKerusakanNama] = useState<string>('');

  useEffect(() => {
    loadSolusis();
  }, [kerusakanId]);

  // Fungsi untuk mendapatkan langkah-langkah berdasarkan kode solusi
  const getLangkahForSolusi = (kode: string): LangkahSolusi[] => {
    return builtInLangkah[kode] || builtInLangkah['DEFAULT'];
  };

  const loadSolusis = async () => {
    setIsLoading(true);
    try {
      let response;
      if (kerusakanId) {
        response = await api.get(`/solusi/kerusakan/${kerusakanId}`);
        try {
          const kerusakanRes = await api.get(`/kerusakan/${kerusakanId}`);
          setKerusakanNama(kerusakanRes.data?.data?.nama || '');
        } catch {
          // ignore
        }
      } else {
        response = await api.get('/solusi');
      }
      
      if (response.data?.data && response.data.data.length > 0) {
        // Tambahkan langkah-langkah ke setiap solusi
        const solusisWithLangkah = response.data.data.map((s: Solusi) => ({
          ...s,
          langkahSolusis: s.langkahSolusis?.length ? s.langkahSolusis : getLangkahForSolusi(s.kode),
        }));
        setSolusis(solusisWithLangkah);
      } else {
        // Use sample data if no data from API
        const solusisWithLangkah = sampleSolusis.map(s => ({
          ...s,
          langkahSolusis: getLangkahForSolusi(s.kode),
        }));
        setSolusis(solusisWithLangkah);
      }
    } catch {
      // Use sample data on error
      const solusisWithLangkah = sampleSolusis.map(s => ({
        ...s,
        langkahSolusis: getLangkahForSolusi(s.kode),
      }));
      setSolusis(solusisWithLangkah);
    } finally {
      setIsLoading(false);
    }
  };

  const getDifficultyBadge = (level: string): 'success' | 'warning' | 'danger' | 'default' => {
    switch (level) {
      case 'MUDAH': return 'success';
      case 'SEDANG': return 'warning';
      case 'SULIT': return 'danger';
      default: return 'default';
    }
  };

  const getJenisBadge = (jenis: string): 'info' | 'primary' | 'default' => {
    switch (jenis) {
      case 'SOFTWARE': return 'info';
      case 'OTOMATIS': return 'info';
      case 'MANUAL': return 'primary';
      default: return 'default';
    }
  };

  const toggleSolusi = (solusiId: string) => {
    setExpandedSolusi(expandedSolusi === solusiId ? null : solusiId);
  };

  const toggleStep = (solusiId: string, stepUrutan: number) => {
    setCompletedSteps((prev) => {
      const current = prev[solusiId] || [];
      if (current.includes(stepUrutan)) {
        return { ...prev, [solusiId]: current.filter((s) => s !== stepUrutan) };
      }
      return { ...prev, [solusiId]: [...current, stepUrutan] };
    });
  };

  const isStepCompleted = (solusiId: string, stepUrutan: number) => {
    return completedSteps[solusiId]?.includes(stepUrutan) || false;
  };

  const getCompletionPercentage = (solusi: Solusi) => {
    const completed = completedSteps[solusi.id]?.length || 0;
    const total = solusi.langkahSolusis?.length || 0;
    return total > 0 ? Math.round((completed / total) * 100) : 0;
  };

  const handleRunScript = (langkah: LangkahSolusi) => {
    toast.success(`Menjalankan: ${langkah.judul}`);
  };

  const filteredSolusis = solusis.filter(
    (s) =>
      s.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.kode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.deskripsi?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        {kerusakanId && (
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1 text-secondary-500 hover:text-secondary-700 dark:hover:text-secondary-300 mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </button>
        )}
        <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">
          Solusi Perbaikan
        </h1>
        {kerusakanNama && (
          <p className="text-secondary-600 dark:text-secondary-400 mt-1">
            Solusi untuk: <span className="font-medium">{kerusakanNama}</span>
          </p>
        )}
      </div>

      {/* Search */}
      <Card padding="sm">
        <Input
          placeholder="Cari solusi..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          leftIcon={<Search className="h-5 w-5" />}
        />
      </Card>

      {/* Info */}
      {!kerusakanId && (
        <Alert variant="info" title="Tips">
          Pilih solusi dari hasil diagnosa untuk melihat langkah-langkah perbaikan yang spesifik.
          Anda juga dapat menelusuri semua solusi yang tersedia di bawah ini.
        </Alert>
      )}

      {/* Solusi List */}
      {filteredSolusis.length > 0 ? (
        <div className="space-y-4">
          {filteredSolusis.map((solusi) => {
            const isExpanded = expandedSolusi === solusi.id;
            const completion = getCompletionPercentage(solusi);
            const langkahList = solusi.langkahSolusis || [];

            return (
              <Card key={solusi.id} padding="none" className="overflow-hidden">
                {/* Solusi Header */}
                <button
                  onClick={() => toggleSolusi(solusi.id)}
                  className="w-full flex items-center justify-between p-5 hover:bg-secondary-50 dark:hover:bg-secondary-700/30 transition-colors text-left"
                >
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-primary-100 dark:bg-primary-900/30 rounded-xl flex-shrink-0">
                      <Wrench className="w-6 h-6 text-primary-600" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-secondary-900 dark:text-white">
                        {solusi.kode} - {solusi.nama}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <Badge variant={getDifficultyBadge(solusi.tingkatKesulitan)} size="sm">
                          {solusi.tingkatKesulitan}
                        </Badge>
                        <Badge variant={getJenisBadge(solusi.jenis)} size="sm">
                          {solusi.jenis}
                        </Badge>
                        {solusi.estimasiWaktu && (
                          <span className="flex items-center gap-1 text-sm text-secondary-500">
                            <Clock className="w-4 h-4" />
                            {solusi.estimasiWaktu} menit
                          </span>
                        )}
                        <span className="text-sm text-secondary-500">
                          • {langkahList.length} langkah
                        </span>
                      </div>
                      {solusi.deskripsi && (
                        <p className="text-sm text-secondary-500 mt-2 line-clamp-2">
                          {solusi.deskripsi}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 flex-shrink-0">
                    {completion > 0 && (
                      <div className="text-right hidden sm:block">
                        <p className="text-sm text-secondary-500">Progress</p>
                        <p className="font-semibold text-primary-600">{completion}%</p>
                      </div>
                    )}
                    {isExpanded ? (
                      <ChevronDown className="w-5 h-5 text-secondary-400" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-secondary-400" />
                    )}
                  </div>
                </button>

                {/* Progress Bar */}
                {completion > 0 && (
                  <div className="px-5 pb-2">
                    <div className="h-1.5 bg-secondary-200 dark:bg-secondary-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-600 rounded-full transition-all"
                        style={{ width: `${completion}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Steps */}
                {isExpanded && (
                  <div className="border-t border-secondary-200 dark:border-secondary-700 p-5 bg-secondary-50/50 dark:bg-secondary-800/50">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-medium text-secondary-900 dark:text-white">
                        Langkah-langkah ({langkahList.length} langkah)
                      </h4>
                      {completion > 0 && (
                        <Badge variant={completion === 100 ? 'success' : 'default'}>
                          {completion}% selesai
                        </Badge>
                      )}
                    </div>
                    
                    <div className="space-y-4">
                      {langkahList.map((langkah) => {
                        const isCompleted = isStepCompleted(solusi.id, langkah.urutan);

                        return (
                          <div
                            key={langkah.id}
                            className={`p-4 rounded-xl border-2 transition-all ${
                              isCompleted
                                ? 'bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700'
                                : 'bg-white dark:bg-secondary-800 border-secondary-200 dark:border-secondary-600'
                            }`}
                          >
                            <div className="flex items-start gap-4">
                              <button
                                onClick={() => toggleStep(solusi.id, langkah.urutan)}
                                className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-all font-semibold ${
                                  isCompleted
                                    ? 'bg-green-500 text-white shadow-lg shadow-green-500/30'
                                    : 'bg-secondary-200 dark:bg-secondary-600 text-secondary-600 dark:text-secondary-300 hover:bg-primary-100 hover:text-primary-600'
                                }`}
                              >
                                {isCompleted ? (
                                  <CheckCircle className="w-5 h-5" />
                                ) : (
                                  <span>{langkah.urutan}</span>
                                )}
                              </button>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <h5 className={`font-medium ${isCompleted ? 'text-green-700 dark:text-green-300' : 'text-secondary-900 dark:text-white'}`}>
                                    {langkah.judul}
                                  </h5>
                                  {langkah.isOtomatis && (
                                    <Badge variant="info" size="sm">
                                      Otomatis
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-sm text-secondary-600 dark:text-secondary-400 mt-2 whitespace-pre-line leading-relaxed">
                                  {langkah.deskripsi}
                                </p>

                                {langkah.gambarUrl && (
                                  <img
                                    src={langkah.gambarUrl}
                                    alt={langkah.judul}
                                    className="mt-3 rounded-lg max-w-md border"
                                  />
                                )}

                                {langkah.isOtomatis && (
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    className="mt-3"
                                    onClick={() => handleRunScript(langkah)}
                                    leftIcon={<Play className="w-4 h-4" />}
                                  >
                                    Jalankan Otomatis
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {completion === 100 && (
                      <div className="mt-6 p-4 bg-green-100 dark:bg-green-900/30 rounded-xl text-center border border-green-300 dark:border-green-700">
                        <CheckCircle className="w-10 h-10 text-green-500 mx-auto mb-2" />
                        <p className="font-semibold text-green-800 dark:text-green-300 text-lg">
                          🎉 Semua langkah selesai!
                        </p>
                        <p className="text-green-600 dark:text-green-400 text-sm mt-1">
                          Selamat! Anda telah menyelesaikan semua langkah perbaikan.
                        </p>
                      </div>
                    )}

                    {completion > 0 && completion < 100 && (
                      <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg flex items-center gap-2 text-yellow-700 dark:text-yellow-300">
                        <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                        <p className="text-sm">
                          {langkahList.length - (completedSteps[solusi.id]?.length || 0)} langkah lagi untuk menyelesaikan solusi ini.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<Wrench className="h-12 w-12" />}
            title="Tidak ada solusi"
            description={
              searchQuery
                ? 'Tidak ada solusi yang cocok dengan pencarian Anda'
                : kerusakanId
                ? 'Belum ada solusi untuk kerusakan ini'
                : 'Tidak ada solusi tersedia'
            }
          />
        </Card>
      )}
    </div>
  );
};

export default SolusiPage;