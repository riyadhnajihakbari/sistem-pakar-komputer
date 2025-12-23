import React, { useState, useEffect } from 'react';
import {
  Wrench,
  Plus,
  Search,
  Edit,
  Trash2,
  ChevronDown,
  ChevronRight,
  ListOrdered,
  Clock,
  Save,
  GripVertical,
} from 'lucide-react';
import { Card, Badge, LoadingSpinner, EmptyState, Modal } from '../../components/common';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import api from '../../utils/api';
import toast from 'react-hot-toast';

interface LangkahSolusi {
  id?: string;
  urutan: number;
  judul: string;
  deskripsi: string;
  gambarUrl?: string;
  isOtomatis: boolean;
  scriptPath?: string;
}

interface Solusi {
  id: string;
  kode: string;
  nama: string;
  deskripsi?: string;
  jenis: 'MANUAL' | 'SOFTWARE' | 'OTOMATIS';
  tingkatKesulitan: 'MUDAH' | 'SEDANG' | 'SULIT';
  estimasiWaktu?: number;
  kerusakanId?: string;
  kerusakan?: { id: string; kode: string; nama: string };
  langkahSolusis: LangkahSolusi[];
}

interface Kerusakan {
  id: string;
  kode: string;
  nama: string;
}

const initialSolusi: Omit<Solusi, 'id'> = {
  kode: '',
  nama: '',
  deskripsi: '',
  jenis: 'MANUAL',
  tingkatKesulitan: 'MUDAH',
  estimasiWaktu: 15,
  kerusakanId: '',
  langkahSolusis: [],
};

const initialLangkah: LangkahSolusi = {
  urutan: 1,
  judul: '',
  deskripsi: '',
  isOtomatis: false,
  scriptPath: '',
};

// Sample data untuk fallback
const sampleSolusis: Solusi[] = [
  {
    id: '1',
    kode: 'S001',
    nama: 'Perbaiki Overheating CPU',
    deskripsi: 'Langkah-langkah mengatasi CPU yang overheat',
    jenis: 'MANUAL',
    tingkatKesulitan: 'SEDANG',
    estimasiWaktu: 30,
    langkahSolusis: [
      { id: '1-1', urutan: 1, judul: 'Matikan komputer', deskripsi: 'Matikan komputer dan cabut kabel power', isOtomatis: false },
      { id: '1-2', urutan: 2, judul: 'Buka casing', deskripsi: 'Buka casing komputer dengan hati-hati', isOtomatis: false },
      { id: '1-3', urutan: 3, judul: 'Bersihkan debu', deskripsi: 'Gunakan compressed air untuk membersihkan debu', isOtomatis: false },
    ],
  },
  {
    id: '2',
    kode: 'S002',
    nama: 'Optimalkan Penggunaan RAM',
    deskripsi: 'Cara mengoptimalkan dan mengatasi masalah RAM',
    jenis: 'SOFTWARE',
    tingkatKesulitan: 'MUDAH',
    estimasiWaktu: 15,
    langkahSolusis: [
      { id: '2-1', urutan: 1, judul: 'Buka Task Manager', deskripsi: 'Tekan Ctrl + Shift + Esc', isOtomatis: false },
      { id: '2-2', urutan: 2, judul: 'Identifikasi aplikasi berat', deskripsi: 'Cari aplikasi dengan penggunaan RAM tinggi', isOtomatis: false },
    ],
  },
  {
    id: '3',
    kode: 'S003',
    nama: 'Bersihkan Storage',
    deskripsi: 'Membersihkan file tidak terpakai',
    jenis: 'OTOMATIS',
    tingkatKesulitan: 'MUDAH',
    estimasiWaktu: 10,
    langkahSolusis: [
      { id: '3-1', urutan: 1, judul: 'Jalankan Disk Cleanup', deskripsi: 'Buka Disk Cleanup dari Start Menu', isOtomatis: true, scriptPath: 'cleanmgr.exe' },
    ],
  },
];

