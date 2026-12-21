'use client';

import {
  CheckCircle2Icon,
  InfoIcon,
  LoaderCircleIcon,
  TriangleAlertIcon,
  XCircleIcon,
  XIcon,
} from 'lucide-react';
import { Toaster as SonnerToaster } from 'sonner';

export function Toaster() {
  return (
    <SonnerToaster
      className="kasio-toaster"
      position="top-right"
      richColors
      closeButton
      visibleToasts={4}
      gap={10}
      offset={20}
      mobileOffset={{ top: 72, right: 16, left: 16 }}
      icons={{
        success: <CheckCircle2Icon className="size-5" aria-hidden="true" />,
        info: <InfoIcon className="size-5" aria-hidden="true" />,
        warning: <TriangleAlertIcon className="size-5" aria-hidden="true" />,
        error: <XCircleIcon className="size-5" aria-hidden="true" />,
        loading: <LoaderCircleIcon className="size-5 animate-spin" aria-hidden="true" />,
        close: <XIcon className="size-3" aria-hidden="true" />,
      }}
      toastOptions={{
        classNames: {
          toast: 'font-sans',
          actionButton: 'bg-brand text-white',
          cancelButton: 'bg-muted text-ink',
        },
      }}
    />
  );
}
