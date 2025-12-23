import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Monitor, User, Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import api from '../../utils/api';

interface RegisterForm {
  nama: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}

const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterForm>();

  const password = watch('password');

  const onSubmit = async (data: RegisterForm) => {
    setIsLoading(true);
    try {
      await api.post('/auth/register', data);
      toast.success('Registrasi berhasil! Silakan login.');
      navigate('/login');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Gagal melakukan registrasi');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2 bg-primary-100 dark:bg-primary-900/30 rounded-xl">
              <Monitor className="h-8 w-8 text-primary-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-secondary-900 dark:text-white">
                Sistem Pakar
              </h1>
              <p className="text-sm text-secondary-500">Troubleshooting Komputer</p>
            </div>
          </div>

          {/* Header */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-secondary-900 dark:text-white mb-2">
              Buat Akun Baru
            </h2>
            <p className="text-secondary-600 dark:text-secondary-400">
              Daftar untuk mulai menggunakan sistem pakar
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Input
              label="Nama Lengkap"
              placeholder="Masukkan nama lengkap"
              leftIcon={<User className="h-5 w-5" />}
              error={errors.nama?.message}
              {...register('nama', {
                required: 'Nama harus diisi',
                minLength: { value: 3, message: 'Nama minimal 3 karakter' },
              })}
            />

            <Input
              label="Username"
              placeholder="Masukkan username"
              leftIcon={<User className="h-5 w-5" />}
              error={errors.username?.message}
              {...register('username', {
                required: 'Username harus diisi',
                minLength: { value: 3, message: 'Username minimal 3 karakter' },
                pattern: {
                  value: /^[a-zA-Z0-9_]+$/,
                  message: 'Username hanya boleh huruf, angka, dan underscore',
                },
              })}
            />

            <Input
              label="Email"
              type="email"
              placeholder="nama@email.com"
              leftIcon={<Mail className="h-5 w-5" />}
              error={errors.email?.message}
              {...register('email', {
                required: 'Email harus diisi',
                pattern: {
                  value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                  message: 'Format email tidak valid',
                },
              })}
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Minimal 6 karakter"
              leftIcon={<Lock className="h-5 w-5" />}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="focus:outline-none"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              }
              error={errors.password?.message}
              {...register('password', {
                required: 'Password harus diisi',
                minLength: { value: 6, message: 'Password minimal 6 karakter' },
              })}
            />

            <Input
              label="Konfirmasi Password"
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="Ulangi password"
              leftIcon={<Lock className="h-5 w-5" />}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="focus:outline-none"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              }
              error={errors.confirmPassword?.message}
              {...register('confirmPassword', {
                required: 'Konfirmasi password harus diisi',
                validate: (value) =>
                  value === password || 'Password tidak cocok',
              })}
            />

            <Button
              type="submit"
              fullWidth
              size="lg"
              isLoading={isLoading}
              rightIcon={<ArrowRight className="h-5 w-5" />}
            >
              Daftar Sekarang
            </Button>
          </form>

          {/* Footer */}
          <p className="mt-8 text-center text-secondary-600 dark:text-secondary-400">
            Sudah punya akun?{' '}
            <Link
              to="/login"
              className="font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400"
            >
              Login di sini
            </Link>
          </p>
        </div>
      </div>

      {/* Right Side - Illustration */}
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-primary-600 to-primary-800 items-center justify-center p-12">
        <div className="max-w-lg text-center text-white">
          <div className="mb-8">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-white/10 rounded-full mb-6">
              <Monitor className="h-12 w-12" />
            </div>
            <h2 className="text-3xl font-bold mb-4">
              Diagnosa Kerusakan Komputer dengan AI
            </h2>
            <p className="text-lg text-primary-100">
              Sistem pakar berbasis AI yang membantu mengidentifikasi masalah komputer
              Anda dan memberikan solusi yang tepat.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4 text-left">
            <div className="bg-white/10 rounded-lg p-4">
              <h3 className="font-semibold mb-1">Diagnosa Cepat</h3>
              <p className="text-sm text-primary-200">
                Identifikasi masalah dalam hitungan detik
              </p>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <h3 className="font-semibold mb-1">Solusi Akurat</h3>
              <p className="text-sm text-primary-200">
                Rekomendasi perbaikan yang tepat sasaran
              </p>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <h3 className="font-semibold mb-1">Scan Otomatis</h3>
              <p className="text-sm text-primary-200">
                Deteksi masalah hardware secara real-time
              </p>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <h3 className="font-semibold mb-1">Bantuan Teknisi</h3>
              <p className="text-sm text-primary-200">
                Konsultasi dengan teknisi profesional
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