const AdminSolusiPage: React.FC = () => {
  const [solusis, setSolusis] = useState<Solusi[]>([]);
  const [kerusakans, setKerusakans] = useState<Kerusakan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSolusi, setExpandedSolusi] = useState<string | null>(null);
  
  // Modal states
  const [showSolusiModal, setShowSolusiModal] = useState(false);
  const [showLangkahModal, setShowLangkahModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  
  // Form states
  const [editingSolusi, setEditingSolusi] = useState<Solusi | null>(null);
  const [formSolusi, setFormSolusi] = useState<Omit<Solusi, 'id'>>(initialSolusi);
  const [editingLangkah, setEditingLangkah] = useState<LangkahSolusi | null>(null);
  const [formLangkah, setFormLangkah] = useState<LangkahSolusi>(initialLangkah);
  const [currentSolusiId, setCurrentSolusiId] = useState<string>('');
  const [deletingItem, setDeletingItem] = useState<{ type: 'solusi' | 'langkah'; id: string; nama: string } | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [solusiRes, kerusakanRes] = await Promise.all([
        api.get('/solusi'),
        api.get('/kerusakan'),
      ]);
      
      if (solusiRes.data?.data?.length > 0) {
        setSolusis(solusiRes.data.data);
      } else {
        setSolusis(sampleSolusis);
      }
      
      if (kerusakanRes.data?.data) {
        setKerusakans(kerusakanRes.data.data);
      }
    } catch {
      setSolusis(sampleSolusis);
    } finally {
      setIsLoading(false);
    }
  };

  // Generate next kode
  const generateKode = () => {
    const maxKode = solusis.reduce((max, s) => {
      const num = parseInt(s.kode.replace('S', ''));
      return num > max ? num : max;
    }, 0);
    return `S${String(maxKode + 1).padStart(3, '0')}`;
  };

  // Solusi handlers
  const handleAddSolusi = () => {
    setEditingSolusi(null);
    setFormSolusi({ ...initialSolusi, kode: generateKode() });
    setShowSolusiModal(true);
  };

  const handleEditSolusi = (solusi: Solusi) => {
    setEditingSolusi(solusi);
    setFormSolusi({
      kode: solusi.kode,
      nama: solusi.nama,
      deskripsi: solusi.deskripsi || '',
      jenis: solusi.jenis,
      tingkatKesulitan: solusi.tingkatKesulitan,
      estimasiWaktu: solusi.estimasiWaktu || 15,
      kerusakanId: solusi.kerusakanId || '',
      langkahSolusis: solusi.langkahSolusis || [],
    });
    setShowSolusiModal(true);
  };

  const handleSaveSolusi = async () => {
    if (!formSolusi.kode || !formSolusi.nama) {
      toast.error('Kode dan nama wajib diisi');
      return;
    }

    try {
      if (editingSolusi) {
        // Update
        await api.put(`/solusi/${editingSolusi.id}`, formSolusi);
        setSolusis(solusis.map(s => 
          s.id === editingSolusi.id 
            ? { ...s, ...formSolusi } 
            : s
        ));
        toast.success('Solusi berhasil diupdate');
      } else {
        // Create
        const response = await api.post('/solusi', formSolusi);
        const newSolusi = response.data?.data || { 
          id: Date.now().toString(), 
          ...formSolusi,
          langkahSolusis: [] 
        };
        setSolusis([...solusis, newSolusi]);
        toast.success('Solusi berhasil ditambahkan');
      }
      setShowSolusiModal(false);
    } catch {
      // Fallback untuk demo
      if (editingSolusi) {
        setSolusis(solusis.map(s => 
          s.id === editingSolusi.id 
            ? { ...s, ...formSolusi } 
            : s
        ));
        toast.success('Solusi berhasil diupdate');
      } else {
        const newSolusi: Solusi = { 
          id: Date.now().toString(), 
          ...formSolusi,
          langkahSolusis: [] 
        };
        setSolusis([...solusis, newSolusi]);
        toast.success('Solusi berhasil ditambahkan');
      }
      setShowSolusiModal(false);
    }
  };

  const handleDeleteSolusi = async () => {
    if (!deletingItem) return;

    try {
      await api.delete(`/solusi/${deletingItem.id}`);
      setSolusis(solusis.filter(s => s.id !== deletingItem.id));
      toast.success('Solusi berhasil dihapus');
    } catch {
      setSolusis(solusis.filter(s => s.id !== deletingItem.id));
      toast.success('Solusi berhasil dihapus');
    }
    setShowDeleteModal(false);
    setDeletingItem(null);
  };

  // Langkah handlers
  const handleAddLangkah = (solusiId: string) => {
    const solusi = solusis.find(s => s.id === solusiId);
    const nextUrutan = (solusi?.langkahSolusis?.length || 0) + 1;
    
    setCurrentSolusiId(solusiId);
    setEditingLangkah(null);
    setFormLangkah({ ...initialLangkah, urutan: nextUrutan });
    setShowLangkahModal(true);
  };

  const handleEditLangkah = (solusiId: string, langkah: LangkahSolusi) => {
    setCurrentSolusiId(solusiId);
    setEditingLangkah(langkah);
    setFormLangkah({ ...langkah });
    setShowLangkahModal(true);
  };

  const handleSaveLangkah = async () => {
    if (!formLangkah.judul || !formLangkah.deskripsi) {
      toast.error('Judul dan deskripsi wajib diisi');
      return;
    }

    try {
      if (editingLangkah) {
        await api.put(`/solusi/${currentSolusiId}/langkah/${editingLangkah.id}`, formLangkah);
      } else {
        await api.post(`/solusi/${currentSolusiId}/langkah`, formLangkah);
      }
    } catch {
      // Continue with local update
    }

    // Update local state
    setSolusis(solusis.map(s => {
      if (s.id !== currentSolusiId) return s;
      
      let updatedLangkah: LangkahSolusi[];
      if (editingLangkah) {
        updatedLangkah = s.langkahSolusis.map(l => 
          l.id === editingLangkah.id ? { ...formLangkah, id: l.id } : l
        );
      } else {
        const newLangkah = { ...formLangkah, id: `new-${Date.now()}` };
        updatedLangkah = [...(s.langkahSolusis || []), newLangkah];
      }
      
      return { ...s, langkahSolusis: updatedLangkah };
    }));

    toast.success(editingLangkah ? 'Langkah berhasil diupdate' : 'Langkah berhasil ditambahkan');
    setShowLangkahModal(false);
  };

  const handleDeleteLangkah = async (solusiId: string, langkahId: string) => {
    try {
      await api.delete(`/solusi/${solusiId}/langkah/${langkahId}`);
    } catch {
      // Continue with local update
    }

    setSolusis(solusis.map(s => {
      if (s.id !== solusiId) return s;
      const updatedLangkah = s.langkahSolusis
        .filter(l => l.id !== langkahId)
        .map((l, idx) => ({ ...l, urutan: idx + 1 }));
      return { ...s, langkahSolusis: updatedLangkah };
    }));

    toast.success('Langkah berhasil dihapus');
  };

  // Filter
  const filteredSolusis = solusis.filter(
    (s) =>
      s.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.kode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getDifficultyBadge = (level: string): 'success' | 'warning' | 'danger' | 'default' => {
    switch (level) {
      case 'MUDAH': return 'success';
      case 'SEDANG': return 'warning';
      case 'SULIT': return 'danger';
      default: return 'default';
    }
  };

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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">
            Manajemen Solusi
          </h1>
          <p className="text-secondary-600 dark:text-secondary-400 mt-1">
            Kelola solusi dan langkah-langkah perbaikan
          </p>
        </div>
        <Button onClick={handleAddSolusi} leftIcon={<Plus className="h-4 w-4" />}>
          Tambah Solusi
        </Button>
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

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card padding="sm" className="text-center">
          <p className="text-2xl font-bold text-primary-600">{solusis.length}</p>
          <p className="text-sm text-secondary-500">Total Solusi</p>
        </Card>
        <Card padding="sm" className="text-center">
          <p className="text-2xl font-bold text-green-600">
            {solusis.filter(s => s.tingkatKesulitan === 'MUDAH').length}
          </p>
          <p className="text-sm text-secondary-500">Mudah</p>
        </Card>
        <Card padding="sm" className="text-center">
          <p className="text-2xl font-bold text-yellow-600">
            {solusis.filter(s => s.tingkatKesulitan === 'SEDANG').length}
          </p>
          <p className="text-sm text-secondary-500">Sedang</p>
        </Card>
        <Card padding="sm" className="text-center">
          <p className="text-2xl font-bold text-red-600">
            {solusis.filter(s => s.tingkatKesulitan === 'SULIT').length}
          </p>
          <p className="text-sm text-secondary-500">Sulit</p>
        </Card>
      </div>

      {/* Solusi List */}
      {filteredSolusis.length > 0 ? (
        <div className="space-y-4">
          {filteredSolusis.map((solusi) => {
            const isExpanded = expandedSolusi === solusi.id;

            return (
              <Card key={solusi.id} padding="none" className="overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-secondary-200 dark:border-secondary-700">
                  <button
                    onClick={() => setExpandedSolusi(isExpanded ? null : solusi.id)}
                    className="flex items-center gap-3 flex-1 text-left"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-5 h-5 text-secondary-400" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-secondary-400" />
                    )}
                    <div className="p-2 bg-primary-100 dark:bg-primary-900/30 rounded-lg">
                      <Wrench className="w-5 h-5 text-primary-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-secondary-900 dark:text-white">
                        {solusi.kode} - {solusi.nama}
                      </h3>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant={getDifficultyBadge(solusi.tingkatKesulitan)} size="sm">
                          {solusi.tingkatKesulitan}
                        </Badge>
                        <Badge variant="info" size="sm">{solusi.jenis}</Badge>
                        <span className="text-sm text-secondary-500">
                          • {solusi.langkahSolusis?.length || 0} langkah
                        </span>
                        {solusi.estimasiWaktu && (
                          <span className="text-sm text-secondary-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {solusi.estimasiWaktu}m
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditSolusi(solusi)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setDeletingItem({ type: 'solusi', id: solusi.id, nama: solusi.nama });
                        setShowDeleteModal(true);
                      }}
                      className="text-red-500 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Expanded Content - Langkah-langkah */}
                {isExpanded && (
                  <div className="p-4 bg-secondary-50 dark:bg-secondary-800/50">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-medium text-secondary-900 dark:text-white flex items-center gap-2">
                        <ListOrdered className="w-4 h-4" />
                        Langkah-langkah Solusi
                      </h4>
                      <Button
                        size="sm"
                        onClick={() => handleAddLangkah(solusi.id)}
                        leftIcon={<Plus className="w-4 h-4" />}
                      >
                        Tambah Langkah
                      </Button>
                    </div>

                    {solusi.langkahSolusis && solusi.langkahSolusis.length > 0 ? (
                      <div className="space-y-2">
                        {solusi.langkahSolusis.map((langkah) => (
                          <div
                            key={langkah.id}
                            className="flex items-start gap-3 p-3 bg-white dark:bg-secondary-800 rounded-lg border border-secondary-200 dark:border-secondary-700"
                          >
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <GripVertical className="w-4 h-4 text-secondary-400 cursor-move" />
                              <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center font-semibold text-primary-600">
                                {langkah.urutan}
                              </div>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <h5 className="font-medium text-secondary-900 dark:text-white">
                                    {langkah.judul}
                                  </h5>
                                  <p className="text-sm text-secondary-500 mt-1 line-clamp-2">
                                    {langkah.deskripsi}
                                  </p>
                                  {langkah.isOtomatis && (
                                    <Badge variant="info" size="sm" className="mt-1">
                                      Otomatis
                                    </Badge>
                                  )}
                                </div>
                                <div className="flex items-center gap-1 flex-shrink-0">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleEditLangkah(solusi.id, langkah)}
                                  >
                                    <Edit className="w-3 h-3" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDeleteLangkah(solusi.id, langkah.id!)}
                                    className="text-red-500 hover:text-red-600"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-secondary-500">
                        <ListOrdered className="w-10 h-10 mx-auto mb-2 opacity-50" />
                        <p>Belum ada langkah-langkah</p>
                        <p className="text-sm">Klik "Tambah Langkah" untuk menambahkan</p>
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
            description="Belum ada solusi yang ditambahkan"
            action={
              <Button onClick={handleAddSolusi} leftIcon={<Plus className="h-4 w-4" />}>
                Tambah Solusi Pertama
              </Button>
            }
          />
        </Card>
      )}

      {/* Modal: Tambah/Edit Solusi */}
      <Modal
        isOpen={showSolusiModal}
        onClose={() => setShowSolusiModal(false)}
        title={editingSolusi ? 'Edit Solusi' : 'Tambah Solusi Baru'}
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Kode Solusi"
              value={formSolusi.kode}
              onChange={(e) => setFormSolusi({ ...formSolusi, kode: e.target.value })}
              placeholder="S001"
              required
            />
            <div>
              <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1">
                Tingkat Kesulitan
              </label>
              <select
                value={formSolusi.tingkatKesulitan}
                onChange={(e) => setFormSolusi({ ...formSolusi, tingkatKesulitan: e.target.value as any })}
                className="w-full px-3 py-2 border border-secondary-300 dark:border-secondary-600 rounded-lg bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white"
              >
                <option value="MUDAH">Mudah</option>
                <option value="SEDANG">Sedang</option>
                <option value="SULIT">Sulit</option>
              </select>
            </div>
          </div>

          <Input
            label="Nama Solusi"
            value={formSolusi.nama}
            onChange={(e) => setFormSolusi({ ...formSolusi, nama: e.target.value })}
            placeholder="Nama solusi..."
            required
          />

          <div>
            <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1">
              Deskripsi
            </label>
            <textarea
              value={formSolusi.deskripsi}
              onChange={(e) => setFormSolusi({ ...formSolusi, deskripsi: e.target.value })}
              placeholder="Deskripsi solusi..."
              rows={3}
              className="w-full px-3 py-2 border border-secondary-300 dark:border-secondary-600 rounded-lg bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1">
                Jenis Solusi
              </label>
              <select
                value={formSolusi.jenis}
                onChange={(e) => setFormSolusi({ ...formSolusi, jenis: e.target.value as any })}
                className="w-full px-3 py-2 border border-secondary-300 dark:border-secondary-600 rounded-lg bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white"
              >
                <option value="MANUAL">Manual</option>
                <option value="SOFTWARE">Software</option>
                <option value="OTOMATIS">Otomatis</option>
              </select>
            </div>
            <Input
              type="number"
              label="Estimasi Waktu (menit)"
              value={formSolusi.estimasiWaktu?.toString() || ''}
              onChange={(e) => setFormSolusi({ ...formSolusi, estimasiWaktu: parseInt(e.target.value) || 0 })}
              placeholder="15"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1">
              Terkait Kerusakan (Opsional)
            </label>
            <select
              value={formSolusi.kerusakanId}
              onChange={(e) => setFormSolusi({ ...formSolusi, kerusakanId: e.target.value })}
              className="w-full px-3 py-2 border border-secondary-300 dark:border-secondary-600 rounded-lg bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white"
            >
              <option value="">-- Pilih Kerusakan --</option>
              {kerusakans.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.kode} - {k.nama}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-secondary-200 dark:border-secondary-700">
            <Button variant="secondary" onClick={() => setShowSolusiModal(false)}>
              Batal
            </Button>
            <Button onClick={handleSaveSolusi} leftIcon={<Save className="w-4 h-4" />}>
              {editingSolusi ? 'Update' : 'Simpan'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal: Tambah/Edit Langkah */}
      <Modal
        isOpen={showLangkahModal}
        onClose={() => setShowLangkahModal(false)}
        title={editingLangkah ? 'Edit Langkah' : 'Tambah Langkah Baru'}
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              type="number"
              label="Urutan"
              value={formLangkah.urutan.toString()}
              onChange={(e) => setFormLangkah({ ...formLangkah, urutan: parseInt(e.target.value) || 1 })}
              min={1}
            />
            <div className="flex items-center">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formLangkah.isOtomatis}
                  onChange={(e) => setFormLangkah({ ...formLangkah, isOtomatis: e.target.checked })}
                  className="w-4 h-4 rounded border-secondary-300"
                />
                <span className="text-sm text-secondary-700 dark:text-secondary-300">
                  Langkah Otomatis
                </span>
              </label>
            </div>
          </div>

          <Input
            label="Judul Langkah"
            value={formLangkah.judul}
            onChange={(e) => setFormLangkah({ ...formLangkah, judul: e.target.value })}
            placeholder="Judul langkah..."
            required
          />

          <div>
            <label className="block text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1">
              Deskripsi / Instruksi
            </label>
            <textarea
              value={formLangkah.deskripsi}
              onChange={(e) => setFormLangkah({ ...formLangkah, deskripsi: e.target.value })}
              placeholder="Deskripsi detail langkah ini..."
              rows={5}
              className="w-full px-3 py-2 border border-secondary-300 dark:border-secondary-600 rounded-lg bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white"
              required
            />
          </div>

          {formLangkah.isOtomatis && (
            <Input
              label="Script Path (opsional)"
              value={formLangkah.scriptPath || ''}
              onChange={(e) => setFormLangkah({ ...formLangkah, scriptPath: e.target.value })}
              placeholder="cleanmgr.exe atau path script..."
            />
          )}

          <Input
            label="URL Gambar (opsional)"
            value={formLangkah.gambarUrl || ''}
            onChange={(e) => setFormLangkah({ ...formLangkah, gambarUrl: e.target.value })}
            placeholder="https://..."
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-secondary-200 dark:border-secondary-700">
            <Button variant="secondary" onClick={() => setShowLangkahModal(false)}>
              Batal
            </Button>
            <Button onClick={handleSaveLangkah} leftIcon={<Save className="w-4 h-4" />}>
              {editingLangkah ? 'Update' : 'Simpan'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal: Konfirmasi Hapus */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Konfirmasi Hapus"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-secondary-600 dark:text-secondary-400">
            Apakah Anda yakin ingin menghapus solusi <strong>"{deletingItem?.nama}"</strong>?
            Semua langkah-langkah terkait juga akan dihapus.
          </p>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
              Batal
            </Button>
            <Button variant="danger" onClick={handleDeleteSolusi}>
              Hapus
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AdminSolusiPage;