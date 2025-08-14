import { Alert, AlertDescription } from '@repo/design-system/components/ui/alert';
import { Button } from '@repo/design-system/components/ui/button';
import Link from 'next/link';

export default function AuthCodeErrorPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-bold tracking-tight text-gray-900">
            Authentication Error
          </h2>
        </div>
        
        <Alert variant="destructive">
          <AlertDescription>
            Sorry, we couldn't sign you in. The authentication link may have expired or is invalid.
          </AlertDescription>
        </Alert>
        
        <div className="space-y-4">
          <Button asChild className="w-full">
            <Link href="/sign-in">
              Try signing in again
            </Link>
          </Button>
          
          <Button asChild variant="outline" className="w-full">
            <Link href="/sign-up">
              Create a new account
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}