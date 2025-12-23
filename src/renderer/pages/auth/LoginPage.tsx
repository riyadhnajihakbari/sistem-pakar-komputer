import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../contexts/AuthContext';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface LoginForm {
  identifier: string;
  password: string;
  rememberMe: boolean;
}

const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    defaultValues: {
      identifier: '',
      password: '',
      rememberMe: false,
    },
  });

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    try {
      await login(data.identifier, data.password, data.rememberMe);
      toast.success('Login berhasil!');
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || 'Login gagal');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      {/* Mobile logo */}
      <div className="lg:hidden text-center mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Sistem Pakar
        </h1>
        <p className="text-gray-500 dark:text-gray-400">
          Troubleshooting Komputer
        </p>
      </div>

      <div className="card p-8">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Selamat Datang
          </h2>
          <p className="text-gray-500 dark:text-gray-400 mt-2">
            Masuk ke akun Anda untuk melanjutkan
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Email/Username */}
          <div>
            <label htmlFor="identifier" className="label">
              Email atau Username
            </label>
            <input
              id="identifier"
              type="text"
              autoComplete="username"
              className={`input ${errors.identifier ? 'input-error' : ''}`}
              placeholder="Masukkan email atau username"
              {...register('identifier', {
                required: 'Email atau username harus diisi',
              })}
            />
            {errors.identifier && (
              <p className="mt-1 text-sm text-red-500">{errors.identifier.message}</p>
            )}
          </div>

          {/* Password */}
          <div>
            <label htmlFor="password" className="label">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className={`input pr-10 ${errors.password ? 'input-error' : ''}`}
                placeholder="Masukkan password"
                {...register('password', {
                  required: 'Password harus diisi',
                })}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-sm text-red-500">{errors.password.message}</p>
            )}
          </div>

          {/* Remember me */}
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                className="checkbox"
                {...register('rememberMe')}
              />
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Ingat saya
              </span>
            </label>

            <button
              type="button"
              className="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400"
            >
              Lupa password?
            </button>
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={isLoading}
            className="btn-primary w-full py-3"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                Memproses...
              </>
            ) : (
              'Masuk'
            )}
          </button>
        </form>

        {/* Register link */}
        <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
          Belum punya akun?{' '}
          <Link
            to="/register"
            className="text-primary-600 hover:text-primary-700 dark:text-primary-400 font-medium"
          >
            Daftar sekarang
          </Link>
        </p>
      </div>

      {/* Demo accounts */}
      <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
        <h3 className="text-sm font-medium text-blue-800 dark:text-blue-300 mb-2">
          Akun Demo:
        </h3>
        <div className="text-xs text-blue-700 dark:text-blue-400 space-y-1">
          <p>Admin: admin@sistempakar.com / password123</p>
          <p>Teknisi: teknisi@sistempakar.com / password123</p>
          <p>User: user@sistempakar.com / password123</p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
