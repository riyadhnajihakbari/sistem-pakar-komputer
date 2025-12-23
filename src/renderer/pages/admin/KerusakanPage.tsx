import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Eye,
} from 'lucide-react';
import { Card, Badge, Modal, LoadingSpinner, EmptyState, Alert } from '../../components/common';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import api from '../../utils/api';
import toast from 'react-hot-toast';

interface Kategori {
  id: string;
  nama: string;
}

interface Kerusakan {
  id: string;
  kode: string;
  nama: string;
  deskripsi: string;
  severity: string;
  penyebab: string;
  dampak: string;
  kategori: Kategori;
  _count?: {
    ruleForwards: number;
    solusiKerusakans: number;
  };
}

interface KerusakanForm {
  kode: string;
  nama: string;
  deskripsi: string;
  severity: string;
  penyebab: string;
  dampak: string;
  kategoriId: string;
}

const initialForm: KerusakanForm = {
  kode: '',
  nama: '',
  deskripsi: '',
  severity: 'SEDANG',
  penyebab: '',
  dampak: '',
  kategoriId: '',
};

const severityOptions = [
  { value: 'RENDAH', label: 'Rendah', color: 'success' },
  { value: 'SEDANG', label: 'Sedang', color: 'info' },
  { value: 'TINGGI', label: 'Tinggi', color: 'warning' },
  { value: 'KRITIS', label: 'Kritis', color: 'danger' },
];

