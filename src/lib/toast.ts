import { toast } from 'sonner';

type NotifyOptions = {
  description?: string;
  id?: string;
};

export const notify = {
  created(message: string, options?: NotifyOptions) {
    toast.success(message, options);
  },
  updated(message: string, options?: NotifyOptions) {
    toast.warning(message, options);
  },
  deleted(message: string, options?: NotifyOptions) {
    toast.error(message, options);
  },
  info(message: string, options?: NotifyOptions) {
    toast.info(message, options);
  },
  error(message: string, options?: NotifyOptions) {
    toast.error(message, options);
  },
  promise<T>(promise: Promise<T>, messages: { loading: string; success: string; error: string }) {
    return toast.promise(promise, messages);
  },
};
