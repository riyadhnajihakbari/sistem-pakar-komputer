import { PrismaClient, Role, Status, SeverityLevel } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ==================== USERS ====================
  const hashedPassword = await bcrypt.hash('password123', 10);

  // Using void to suppress unused variable warnings
  await prisma.user.upsert({
    where: { email: 'admin@sistempakar.com' },
    update: {},
    create: {
      id: uuid(),
      nama: 'Administrator',
      username: 'admin',
      email: 'admin@sistempakar.com',
      password: hashedPassword,
      role: Role.ADMIN,
      status: Status.AKTIF,
    },
  });

  await prisma.user.upsert({
    where: { email: 'teknisi@sistempakar.com' },
    update: {},
    create: {
      id: uuid(),
      nama: 'Teknisi Utama',
      username: 'teknisi',
      email: 'teknisi@sistempakar.com',
      password: hashedPassword,
      role: Role.TEKNISI,
      status: Status.AKTIF,
    },
  });

  await prisma.user.upsert({
    where: { email: 'user@sistempakar.com' },
    update: {},
    create: {
      id: uuid(),
      nama: 'User Demo',
      username: 'user',
      email: 'user@sistempakar.com',
      password: hashedPassword,
      role: Role.USER,
      status: Status.AKTIF,
    },
  });

  console.log('✅ Users created');

  // ==================== KATEGORI ====================
  const kategoris = await Promise.all([
    prisma.kategori.upsert({
      where: { nama: 'Hardware' },
      update: {},
      create: { nama: 'Hardware', deskripsi: 'Masalah terkait perangkat keras', icon: 'cpu' },
    }),
    prisma.kategori.upsert({
      where: { nama: 'Software' },
      update: {},
      create: { nama: 'Software', deskripsi: 'Masalah terkait perangkat lunak', icon: 'code' },
    }),
    prisma.kategori.upsert({
      where: { nama: 'Jaringan' },
      update: {},
      create: { nama: 'Jaringan', deskripsi: 'Masalah koneksi dan jaringan', icon: 'wifi' },
    }),
    prisma.kategori.upsert({
      where: { nama: 'Storage' },
      update: {},
      create: { nama: 'Storage', deskripsi: 'Masalah penyimpanan', icon: 'hard-drive' },
    }),
    prisma.kategori.upsert({
      where: { nama: 'Display' },
      update: {},
      create: { nama: 'Display', deskripsi: 'Masalah layar dan tampilan', icon: 'monitor' },
    }),
    prisma.kategori.upsert({
      where: { nama: 'Power' },
      update: {},
      create: { nama: 'Power', deskripsi: 'Masalah daya dan baterai', icon: 'battery' },
    }),
  ]);

  const [katHardware, katSoftware, katJaringan, katStorage, katDisplay, katPower] = kategoris;
  console.log('✅ Kategoris created');

  // ==================== GEJALA ====================
  const gejalas = await Promise.all([
    // Hardware - CPU
    prisma.gejala.upsert({
      where: { kode: 'G001' },
      update: {},
      create: {
        kode: 'G001',
        nama: 'CPU Usage tinggi (>90%)',
        deskripsi: 'Penggunaan CPU terus menerus di atas 90%',
        kategoriId: katHardware.id,
        isFromAgent: true,
        agentKey: 'cpu_usage',
        threshold: '90',
        bobot: 1.2,
      },
    }),
    prisma.gejala.upsert({
      where: { kode: 'G002' },
      update: {},
      create: {
        kode: 'G002',
        nama: 'Suhu CPU tinggi (>85°C)',
        deskripsi: 'Temperatur CPU melebihi batas aman',
        kategoriId: katHardware.id,
        isFromAgent: true,
        agentKey: 'cpu_temp',
        threshold: '85',
        bobot: 1.5,
      },
    }),
    prisma.gejala.upsert({
      where: { kode: 'G003' },
      update: {},
      create: {
        kode: 'G003',
        nama: 'Komputer sering restart sendiri',
        deskripsi: 'Komputer restart tanpa perintah user',
        kategoriId: katHardware.id,
        bobot: 1.3,
      },
    }),
    prisma.gejala.upsert({
      where: { kode: 'G004' },
      update: {},
      create: {
        kode: 'G004',
        nama: 'Komputer lambat/lemot',
        deskripsi: 'Performa komputer menurun drastis',
        kategoriId: katHardware.id,
        bobot: 1.0,
      },
    }),
    // RAM
    prisma.gejala.upsert({
      where: { kode: 'G005' },
      update: {},
      create: {
        kode: 'G005',
        nama: 'RAM Usage tinggi (>85%)',
        deskripsi: 'Penggunaan RAM terus menerus tinggi',
        kategoriId: katHardware.id,
        isFromAgent: true,
        agentKey: 'ram_usage',
        threshold: '85',
        bobot: 1.2,
      },
    }),
    prisma.gejala.upsert({
      where: { kode: 'G006' },
      update: {},
      create: {
        kode: 'G006',
        nama: 'Blue Screen of Death (BSOD)',
        deskripsi: 'Muncul layar biru dengan error code',
        kategoriId: katSoftware.id,
        bobot: 1.5,
      },
    }),
    prisma.gejala.upsert({
      where: { kode: 'G007' },
      update: {},
      create: {
        kode: 'G007',
        nama: 'Aplikasi sering Not Responding',
        deskripsi: 'Program hang atau not responding',
        kategoriId: katSoftware.id,
        bobot: 1.1,
      },
    }),
    // Storage
    prisma.gejala.upsert({
      where: { kode: 'G008' },
      update: {},
      create: {
        kode: 'G008',
        nama: 'Disk Usage tinggi (>90%)',
        deskripsi: 'Kapasitas penyimpanan hampir penuh',
        kategoriId: katStorage.id,
        isFromAgent: true,
        agentKey: 'disk_usage',
        threshold: '90',
        bobot: 1.2,
      },
    }),
    prisma.gejala.upsert({
      where: { kode: 'G009' },
      update: {},
      create: {
        kode: 'G009',
        nama: 'HDD/SSD Health buruk',
        deskripsi: 'Status SMART menunjukkan kesehatan disk buruk',
        kategoriId: katStorage.id,
        isFromAgent: true,
        agentKey: 'disk_health',
        threshold: 'BAD',
        bobot: 1.8,
      },
    }),
    prisma.gejala.upsert({
      where: { kode: 'G010' },
      update: {},
      create: {
        kode: 'G010',
        nama: 'Bunyi klik-klik dari harddisk',
        deskripsi: 'Terdengar suara tidak normal dari HDD',
        kategoriId: katStorage.id,
        bobot: 1.7,
      },
    }),
    prisma.gejala.upsert({
      where: { kode: 'G011' },
      update: {},
      create: {
        kode: 'G011',
        nama: 'File corrupt atau hilang',
        deskripsi: 'File tidak bisa dibuka atau tiba-tiba hilang',
        kategoriId: katStorage.id,
        bobot: 1.4,
      },
    }),
    // Jaringan
    prisma.gejala.upsert({
      where: { kode: 'G012' },
      update: {},
      create: {
        kode: 'G012',
        nama: 'Tidak bisa koneksi internet',
        deskripsi: 'Komputer tidak bisa terhubung ke internet',
        kategoriId: katJaringan.id,
        isFromAgent: true,
        agentKey: 'network_status',
        threshold: 'DISCONNECTED',
        bobot: 1.3,
      },
    }),
    prisma.gejala.upsert({
      where: { kode: 'G013' },
      update: {},
      create: {
        kode: 'G013',
        nama: 'Koneksi internet lambat',
        deskripsi: 'Kecepatan internet sangat rendah',
        kategoriId: katJaringan.id,
        bobot: 1.0,
      },
    }),
    prisma.gejala.upsert({
      where: { kode: 'G014' },
      update: {},
      create: {
        kode: 'G014',
        nama: 'WiFi sering disconnect',
        deskripsi: 'Koneksi WiFi putus-nyambung',
        kategoriId: katJaringan.id,
        bobot: 1.2,
      },
    }),
    // Display
    prisma.gejala.upsert({
      where: { kode: 'G015' },
      update: {},
      create: {
        kode: 'G015',
        nama: 'Layar berkedip-kedip',
        deskripsi: 'Display flickering atau berkedip',
        kategoriId: katDisplay.id,
        bobot: 1.3,
      },
    }),
    prisma.gejala.upsert({
      where: { kode: 'G016' },
      update: {},
      create: {
        kode: 'G016',
        nama: 'Layar bergaris atau artefak',
        deskripsi: 'Muncul garis-garis atau artefak visual',
        kategoriId: katDisplay.id,
        bobot: 1.5,
      },
    }),
    prisma.gejala.upsert({
      where: { kode: 'G017' },
      update: {},
      create: {
        kode: 'G017',
        nama: 'GPU Usage tinggi (>95%)',
        deskripsi: 'Penggunaan GPU sangat tinggi',
        kategoriId: katHardware.id,
        isFromAgent: true,
        agentKey: 'gpu_usage',
        threshold: '95',
        bobot: 1.2,
      },
    }),
    prisma.gejala.upsert({
      where: { kode: 'G018' },
      update: {},
      create: {
        kode: 'G018',
        nama: 'Suhu GPU tinggi (>90°C)',
        deskripsi: 'Temperatur GPU melebihi batas aman',
        kategoriId: katHardware.id,
        isFromAgent: true,
        agentKey: 'gpu_temp',
        threshold: '90',
        bobot: 1.5,
      },
    }),
    // Power
    prisma.gejala.upsert({
      where: { kode: 'G019' },
      update: {},
      create: {
        kode: 'G019',
        nama: 'Laptop tidak mau menyala',
        deskripsi: 'Laptop tidak merespon saat dinyalakan',
        kategoriId: katPower.id,
        bobot: 1.8,
      },
    }),
    prisma.gejala.upsert({
      where: { kode: 'G020' },
      update: {},
      create: {
        kode: 'G020',
        nama: 'Baterai cepat habis',
        deskripsi: 'Daya baterai turun sangat cepat',
        kategoriId: katPower.id,
        bobot: 1.2,
      },
    }),
    prisma.gejala.upsert({
      where: { kode: 'G021' },
      update: {},
      create: {
        kode: 'G021',
        nama: 'Laptop mati sendiri tiba-tiba',
        deskripsi: 'Laptop shutdown tanpa warning',
        kategoriId: katPower.id,
        bobot: 1.5,
      },
    }),
    // Software
    prisma.gejala.upsert({
      where: { kode: 'G022' },
      update: {},
      create: {
        kode: 'G022',
        nama: 'Windows boot lambat',
        deskripsi: 'Proses startup Windows sangat lama',
        kategoriId: katSoftware.id,
        bobot: 1.0,
      },
    }),
    prisma.gejala.upsert({
      where: { kode: 'G023' },
      update: {},
      create: {
        kode: 'G023',
        nama: 'Virus/Malware terdeteksi',
        deskripsi: 'Antivirus mendeteksi malware',
        kategoriId: katSoftware.id,
        bobot: 1.6,
      },
    }),
    prisma.gejala.upsert({
      where: { kode: 'G024' },
      update: {},
      create: {
        kode: 'G024',
        nama: 'Driver error atau tidak terinstall',
        deskripsi: 'Device driver bermasalah',
        kategoriId: katSoftware.id,
        bobot: 1.2,
      },
    }),
  ]);

  console.log('✅ Gejalas created');

  // ==================== KERUSAKAN ====================
  const kerusakans = await Promise.all([
    prisma.kerusakan.upsert({
      where: { kode: 'K001' },
      update: {},
      create: {
        kode: 'K001',
        nama: 'Overheating CPU',
        deskripsi: 'Processor mengalami panas berlebih karena sistem pendingin tidak optimal',
        kategoriId: katHardware.id,
        severity: SeverityLevel.TINGGI,
        penyebab: 'Thermal paste kering, fan kotor, ventilasi tersumbat',
        dampak: 'Throttling, restart otomatis, kerusakan permanen CPU',
      },
    }),
    prisma.kerusakan.upsert({
      where: { kode: 'K002' },
      update: {},
      create: {
        kode: 'K002',
        nama: 'RAM Insufficient/Bermasalah',
        deskripsi: 'Memori RAM tidak mencukupi atau mengalami kerusakan',
        kategoriId: katHardware.id,
        severity: SeverityLevel.SEDANG,
        penyebab: 'RAM penuh, RAM rusak, slot RAM kotor',
        dampak: 'Komputer lambat, hang, BSOD',
      },
    }),
    prisma.kerusakan.upsert({
      where: { kode: 'K003' },
      update: {},
      create: {
        kode: 'K003',
        nama: 'Hard Disk Failing',
        deskripsi: 'Hard disk mengalami kerusakan atau mendekati end of life',
        kategoriId: katStorage.id,
        severity: SeverityLevel.KRITIS,
        penyebab: 'Usia pakai, bad sector, kerusakan mekanis',
        dampak: 'Data loss, sistem tidak bisa boot, performa menurun',
      },
    }),
    prisma.kerusakan.upsert({
      where: { kode: 'K004' },
      update: {},
      create: {
        kode: 'K004',
        nama: 'Storage Penuh',
        deskripsi: 'Kapasitas penyimpanan hampir atau sudah penuh',
        kategoriId: katStorage.id,
        severity: SeverityLevel.SEDANG,
        penyebab: 'File menumpuk, cache berlebihan, temporary files',
        dampak: 'Sistem lambat, tidak bisa install aplikasi, update gagal',
      },
    }),
    prisma.kerusakan.upsert({
      where: { kode: 'K005' },
      update: {},
      create: {
        kode: 'K005',
        nama: 'Network Adapter Problem',
        deskripsi: 'Adapter jaringan (WiFi/Ethernet) bermasalah',
        kategoriId: katJaringan.id,
        severity: SeverityLevel.SEDANG,
        penyebab: 'Driver rusak, hardware bermasalah, konfigurasi salah',
        dampak: 'Tidak bisa koneksi internet, koneksi tidak stabil',
      },
    }),
    prisma.kerusakan.upsert({
      where: { kode: 'K006' },
      update: {},
      create: {
        kode: 'K006',
        nama: 'GPU Overheating/Bermasalah',
        deskripsi: 'Kartu grafis mengalami masalah atau panas berlebih',
        kategoriId: katDisplay.id,
        severity: SeverityLevel.TINGGI,
        penyebab: 'Thermal paste kering, fan GPU rusak, driver bermasalah',
        dampak: 'Artefak visual, crash saat gaming, BSOD',
      },
    }),
    prisma.kerusakan.upsert({
      where: { kode: 'K007' },
      update: {},
      create: {
        kode: 'K007',
        nama: 'Power Supply/Baterai Rusak',
        deskripsi: 'Masalah pada sumber daya atau baterai laptop',
        kategoriId: katPower.id,
        severity: SeverityLevel.TINGGI,
        penyebab: 'Baterai degradasi, charger rusak, motherboard issue',
        dampak: 'Laptop mati mendadak, tidak bisa charge, tidak menyala',
      },
    }),
    prisma.kerusakan.upsert({
      where: { kode: 'K008' },
      update: {},
      create: {
        kode: 'K008',
        nama: 'Malware/Virus Infection',
        deskripsi: 'Sistem terinfeksi malware atau virus',
        kategoriId: katSoftware.id,
        severity: SeverityLevel.TINGGI,
        penyebab: 'Download file berbahaya, website malicious, USB terinfeksi',
        dampak: 'Data dicuri, sistem lambat, file terenkripsi',
      },
    }),
    prisma.kerusakan.upsert({
      where: { kode: 'K009' },
      update: {},
      create: {
        kode: 'K009',
        nama: 'Windows System Corrupt',
        deskripsi: 'File sistem Windows mengalami kerusakan',
        kategoriId: katSoftware.id,
        severity: SeverityLevel.SEDANG,
        penyebab: 'Update gagal, shutdown tidak benar, virus',
        dampak: 'Boot failure, fitur tidak berfungsi, error messages',
      },
    }),
    prisma.kerusakan.upsert({
      where: { kode: 'K010' },
      update: {},
      create: {
        kode: 'K010',
        nama: 'Driver Incompatibility',
        deskripsi: 'Driver perangkat tidak kompatibel atau corrupt',
        kategoriId: katSoftware.id,
        severity: SeverityLevel.RENDAH,
        penyebab: 'Update driver gagal, driver salah versi',
        dampak: 'Perangkat tidak terdeteksi, performa buruk',
      },
    }),
  ]);

  console.log('✅ Kerusakans created');

  // Get gejala references - define type explicitly
  type GejalaType = typeof gejalas[number];
  const gejalaMap = new Map<string, GejalaType>(gejalas.map((g: GejalaType) => [g.kode, g]));

  // ==================== RULE FORWARD ====================
  // Rule 1: Overheating CPU
  const rule1 = await prisma.ruleForward.upsert({
    where: { kode: 'R001' },
    update: {},
    create: {
      kode: 'R001',
      nama: 'Deteksi Overheating CPU',
      deskripsi: 'Rule untuk mendeteksi masalah overheating pada CPU',
      kerusakanId: kerusakans[0].id, // K001
      operator: 'OR',
      minCF: 0.6,
    },
  });

  await prisma.ruleGejalaItem.createMany({
    data: [
      { ruleForwardId: rule1.id, gejalaId: gejalaMap.get('G002')!.id, cfPakar: 0.9 },
      { ruleForwardId: rule1.id, gejalaId: gejalaMap.get('G001')!.id, cfPakar: 0.7 },
      { ruleForwardId: rule1.id, gejalaId: gejalaMap.get('G003')!.id, cfPakar: 0.8 },
      { ruleForwardId: rule1.id, gejalaId: gejalaMap.get('G021')!.id, cfPakar: 0.7 },
    ],
    skipDuplicates: true,
  });

  // Rule 2: RAM Problem
  const rule2 = await prisma.ruleForward.upsert({
    where: { kode: 'R002' },
    update: {},
    create: {
      kode: 'R002',
      nama: 'Deteksi Masalah RAM',
      deskripsi: 'Rule untuk mendeteksi masalah RAM insufficient atau rusak',
      kerusakanId: kerusakans[1].id, // K002
      operator: 'OR',
      minCF: 0.6,
    },
  });

  await prisma.ruleGejalaItem.createMany({
    data: [
      { ruleForwardId: rule2.id, gejalaId: gejalaMap.get('G005')!.id, cfPakar: 0.85 },
      { ruleForwardId: rule2.id, gejalaId: gejalaMap.get('G004')!.id, cfPakar: 0.6 },
      { ruleForwardId: rule2.id, gejalaId: gejalaMap.get('G006')!.id, cfPakar: 0.75 },
      { ruleForwardId: rule2.id, gejalaId: gejalaMap.get('G007')!.id, cfPakar: 0.7 },
    ],
    skipDuplicates: true,
  });

  // Rule 3: Hard Disk Failing
  const rule3 = await prisma.ruleForward.upsert({
    where: { kode: 'R003' },
    update: {},
    create: {
      kode: 'R003',
      nama: 'Deteksi Hard Disk Failing',
      deskripsi: 'Rule untuk mendeteksi kerusakan hard disk',
      kerusakanId: kerusakans[2].id, // K003
      operator: 'OR',
      minCF: 0.5,
    },
  });

  await prisma.ruleGejalaItem.createMany({
    data: [
      { ruleForwardId: rule3.id, gejalaId: gejalaMap.get('G009')!.id, cfPakar: 0.95 },
      { ruleForwardId: rule3.id, gejalaId: gejalaMap.get('G010')!.id, cfPakar: 0.9 },
      { ruleForwardId: rule3.id, gejalaId: gejalaMap.get('G011')!.id, cfPakar: 0.8 },
      { ruleForwardId: rule3.id, gejalaId: gejalaMap.get('G004')!.id, cfPakar: 0.5 },
    ],
    skipDuplicates: true,
  });

  // Rule 4: Storage Penuh
  const rule4 = await prisma.ruleForward.upsert({
    where: { kode: 'R004' },
    update: {},
    create: {
      kode: 'R004',
      nama: 'Deteksi Storage Penuh',
      deskripsi: 'Rule untuk mendeteksi penyimpanan penuh',
      kerusakanId: kerusakans[3].id, // K004
      operator: 'AND',
      minCF: 0.7,
    },
  });

  await prisma.ruleGejalaItem.createMany({
    data: [
      { ruleForwardId: rule4.id, gejalaId: gejalaMap.get('G008')!.id, cfPakar: 0.95 },
      { ruleForwardId: rule4.id, gejalaId: gejalaMap.get('G004')!.id, cfPakar: 0.6 },
    ],
    skipDuplicates: true,
  });

  // Rule 5: Network Problem
  const rule5 = await prisma.ruleForward.upsert({
    where: { kode: 'R005' },
    update: {},
    create: {
      kode: 'R005',
      nama: 'Deteksi Masalah Jaringan',
      deskripsi: 'Rule untuk mendeteksi masalah adapter jaringan',
      kerusakanId: kerusakans[4].id, // K005
      operator: 'OR',
      minCF: 0.6,
    },
  });

  await prisma.ruleGejalaItem.createMany({
    data: [
      { ruleForwardId: rule5.id, gejalaId: gejalaMap.get('G012')!.id, cfPakar: 0.9 },
      { ruleForwardId: rule5.id, gejalaId: gejalaMap.get('G013')!.id, cfPakar: 0.7 },
      { ruleForwardId: rule5.id, gejalaId: gejalaMap.get('G014')!.id, cfPakar: 0.8 },
    ],
    skipDuplicates: true,
  });

  // Rule 6: GPU Problem
  const rule6 = await prisma.ruleForward.upsert({
    where: { kode: 'R006' },
    update: {},
    create: {
      kode: 'R006',
      nama: 'Deteksi Masalah GPU',
      deskripsi: 'Rule untuk mendeteksi masalah kartu grafis',
      kerusakanId: kerusakans[5].id, // K006
      operator: 'OR',
      minCF: 0.6,
    },
  });

  await prisma.ruleGejalaItem.createMany({
    data: [
      { ruleForwardId: rule6.id, gejalaId: gejalaMap.get('G018')!.id, cfPakar: 0.9 },
      { ruleForwardId: rule6.id, gejalaId: gejalaMap.get('G017')!.id, cfPakar: 0.7 },
      { ruleForwardId: rule6.id, gejalaId: gejalaMap.get('G015')!.id, cfPakar: 0.75 },
      { ruleForwardId: rule6.id, gejalaId: gejalaMap.get('G016')!.id, cfPakar: 0.85 },
    ],
    skipDuplicates: true,
  });

  // Rule 7: Power/Battery Problem
  const rule7 = await prisma.ruleForward.upsert({
    where: { kode: 'R007' },
    update: {},
    create: {
      kode: 'R007',
      nama: 'Deteksi Masalah Power/Baterai',
      deskripsi: 'Rule untuk mendeteksi masalah daya',
      kerusakanId: kerusakans[6].id, // K007
      operator: 'OR',
      minCF: 0.6,
    },
  });

  await prisma.ruleGejalaItem.createMany({
    data: [
      { ruleForwardId: rule7.id, gejalaId: gejalaMap.get('G019')!.id, cfPakar: 0.9 },
      { ruleForwardId: rule7.id, gejalaId: gejalaMap.get('G020')!.id, cfPakar: 0.8 },
      { ruleForwardId: rule7.id, gejalaId: gejalaMap.get('G021')!.id, cfPakar: 0.85 },
    ],
    skipDuplicates: true,
  });

  // Rule 8: Malware Infection
  const rule8 = await prisma.ruleForward.upsert({
    where: { kode: 'R008' },
    update: {},
    create: {
      kode: 'R008',
      nama: 'Deteksi Infeksi Malware',
      deskripsi: 'Rule untuk mendeteksi infeksi virus/malware',
      kerusakanId: kerusakans[7].id, // K008
      operator: 'OR',
      minCF: 0.6,
    },
  });

  await prisma.ruleGejalaItem.createMany({
    data: [
      { ruleForwardId: rule8.id, gejalaId: gejalaMap.get('G023')!.id, cfPakar: 0.95 },
      { ruleForwardId: rule8.id, gejalaId: gejalaMap.get('G004')!.id, cfPakar: 0.5 },
      { ruleForwardId: rule8.id, gejalaId: gejalaMap.get('G001')!.id, cfPakar: 0.6 },
    ],
    skipDuplicates: true,
  });

  console.log('✅ Rules Forward created');

  // ==================== SOLUSI ====================
  const solusis = await Promise.all([
    // Solusi untuk Overheating CPU
    prisma.solusi.upsert({
      where: { kode: 'S001' },
      update: {},
      create: {
        kode: 'S001',
        nama: 'Perbaiki Overheating CPU',
        deskripsi: 'Langkah-langkah mengatasi CPU yang overheat',
        jenis: 'MANUAL',
        tingkatKesulitan: 'SEDANG',
        estimasiWaktu: 30,
      },
    }),
    // Solusi untuk RAM
    prisma.solusi.upsert({
      where: { kode: 'S002' },
      update: {},
      create: {
        kode: 'S002',
        nama: 'Optimalkan Penggunaan RAM',
        deskripsi: 'Cara mengoptimalkan dan mengatasi masalah RAM',
        jenis: 'MANUAL',
        tingkatKesulitan: 'MUDAH',
        estimasiWaktu: 15,
      },
    }),
    // Solusi untuk Storage
    prisma.solusi.upsert({
      where: { kode: 'S003' },
      update: {},
      create: {
        kode: 'S003',
        nama: 'Bersihkan Storage',
        deskripsi: 'Membersihkan file tidak terpakai untuk mengosongkan storage',
        jenis: 'OTOMATIS',
        tingkatKesulitan: 'MUDAH',
        estimasiWaktu: 10,
      },
    }),
    // Solusi untuk Network
    prisma.solusi.upsert({
      where: { kode: 'S004' },
      update: {},
      create: {
        kode: 'S004',
        nama: 'Reset Konfigurasi Jaringan',
        deskripsi: 'Reset adapter dan konfigurasi jaringan',
        jenis: 'OTOMATIS',
        tingkatKesulitan: 'MUDAH',
        estimasiWaktu: 5,
      },
    }),
    // Solusi untuk Malware
    prisma.solusi.upsert({
      where: { kode: 'S005' },
      update: {},
      create: {
        kode: 'S005',
        nama: 'Scan dan Hapus Malware',
        deskripsi: 'Melakukan full scan dan pembersihan malware',
        jenis: 'OTOMATIS',
        tingkatKesulitan: 'SEDANG',
        estimasiWaktu: 60,
      },
    }),
  ]);

  // Link solusi ke kerusakan
  await prisma.solusiKerusakan.createMany({
    data: [
      { solusiId: solusis[0].id, kerusakanId: kerusakans[0].id, prioritas: 1 },
      { solusiId: solusis[1].id, kerusakanId: kerusakans[1].id, prioritas: 1 },
      { solusiId: solusis[2].id, kerusakanId: kerusakans[3].id, prioritas: 1 },
      { solusiId: solusis[3].id, kerusakanId: kerusakans[4].id, prioritas: 1 },
      { solusiId: solusis[4].id, kerusakanId: kerusakans[7].id, prioritas: 1 },
    ],
    skipDuplicates: true,
  });

  // Langkah-langkah solusi - LEBIH DETAIL
  await prisma.langkahSolusi.createMany({
    data: [
      // =============== Langkah untuk S001 - Overheating CPU ===============
      {
        solusiId: solusis[0].id,
        urutan: 1,
        judul: 'Matikan komputer dan cabut kabel power',
        deskripsi: 'Pastikan komputer dalam keadaan mati total dan tidak ada aliran listrik yang masuk. Tunggu sekitar 5-10 menit agar komponen mendingin sebelum membuka casing.',
        isOtomatis: false,
      },
      {
        solusiId: solusis[0].id,
        urutan: 2,
        judul: 'Buka casing komputer',
        deskripsi: 'Lepas sekrup pada bagian samping casing (biasanya 2-4 sekrup). Geser panel samping untuk membukanya. Untuk laptop, buka panel bawah sesuai panduan merk laptop Anda.',
        isOtomatis: false,
      },
      {
        solusiId: solusis[0].id,
        urutan: 3,
        judul: 'Bersihkan debu dengan compressed air',
        deskripsi: 'Gunakan compressed air atau blower untuk membersihkan debu dari:\n- Heatsink CPU\n- Fan CPU dan casing\n- Celah-celah motherboard\n- Power supply\n\nSemprotkan dari jarak sekitar 10-15 cm dengan sudut miring.',
        isOtomatis: false,
      },
      {
        solusiId: solusis[0].id,
        urutan: 4,
        judul: 'Periksa dan ganti thermal paste (opsional)',
        deskripsi: 'Jika thermal paste sudah kering (>2 tahun):\n1. Lepas heatsink CPU dengan hati-hati\n2. Bersihkan thermal paste lama dengan isopropyl alcohol\n3. Oleskan thermal paste baru sebesar biji beras di tengah CPU\n4. Pasang kembali heatsink',
        isOtomatis: false,
      },
      {
        solusiId: solusis[0].id,
        urutan: 5,
        judul: 'Pastikan semua fan berfungsi',
        deskripsi: 'Periksa apakah semua fan (CPU, casing, GPU) dapat berputar dengan lancar. Jika ada fan yang macet atau berisik, pertimbangkan untuk menggantinya.',
        isOtomatis: false,
      },
      {
        solusiId: solusis[0].id,
        urutan: 6,
        judul: 'Pasang kembali casing dan test',
        deskripsi: 'Pasang kembali panel casing, nyalakan komputer dan monitor suhu menggunakan software seperti HWMonitor, Core Temp, atau SpeedFan. Suhu normal CPU idle: 30-50°C, Load: 60-80°C.',
        isOtomatis: false,
      },

      // =============== Langkah untuk S002 - Optimalkan RAM ===============
      {
        solusiId: solusis[1].id,
        urutan: 1,
        judul: 'Buka Task Manager',
        deskripsi: 'Tekan Ctrl + Shift + Esc untuk membuka Task Manager secara langsung.\n\nAtau cara lain:\n- Klik kanan pada taskbar > Task Manager\n- Tekan Ctrl + Alt + Del > Task Manager',
        isOtomatis: false,
      },
      {
        solusiId: solusis[1].id,
        urutan: 2,
        judul: 'Identifikasi aplikasi dengan penggunaan RAM tinggi',
        deskripsi: 'Pada tab "Processes":\n1. Klik header kolom "Memory" untuk mengurutkan dari tertinggi\n2. Perhatikan aplikasi yang menggunakan RAM >500MB\n3. Catat aplikasi yang tidak diperlukan saat ini',
        isOtomatis: false,
      },
      {
        solusiId: solusis[1].id,
        urutan: 3,
        judul: 'Tutup aplikasi yang tidak diperlukan',
        deskripsi: 'Pilih aplikasi yang tidak sedang digunakan dan klik "End Task".\n\n⚠️ PERHATIAN: Jangan tutup proses dengan nama:\n- System\n- Windows Explorer\n- Runtime Broker\n- Service Host\n- Antivirus Anda',
        isOtomatis: false,
      },
      {
        solusiId: solusis[1].id,
        urutan: 4,
        judul: 'Nonaktifkan program startup yang tidak perlu',
        deskripsi: 'Pada tab "Startup" di Task Manager:\n1. Lihat daftar program yang berjalan saat boot\n2. Klik kanan pada program yang tidak perlu\n3. Pilih "Disable"\n\nProgram yang aman dinonaktifkan: Spotify, Discord, Steam, Adobe Creative Cloud, dll.',
        isOtomatis: false,
      },
      {
        solusiId: solusis[1].id,
        urutan: 5,
        judul: 'Atur Virtual Memory (opsional)',
        deskripsi: '1. Buka System Properties (Win + Pause/Break)\n2. Klik "Advanced system settings"\n3. Pada tab Advanced, klik "Settings" di bagian Performance\n4. Tab Advanced > Virtual Memory > Change\n5. Set Initial size: 1.5x RAM, Maximum: 3x RAM',
        isOtomatis: false,
      },
      {
        solusiId: solusis[1].id,
        urutan: 6,
        judul: 'Restart komputer',
        deskripsi: 'Restart komputer untuk membersihkan RAM dan menerapkan perubahan. Setelah restart, cek penggunaan RAM di Task Manager - seharusnya lebih rendah.',
        isOtomatis: false,
      },

      // =============== Langkah untuk S003 - Bersihkan Storage ===============
      {
        solusiId: solusis[2].id,
        urutan: 1,
        judul: 'Jalankan Disk Cleanup',
        deskripsi: 'Cara membuka Disk Cleanup:\n1. Tekan Win + R\n2. Ketik "cleanmgr" dan Enter\n3. Pilih drive C: dan klik OK\n4. Tunggu proses scanning selesai',
        isOtomatis: true,
        scriptPath: 'cleanmgr /d C',
      },
      {
        solusiId: solusis[2].id,
        urutan: 2,
        judul: 'Pilih file yang akan dihapus',
        deskripsi: 'Centang kategori berikut untuk dihapus:\n✅ Temporary Internet Files\n✅ Temporary files\n✅ Recycle Bin\n✅ Thumbnails\n✅ Delivery Optimization Files\n\nKlik "Clean up system files" untuk opsi tambahan seperti Windows Update Cleanup.',
        isOtomatis: false,
      },
      {
        solusiId: solusis[2].id,
        urutan: 3,
        judul: 'Hapus file di folder Downloads',
        deskripsi: 'Buka folder Downloads (Win + E, lalu klik Downloads):\n1. Sortir berdasarkan tanggal untuk melihat file lama\n2. Hapus installer (.exe, .msi) yang sudah tidak diperlukan\n3. Hapus file duplikat\n4. Pindahkan file penting ke folder lain atau external drive',
        isOtomatis: false,
      },
      {
        solusiId: solusis[2].id,
        urutan: 4,
        judul: 'Uninstall aplikasi yang tidak terpakai',
        deskripsi: '1. Buka Settings (Win + I)\n2. Pilih "Apps" > "Installed apps"\n3. Sortir berdasarkan "Size" untuk melihat aplikasi terbesar\n4. Uninstall aplikasi yang tidak lagi digunakan',
        isOtomatis: false,
      },
      {
        solusiId: solusis[2].id,
        urutan: 5,
        judul: 'Kosongkan Recycle Bin',
        deskripsi: 'Klik kanan pada icon Recycle Bin di desktop dan pilih "Empty Recycle Bin".\n\n💡 Tips: Recycle Bin bisa menggunakan hingga 10% dari kapasitas drive!',
        isOtomatis: true,
        scriptPath: 'rd /s /q C:\\$Recycle.Bin',
      },
      {
        solusiId: solusis[2].id,
        urutan: 6,
        judul: 'Gunakan Storage Sense (Windows 10/11)',
        deskripsi: '1. Buka Settings > System > Storage\n2. Aktifkan "Storage Sense"\n3. Klik "Configure Storage Sense"\n4. Atur untuk menghapus file temporary otomatis\n5. Klik "Clean now" untuk pembersihan langsung',
        isOtomatis: true,
      },

      // =============== Langkah untuk S004 - Reset Jaringan ===============
      {
        solusiId: solusis[3].id,
        urutan: 1,
        judul: 'Restart modem dan router',
        deskripsi: 'Langkah pertama yang paling sederhana:\n1. Cabut kabel power modem/router\n2. Tunggu 30 detik\n3. Colokkan kembali\n4. Tunggu hingga semua lampu indikator menyala normal (2-3 menit)',
        isOtomatis: false,
      },
      {
        solusiId: solusis[3].id,
        urutan: 2,
        judul: 'Reset Winsock',
        deskripsi: 'Buka Command Prompt sebagai Administrator:\n1. Tekan Win, ketik "cmd"\n2. Klik kanan > Run as administrator\n3. Ketik perintah: netsh winsock reset\n4. Tekan Enter dan tunggu hingga selesai',
        isOtomatis: true,
        scriptPath: 'netsh winsock reset',
      },
      {
        solusiId: solusis[3].id,
        urutan: 3,
        judul: 'Flush DNS Cache',
        deskripsi: 'Masih di Command Prompt Administrator, jalankan:\nipconfig /flushdns\n\nIni akan menghapus cache DNS yang mungkin corrupt atau outdated.',
        isOtomatis: true,
        scriptPath: 'ipconfig /flushdns',
      },
      {
        solusiId: solusis[3].id,
        urutan: 4,
        judul: 'Release dan Renew IP Address',
        deskripsi: 'Jalankan perintah berikut secara berurutan:\n\nipconfig /release\nipconfig /renew\n\nTunggu beberapa detik hingga mendapat IP address baru dari router.',
        isOtomatis: true,
        scriptPath: 'ipconfig /release && ipconfig /renew',
      },
      {
        solusiId: solusis[3].id,
        urutan: 5,
        judul: 'Reset TCP/IP Stack',
        deskripsi: 'Untuk reset lebih menyeluruh, jalankan:\n\nnetsh int ip reset\n\nPerintah ini akan mereset konfigurasi TCP/IP ke default.',
        isOtomatis: true,
        scriptPath: 'netsh int ip reset',
      },
      {
        solusiId: solusis[3].id,
        urutan: 6,
        judul: 'Update atau reinstall network driver',
        deskripsi: '1. Buka Device Manager (Win + X > Device Manager)\n2. Expand "Network adapters"\n3. Klik kanan pada adapter WiFi/Ethernet\n4. Pilih "Update driver" > "Search automatically"\n5. Jika tidak berhasil, pilih "Uninstall device" lalu restart',
        isOtomatis: false,
      },
      {
        solusiId: solusis[3].id,
        urutan: 7,
        judul: 'Restart komputer',
        deskripsi: 'Restart komputer untuk menerapkan semua perubahan. Setelah restart, test koneksi dengan membuka browser dan akses beberapa website.',
        isOtomatis: false,
      },

      // =============== Langkah untuk S005 - Scan Malware ===============
      {
        solusiId: solusis[4].id,
        urutan: 1,
        judul: 'Putuskan koneksi internet',
        deskripsi: 'Untuk mencegah malware mengirim data atau mengunduh komponen tambahan:\n1. Cabut kabel ethernet, atau\n2. Matikan WiFi\n3. Aktifkan Airplane Mode jika di laptop',
        isOtomatis: false,
      },
      {
        solusiId: solusis[4].id,
        urutan: 2,
        judul: 'Boot ke Safe Mode',
        deskripsi: '1. Restart komputer\n2. Tekan F8 berulang kali saat booting (atau Shift + Restart dari Windows)\n3. Pilih "Troubleshoot" > "Advanced options" > "Startup Settings"\n4. Pilih "Safe Mode with Networking"',
        isOtomatis: false,
      },
      {
        solusiId: solusis[4].id,
        urutan: 3,
        judul: 'Jalankan Windows Defender Full Scan',
        deskripsi: '1. Buka Windows Security\n2. Pilih "Virus & threat protection"\n3. Klik "Scan options"\n4. Pilih "Full scan"\n5. Klik "Scan now"\n\nProses ini bisa memakan waktu 1-2 jam.',
        isOtomatis: true,
        scriptPath: 'start ms-settings:windowsdefender',
      },
      {
        solusiId: solusis[4].id,
        urutan: 4,
        judul: 'Download dan jalankan Malwarebytes',
        deskripsi: '1. Download Malwarebytes dari malwarebytes.com\n2. Install dan jalankan\n3. Pilih "Scan" > "Threat Scan"\n4. Tunggu hingga selesai\n5. Quarantine semua threat yang ditemukan',
        isOtomatis: false,
      },
      {
        solusiId: solusis[4].id,
        urutan: 5,
        judul: 'Periksa dan hapus program mencurigakan',
        deskripsi: '1. Buka Settings > Apps\n2. Sortir berdasarkan "Install date"\n3. Cari program yang tidak Anda install\n4. Uninstall program mencurigakan\n\n⚠️ Hati-hati: Jangan hapus program sistem!',
        isOtomatis: false,
      },
      {
        solusiId: solusis[4].id,
        urutan: 6,
        judul: 'Reset browser settings',
        deskripsi: 'Untuk setiap browser yang terinstall:\n\nChrome: Settings > Reset settings > Restore to defaults\nFirefox: Help > Troubleshooting > Refresh Firefox\nEdge: Settings > Reset settings > Restore to defaults',
        isOtomatis: false,
      },
      {
        solusiId: solusis[4].id,
        urutan: 7,
        judul: 'Ganti password akun penting',
        deskripsi: 'Setelah malware dibersihkan, segera ganti password untuk:\n- Email\n- Media sosial\n- Online banking\n- E-commerce\n\nGunakan perangkat lain yang bersih jika memungkinkan.',
        isOtomatis: false,
      },
    ],
    skipDuplicates: true,
  });

  console.log('✅ Solusis created');

  // ==================== AGENT CONFIG ====================
  await prisma.agentConfig.createMany({
    data: [
      { key: 'SCAN_INTERVAL', value: '60', description: 'Interval scan dalam detik' },
      { key: 'CPU_TEMP_WARNING', value: '75', description: 'Threshold warning suhu CPU' },
      { key: 'CPU_TEMP_CRITICAL', value: '85', description: 'Threshold critical suhu CPU' },
      { key: 'GPU_TEMP_WARNING', value: '80', description: 'Threshold warning suhu GPU' },
      { key: 'GPU_TEMP_CRITICAL', value: '90', description: 'Threshold critical suhu GPU' },
      { key: 'RAM_USAGE_WARNING', value: '80', description: 'Threshold warning usage RAM (%)' },
      { key: 'RAM_USAGE_CRITICAL', value: '90', description: 'Threshold critical usage RAM (%)' },
      { key: 'DISK_USAGE_WARNING', value: '85', description: 'Threshold warning usage Disk (%)' },
      { key: 'DISK_USAGE_CRITICAL', value: '95', description: 'Threshold critical usage Disk (%)' },
    ],
    skipDuplicates: true,
  });

  // ==================== GEJALA MAPPING ====================
  await prisma.gejalaMapping.createMany({
    data: [
      {
        agentKey: 'cpu_usage',
        gejalaKode: 'G001',
        operator: '>',
        threshold: '90',
        description: 'CPU usage > 90%',
      },
      {
        agentKey: 'cpu_temp',
        gejalaKode: 'G002',
        operator: '>',
        threshold: '85',
        description: 'CPU temp > 85°C',
      },
      {
        agentKey: 'ram_usage',
        gejalaKode: 'G005',
        operator: '>',
        threshold: '85',
        description: 'RAM usage > 85%',
      },
      {
        agentKey: 'disk_usage',
        gejalaKode: 'G008',
        operator: '>',
        threshold: '90',
        description: 'Disk usage > 90%',
      },
      {
        agentKey: 'disk_health',
        gejalaKode: 'G009',
        operator: '=',
        threshold: 'BAD',
        description: 'Disk health status BAD',
      },
      {
        agentKey: 'gpu_usage',
        gejalaKode: 'G017',
        operator: '>',
        threshold: '95',
        description: 'GPU usage > 95%',
      },
      {
        agentKey: 'gpu_temp',
        gejalaKode: 'G018',
        operator: '>',
        threshold: '90',
        description: 'GPU temp > 90°C',
      },
      {
        agentKey: 'network_status',
        gejalaKode: 'G012',
        operator: '=',
        threshold: 'DISCONNECTED',
        description: 'Network disconnected',
      },
    ],
    skipDuplicates: true,
  });

  console.log('✅ Agent configs and mappings created');

  console.log('\n🎉 Database seeding completed!');
  console.log('\n📋 Default accounts:');
  console.log('   Admin    - admin@sistempakar.com / password123');
  console.log('   Teknisi  - teknisi@sistempakar.com / password123');
  console.log('   User     - user@sistempakar.com / password123');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });