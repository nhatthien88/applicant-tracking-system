"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { triggerRecalculateMatches, getRecalculationJobStatus } from "@/services/matching-service";
import { ApiRequestError } from "@/services/api";
import { getSafeVietnameseErrorMessage } from "@/lib/error-utils";

const POLLING_INTERVAL_MS = 2000;
const MAX_CONSECUTIVE_ERRORS = 3;

interface UseMatchingRecalculationOptions {
  onRecalculationSuccess?: () => void;
}

export function useMatchingRecalculation({ onRecalculationSuccess }: UseMatchingRecalculationOptions = {}) {
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [recalculationError, setRecalculationError] = useState<string | null>(null);
  const [hasConcurrentJob409, setHasConcurrentJob409] = useState(false);
  const [recalculateSuccessMessage, setRecalculateSuccessMessage] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const pollingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const consecutiveErrorsRef = useRef<number>(0);

  // Success callback ref to avoid effect/callback re-creations
  const onRecalculationSuccessRef = useRef(onRecalculationSuccess);
  useEffect(() => {
    onRecalculationSuccessRef.current = onRecalculationSuccess;
  }, [onRecalculationSuccess]);

  const cleanup = useCallback(() => {
    if (pollingTimerRef.current) {
      clearTimeout(pollingTimerRef.current);
      pollingTimerRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    consecutiveErrorsRef.current = 0;
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      cleanup();
    };
  }, [cleanup]);

  const resetBanners = useCallback(() => {
    setHasConcurrentJob409(false);
    setRecalculationError(null);
    setRecalculateSuccessMessage(null);
  }, []);

  const setSuccessMessage = useCallback((msg: string | null) => {
    setRecalculateSuccessMessage(msg);
  }, []);

  const monitorRecalculation = useCallback(
    (jobId: number, recalculationJobId: number) => {
      cleanup();
      setIsRecalculating(true);
      setRecalculationError(null);
      setHasConcurrentJob409(false);
      setRecalculateSuccessMessage(null);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      const checkStatus = async () => {
        if (!isMountedRef.current || controller.signal.aborted) return;

        try {
          const jobStatusResponse = await getRecalculationJobStatus(jobId, recalculationJobId, controller.signal);
          if (!isMountedRef.current || controller.signal.aborted) return;

          consecutiveErrorsRef.current = 0;
          if (jobStatusResponse.jobId !== jobId) {
            setIsRecalculating(false);
            setRecalculationError("Mã định danh công việc không khớp với tiến trình tính lại điểm.");
            return;
          }

          if (jobStatusResponse.status === "QUEUED" || jobStatusResponse.status === "PROCESSING") {
            pollingTimerRef.current = setTimeout(checkStatus, POLLING_INTERVAL_MS);
          } else if (jobStatusResponse.status === "SUCCEEDED") {
            setIsRecalculating(false);
            setRecalculateSuccessMessage(
              `Tính lại điểm khớp thành công! Đã xử lý ${jobStatusResponse.recalculatedCount ?? 0} hồ sơ ứng tuyển.`,
            );
            onRecalculationSuccessRef.current?.();
          } else {
            setIsRecalculating(false);
            setRecalculationError(
              `Quá trình tính điểm thất bại${jobStatusResponse.errorCode ? ` (Mã lỗi: ${jobStatusResponse.errorCode})` : ""}. Vui lòng thử lại.`,
            );
          }
        } catch (err) {
          if (!isMountedRef.current || controller.signal.aborted) return;
          if (err instanceof DOMException && err.name === "AbortError") return;
          if (err instanceof Error && err.name === "AbortError") return;

          consecutiveErrorsRef.current += 1;
          if (consecutiveErrorsRef.current < MAX_CONSECUTIVE_ERRORS) {
            pollingTimerRef.current = setTimeout(checkStatus, POLLING_INTERVAL_MS);
          } else {
            setIsRecalculating(false);
            if (err instanceof ApiRequestError) {
              setRecalculationError(
                getSafeVietnameseErrorMessage(
                  err,
                  "Không thể kiểm tra tiến trình tính lại điểm khớp sau nhiều lần thử.",
                ),
              );
            } else {
              setRecalculationError("Không thể kết nối đến máy chủ khi kiểm tra tiến trình sau nhiều lần thử.");
            }
          }
        }
      };

      pollingTimerRef.current = setTimeout(checkStatus, POLLING_INTERVAL_MS);
    },
    [cleanup],
  );

  const triggerRecalculate = useCallback(
    async (jobId: number) => {
      if (isRecalculating) return;

      cleanup();
      setIsRecalculating(true);
      setRecalculationError(null);
      setHasConcurrentJob409(false);
      setRecalculateSuccessMessage(null);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const response = await triggerRecalculateMatches(jobId, controller.signal);
        if (!isMountedRef.current || controller.signal.aborted) return;
        monitorRecalculation(jobId, response.id);
      } catch (err) {
        if (!isMountedRef.current || controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (err instanceof Error && err.name === "AbortError") return;

        setIsRecalculating(false);
        if (err instanceof ApiRequestError) {
          if (err.status === 409) {
            setHasConcurrentJob409(true);
          } else {
            setRecalculationError(getSafeVietnameseErrorMessage(err, "Không thể kích hoạt tính lại điểm khớp."));
          }
        } else {
          setRecalculationError("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.");
        }
      }
    },
    [cleanup, isRecalculating, monitorRecalculation],
  );

  return {
    isRecalculating,
    recalculationError,
    hasConcurrentJob409,
    recalculateSuccessMessage,
    triggerRecalculate,
    monitorRecalculation,
    resetBanners,
    setSuccessMessage,
  };
}
