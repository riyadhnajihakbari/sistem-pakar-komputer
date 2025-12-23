import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../utils/api';
import { User, Lock, Eye, EyeOff, Loader2, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

interface ProfileForm {
  nama: string;
}

interface PasswordForm {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const UserProfilPage: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'password'>('profile');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Profile form
  const profileForm = useForm<ProfileForm>({
    defaultValues: {
      nama: user?.nama || '',
    },
  });

  // Password form
  const passwordForm = useForm<PasswordForm>();

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileForm) => {
      await updateProfile(data);
    },
    onSuccess: () => {
      toast.success('Profil berhasil diperbarui');
    },
    onError: () => {
      toast.error('Gagal memperbarui profil');
    },
  });

  // Change password mutation
  const changePasswordMutation = useMutation({
    mutationFn: async (data: PasswordForm) => {
      const response = await api.put('/auth/change-password', {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      return response.data;
    },
    onSuccess: () => {
      toast.success('Password berhasil diubah');
      passwordForm.reset();
    },
    onError: (error: { response?: { data?: { message?: string } } }) => {
      toast.error(error.response?.data?.message || 'Gagal mengubah password');
    },
  });

  const onProfileSubmit = (data: ProfileForm) => {
    updateProfileMutation.mutate(data);
  };

  const onPasswordSubmit = (data: PasswordForm) => {
    if (data.newPassword !== data.confirmPassword) {
      toast.error('Konfirmasi password tidak cocok');
      return;
    }
    changePasswordMutation.mutate(data);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Pengaturan Profil
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Kelola informasi profil dan keamanan akun Anda
        </p>
      </div>

      {/* User Info Card */}
      <div className="card p-6">
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
            <span className="text-3xl font-bold text-primary-600">
              {user?.nama?.charAt(0).toUpperCase()}
            </span>
          </div>
          <div>
            <h2 className="text-xl font-semibold">{user?.nama}</h2>
            <p className="text-gray-500">{user?.email}</p>
            <span className="badge badge-primary mt-1">
              {user?.role === 'ADMIN'
                ? 'Administrator'
                : user?.role === 'TEKNISI'
                  ? 'Teknisi'
                  : 'Pengguna'}
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-4 py-3 font-medium border-b-2 transition-colors ${
            activeTab === 'profile'
              ? 'border-primary-600 text-primary-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <User className="w-5 h-5" />
          Profil
        </button>
        <button
          onClick={() => setActiveTab('password')}
          className={`flex items-center gap-2 px-4 py-3 font-medium border-b-2 transition-colors ${
            activeTab === 'password'
              ? 'border-primary-600 text-primary-600'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Lock className="w-5 h-5" />
          Keamanan
        </button>
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold mb-6">Informasi Profil</h3>
          <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-6">
            <div>
              <label htmlFor="nama" className="label">
                Nama Lengkap
              </label>
              <input
                id="nama"
                type="text"
                className={`input ${profileForm.formState.errors.nama ? 'input-error' : ''}`}
                {...profileForm.register('nama', {
                  required: 'Nama harus diisi',
                  minLength: { value: 3, message: 'Nama minimal 3 karakter' },
                })}
              />
              {profileForm.formState.errors.nama && (
                <p className="mt-1 text-sm text-red-500">
                  {profileForm.formState.errors.nama.message}
                </p>
              )}
            </div>

            <div>
              <label className="label">Username</label>
              <input
                type="text"
                value={user?.username || ''}
                disabled
                className="input bg-gray-100 dark:bg-gray-700 cursor-not-allowed"
              />
              <p className="mt-1 text-sm text-gray-500">
                Username tidak dapat diubah
              </p>
            </div>

            <div>
              <label className="label">Email</label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="input bg-gray-100 dark:bg-gray-700 cursor-not-allowed"
              />
              <p className="mt-1 text-sm text-gray-500">
                Email tidak dapat diubah
              </p>
            </div>

            <button
              type="submit"
              disabled={updateProfileMutation.isPending}
              className="btn-primary"
            >
              {updateProfileMutation.isPending ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin mr-2" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5 mr-2" />
                  Simpan Perubahan
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* Password Tab */}
      {activeTab === 'password' && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold mb-6">Ubah Password</h3>
          <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-6">
            <div>
              <label htmlFor="currentPassword" className="label">
                Password Saat Ini
              </label>
              <div className="relative">
                <input
                  id="currentPassword"
                  type={showCurrentPassword ? 'text' : 'password'}
                  className={`input pr-10 ${
                    passwordForm.formState.errors.currentPassword ? 'input-error' : ''
                  }`}
                  {...passwordForm.register('currentPassword', {
                    required: 'Password saat ini harus diisi',
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showCurrentPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
              {passwordForm.formState.errors.currentPassword && (
                <p className="mt-1 text-sm text-red-500">
                  {passwordForm.formState.errors.currentPassword.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="newPassword" className="label">
                Password Baru
              </label>
              <div className="relative">
                <input
                  id="newPassword"
                  type={showNewPassword ? 'text' : 'password'}
                  className={`input pr-10 ${
                    passwordForm.formState.errors.newPassword ? 'input-error' : ''
                  }`}
                  {...passwordForm.register('newPassword', {
                    required: 'Password baru harus diisi',
                    minLength: { value: 6, message: 'Password minimal 6 karakter' },
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showNewPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
              {passwordForm.formState.errors.newPassword && (
                <p className="mt-1 text-sm text-red-500">
                  {passwordForm.formState.errors.newPassword.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="label">
                Konfirmasi Password Baru
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  className={`input pr-10 ${
                    passwordForm.formState.errors.confirmPassword ? 'input-error' : ''
                  }`}
                  {...passwordForm.register('confirmPassword', {
                    required: 'Konfirmasi password harus diisi',
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
              {passwordForm.formState.errors.confirmPassword && (
                <p className="mt-1 text-sm text-red-500">
                  {passwordForm.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={changePasswordMutation.isPending}
              className="btn-primary"
            >
              {changePasswordMutation.isPending ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin mr-2" />
                  Mengubah...
                </>
              ) : (
                <>
                  <Lock className="w-5 h-5 mr-2" />
                  Ubah Password
                </>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default UserProfilPage;
