import { useEffect, useRef, useState } from 'react';
import { SignInButton, useAuth, UserButton } from '@clerk/react';
import { Check, Cloud, Loader2, LogIn } from 'lucide-react';
import { fetchCloudMeter, upsertCloudMeter, type CloudMeterPayload } from '../lib/supabase';
import { COPY, type Lang } from '../lib/i18n';

interface AuthControlsProps {
  lang: Lang;
  currentPayload: Omit<CloudMeterPayload, 'clerk_user_id'>;
  onHydrateFromCloud: (cloud: CloudMeterPayload) => void;
}

export function AuthControls({
  lang,
  currentPayload,
  onHydrateFromCloud,
}: AuthControlsProps) {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const [syncState, setSyncState] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const hydratedRef = useRef<string | null>(null);
  const t = COPY[lang];

  // Auto-load saved meter from Supabase once when user signs in
  useEffect(() => {
    if (!isLoaded || !isSignedIn || !userId) return;
    if (hydratedRef.current === userId) return;
    hydratedRef.current = userId;

    void fetchCloudMeter(userId).then((cloud) => {
      if (cloud) {
        onHydrateFromCloud(cloud);
      }
    });
  }, [isLoaded, isSignedIn, userId, onHydrateFromCloud]);

  async function handleSaveCloud() {
    if (!userId) return;
    setSyncState('syncing');
    const res = await upsertCloudMeter({
      clerk_user_id: userId,
      ...currentPayload,
    });
    if (res.ok) {
      setSyncState('synced');
      window.setTimeout(() => setSyncState('idle'), 2400);
    } else {
      setSyncState('error');
      window.setTimeout(() => setSyncState('idle'), 2600);
    }
  }

  if (!isLoaded) {
    return (
      <div className="h-9 w-20 rounded-lg bg-white/[0.05]" aria-hidden="true" />
    );
  }

  if (!isSignedIn) {
    return (
      <SignInButton mode="modal">
        <button
          type="button"
          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20 sm:text-sm"
        >
          <LogIn className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>{t.signIn}</span>
        </button>
      </SignInButton>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={handleSaveCloud}
        disabled={syncState === 'syncing'}
        className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-1.5 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20 disabled:opacity-60"
      >
        {syncState === 'syncing' ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : syncState === 'synced' ? (
          <Check className="h-3.5 w-3.5 text-emerald-400" strokeWidth={2} aria-hidden="true" />
        ) : (
          <Cloud className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
        )}
        <span className="hidden sm:inline">
          {syncState === 'syncing'
            ? t.syncing
            : syncState === 'synced'
              ? t.synced
              : t.syncCloud}
        </span>
      </button>
      <UserButton />
    </div>
  );
}
