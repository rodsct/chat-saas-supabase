import { SignInForm } from './components/sign-in-form';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign In - AI Chat Assistant',
  description: 'Sign in to your AI Chat Assistant account',
};

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-bold tracking-tight text-gray-900">
            Sign in to your account
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Access your AI-powered chat assistant
          </p>
        </div>
        <SignInForm />
      </div>
    </div>
  );
}