const KerusakanPage: React.FC = () => {
  const [kerusakans, setKerusakans] = useState<Kerusakan[]>([]);
  const [kategoris, setKategoris] = useState<Kategori[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKategori, setSelectedKategori] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Modal states
  const [showFormModal, setShowFormModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingKerusakan, setEditingKerusakan] = useState<Kerusakan | null>(null);
  const [deletingKerusakan, setDeletingKerusakan] = useState<Kerusakan | null>(null);
  const [viewingKerusakan, setViewingKerusakan] = useState<Kerusakan | null>(null);
  const [form, setForm] = useState<KerusakanForm>(initialForm);
  const [errors, setErrors] = useState<Partial<KerusakanForm>>({});

  useEffect(() => {
    loadKategoris();
  }, []);

  useEffect(() => {
    loadKerusakans();
  }, [page, searchQuery, selectedKategori, selectedSeverity]);

  const loadKategoris = async () => {
    try {
      const response = await api.get('/gejala/kategori/list');
      setKategoris(response.data.data || []);
    } catch (error) {
      console.error('Failed to load kategoris:', error);
    }
  };

  const loadKerusakans = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
      });
      if (searchQuery) params.append('search', searchQuery);
      if (selectedKategori) params.append('kategoriId', selectedKategori);
      if (selectedSeverity) params.append('severity', selectedSeverity);

      const response = await api.get(`/kerusakan?${params}`);
      setKerusakans(response.data.data || []);
      setTotalPages(response.data.pagination?.totalPages || 1);
      setTotal(response.data.pagination?.total || 0);
    } catch (error) {
      console.error('Failed to load kerusakans:', error);
      toast.error('Gagal memuat data kerusakan');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingKerusakan(null);
    setForm(initialForm);
    setErrors({});
    setShowFormModal(true);
  };

  const handleOpenEdit = (kerusakan: Kerusakan) => {
    setEditingKerusakan(kerusakan);
    setForm({
      kode: kerusakan.kode,
      nama: kerusakan.nama,
      deskripsi: kerusakan.deskripsi || '',
      severity: kerusakan.severity,
      penyebab: kerusakan.penyebab || '',
      dampak: kerusakan.dampak || '',
      kategoriId: kerusakan.kategori.id,
    });
    setErrors({});
    setShowFormModal(true);
  };

  const handleOpenDelete = (kerusakan: Kerusakan) => {
    setDeletingKerusakan(kerusakan);
    setShowDeleteModal(true);
  };

  const handleOpenDetail = async (kerusakan: Kerusakan) => {
    try {
      const response = await api.get(`/kerusakan/${kerusakan.id}`);
      setViewingKerusakan(response.data.data);
      setShowDetailModal(true);
    } catch (error) {
      toast.error('Gagal memuat detail kerusakan');
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<KerusakanForm> = {};

    if (!form.kode.trim()) newErrors.kode = 'Kode harus diisi';
    if (!form.nama.trim()) newErrors.nama = 'Nama harus diisi';
    if (!form.kategoriId) newErrors.kategoriId = 'Kategori harus dipilih';
    if (!form.severity) newErrors.severity = 'Severity harus dipilih';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      if (editingKerusakan) {
        await api.put(`/kerusakan/${editingKerusakan.id}`, form);
        toast.success('Kerusakan berhasil diupdate');
      } else {
        await api.post('/kerusakan', form);
        toast.success('Kerusakan berhasil ditambahkan');
      }
      setShowFormModal(false);
      loadKerusakans();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal menyimpan kerusakan');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingKerusakan) return;

    setIsSubmitting(true);
    try {
      await api.delete(`/kerusakan/${deletingKerusakan.id}`);
      toast.success('Kerusakan berhasil dihapus');
      setShowDeleteModal(false);
      setDeletingKerusakan(null);
      loadKerusakans();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal menghapus kerusakan');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getSeverityBadge = (severity: string) => {
    const option = severityOptions.find((o) => o.value === severity);
    return (
      <Badge variant={option?.color as any} size="sm">
        {option?.label || severity}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">
            Manajemen Kerusakan
          </h1>
          <p className="text-secondary-600 dark:text-secondary-400 mt-1">
            Kelola data kerusakan untuk sistem pakar ({total} data)
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={handleOpenCreate}>
          Tambah Kerusakan
        </Button>
      </div>

      {/* Filters */}
      <Card padding="sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input
              placeholder="Cari kode atau nama kerusakan..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              leftIcon={<Search className="h-5 w-5" />}
            />
          </div>
          <select
            value={selectedKategori}
            onChange={(e) => {
              setSelectedKategori(e.target.value);
              setPage(1);
            }}
            className="px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">Semua Kategori</option>
            {kategoris.map((kat) => (
              <option key={kat.id} value={kat.id}>
                {kat.nama}
              </option>
            ))}
          </select>
          <select
            value={selectedSeverity}
            onChange={(e) => {
              setSelectedSeverity(e.target.value);
              setPage(1);
            }}
            className="px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">Semua Severity</option>
            {severityOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {/* Table */}
      <Card padding="none">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : kerusakans.length === 0 ? (
          <EmptyState
            icon={<AlertTriangle className="h-12 w-12" />}
            title="Tidak ada data kerusakan"
            description="Belum ada kerusakan yang ditambahkan atau sesuai filter"
            action={
              <Button onClick={handleOpenCreate} leftIcon={<Plus className="h-4 w-4" />}>
                Tambah Kerusakan
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-secondary-50 dark:bg-secondary-700/50">
                <tr>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">
                    Kode
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">
                    Nama Kerusakan
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">
                    Kategori
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">
                    Severity
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">
                    Rule / Solusi
                  </th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-100 dark:divide-secondary-700">
                {kerusakans.map((kerusakan) => (
                  <tr
                    key={kerusakan.id}
                    className="hover:bg-secondary-50 dark:hover:bg-secondary-700/30"
                  >
                    <td className="py-3 px-4">
                      <span className="font-mono text-sm text-primary-600 dark:text-primary-400">
                        {kerusakan.kode}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div>
                        <p className="text-sm font-medium text-secondary-900 dark:text-white">
                          {kerusakan.nama}
                        </p>
                        {kerusakan.deskripsi && (
                          <p className="text-xs text-secondary-500 truncate max-w-xs">
                            {kerusakan.deskripsi}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="default" size="sm">
                        {kerusakan.kategori.nama}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">{getSeverityBadge(kerusakan.severity)}</td>
                    <td className="py-3 px-4">
                      <div className="flex gap-2">
                        <Badge variant="info" size="sm">
                          {kerusakan._count?.ruleForwards || 0} Rule
                        </Badge>
                        <Badge variant="success" size="sm">
                          {kerusakan._count?.solusiKerusakans || 0} Solusi
                        </Badge>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleOpenDetail(kerusakan)}
                          className="p-1.5 rounded-lg text-secondary-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                          title="Detail"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(kerusakan)}
                          className="p-1.5 rounded-lg text-secondary-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleOpenDelete(kerusakan)}
                          className="p-1.5 rounded-lg text-secondary-500 hover:text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-900/20 transition-colors"
                          title="Hapus"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-secondary-200 dark:border-secondary-700">
            <p className="text-sm text-secondary-600 dark:text-secondary-400">
              Halaman {page} dari {totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(page - 1)}
                disabled={page <= 1}
                leftIcon={<ChevronLeft className="h-4 w-4" />}
              >
                Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(page + 1)}
                disabled={page >= totalPages}
                rightIcon={<ChevronRight className="h-4 w-4" />}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Form Modal */}
      <Modal
        isOpen={showFormModal}
        onClose={() => setShowFormModal(false)}
        title={editingKerusakan ? 'Edit Kerusakan' : 'Tambah Kerusakan'}
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Kode Kerusakan"
              placeholder="K001"
              value={form.kode}
              onChange={(e) => setForm({ ...form, kode: e.target.value.toUpperCase() })}
              error={errors.kode}
              disabled={!!editingKerusakan}
            />
            <div>
              <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5 block">
                Severity <span className="text-danger-500">*</span>
              </label>
              <select
                value={form.severity}
                onChange={(e) => setForm({ ...form, severity: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                {severityOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Input
            label="Nama Kerusakan"
            placeholder="Masukkan nama kerusakan"
            value={form.nama}
            onChange={(e) => setForm({ ...form, nama: e.target.value })}
            error={errors.nama}
          />

          <div>
            <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5 block">
              Kategori <span className="text-danger-500">*</span>
            </label>
            <select
              value={form.kategoriId}
              onChange={(e) => setForm({ ...form, kategoriId: e.target.value })}
              className="w-full px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Pilih Kategori</option>
              {kategoris.map((kat) => (
                <option key={kat.id} value={kat.id}>
                  {kat.nama}
                </option>
              ))}
            </select>
            {errors.kategoriId && (
              <p className="text-sm text-danger-500 mt-1">{errors.kategoriId}</p>
            )}
          </div>

          <div>
            <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5 block">
              Deskripsi
            </label>
            <textarea
              value={form.deskripsi}
              onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
              placeholder="Deskripsi kerusakan"
              className="w-full px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none h-20"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5 block">
              Penyebab
            </label>
            <textarea
              value={form.penyebab}
              onChange={(e) => setForm({ ...form, penyebab: e.target.value })}
              placeholder="Penyebab terjadinya kerusakan"
              className="w-full px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none h-20"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5 block">
              Dampak
            </label>
            <textarea
              value={form.dampak}
              onChange={(e) => setForm({ ...form, dampak: e.target.value })}
              placeholder="Dampak jika kerusakan tidak ditangani"
              className="w-full px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none h-20"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button variant="ghost" onClick={() => setShowFormModal(false)} fullWidth>
              Batal
            </Button>
            <Button onClick={handleSubmit} isLoading={isSubmitting} fullWidth>
              {editingKerusakan ? 'Update' : 'Simpan'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Hapus Kerusakan"
        size="sm"
      >
        <div className="space-y-4">
          <Alert variant="danger">
            Apakah Anda yakin ingin menghapus kerusakan{' '}
            <strong>{deletingKerusakan?.nama}</strong>? Tindakan ini tidak dapat dibatalkan.
          </Alert>

          <div className="flex gap-3">
            <Button variant="ghost" onClick={() => setShowDeleteModal(false)} fullWidth>
              Batal
            </Button>
            <Button variant="danger" onClick={handleDelete} isLoading={isSubmitting} fullWidth>
              Hapus
            </Button>
          </div>
        </div>
      </Modal>

      {/* Detail Modal */}
      <Modal
        isOpen={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        title="Detail Kerusakan"
        size="lg"
      >
        {viewingKerusakan && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-secondary-500 dark:text-secondary-400">Kode</p>
                <p className="font-mono text-primary-600">{viewingKerusakan.kode}</p>
              </div>
              <div>
                <p className="text-sm text-secondary-500 dark:text-secondary-400">Severity</p>
                {getSeverityBadge(viewingKerusakan.severity)}
              </div>
            </div>

            <div>
              <p className="text-sm text-secondary-500 dark:text-secondary-400">Nama</p>
              <p className="font-medium text-secondary-900 dark:text-white">
                {viewingKerusakan.nama}
              </p>
            </div>

            <div>
              <p className="text-sm text-secondary-500 dark:text-secondary-400">Kategori</p>
              <Badge>{viewingKerusakan.kategori.nama}</Badge>
            </div>

            {viewingKerusakan.deskripsi && (
              <div>
                <p className="text-sm text-secondary-500 dark:text-secondary-400">Deskripsi</p>
                <p className="text-secondary-700 dark:text-secondary-300">
                  {viewingKerusakan.deskripsi}
                </p>
              </div>
            )}

            {viewingKerusakan.penyebab && (
              <div>
                <p className="text-sm text-secondary-500 dark:text-secondary-400">Penyebab</p>
                <p className="text-secondary-700 dark:text-secondary-300">
                  {viewingKerusakan.penyebab}
                </p>
              </div>
            )}

            {viewingKerusakan.dampak && (
              <div>
                <p className="text-sm text-secondary-500 dark:text-secondary-400">Dampak</p>
                <p className="text-secondary-700 dark:text-secondary-300">
                  {viewingKerusakan.dampak}
                </p>
              </div>
            )}

            <div className="flex gap-3 pt-4">
              <Button variant="ghost" onClick={() => setShowDetailModal(false)} fullWidth>
                Tutup
              </Button>
              <Button
                onClick={() => {
                  setShowDetailModal(false);
                  handleOpenEdit(viewingKerusakan);
                }}
                fullWidth
              >
                Edit
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default KerusakanPage;
