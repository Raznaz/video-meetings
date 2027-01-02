import type { Metadata } from 'next';
import { AuthForm } from '../auth-form';

export const metadata: Metadata = { title: 'Регистрация — Video Meetings' };

export default function RegisterPage() {
  return <AuthForm mode="register" />;
}
