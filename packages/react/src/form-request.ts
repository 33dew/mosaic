import { isValidationError, MosaicError } from "@mosaickit/client";
import { useState } from "react";

export interface FormRequest {
  pending: boolean;
  errors: Record<string, string[]>;
  failure: string | null;
  error(field: string): string | undefined;
  run(task: () => Promise<void>): Promise<boolean>;
  reset(): void;
}

export function useFormRequest(fallbackMessage: string): FormRequest {
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [failure, setFailure] = useState<string | null>(null);

  return {
    pending,
    errors,
    failure,
    error: (field) => errors[field]?.[0],
    reset: () => {
      setErrors({});
      setFailure(null);
    },
    run: async (task) => {
      setPending(true);
      setErrors({});
      setFailure(null);
      try {
        await task();
        return true;
      } catch (error) {
        if (isValidationError(error)) {
          setErrors(error.errors);
          if (Object.keys(error.errors).length === 0) {
            setFailure(error.message || fallbackMessage);
          }
        } else if (error instanceof MosaicError && error.status === 429) {
          setFailure(error.message || fallbackMessage);
        } else {
          setFailure(fallbackMessage);
        }
        return false;
      } finally {
        setPending(false);
      }
    },
  };
}
