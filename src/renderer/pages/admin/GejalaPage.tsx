import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Filter,
  AlertTriangle,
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

interface Gejala {
  id: string;
  kode: string;
  nama: string;
  deskripsi: string;
  bobot: number;
  isFromAgent: boolean;
  agentKey: string | null;
  threshold: number | null;
  kategori: Kategori;
  createdAt: string;
}

interface GejalaForm {
  kode: string;
  nama: string;
  deskripsi: string;
  bobot: number;
  kategoriId: string;
  isFromAgent: boolean;
  agentKey: string;
  threshold: number;
}

const initialForm: GejalaForm = {
  kode: '',
  nama: '',
  deskripsi: '',
  bobot: 1,
  kategoriId: '',
  isFromAgent: false,
  agentKey: '',
  threshold: 0,
};

const GejalaPage: React.FC = () => {
  const [gejalas, setGejalas] = useState<Gejala[]>([]);
  const [kategoris, setKategoris] = useState<Kategori[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKategori, setSelectedKategori] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Modal states
  const [showFormModal, setShowFormModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingGejala, setEditingGejala] = useState<Gejala | null>(null);
  const [deletingGejala, setDeletingGejala] = useState<Gejala | null>(null);
  const [form, setForm] = useState<GejalaForm>(initialForm);
  const [errors, setErrors] = useState<Partial<GejalaForm>>({});

  useEffect(() => {
    loadKategoris();
  }, []);

  useEffect(() => {
    loadGejalas();
  }, [page, searchQuery, selectedKategori]);

  const loadKategoris = async () => {
    try {
      const response = await api.get('/gejala/kategori/list');
      setKategoris(response.data.data || []);
    } catch (error) {
      console.error('Failed to load kategoris:', error);
    }
  };

  const loadGejalas = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
      });
      if (searchQuery) params.append('search', searchQuery);
      if (selectedKategori) params.append('kategoriId', selectedKategori);

      const response = await api.get(`/gejala?${params}`);
      setGejalas(response.data.data || []);
      setTotalPages(response.data.pagination?.totalPages || 1);
      setTotal(response.data.pagination?.total || 0);
    } catch (error) {
      console.error('Failed to load gejalas:', error);
      toast.error('Gagal memuat data gejala');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingGejala(null);
    setForm(initialForm);
    setErrors({});
    setShowFormModal(true);
  };

  const handleOpenEdit = (gejala: Gejala) => {
    setEditingGejala(gejala);
    setForm({
      kode: gejala.kode,
      nama: gejala.nama,
      deskripsi: gejala.deskripsi || '',
      bobot: gejala.bobot,
      kategoriId: gejala.kategori.id,
      isFromAgent: gejala.isFromAgent,
      agentKey: gejala.agentKey || '',
      threshold: gejala.threshold || 0,
    });
    setErrors({});
    setShowFormModal(true);
  };

  const handleOpenDelete = (gejala: Gejala) => {
    setDeletingGejala(gejala);
    setShowDeleteModal(true);
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<GejalaForm> = {};

    if (!form.kode.trim()) newErrors.kode = 'Kode harus diisi';
    if (!form.nama.trim()) newErrors.nama = 'Nama harus diisi';
    if (!form.kategoriId) newErrors.kategoriId = 'Kategori harus dipilih';
    if (form.bobot < 0 || form.bobot > 1) newErrors.bobot = 'Bobot harus antara 0-1' as any;

    if (form.isFromAgent && !form.agentKey.trim()) {
      newErrors.agentKey = 'Agent Key harus diisi jika dari agent';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      if (editingGejala) {
        await api.put(`/gejala/${editingGejala.id}`, form);
        toast.success('Gejala berhasil diupdate');
      } else {
        await api.post('/gejala', form);
        toast.success('Gejala berhasil ditambahkan');
      }
      setShowFormModal(false);
      loadGejalas();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal menyimpan gejala');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingGejala) return;

    setIsSubmitting(true);
    try {
      await api.delete(`/gejala/${deletingGejala.id}`);
      toast.success('Gejala berhasil dihapus');
      setShowDeleteModal(false);
      setDeletingGejala(null);
      loadGejalas();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal menghapus gejala');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">
            Manajemen Gejala
          </h1>
          <p className="text-secondary-600 dark:text-secondary-400 mt-1">
            Kelola data gejala untuk sistem pakar ({total} data)
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={handleOpenCreate}>
          Tambah Gejala
        </Button>
      </div>

      {/* Filters */}
      <Card padding="sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input
              placeholder="Cari kode atau nama gejala..."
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
        </div>
      </Card>

      {/* Table */}
      <Card padding="none">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : gejalas.length === 0 ? (
          <EmptyState
            icon={<AlertTriangle className="h-12 w-12" />}
            title="Tidak ada data gejala"
            description="Belum ada gejala yang ditambahkan atau sesuai filter"
            action={
              <Button onClick={handleOpenCreate} leftIcon={<Plus className="h-4 w-4" />}>
                Tambah Gejala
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
                    Nama Gejala
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">
                    Kategori
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">
                    Bobot
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">
                    Sumber
                  </th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-100 dark:divide-secondary-700">
                {gejalas.map((gejala) => (
                  <tr
                    key={gejala.id}
                    className="hover:bg-secondary-50 dark:hover:bg-secondary-700/30"
                  >
                    <td className="py-3 px-4">
                      <span className="font-mono text-sm text-primary-600 dark:text-primary-400">
                        {gejala.kode}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div>
                        <p className="text-sm font-medium text-secondary-900 dark:text-white">
                          {gejala.nama}
                        </p>
                        {gejala.deskripsi && (
                          <p className="text-xs text-secondary-500 truncate max-w-xs">
                            {gejala.deskripsi}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="default" size="sm">
                        {gejala.kategori.nama}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-sm text-secondary-600 dark:text-secondary-400">
                        {gejala.bobot}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {gejala.isFromAgent ? (
                        <Badge variant="info" size="sm">
                          Agent: {gejala.agentKey}
                        </Badge>
                      ) : (
                        <Badge variant="default" size="sm">
                          Manual
                        </Badge>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleOpenEdit(gejala)}
                          className="p-1.5 rounded-lg text-secondary-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleOpenDelete(gejala)}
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
        title={editingGejala ? 'Edit Gejala' : 'Tambah Gejala'}
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Kode Gejala"
              placeholder="G001"
              value={form.kode}
              onChange={(e) => setForm({ ...form, kode: e.target.value.toUpperCase() })}
              error={errors.kode}
              disabled={!!editingGejala}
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
          </div>

          <Input
            label="Nama Gejala"
            placeholder="Masukkan nama gejala"
            value={form.nama}
            onChange={(e) => setForm({ ...form, nama: e.target.value })}
            error={errors.nama}
          />

          <div>
            <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5 block">
              Deskripsi
            </label>
            <textarea
              value={form.deskripsi}
              onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
              placeholder="Deskripsi gejala (opsional)"
              className="w-full px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none h-20"
            />
          </div>

          <Input
            label="Bobot (0-1)"
            type="number"
            step="0.1"
            min="0"
            max="1"
            value={form.bobot}
            onChange={(e) => setForm({ ...form, bobot: parseFloat(e.target.value) || 0 })}
            error={errors.bobot as any}
          />

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isFromAgent"
              checked={form.isFromAgent}
              onChange={(e) => setForm({ ...form, isFromAgent: e.target.checked })}
              className="w-4 h-4 rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
            />
            <label
              htmlFor="isFromAgent"
              className="text-sm text-secondary-700 dark:text-secondary-300"
            >
              Gejala dapat dideteksi oleh Agent
            </label>
          </div>

          {form.isFromAgent && (
            <div className="grid grid-cols-2 gap-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <Input
                label="Agent Key"
                placeholder="cpu_temp, ram_usage, etc"
                value={form.agentKey}
                onChange={(e) => setForm({ ...form, agentKey: e.target.value })}
                error={errors.agentKey}
              />
              <Input
                label="Threshold"
                type="number"
                placeholder="70"
                value={form.threshold}
                onChange={(e) => setForm({ ...form, threshold: parseFloat(e.target.value) || 0 })}
                helperText="Nilai minimum untuk trigger gejala"
              />
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <Button variant="ghost" onClick={() => setShowFormModal(false)} fullWidth>
              Batal
            </Button>
            <Button onClick={handleSubmit} isLoading={isSubmitting} fullWidth>
              {editingGejala ? 'Update' : 'Simpan'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Hapus Gejala"
        size="sm"
      >
        <div className="space-y-4">
          <Alert variant="danger">
            Apakah Anda yakin ingin menghapus gejala{' '}
            <strong>{deletingGejala?.nama}</strong>? Tindakan ini tidak dapat dibatalkan.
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
    </div>
  );
};

export default GejalaPage;
