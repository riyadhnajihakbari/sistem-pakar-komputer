import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  User,
  Key,
} from 'lucide-react';
import { Card, Badge, Modal, LoadingSpinner, EmptyState, Alert } from '../../components/common';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import api from '../../utils/api';
import toast from 'react-hot-toast';

interface UserData {
  id: string;
  nama: string;
  username: string;
  email: string;
  role: string;
  status: string;
  avatarUrl: string | null;
  createdAt: string;
}

interface UserForm {
  nama: string;
  username: string;
  email: string;
  password: string;
  role: string;
  status: string;
}

const initialForm: UserForm = {
  nama: '',
  username: '',
  email: '',
  password: '',
  role: 'USER',
  status: 'AKTIF',
};

const roleOptions = [
  { value: 'ADMIN', label: 'Admin', color: 'danger' },
  { value: 'TEKNISI', label: 'Teknisi', color: 'warning' },
  { value: 'USER', label: 'User', color: 'info' },
];

const statusOptions = [
  { value: 'AKTIF', label: 'Aktif', color: 'success' },
  { value: 'NONAKTIF', label: 'Nonaktif', color: 'default' },
  { value: 'BANNED', label: 'Banned', color: 'danger' },
];

const UserPage: React.FC = () => {
  const [users, setUsers] = useState<UserData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [showFormModal, setShowFormModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingUser, setEditingUser] = useState<UserData | null>(null);
  const [deletingUser, setDeletingUser] = useState<UserData | null>(null);
  const [resetPasswordUser, setResetPasswordUser] = useState<UserData | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [form, setForm] = useState<UserForm>(initialForm);
  const [errors, setErrors] = useState<Partial<UserForm>>({});

  useEffect(() => {
    loadUsers();
  }, [page, searchQuery, selectedRole, selectedStatus]);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({ page: page.toString(), limit: '10' });
      if (searchQuery) params.append('search', searchQuery);
      if (selectedRole) params.append('role', selectedRole);
      if (selectedStatus) params.append('status', selectedStatus);

      const response = await api.get(`/users?${params}`);
      setUsers(response.data.data || []);
      setTotalPages(response.data.pagination?.totalPages || 1);
      setTotal(response.data.pagination?.total || 0);
    } catch (error) {
      toast.error('Gagal memuat data user');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingUser(null);
    setForm(initialForm);
    setErrors({});
    setShowFormModal(true);
  };

  const handleOpenEdit = (user: UserData) => {
    setEditingUser(user);
    setForm({
      nama: user.nama,
      username: user.username,
      email: user.email,
      password: '',
      role: user.role,
      status: user.status,
    });
    setErrors({});
    setShowFormModal(true);
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<UserForm> = {};
    if (!form.nama.trim()) newErrors.nama = 'Nama harus diisi';
    if (!form.username.trim()) newErrors.username = 'Username harus diisi';
    if (!form.email.trim()) newErrors.email = 'Email harus diisi';
    if (!editingUser && !form.password.trim()) newErrors.password = 'Password harus diisi';
    if (form.password && form.password.length < 6) newErrors.password = 'Password minimal 6 karakter';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setIsSubmitting(true);
    try {
      const payload = { ...form };
      if (!payload.password) delete (payload as any).password;

      if (editingUser) {
        await api.put(`/users/${editingUser.id}`, payload);
        toast.success('User berhasil diupdate');
      } else {
        await api.post('/users', payload);
        toast.success('User berhasil ditambahkan');
      }
      setShowFormModal(false);
      loadUsers();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal menyimpan user');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingUser) return;
    setIsSubmitting(true);
    try {
      await api.delete(`/users/${deletingUser.id}`);
      toast.success('User berhasil dihapus');
      setShowDeleteModal(false);
      loadUsers();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal menghapus user');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    if (!resetPasswordUser || !newPassword || newPassword.length < 6) {
      toast.error('Password minimal 6 karakter');
      return;
    }
    setIsSubmitting(true);
    try {
      await api.post(`/users/${resetPasswordUser.id}/reset-password`, { newPassword });
      toast.success('Password berhasil direset');
      setShowResetPasswordModal(false);
      setNewPassword('');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal reset password');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRoleBadge = (role: string) => {
    const opt = roleOptions.find((o) => o.value === role);
    return <Badge variant={opt?.color as any} size="sm">{opt?.label || role}</Badge>;
  };

  const getStatusBadge = (status: string) => {
    const opt = statusOptions.find((o) => o.value === status);
    return <Badge variant={opt?.color as any} size="sm">{opt?.label || status}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">Manajemen User</h1>
          <p className="text-secondary-600 dark:text-secondary-400 mt-1">Kelola akun pengguna ({total} user)</p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={handleOpenCreate}>Tambah User</Button>
      </div>

      <Card padding="sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input placeholder="Cari nama, username, atau email..." value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
              leftIcon={<Search className="h-5 w-5" />} />
          </div>
          <select value={selectedRole} onChange={(e) => { setSelectedRole(e.target.value); setPage(1); }}
            className="px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm">
            <option value="">Semua Role</option>
            {roleOptions.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </select>
          <select value={selectedStatus} onChange={(e) => { setSelectedStatus(e.target.value); setPage(1); }}
            className="px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-secondary-900 dark:text-white text-sm">
            <option value="">Semua Status</option>
            {statusOptions.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </select>
        </div>
      </Card>

      <Card padding="none">
        {isLoading ? (
          <div className="flex items-center justify-center py-12"><LoadingSpinner size="lg" /></div>
        ) : users.length === 0 ? (
          <EmptyState icon={<User className="h-12 w-12" />} title="Tidak ada user" description="Belum ada user"
            action={<Button onClick={handleOpenCreate} leftIcon={<Plus className="h-4 w-4" />}>Tambah User</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-secondary-50 dark:bg-secondary-700/50">
                <tr>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">User</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">Email</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">Role</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">Status</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">Bergabung</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-secondary-600 dark:text-secondary-300">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary-100 dark:divide-secondary-700">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-secondary-50 dark:hover:bg-secondary-700/30">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 font-medium">
                          {user.nama.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-secondary-900 dark:text-white">{user.nama}</p>
                          <p className="text-xs text-secondary-500">@{user.username}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-secondary-600 dark:text-secondary-400">{user.email}</td>
                    <td className="py-3 px-4">{getRoleBadge(user.role)}</td>
                    <td className="py-3 px-4">{getStatusBadge(user.status)}</td>
                    <td className="py-3 px-4 text-sm text-secondary-500">{new Date(user.createdAt).toLocaleDateString('id-ID')}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => { setResetPasswordUser(user); setShowResetPasswordModal(true); }}
                          className="p-1.5 rounded-lg text-secondary-500 hover:text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20" title="Reset Password">
                          <Key className="h-4 w-4" />
                        </button>
                        <button onClick={() => handleOpenEdit(user)}
                          className="p-1.5 rounded-lg text-secondary-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20" title="Edit">
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button onClick={() => { setDeletingUser(user); setShowDeleteModal(true); }}
                          className="p-1.5 rounded-lg text-secondary-500 hover:text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-900/20" title="Hapus">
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
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-secondary-200 dark:border-secondary-700">
            <p className="text-sm text-secondary-600 dark:text-secondary-400">Halaman {page} dari {totalPages}</p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setPage(page - 1)} disabled={page <= 1} leftIcon={<ChevronLeft className="h-4 w-4" />}>Prev</Button>
              <Button variant="outline" size="sm" onClick={() => setPage(page + 1)} disabled={page >= totalPages} rightIcon={<ChevronRight className="h-4 w-4" />}>Next</Button>
            </div>
          </div>
        )}
      </Card>

      <Modal isOpen={showFormModal} onClose={() => setShowFormModal(false)} title={editingUser ? 'Edit User' : 'Tambah User'} size="md">
        <div className="space-y-4">
          <Input label="Nama Lengkap" placeholder="Masukkan nama" value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} error={errors.nama} />
          <Input label="Username" placeholder="Masukkan username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} error={errors.username} disabled={!!editingUser} />
          <Input label="Email" type="email" placeholder="Masukkan email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
          <Input label={editingUser ? 'Password Baru (kosongkan jika tidak diubah)' : 'Password'} type="password" placeholder="Masukkan password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} />
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5 block">Role</label>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-sm">
                {roleOptions.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-secondary-700 dark:text-secondary-300 mb-1.5 block">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-secondary-300 dark:border-secondary-600 bg-white dark:bg-secondary-800 text-sm">
                {statusOptions.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <Button variant="ghost" onClick={() => setShowFormModal(false)} fullWidth>Batal</Button>
            <Button onClick={handleSubmit} isLoading={isSubmitting} fullWidth>{editingUser ? 'Update' : 'Simpan'}</Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} title="Hapus User" size="sm">
        <div className="space-y-4">
          <Alert variant="danger">Apakah Anda yakin ingin menghapus user <strong>{deletingUser?.nama}</strong>?</Alert>
          <div className="flex gap-3">
            <Button variant="ghost" onClick={() => setShowDeleteModal(false)} fullWidth>Batal</Button>
            <Button variant="danger" onClick={handleDelete} isLoading={isSubmitting} fullWidth>Hapus</Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={showResetPasswordModal} onClose={() => setShowResetPasswordModal(false)} title="Reset Password" size="sm">
        <div className="space-y-4">
          <p className="text-secondary-600 dark:text-secondary-400">Reset password untuk <strong>{resetPasswordUser?.nama}</strong></p>
          <Input label="Password Baru" type="password" placeholder="Masukkan password baru" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          <div className="flex gap-3">
            <Button variant="ghost" onClick={() => setShowResetPasswordModal(false)} fullWidth>Batal</Button>
            <Button onClick={handleResetPassword} isLoading={isSubmitting} fullWidth>Reset Password</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default UserPage;
