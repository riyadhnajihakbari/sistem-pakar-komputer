import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  ToggleLeft,
  ToggleRight,
  GitBranch,
} from 'lucide-react';
import { Card, Badge, Modal, LoadingSpinner, EmptyState, Alert } from '../../components/common';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import api from '../../utils/api';
import toast from 'react-hot-toast';

interface Gejala {
  id: string;
  kode: string;
  nama: string;
}

interface Kerusakan {
  id: string;
  kode: string;
  nama: string;
}

interface GejalaItem {
  gejalaId: string;
  cfPakar: number;
  urutan: number;
  gejala?: Gejala;
}

interface RuleForward {
  id: string;
  kode: string;
  nama: string;
  deskripsi: string;
  operator: string;
  minCF: number;
  isActive: boolean;
  kerusakan: Kerusakan;
  gejalaItems: GejalaItem[];
  createdAt: string;
}

interface RuleForm {
  kode: string;
  nama: string;
  deskripsi: string;
  operator: string;
  minCF: number;
  kerusakanId: string;
  gejalaItems: GejalaItem[];
}

const initialForm: RuleForm = {
  kode: '',
  nama: '',
  deskripsi: '',
  operator: 'AND',
  minCF: 0.5,
  kerusakanId: '',
  gejalaItems: [],
};

