'use client';

import { tr } from '@/i18n/core';
import { GoogleLogin } from '@react-oauth/google';
import toast from 'react-hot-toast';
import { GOOGLE_CLIENT_ID } from '@/components/Providers';
import { useAuth, type LoginResult } from '@/context/AuthContext';
import { getErrorMessage } from '@/lib/api';

/** "Google-ით შესვლა" ღილაკი. Google აბრუნებს credential-ს, რომელსაც სერვერზე ვაგზავნით */
export default function GoogleButton({ onResult }: { onResult: (result: LoginResult) => void }) {
  const { loginWithGoogle } = useAuth();

  if (!GOOGLE_CLIENT_ID) return null;

  return (
    <>
      <div className="my-5 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" /> {tr('ან')} <span className="h-px flex-1 bg-line" />
      </div>
      <div className="flex justify-center">
        <GoogleLogin
          text="continue_with"
          shape="pill"
          width="340"
          onSuccess={async ({ credential }) => {
            if (!credential) return toast.error(tr('Google-ით შესვლა ვერ მოხერხდა'));
            try {
              onResult(await loginWithGoogle(credential));
            } catch (err) {
              toast.error(getErrorMessage(err));
            }
          }}
          onError={() => toast.error(tr('Google-ით შესვლა ვერ მოხერხდა'))}
        />
      </div>
    </>
  );
}
