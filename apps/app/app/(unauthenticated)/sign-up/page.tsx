import { SignUpForm } from './components/sign-up-form';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign Up - AI Chat Assistant',
  description: 'Create your AI Chat Assistant account',
};

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-bold tracking-tight text-gray-900">
            Create your account
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Get started with your AI-powered chat assistant
          </p>
        </div>
        <SignUpForm />
      </div>
    </div>
  );
}