const RuleForwardPage: React.FC = () => {
  const [rules, setRules] = useState<RuleForward[]>([]);
  const [gejalas, setGejalas] = useState<Gejala[]>([]);
  const [kerusakans, setKerusakans] = useState<Kerusakan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Modal states
  const [showFormModal, setShowFormModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingRule, setEditingRule] = useState<RuleForward | null>(null);
  const [deletingRule, setDeletingRule] = useState<RuleForward | null>(null);
  const [form, setForm] = useState<RuleForm>(initialForm);
  const [errors, setErrors] = useState<Partial<RuleForm>>({});

  useEffect(() => {
    loadMasterData();
  }, []);

  useEffect(() => {
    loadRules();
  }, [page, searchQuery]);

  const loadMasterData = async () => {
    try {
      const [gejalaRes, kerusakanRes] = await Promise.all([
        api.get('/gejala?limit=100'),
        api.get('/kerusakan?limit=100'),
      ]);
      setGejalas(gejalaRes.data.data || []);
      setKerusakans(kerusakanRes.data.data || []);
    } catch (error) {
      console.error('Failed to load master data:', error);
    }
  };

  const loadRules = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
      });
      if (searchQuery) params.append('search', searchQuery);

      const response = await api.get(`/rules/forward?${params}`);
      setRules(response.data.data || []);
      setTotalPages(response.data.pagination?.totalPages || 1);
      setTotal(response.data.pagination?.total || 0);
    } catch (error) {
      console.error('Failed to load rules:', error);
      toast.error('Gagal memuat data rule');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingRule(null);
    setForm(initialForm);
    setErrors({});
    setShowFormModal(true);
  };

  const handleOpenEdit = (rule: RuleForward) => {
    setEditingRule(rule);
    setForm({
      kode: rule.kode,
      nama: rule.nama,
      deskripsi: rule.deskripsi || '',
      operator: rule.operator,
      minCF: rule.minCF,
      kerusakanId: rule.kerusakan.id,
      gejalaItems: rule.gejalaItems.map((item) => ({
        gejalaId: item.gejalaId,
        cfPakar: item.cfPakar,
        urutan: item.urutan,
      })),
    });
    setErrors({});
    setShowFormModal(true);
  };

  const handleOpenDelete = (rule: RuleForward) => {
    setDeletingRule(rule);
    setShowDeleteModal(true);
  };

  const handleToggleActive = async (rule: RuleForward) => {
    try {
      await api.patch(`/rules/forward/${rule.id}/toggle`);
      toast.success(`Rule ${rule.isActive ? 'dinonaktifkan' : 'diaktifkan'}`);
      loadRules();
    } catch (error) {
      toast.error('Gagal mengubah status rule');
    }
  };

  const addGejalaItem = () => {
    setForm({
      ...form,
      gejalaItems: [
        ...form.gejalaItems,
        { gejalaId: '', cfPakar: 0.8, urutan: form.gejalaItems.length + 1 },
      ],
    });
  };

  const removeGejalaItem = (index: number) => {
    const newItems = form.gejalaItems.filter((_, i) => i !== index);
    setForm({
      ...form,
      gejalaItems: newItems.map((item, i) => ({ ...item, urutan: i + 1 })),
    });
  };

  const updateGejalaItem = (index: number, field: keyof GejalaItem, value: any) => {
    const newItems = [...form.gejalaItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setForm({ ...form, gejalaItems: newItems });
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<RuleForm> = {};

    if (!form.kode.trim()) newErrors.kode = 'Kode harus diisi';
    if (!form.nama.trim()) newErrors.nama = 'Nama harus diisi';
    if (!form.kerusakanId) newErrors.kerusakanId = 'Kerusakan harus dipilih';
    if (form.gejalaItems.length === 0) {
      newErrors.gejalaItems = 'Minimal 1 gejala harus ditambahkan' as any;
    }
    if (form.gejalaItems.some((item) => !item.gejalaId)) {
      newErrors.gejalaItems = 'Semua gejala harus dipilih' as any;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      if (editingRule) {
        await api.put(`/rules/forward/${editingRule.id}`, form);
        toast.success('Rule berhasil diupdate');
      } else {
        await api.post('/rules/forward', form);
        toast.success('Rule berhasil ditambahkan');
      }
      setShowFormModal(false);
      loadRules();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal menyimpan rule');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingRule) return;

    setIsSubmitting(true);
    try {
      await api.delete(`/rules/forward/${deletingRule.id}`);
      toast.success('Rule berhasil dihapus');
      setShowDeleteModal(false);
      setDeletingRule(null);
      loadRules();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal menghapus rule');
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
            Aturan Forward Chaining
          </h1>
          <p className="text-secondary-600 dark:text-secondary-400 mt-1">
            Kelola aturan IF-THEN untuk inferensi ({total} rule)
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={handleOpenCreate}>
          Tambah Rule
        </Button>
      </div>

      {/* Info */}
      <Alert variant="info" title="Tentang Forward Chaining">
        Aturan Forward Chaining menentukan hubungan antara gejala dan kerusakan. Format: IF
        (Gejala1 AND/OR Gejala2...) THEN Kerusakan dengan nilai CF pakar.
      </Alert>

      {/* Filters */}
      <Card padding="sm">
        <Input
          placeholder="Cari kode atau nama rule..."
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setPage(1);
          }}
          leftIcon={<Search className="h-5 w-5" />}
        />
      </Card>

      {/* Table */}
      <Card padding="none">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : rules.length === 0 ? (
          <EmptyState
            icon={<GitBranch className="h-12 w-12" />}
            title="Tidak ada rule"
            description="Belum ada rule forward chaining yang ditambahkan"
            action={
              <Button onClick={handleOpenCreate} leftIcon={<Plus className="h-4 w-4" />}>
                Tambah Rule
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
                    Rule
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">
                    Kerusakan
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">
                    Min CF
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">
                    Status
                  </th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-100 dark:divide-secondary-700">
                {rules.map((rule) => (
                  <tr
                    key={rule.id}
                    className="hover:bg-secondary-50 dark:hover:bg-secondary-700/30"
                  >
                    <td className="py-3 px-4">
                      <span className="font-mono text-sm text-primary-600 dark:text-primary-400">
                        {rule.kode}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div>
                        <p className="text-sm font-medium text-secondary-900 dark:text-white">
                          {rule.nama}
                        </p>
                        <p className="text-xs text-secondary-500 mt-1">
                          IF{' '}
                          {rule.gejalaItems
                            .map((item) => item.gejala?.kode || item.gejalaId)
                            .join(` ${rule.operator} `)}{' '}
                          THEN {rule.kerusakan.kode}
                        </p>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="danger" size="sm">
                        {rule.kerusakan.nama}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-sm">{(rule.minCF * 100).toFixed(0)}%</span>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleToggleActive(rule)}
                        className="flex items-center gap-1.5"
                      >
                        {rule.isActive ? (
                          <>
                            <ToggleRight className="h-5 w-5 text-green-500" />
                            <span className="text-sm text-green-600">Aktif</span>
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="h-5 w-5 text-secondary-400" />
                            <span className="text-sm text-secondary-500">Nonaktif</span>
                          </>
                        )}
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleOpenEdit(rule)}
                          className="p-1.5 rounded-lg text-secondary-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleOpenDelete(rule)}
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
        title={editingRule ? 'Edit Rule' : 'Tambah Rule'}
        size="xl"
      >
        <div className="space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Kode Rule"
              placeholder="R001"
              value={form.kode}
              onChange={(e) => setForm({ ...form, kode: e.target.value.toUpperCase() })}
              error={errors.kode}
              disabled={!!editingRule}
            />
            <div>
              <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5 block">
                Operator
              </label>
              <select
                value={form.operator}
                onChange={(e) => setForm({ ...form, operator: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="AND">AND (Semua gejala harus terpenuhi)</option>
                <option value="OR">OR (Minimal satu gejala terpenuhi)</option>
              </select>
            </div>
          </div>

          <Input
            label="Nama Rule"
            placeholder="Masukkan nama rule"
            value={form.nama}
            onChange={(e) => setForm({ ...form, nama: e.target.value })}
            error={errors.nama}
          />

          <div>
            <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5 block">
              Kerusakan (THEN) <span className="text-danger-500">*</span>
            </label>
            <select
              value={form.kerusakanId}
              onChange={(e) => setForm({ ...form, kerusakanId: e.target.value })}
              className="w-full px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Pilih Kerusakan</option>
              {kerusakans.map((k) => (
                <option key={k.id} value={k.id}>
                  [{k.kode}] {k.nama}
                </option>
              ))}
            </select>
            {errors.kerusakanId && (
              <p className="text-sm text-danger-500 mt-1">{errors.kerusakanId}</p>
            )}
          </div>

          <Input
            label="Minimum CF"
            type="number"
            step="0.1"
            min="0"
            max="1"
            value={form.minCF}
            onChange={(e) => setForm({ ...form, minCF: parseFloat(e.target.value) || 0 })}
            helperText="Nilai CF minimum untuk rule dapat terpenuhi (0-1)"
          />

          <div>
            <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5 block">
              Deskripsi
            </label>
            <textarea
              value={form.deskripsi}
              onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
              placeholder="Deskripsi rule (opsional)"
              className="w-full px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none h-16"
            />
          </div>

          {/* Gejala Items */}
          <div className="border-t border-secondary-200 dark:border-secondary-700 pt-4">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300">
                Gejala (IF) <span className="text-danger-500">*</span>
              </label>
              <Button size="sm" variant="outline" onClick={addGejalaItem}>
                + Tambah Gejala
              </Button>
            </div>

            {errors.gejalaItems && (
              <p className="text-sm text-danger-500 mb-2">{errors.gejalaItems as any}</p>
            )}

            <div className="space-y-2">
              {form.gejalaItems.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 p-3 bg-secondary-50 dark:bg-secondary-700/50 rounded-lg"
                >
                  <span className="text-sm text-secondary-500 w-6">{index + 1}.</span>
                  <select
                    value={item.gejalaId}
                    onChange={(e) => updateGejalaItem(index, 'gejalaId', e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">Pilih Gejala</option>
                    {gejalas.map((g) => (
                      <option key={g.id} value={g.id}>
                        [{g.kode}] {g.nama}
                      </option>
                    ))}
                  </select>
                  <div className="w-24">
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="1"
                      value={item.cfPakar}
                      onChange={(e) =>
                        updateGejalaItem(index, 'cfPakar', parseFloat(e.target.value) || 0)
                      }
                      placeholder="CF"
                      className="w-full px-3 py-2 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                  <button
                    onClick={() => removeGejalaItem(index)}
                    className="p-2 text-danger-500 hover:bg-danger-50 dark:hover:bg-danger-900/20 rounded-lg transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}

              {form.gejalaItems.length === 0 && (
                <p className="text-center text-secondary-500 py-4">
                  Belum ada gejala. Klik "Tambah Gejala" untuk menambahkan.
                </p>
              )}
            </div>
          </div>

          {/* Preview */}
          {form.gejalaItems.length > 0 && form.kerusakanId && (
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <p className="text-sm text-blue-700 dark:text-blue-300 font-mono">
                IF{' '}
                {form.gejalaItems
                  .filter((i) => i.gejalaId)
                  .map((item) => {
                    const gejala = gejalas.find((g) => g.id === item.gejalaId);
                    return gejala?.kode || item.gejalaId;
                  })
                  .join(` ${form.operator} `)}{' '}
                THEN {kerusakans.find((k) => k.id === form.kerusakanId)?.kode}
              </p>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <Button variant="ghost" onClick={() => setShowFormModal(false)} fullWidth>
              Batal
            </Button>
            <Button onClick={handleSubmit} isLoading={isSubmitting} fullWidth>
              {editingRule ? 'Update' : 'Simpan'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Hapus Rule"
        size="sm"
      >
        <div className="space-y-4">
          <Alert variant="danger">
            Apakah Anda yakin ingin menghapus rule{' '}
            <strong>{deletingRule?.nama}</strong>? Tindakan ini tidak dapat dibatalkan.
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

export default RuleForwardPage;
